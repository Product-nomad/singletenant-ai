// /data/changes.json: the structured change log (data/changes.yaml).
import { loadChanges } from '../../lib/change-log.mjs';
import { changesJson } from '../../lib/changes.mjs';

export function GET() {
  return new Response(
    `${JSON.stringify(changesJson(loadChanges()), null, 2)}\n`,
    {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    },
  );
}
