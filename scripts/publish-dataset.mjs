// Package the open dataset and copy it to Hugging Face Datasets and Zenodo
// (authority track, 14 Dec 2026). Run after `npm run build`.
//
//   node scripts/publish-dataset.mjs package            write dist/dataset-package/ (no network)
//   node scripts/publish-dataset.mjs hf [--publish]     dry run lists the upload; --publish commits it
//   node scripts/publish-dataset.mjs zenodo [--draft|--publish]
//        dry run lists the upload; --draft creates a reviewable draft (deletable);
//        --publish creates and publishes, which mints a DOI and cannot be undone.
//
// Tokens come from PUBLISH_ENV (default /home/vpc/.config/singletenant/publish.env, saved by
// dataset-token-save): HF_TOKEN, HF_REPO (owner/name), ZENODO_TOKEN, and ZENODO_RECORD once a
// first version exists (new versions are made from it). Tokens are never printed.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  citationCff,
  hfDatasetCard,
  zenodoMetadata,
} from '../src/lib/dataset-package.mjs';

const DIST = join(process.cwd(), 'dist');
const OUT = join(DIST, 'dataset-package');
const [cmd, flag] = process.argv.slice(2);

const loadEnv = () => {
  const path =
    process.env.PUBLISH_ENV ?? '/home/vpc/.config/singletenant/publish.env';
  const env = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
};

const buildPackage = () => {
  const json = JSON.parse(
    readFileSync(join(DIST, 'data/vendors.json'), 'utf8'),
  );
  const meta = { version: json.version, count: json.vendors.length };
  const files = {
    'README.md': hfDatasetCard(meta),
    'CITATION.cff': citationCff(meta),
    'vendors.csv': readFileSync(join(DIST, 'data/vendors.csv'), 'utf8'),
    'vendors.json': `${JSON.stringify(json, null, 2)}\n`,
  };
  mkdirSync(OUT, { recursive: true });
  for (const [name, body] of Object.entries(files))
    writeFileSync(join(OUT, name), body);
  writeFileSync(
    join(OUT, 'zenodo.json'),
    `${JSON.stringify(zenodoMetadata(meta), null, 2)}\n`,
  );
  return { meta, files };
};

const call = async (url, opts = {}, token) => {
  const res = await fetch(url, {
    ...opts,
    headers: { ...(opts.headers ?? {}), Authorization: `Bearer ${token}` },
  });
  const text = await res.text();
  if (!res.ok)
    throw new Error(
      `${opts.method ?? 'GET'} ${url}: HTTP ${res.status} ${text.slice(0, 300)}`,
    );
  return text ? JSON.parse(text) : {};
};

const toHuggingFace = async ({ meta, files }, publish) => {
  const env = loadEnv();
  const repo = env.HF_REPO;
  if (!repo) throw new Error('HF_REPO is not set in the publish env');
  console.log(
    `Hugging Face dataset ${repo}, version ${meta.version}: ${Object.keys(files).join(', ')}`,
  );
  if (!publish) return console.log('dry run: nothing uploaded (add --publish)');
  const [owner, name] = repo.split('/');
  const who = await call(
    'https://huggingface.co/api/whoami-v2',
    {},
    env.HF_TOKEN,
  );
  const create = await fetch('https://huggingface.co/api/repos/create', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.HF_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'dataset',
      name,
      ...(owner !== who.name && { organization: owner }),
      private: false,
    }),
  });
  if (!create.ok && create.status !== 409)
    throw new Error(
      `create ${repo}: HTTP ${create.status} ${(await create.text()).slice(0, 300)}`,
    );
  const lines = [
    {
      key: 'header',
      value: {
        summary: `Dataset version ${meta.version} from singletenant.ai`,
      },
    },
    ...Object.entries(files).map(([path, body]) => ({
      key: 'file',
      value: {
        path,
        content: Buffer.from(body).toString('base64'),
        encoding: 'base64',
      },
    })),
  ];
  const r = await call(
    `https://huggingface.co/api/datasets/${repo}/commit/main`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-ndjson' },
      body: lines.map((l) => JSON.stringify(l)).join('\n'),
    },
    env.HF_TOKEN,
  );
  console.log(`committed: ${r.commitUrl ?? 'ok'}`);
};

const toZenodo = async ({ meta, files }, mode) => {
  const env = loadEnv();
  const api = 'https://zenodo.org/api';
  const upload = Object.entries(files).filter(([n]) => n !== 'README.md');
  console.log(
    `Zenodo, version ${meta.version}: ${upload.map(([n]) => n).join(', ')}${env.ZENODO_RECORD ? ` (new version of record ${env.ZENODO_RECORD})` : ' (first version)'}`,
  );
  if (!mode)
    return console.log('dry run: nothing uploaded (add --draft or --publish)');
  const t = env.ZENODO_TOKEN;
  const dep = env.ZENODO_RECORD
    ? await call(
        `${api}/deposit/depositions/${env.ZENODO_RECORD}/actions/newversion`,
        { method: 'POST' },
        t,
      ).then((d) => call(d.links.latest_draft, {}, t))
    : await call(
        `${api}/deposit/depositions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        },
        t,
      );
  for (const f of dep.files ?? [])
    await fetch(`${api}/deposit/depositions/${dep.id}/files/${f.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${t}` },
    });
  for (const [name, body] of upload)
    await call(`${dep.links.bucket}/${name}`, { method: 'PUT', body }, t);
  await call(
    `${api}/deposit/depositions/${dep.id}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(zenodoMetadata(meta)),
    },
    t,
  );
  if (mode !== '--publish')
    return console.log(`draft ready for review: ${dep.links.html}`);
  const pub = await call(
    `${api}/deposit/depositions/${dep.id}/actions/publish`,
    { method: 'POST' },
    t,
  );
  console.log(
    `published: DOI ${pub.doi}, concept DOI ${pub.conceptdoi}, record ${pub.id}`,
  );
};

const pkg = buildPackage();
if (cmd === 'package')
  console.log(
    `wrote ${OUT} (version ${pkg.meta.version}, ${pkg.meta.count} vendors)`,
  );
else if (cmd === 'hf') await toHuggingFace(pkg, flag === '--publish');
else if (cmd === 'zenodo')
  await toZenodo(pkg, flag === '--draft' || flag === '--publish' ? flag : null);
else {
  console.error(
    'usage: publish-dataset.mjs package | hf [--publish] | zenodo [--draft|--publish]',
  );
  process.exitCode = 2;
}
