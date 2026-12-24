// /data/changes.schema.json: JSON Schema (2020-12) for /data/changes.json.
import { changesJsonSchema } from '../../lib/changes.mjs';

export function GET() {
  return new Response(`${JSON.stringify(changesJsonSchema(), null, 2)}\n`, {
    headers: { 'Content-Type': 'application/schema+json; charset=utf-8' },
  });
}
