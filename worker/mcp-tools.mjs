// Read-only MCP tools over the published dataset (/data/vendors.json and /data/changes.json, built from the vendor
// YAML). Pure functions: worker/mcp.mjs registers them and fetches the two files from the static assets.
//
// Rules (brief, Simon 24 Dec 2026): every fact comes with its evidence level, source URL, check date and profile URL;
// vendors whose fact is unknown for a filter are returned separately from non-matches; results are in alphabetical
// order and are never ranked, scored or recommended.
import { companyWords } from '../src/lib/companies.mjs';
import { isRechecking, recheckedCerts } from '../src/lib/late.mjs';
import { reportWords } from '../src/lib/labels.mjs';
import { buildShortlist, UNKNOWN_NOTE } from '../src/lib/shortlist.mjs';
import { covers, isRegionCode } from '../src/schemas/jurisdictions.mjs';

export const ORDER_NOTE =
  'Alphabetical by vendor name. singletenant.ai never ranks or recommends vendors; "unknown" means unconfirmed, not "no".';
export const UNGRADED =
  'not graded (only certifications and data residency carry an evidence level; see https://singletenant.ai/methodology/#evidence-levels)';
export const LEVEL_RANK = { stated: 1, on_request: 1.5, contractual: 2 };

/** What a caller sent, short enough to repeat in an error. */
export const quote = (v) => {
  const s = typeof v === 'string' ? v : (JSON.stringify(v) ?? 'nothing');
  return `"${s.length > 60 ? `${s.slice(0, 60)}...` : s}"`;
};
export const LIST_VENDORS_TIP = 'search_vendors with no filters lists every vendor with its slug.';

/** Throws on slugs that aren't in `known`, naming all of them and the valid ones. */
const requireVendors = (slugs, known) => {
  const bad = slugs.filter((s) => !known.includes(s));
  if (bad.length) throw new Error(`Unknown vendor ${bad.map(quote).join(', ')}. Valid vendor slugs: ${[...known].sort().join(', ')}`);
};

/** Newest check of a sources[] field, or null. */
const sourceFor = (v, field) => {
  const list = v.sources.filter((s) => s.field === field).sort((a, b) => b.verified.localeCompare(a.verified));
  return list[0] ? { source_url: list[0].url, checked: list[0].verified } : { source_url: null, checked: null };
};

// The dataset's fact names against the source fields late answers are recorded under.
const SOURCE_FIELD = {
  parent_jurisdiction: 'sovereignty.parent_jurisdiction',
  data_residency: 'sovereignty.data_residency_guarantee',
  'pricing.model': 'pricing',
  'pricing.public': 'pricing',
};
const isLateFact = (v, field) =>
  field === 'sovereign_for'
    ? (v.being_rechecked ?? []).some((l) => l.field.startsWith('sovereign_for.'))
    : isRechecking(v, SOURCE_FIELD[field] ?? field);

/** One fact in the shape every tool returns. A late one has no source or date: we stand behind neither until it is checked. */
const fact = (v, field, value, evidence_level, given) => {
  const late = isLateFact(v, field);
  const source = late ? { source_url: null, checked: null } : given;
  return {
  field,
  value: late && Array.isArray(value) && !value.length ? 'unknown' : value,
  ...(late && { being_rechecked: true }),
  known: !late && value !== 'unknown' && !(Array.isArray(value) && value.length === 0),
  evidence_level,
  source_url: source.source_url,
  checked: source.checked,
  profile_url: v.profile_url,
  };
};

/** Every fact of a vendor record, each with its evidence. */
export const vendorFacts = (v) => [
  fact(v, 'category', v.category, UNGRADED, sourceFor(v, 'category')),
  fact(v, 'isolation', v.isolation.level, UNGRADED, { source_url: v.isolation.evidence_url ?? null, checked: v.isolation.verified ?? null }),
  fact(v, 'deployment_models', v.deployment_models, UNGRADED, sourceFor(v, 'deployment_models')),
  fact(v, 'regions', v.regions, UNGRADED, sourceFor(v, 'regions')),
  {
    ...fact(v, 'parent_jurisdiction', v.parent_jurisdiction, UNGRADED, sourceFor(v, 'sovereignty.parent_jurisdiction')),
    // Two separate facts, as the profile shows them: who you sign with, and who owns that company.
    ...(v.company && !isLateFact(v, 'parent_jurisdiction') && { scope_note: companyWords(v.company) }),
  },
  fact(v, 'data_residency', v.data_residency.level, v.data_residency.level === 'unknown' ? 'unknown' : v.data_residency.level, {
    source_url: v.data_residency.evidence_url ?? null,
    checked: v.data_residency.verified ?? null,
  }),
  fact(v, 'sovereign_for', v.sovereign_for, UNGRADED, sourceFor(v, v.sovereign_for[0] ? `sovereign_for.${v.sovereign_for[0]}` : 'sovereign_for')),
  ...v.compliance.map((c) =>
    ({
      ...fact(v, `compliance.${c.cert}`, true, c.level, { source_url: c.evidence_url, checked: c.verified }),
      scope: c.scope,
      ...((c.scope_note || c.report) && { scope_note: [c.scope_note, reportWords(c)].filter(Boolean).join(' ') }),
      ...(c.condition && { condition: c.condition }),
    }),
  ),
  // Only the vendor's blog names it: still unknown, with what the blog says.
  ...(v.on_blog_only ?? []).map((b) => ({ ...fact(v, `compliance.${b.cert}`, 'unknown', 'unknown', { source_url: null, checked: null }), scope_note: `${b.note} ${b.url}` })),
  ...recheckedCerts(v).map((c) => fact(v, `compliance.${c}`, 'unknown', 'unknown', { source_url: null, checked: null })),
  fact(v, 'pricing.model', v.pricing.model, UNGRADED, { source_url: v.pricing.evidence_url ?? null, checked: v.pricing.verified ?? null }),
  fact(v, 'pricing.public', v.pricing.public, UNGRADED, { source_url: v.pricing.evidence_url ?? null, checked: v.pricing.verified ?? null }),
];

