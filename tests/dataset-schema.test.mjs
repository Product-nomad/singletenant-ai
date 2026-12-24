// /data/vendors.json keeps its published contract: the JSON Schema it is
// validated against at build can only grow (v1 is frozen in data/schema/),
// and every key the build emits is documented in it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { datasetJson, datasetRecords } from '../src/lib/dataset.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';
import { datasetJsonSchema, datasetSchema } from '../src/schemas/dataset.mjs';

const v1 = JSON.parse(
  readFileSync('data/schema/vendors.schema.v1.json', 'utf8'),
);
const current = datasetJsonSchema();

// Breaking changes between two JSON Schemas: a property removed, a type changed,
// an enum value dropped, or a required field made optional.
function breaking(old, now, path = '$') {
  const out = [];
  if (!now) return [`${path}: removed`];
  const types = (s) => [s.type].flat().filter(Boolean).sort().join('|');
  if (types(old) && types(old) !== types(now))
    out.push(`${path}: type ${types(old)} -> ${types(now)}`);
  for (const e of old.enum ?? [])
    if (!(now.enum ?? []).includes(e))
      out.push(`${path}: enum value ${e} dropped`);
  for (const r of old.required ?? [])
    if (!(now.required ?? []).includes(r))
      out.push(`${path}.${r}: no longer required`);
  for (const [k, s] of Object.entries(old.properties ?? {}))
    out.push(...breaking(s, now.properties?.[k], `${path}.${k}`));
  if (old.items) out.push(...breaking(old.items, now.items, `${path}[]`));
  for (const key of ['anyOf', 'oneOf'])
    for (const [i, s] of (old[key] ?? []).entries())
      out.push(...breaking(s, now[key]?.[i], `${path}.${key}[${i}]`));
  return out;
}

test('the schema only grows: nothing in v1 is removed, retyped or made optional', () => {
  assert.deepEqual(breaking(v1, current), []);
});

test('the breaking-change check catches a removed field and a dropped enum value', () => {
  const now = structuredClone(v1);
  delete now.properties.vendors.items.properties.last_verified;
  now.properties.vendors.items.properties.category.enum.pop();
  assert.equal(breaking(v1, now).length, 2);
});

test('the built dataset validates and documents every key it emits', () => {
  const body = datasetJson(
    datasetRecords(readVendors().map((data) => ({ data }))),
    '2026-12-24',
  );
  const res = datasetSchema.safeParse(body);
  assert.ok(res.success, JSON.stringify(res.error?.issues?.slice(0, 3)));
  const undocumented = [];
  const walk = (value, schema, path) => {
    if (Array.isArray(value)) {
      for (const [i, v] of value.entries())
        walk(v, schema.items ?? {}, `${path}[${i}]`);
      return;
    }
    if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        const s = schema.properties?.[k];
        if (!s) undocumented.push(`${path}.${k}`);
        else
          walk(
            v,
            s.anyOf?.find((x) => x.type === 'object' || x.type === 'array') ??
              s,
            `${path}.${k}`,
          );
      }
    }
  };
  walk(body, current, '$');
  assert.deepEqual(undocumented, []);
});
