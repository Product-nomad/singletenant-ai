// Which tool definitions each version of the MCP server published (data/mcp-versions.json, newest first; shown on
// /mcp/). tests/mcp-versions.test.mjs fails when the definitions change and the version doesn't.
import { createHash } from 'node:crypto';

// Key order isn't part of a definition, so a library that writes the same schema in another order changes nothing.
const sorted = (v) =>
  Array.isArray(v)
    ? v.map(sorted)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, sorted(v[k])]),
        )
      : v;

/** One fingerprint per tool, over everything tools/list says about it. */
export const fingerprints = (tools) =>
  Object.fromEntries(
    tools
      .map((t) => [
        t.name,
        createHash('sha256')
          .update(JSON.stringify(sorted(t)))
          .digest('hex'),
      ])
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );

/** Tools added, removed or changed between two sets of fingerprints. */
const differing = (a, b) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((name) => a[name] !== b[name])
    .sort();

const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
};

/**
 * What is wrong, as sentences; empty when every change has its own version.
 * @param {{ version: string, live: Record<string, string>, history: any[], released: any[] | null }} input
 *   version: server.json's; live: fingerprints of the current tools; history: data/mcp-versions.json here;
 *   released: the same file on main, whose entries can't be rewritten (null before main has one)
 */
export const versionProblems = ({ version, live, history, released }) => {
  const problems = [];
  const [latest] = history;
  if (latest.version !== version)
    problems.push(
      `server.json says ${version} but the newest entry in data/mcp-versions.json is ${latest.version}`,
    );
  const changed = differing(latest.tools, live);
  if (changed.length)
    problems.push(
      `tool definitions changed without a new version: ${changed.join(', ')}. Raise the version in server.json and add an entry to data/mcp-versions.json with these fingerprints: ${JSON.stringify(live)}`,
    );
  history.slice(1).forEach((older, i) => {
    if (!newer(history[i].version, older.version))
      problems.push(
        `${history[i].version} is listed above ${older.version} but isn't newer`,
      );
  });
  for (const old of released ?? []) {
    const here = history.find((h) => h.version === old.version);
    if (!here) problems.push(`${old.version} is on main and was removed`);
    else if (differing(old.tools, here.tools).length)
      problems.push(
        `${old.version} is already on main with other definitions (${differing(old.tools, here.tools).join(', ')}): use a new version`,
      );
  }
  return problems;
};
