// Storage for correction reports: a private Workers KV namespace (free plan), used only by worker/reports.mjs.
//   r:<ref>    the public record, kept as key metadata, so one list call reads them all
//   raw:<ref>  the sender's words and link; KV deletes it by itself after LIMITS.rawDays days
//   h:<hash>   the same report sent again finds its first reference
//   n:<day>:<hashed sender>, salt:<day>   counters for the daily limits; gone within two days
// KV can take a minute to agree with itself, so the daily limits are close, not exact; the per-minute limit is separate.
import { LIMITS, newRef, OPEN } from '../src/lib/reports.mjs';

const DAY_S = 86_400;
const hex = (buf) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (s) =>
  hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const size = (o) => new TextEncoder().encode(JSON.stringify(o)).length;

export class Reports {
  /** @param {any} kv @param {() => number} now */
  constructor(kv, now = Date.now) {
    this.kv = kv;
    this.now = now;
  }

  async count(key) {
    const n = Number((await this.kv.get(key)) ?? 0) + 1;
    await this.kv.put(key, String(n), { expirationTtl: DAY_S });
    return n;
  }

  async salt(day) {
    const key = `salt:${day}`;
    const have = await this.kv.get(key);
    if (have) return have;
    const made = hex(crypto.getRandomValues(new Uint8Array(16)));
    await this.kv.put(key, made, { expirationTtl: 2 * DAY_S });
    return made;
  }

  async put(ref, record) {
    const r = { ...record };
    // KV allows 1,024 bytes of metadata.
    while (size(r) > 1000 && r.quote) r.quote = r.quote.slice(0, -20);
    await this.kv.put(`r:${ref}`, '', { metadata: r });
  }

  /** @returns {Promise<{ ref: string } | { error: 'limit' }>} */
  async submit(report, sender) {
    const day = new Date(this.now()).toISOString().slice(0, 10);
    // The address is only ever kept as a hash with a random salt.
    const who = await sha256(`${await this.salt(day)} ${sender}`);
    if ((await this.count(`n:${day}:${who}`)) > LIMITS.perSenderDay)
      return { error: 'limit' };
    const hash = await sha256(
      JSON.stringify([report.target, report.what, report.link]),
    );
    const before = await this.kv.get(`h:${hash}`);
    if (before) return { ref: before };
    if ((await this.list()).filter((r) => OPEN.includes(r.status)).length >= LIMITS.open)
      return { error: 'limit' };
    if ((await this.count(`n:${day}:all`)) > LIMITS.perDay)
      return { error: 'limit' };
    const ref = newRef();
    const keep = { expirationTtl: LIMITS.rawDays * DAY_S };
    const { target, ...raw } = report;
    await this.kv.put(`raw:${ref}`, JSON.stringify({ ...raw, hash }), keep);
    await this.kv.put(`h:${hash}`, ref, keep);
    const t = this.now();
    await this.put(ref, { target, received: t, updated: t, status: 'received' });
    return { ref };
  }

  /** The public records, newest first. */
  async list() {
    const { keys } = await this.kv.list({ prefix: 'r:' });
    return keys
      .map((k) => ({ ref: k.name.slice(2), ...k.metadata }))
      .sort((a, b) => b.received - a.received);
  }

  /** For the box, over the signed channel: open reports with their raw text (null once deleted). */
  async open() {
    const open = (await this.list()).filter((r) => OPEN.includes(r.status));
    return Promise.all(
      open.reverse().map(async ({ ref, target, received, status }) => {
        const raw = JSON.parse((await this.kv.get(`raw:${ref}`)) ?? '{}');
        const { what = null, link = null, vendorSide = null } = raw;
        return { ref, target, received, status, what, link, vendorSide };
      }),
    );
  }

  async forget(ref) {
    const raw = JSON.parse((await this.kv.get(`raw:${ref}`)) ?? '{}');
    if (raw.hash) await this.kv.delete(`h:${raw.hash}`);
  }

  async set({ ref, ...outcome }) {
    const { metadata } = await this.kv.getWithMetadata(`r:${ref}`);
    if (!metadata) return { error: 'unknown' };
    // A closed report stays closed: an old signed request sent again changes nothing.
    if (!OPEN.includes(metadata.status)) return { error: 'closed' };
    await this.put(ref, { ...metadata, ...outcome, updated: this.now() });
    if (!OPEN.includes(outcome.status)) await this.forget(ref);
    return { ok: true };
  }

  async remove(refs) {
    for (const ref of refs) {
      await this.forget(ref);
      await this.kv.delete(`raw:${ref}`);
      await this.kv.delete(`r:${ref}`);
    }
    return { removed: refs.length };
  }
}