const head = (v) => ({ slug: v.slug, name: v.name, profile_url: v.profile_url, last_verified: v.last_verified });
const byName = (a, b) => a.name.localeCompare(b.name);

/**
 * Test one filter against one vendor: 'match', 'no' (a known fact that differs) or 'unknown' (the fact is not
 * confirmed). Returns the verdict and the fact it was decided on.
 */
export const testFilter = (v, name, want, filters) => {
  const f = (field) => vendorFacts(v).find((x) => x.field === field);
  switch (name) {
    case 'category':
      if (v.category === 'unknown') return { verdict: 'unknown', fact: f('category') };
      return { verdict: v.category === want ? 'match' : 'no', fact: f('category') };
    case 'isolation':
      if (v.isolation.level === 'unknown') return { verdict: 'unknown', fact: f('isolation') };
      return { verdict: v.isolation.level === want ? 'match' : 'no', fact: f('isolation') };
    case 'region': {
      const facts = f('regions');
      if (v.regions.some((r) => r === want || covers(want, r))) return { verdict: 'match', fact: facts };
      // No regions recorded, or only "worldwide" without a per-country breakdown: not confirmed either way.
      if (v.regions.length === 0 || v.regions.includes('GLOBAL')) return { verdict: 'unknown', fact: facts };
      return { verdict: 'no', fact: facts };
    }
    case 'parent_jurisdiction': {
      const pj = f('parent_jurisdiction');
      if (v.parent_jurisdiction === 'unknown') return { verdict: 'unknown', fact: pj };
      return { verdict: v.parent_jurisdiction === want || covers(want, v.parent_jurisdiction) ? 'match' : 'no', fact: pj };
    }
    case 'certification': {
      const c = f(`compliance.${want}`);
      // A certification that isn't listed was not verified; the site never records "does not hold".
      if (!c) return { verdict: 'unknown', fact: { field: `compliance.${want}`, value: 'unknown', known: false, evidence_level: 'unknown', source_url: null, checked: null, profile_url: v.profile_url } };
      if (c.being_rechecked) return { verdict: 'unknown', fact: c };
      // Held, but the source doesn't make clear it covers this product: unconfirmed for this filter.
      if (c.scope === 'unclear') return { verdict: 'unknown', fact: c };
      const min = filters.evidence_level;
      return { verdict: !min || LEVEL_RANK[c.evidence_level] >= LEVEL_RANK[min] ? 'match' : 'no', fact: c };
    }
    case 'evidence_level': {
      if (filters.certification) return { verdict: 'match', fact: null }; // applied to the certification above
      const r = f('data_residency');
      if (v.data_residency.level === 'unknown') return { verdict: 'unknown', fact: r };
      return { verdict: LEVEL_RANK[v.data_residency.level] >= LEVEL_RANK[want] ? 'match' : 'no', fact: r };
    }
    default:
      throw new Error(`unknown filter ${name}`);
  }
};

export const FILTERS = ['category', 'isolation', 'region', 'parent_jurisdiction', 'certification', 'evidence_level'];

export const SCOPE_NOTE =
  'With a certification filter, matches are vendors whose source names the product profiled; service_or_company_matches ' +
  'are vendors whose source names only the parent service or the whole company; an unclear scope is listed under unknown. ' +
  'See https://singletenant.ai/methodology/#cert-scope';

/**
 * search_vendors: vendors meeting every filter (matches; with a certification filter, only where the source names the
 * product), vendors meeting them on a service- or company-wide certification (service_or_company_matches), vendors
 * that meet the known filters but have an unconfirmed fact for at least one (unknown, with the filters it is unknown
 * for; an unclear certification scope counts as unconfirmed), and a count of non-matches.
 * @param {{ vendors: any[] }} dataset
 * @param {Record<string, string | undefined>} filters
 */
