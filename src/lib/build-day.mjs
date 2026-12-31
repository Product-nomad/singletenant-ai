// The day a build is for: today in London, or BUILD_DAY=YYYY-MM-DD to rehearse another day (tests/late-build.test.mjs).
const london = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(
    new Date(),
  );

/** @param {Record<string, string | undefined>} env @returns {string} */
export const buildDay = (env = process.env) => {
  const day = env.BUILD_DAY;
  if (!day) return london();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day))
    throw new Error(`BUILD_DAY must be YYYY-MM-DD, not ${day}`);
  return day;
};
