// Profile freshness against the cadence promised on /editorial-policy/#cadence.
// A profile's age is whole days since its last_verified (the oldest field
// source date). "due" is at or past warnDays and under lineDays; "breached" is
// at or past lineDays. Both are sorted oldest first.

const DAY_MS = 86_400_000;
const dayNumber = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY_MS);

export function freshness(vendors, today, warnDays, lineDays) {
  const aged = vendors
    .map(({ slug, last_verified }) => ({
      slug,
      last_verified,
      age: dayNumber(today) - dayNumber(last_verified),
    }))
    .sort((a, b) => b.age - a.age || a.slug.localeCompare(b.slug));
  return {
    due: aged.filter((x) => x.age >= warnDays && x.age < lineDays),
    breached: aged.filter((x) => x.age >= lineDays),
  };
}
