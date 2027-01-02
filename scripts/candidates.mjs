#!/usr/bin/env node
// The queue of docs/CANDIDATES.md for the box's discovery job (vpc-config autopilot.sh).
//   node scripts/candidates.mjs next [{"busy": [names], "later": [names], "first": [names]}]  -> {"lead": {name, passed} | null, "left": n}
import { leads, loadCandidates, nextLead } from '../src/lib/candidates.mjs';

const [cmd, arg = '{}'] = process.argv.slice(2);
if (cmd !== 'next') {
  console.error('usage: candidates.mjs next [json]');
  process.exit(2);
}
const md = loadCandidates();
const skip = JSON.parse(arg);
const left = leads(md).filter((l) => !(skip.busy ?? []).includes(l.name));
console.log(JSON.stringify({ lead: nextLead(md, skip), left: left.length }));
