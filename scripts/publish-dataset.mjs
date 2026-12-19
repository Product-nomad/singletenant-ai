// The open dataset's archived snapshot (authority track, Simon 14 Dec 2026).
// Zenodo archives the repo through its GitHub integration whenever a
// `data-<version>` release is published; the archive holds only `dataset/` and
// `.zenodo.json` (see .gitattributes). The daily health run (vpc-config
// scripts/singletenant/dataset-release.sh) gathers the facts from GitHub and
// acts; this script only writes files and decides, so it never needs gh.
//
//   node scripts/publish-dataset.mjs package
//       after `npm run build`: refresh dataset/ and .zenodo.json from dist/data
//   node scripts/publish-dataset.mjs decide < facts.json
//       facts: { zenodoEnabled, lastRelease, previous, next, now }; prints the decision as JSON
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  citationCff,
  datasetReadme,
  releaseDecision,
  zenodoJson,
} from '../src/lib/dataset-package.mjs';

const ROOT = process.cwd();
const [cmd] = process.argv.slice(2);

const writePackage = () => {
  const dist = join(ROOT, 'dist/data');
  const json = JSON.parse(readFileSync(join(dist, 'vendors.json'), 'utf8'));
  const meta = { version: json.version, count: json.vendors.length };
  const out = join(ROOT, 'dataset');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'README.md'), datasetReadme(meta));
  writeFileSync(join(out, 'CITATION.cff'), citationCff(meta));
  writeFileSync(
    join(out, 'vendors.csv'),
    readFileSync(join(dist, 'vendors.csv'), 'utf8'),
  );
  writeFileSync(
    join(out, 'vendors.json'),
    `${JSON.stringify(json, null, 2)}\n`,
  );
  writeFileSync(
    join(ROOT, '.zenodo.json'),
    `${JSON.stringify(zenodoJson(meta), null, 2)}\n`,
  );
  console.log(
    `dataset/ and .zenodo.json: version ${meta.version}, ${meta.count} vendors`,
  );
};

const decide = () => {
  const facts = JSON.parse(readFileSync(0, 'utf8'));
  console.log(
    JSON.stringify(
      releaseDecision({ ...facts, now: new Date(facts.now ?? Date.now()) }),
    ),
  );
};

if (cmd === 'package') writePackage();
else if (cmd === 'decide') decide();
else {
  console.error('usage: publish-dataset.mjs package | decide < facts.json');
  process.exitCode = 2;
}
