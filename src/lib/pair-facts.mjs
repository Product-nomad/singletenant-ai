// The facts a written comparison was based on (Simon, 24 Dec 2026). Each src/content/pairs file records them, so when
// the vendor data changes the page can hide analysis that no longer matches it, and the substance gate can ask for a
// rewrite. scripts/pair-facts.mjs writes the block; nothing here judges the prose itself.

/** What a comparison leans on, from one vendor record. A report we haven't seen is still the same certificate to the prose. */
export const pairFacts = (v) => ({
  data_residency: v.sovereignty.data_residency_guarantee,
  parent_jurisdiction: v.sovereignty.parent_jurisdiction,
  isolation: v.isolation?.level ?? 'unknown',
  prices_public: String(v.pricing?.public ?? 'unknown'),
  certifications: (v.compliance ?? [])
    .map(
      (c) => `${c.cert} ${c.level === 'on_request' ? 'contractual' : c.level}`,
    )
    .sort(),
});

const show = (x) => (Array.isArray(x) ? x.join(', ') || 'none' : String(x));

/** Every recorded fact that today's vendor data contradicts, in words. Empty means the analysis still stands. */
export function staleFacts(pair, vendors) {
  const out = [];
  for (const slug of pair.pair.split('-vs-')) {
    const v = vendors.find((x) => x.slug === slug);
    const then = pair.facts?.[slug];
    if (!v) {
      out.push(`${slug} is no longer in the data`);
      continue;
    }
    if (!then) {
      out.push(`${slug} has no recorded facts`);
      continue;
    }
    for (const [k, now] of Object.entries(pairFacts(v)))
      if (show(then[k]) !== show(now))
        out.push(`${slug} ${k} was "${show(then[k])}", now "${show(now)}"`);
  }
  return out;
}
