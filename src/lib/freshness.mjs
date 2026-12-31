// What the daily health run says about late answers (scripts/freshness.mjs). Pure.
import { formatVerified } from './dates.mjs';
import { sourceFieldLabel } from './labels.mjs';
import { ageOn, LATE_DAYS, lateOn, lateState, WARN_DAYS } from './late.mjs';

const label = (a) =>
  a.field === 'price list' ? 'price list' : sourceFieldLabel(a.field);
const line = (a) => ({
  id: `${a.vendor}/${a.field}`,
  answer: `${a.name}: ${label(a)}`,
  last_checked: a.last_checked,
  late_on: lateOn(a.last_checked),
});

/** @param {{ vendors: any[], pricing?: any[], today: string }} data as the files have them */
export function freshness(data) {
  const s = lateState(data);
  // For the Friday digest: a week more than the warning, so every answer is named at least two weeks ahead.
  const ahead = s.answers.filter(
    (a) =>
      ageOn(a.last_checked, data.today) >= LATE_DAYS - WARN_DAYS - 7 &&
      ageOn(a.last_checked, data.today) < LATE_DAYS,
  );
  const first = s.soon[0] && lateOn(s.soon[0].last_checked);
  return {
    state: s.broken
      ? 'blocked'
      : s.late.length
        ? 'late'
        : s.soon.length
          ? 'soon'
          : 'ok',
    total: s.total,
    limit: s.limit,
    late: s.late.map(line),
    soon: s.soon.map(line),
    three_weeks: ahead.map(line),
    first_late_on: first ?? null,
    first_late_words: first ? formatVerified(first) : null,
  };
}
