// npm run freshness -- [warnDays] [today]
// Lists vendor profiles nearing or past the 60-day re-verification line on
// /editorial-policy/#cadence. Exit 0: none due. Exit 1: some due (warning).
// Exit 2: some past the line. Used by the daily health run to alert.
import { freshness } from '../src/lib/freshness.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const LINE_DAYS = 60;
const warnDays = Number(process.argv[2] ?? 50);
const today =
  process.argv[3] ??
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(
    new Date(),
  );

const vendors = readVendors();

const { due, breached } = freshness(vendors, today, warnDays, LINE_DAYS);
const line = (x) => `${x.slug} (${x.last_verified}, ${x.age} days)`;
if (breached.length)
  console.log(`PAST ${LINE_DAYS} DAYS: ${breached.map(line).join(', ')}`);
if (due.length)
  console.log(
    `due within ${LINE_DAYS - warnDays} days: ${due.map(line).join(', ')}`,
  );
if (!due.length && !breached.length)
  console.log(
    `all ${vendors.length} profiles verified within ${warnDays} days`,
  );
process.exit(breached.length ? 2 : due.length ? 1 : 0);