export const searchVendors = (dataset, filters) => {
  if (filters.region && !isRegionCode(filters.region)) throw new Error(`region ${filters.region} is not a region code the dataset uses`);
  const active = FILTERS.filter((k) => filters[k] !== undefined);
  const matches = [];
  const broader = [];
  const unknown = [];
  let nonMatches = 0;
  for (const v of [...dataset.vendors].sort(byName)) {
    const results = active.map((k) => ({ filter: k, ...testFilter(v, k, filters[k], filters) }));
    if (results.some((r) => r.verdict === 'no')) {
      nonMatches += 1;
      continue;
    }
    const entry = { ...head(v), facts: results.filter((r) => r.fact).map((r) => ({ filter: r.filter, ...r.fact })) };
    const unsure = results.filter((r) => r.verdict === 'unknown').map((r) => r.filter);
    const cert = results.find((r) => r.filter === 'certification')?.fact;
    if (unsure.length) unknown.push({ ...entry, unknown_for: unsure });
    else if (cert && cert.scope !== 'product') broader.push(entry);
    else matches.push(entry);
  }
  return {
    filters: Object.fromEntries(active.map((k) => [k, filters[k]])),
    order: ORDER_NOTE,
    ...(filters.certification && { scope_note: SCOPE_NOTE }),
    matches,
    service_or_company_matches: broader,
    unknown,
    non_matches: nonMatches,
    total_vendors: dataset.vendors.length,
  };
};

/** get_vendor: one record, every fact with its evidence. */
export const getVendor = (dataset, slug) => {
  requireVendors([slug], dataset.vendors.map((x) => x.slug));
  const v = dataset.vendors.find((x) => x.slug === slug);
  return {
    ...head(v),
    vendor_url: v.vendor_url,
    markdown_url: v.profile_url.replace(/\/$/, '.md'),
    note: v.notes ?? null,
    facts: vendorFacts(v),
    unknown_facts: vendorFacts(v).filter((x) => !x.known).map((x) => x.field),
    sources: v.sources,
  };
};

/** compare_vendors: 2 to 4 records side by side, the same facts for each, no ranking or verdict. */
export const compareVendors = (dataset, slugs) => {
  const unique = [...new Set(slugs)];
  if (unique.length < 2 || unique.length > 4) throw new Error('compare_vendors takes 2 to 4 different vendor slugs');
  requireVendors(unique, dataset.vendors.map((v) => v.slug));
  const records = unique.map((s) => getVendor(dataset, s));
  const fields = [...new Set(records.flatMap((r) => r.facts.map((f) => f.field)))];
  return {
    order: 'In the order requested. No ranking, score or recommendation.',
    vendors: records.map(({ slug, name, profile_url, last_verified }) => ({ slug, name, profile_url, last_verified })),
    facts: fields.map((field) => ({
      field,
      by_vendor: Object.fromEntries(
        records.map((r) => [
          r.slug,
          r.facts.find((f) => f.field === field) ?? {
            field,
            value: 'unknown',
            known: false,
            evidence_level: 'unknown',
            source_url: null,
            checked: null,
            profile_url: r.profile_url,
          },
        ]),
      ),
    })),
  };
};

/**
 * get_changes: structured change-log rows on or after a date, newest first, optionally for one vendor: a current one
 * (`dataset`) or one that is only left in the log.
 */
export const getChanges = (changes, { since, vendor, limit = 100 }, dataset = { vendors: [] }) => {
  if (vendor) {
    const logged = changes.changes.map((c) => c.vendor).filter(Boolean);
    requireVendors([vendor], [...new Set([...dataset.vendors.map((v) => v.slug), ...logged])]);
  }
  const rows = changes.changes.filter((c) => c.date >= since && (!vendor || c.vendor === vendor));
  return {
    since,
    vendor: vendor ?? null,
    count: rows.length,
    returned: Math.min(rows.length, limit),
    changes: rows.slice(0, limit).map((c) => ({ ...c, profile_url: c.vendor ? `https://singletenant.ai/vendors/${c.vendor}/` : null })),
    feed: 'https://singletenant.ai/data/changes.json',
  };
};

/**
 * build_shortlist: the /shortlist/ page's result for one set of requirements. Vendors in three groups by what the
 * evidence covers, alphabetical in each. A vendor whose documented facts conflict is returned with the reasons only.
 */
export const shortlist = (dataset, requirements, today) => {
  const s = buildShortlist(dataset, requirements, today);
  const group = (id) => s.vendors.filter((v) => v.group === id).map(({ group: _, ...v }) => v);
  return {
    created: s.created,
    data_version: s.data_version,
    requirements: s.requirements,
    order: s.order,
    unknown_note: UNKNOWN_NOTE,
    evidence_for_every_requirement: group('met'),
    something_unconfirmed: group('unconfirmed'),
    documented_fact_does_not_match: s.vendors
      .filter((v) => v.group === 'not_met')
      .map((v) => ({
        slug: v.slug,
        name: v.name,
        profile_url: v.profile_url,
        last_verified: v.last_verified,
        reasons: v.findings.filter((f) => f.status === 'not_met').map((f) => `${f.requirement}: ${f.finding}`),
      })),
    total_vendors: s.vendors.length,
    page: 'https://singletenant.ai/shortlist/',
  };
};
