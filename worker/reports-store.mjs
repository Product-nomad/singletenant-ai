// Storage for correction reports: one private SQLite database inside a Durable Object, written only by worker/reports.mjs.
// Raw text and the sender's link are deleted after LIMITS.rawDays days; the public outcome stays.
import { LIMITS, OPEN, REF, refOf } from '../src/lib/reports.mjs';

const DAY = 86_400_000;
const hex = (buf) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (s) =>
  hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const num = (ref) => (REF.test(ref) ? Number(ref.slice(2)) : -1);

export class Reports {
  /** @param {{ exec: (q: string, ...a: any[]) => Iterable<any> }} sql @param {() => number} now */
  constructor(sql, now = Date.now) {
    this.now = now;
    this.q = (q, ...a) => [...sql.exec(q, ...a)];
    this.q(`CREATE TABLE IF NOT EXISTS reports (n INTEGER PRIMARY KEY, target TEXT NOT NULL, what TEXT, link TEXT,
      vendor_side TEXT, hash TEXT, received INTEGER NOT NULL, updated INTEGER NOT NULL, status TEXT NOT NULL,
      code TEXT NOT NULL DEFAULT '', field TEXT NOT NULL DEFAULT '', quote TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT '')`);
    this.q('CREATE TABLE IF NOT EXISTS counts (day TEXT, k TEXT, n INTEGER, PRIMARY KEY (day, k))');
    this.q('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)');
  }

  meta(k, make) {
    const [row] = this.q('SELECT v FROM meta WHERE k = ?', k);
    if (row) return row.v;
    const v = make();
    this.q('INSERT INTO meta (k, v) VALUES (?, ?)', k, v);
    return v;
  }

  count(day, k) {
    this.q('INSERT INTO counts (day, k, n) VALUES (?, ?, 1) ON CONFLICT (day, k) DO UPDATE SET n = n + 1', day, k);
    return this.q('SELECT n FROM counts WHERE day = ? AND k = ?', day, k)[0].n;
  }

  /** @returns {Promise<{ ref: string } | { error: 'limit' }>} */
  async submit(report, sender) {
    this.purge();
    const day = new Date(this.now()).toISOString().slice(0, 10);
    // The address is only ever kept as a hash with a random salt, and both go when the day is over.
    const salt = this.meta(`salt-${day}`, () => hex(crypto.getRandomValues(new Uint8Array(16))));
    const who = await sha256(`${salt} ${sender}`);
    const hash = await sha256(JSON.stringify([report.target, report.what, report.link]));
    if (this.count(day, who) > LIMITS.perSenderDay) return { error: 'limit' };
    const open = this.q(`SELECT n FROM reports WHERE hash = ? AND status IN ('${OPEN.join("','")}')`, hash);
    if (open.length) return { ref: refOf(open[0].n) };
    if (this.q(`SELECT count(*) AS n FROM reports WHERE status IN ('${OPEN.join("','")}')`)[0].n >= LIMITS.open)
      return { error: 'limit' };
    if (this.count(day, 'all') > LIMITS.perDay) return { error: 'limit' };
    const n = Number(this.meta('next', () => '1'));
    this.q("UPDATE meta SET v = ? WHERE k = 'next'", String(n + 1));
    const t = this.now();
    this.q(
      "INSERT INTO reports (n, target, what, link, vendor_side, hash, received, updated, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'received')",
      n, report.target, report.what, report.link, report.vendorSide, hash, t, t,
    );
    return { ref: refOf(n) };
  }

  /** The public columns only. */
  list() {
    this.purge();
    return this.q('SELECT n, target, received, updated, status, code, field, quote, source FROM reports ORDER BY n DESC LIMIT 200');
  }

  /** For the box, over the signed channel: open reports, with their raw text. */
  open() {
    this.purge();
    return this.q(`SELECT n, target, what, link, vendor_side, received, status FROM reports WHERE status IN ('${OPEN.join("','")}') ORDER BY n`)
      .map(({ n, ...r }) => ({ ref: refOf(n), ...r }));
  }

  set(o) {
    const [row] = this.q('SELECT status FROM reports WHERE n = ?', num(o.ref));
    if (!row) return { error: 'unknown' };
    // A closed report stays closed: an old signed request sent again changes nothing.
    if (!OPEN.includes(row.status)) return { error: 'closed' };
    this.q(
      'UPDATE reports SET status = ?, code = ?, field = ?, quote = ?, source = ?, updated = ? WHERE n = ?',
      o.status, o.code, o.field, o.quote, o.source, this.now(), num(o.ref),
    );
    return { ok: true };
  }

  remove(refs) {
    for (const r of refs) this.q('DELETE FROM reports WHERE n = ?', num(r));
    const left = this.q('SELECT count(*) AS n FROM reports')[0].n;
    if (!left) for (const t of ['meta', 'counts']) this.q(`DELETE FROM ${t}`);
    return { left };
  }

  purge() {
    const today = new Date(this.now()).toISOString().slice(0, 10);
    this.q('UPDATE reports SET what = NULL, link = NULL, vendor_side = NULL, hash = NULL WHERE received < ? AND what IS NOT NULL',
      this.now() - LIMITS.rawDays * DAY);
    this.q('DELETE FROM counts WHERE day < ?', today);
    this.q("DELETE FROM meta WHERE k LIKE 'salt-%' AND k < ?", `salt-${today}`);
  }
}

/** The Durable Object around it. Its alarm runs the deletions daily even if nobody visits. */
export class ReportsObject {
  constructor(state) {
    this.state = state;
    this.reports = new Reports(state.storage.sql);
  }

  async fetch(request) {
    if ((await this.state.storage.getAlarm()) === null) await this.state.storage.setAlarm(Date.now() + DAY);
    const { op, args } = await request.json();
    if (!['submit', 'list', 'open', 'set', 'remove'].includes(op)) return new Response(null, { status: 400 });
    return Response.json(await this.reports[op](...args));
  }

  async alarm() {
    this.reports.purge();
    await this.state.storage.setAlarm(Date.now() + DAY);
  }
}
