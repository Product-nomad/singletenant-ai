## Article desk (spec 3.4)

This week's topic, chosen by the wrapper from the backlog (stub guides first, then the "New pages needed" table in
`docs/keyword-map.md`): **{{TOPIC}}**

Write it into `{{TARGET}}`. {{TARGET_NOTE}}

What makes it worth publishing:
- It answers the buyer question in the topic, for a compliance or procurement reader in a regulated organisation, from
  the site's own vendor data (`src/content/vendors/`) and primary sources you read in this run. Link each vendor's
  profile (`/vendors/<slug>/`) once, at its first mention, and the matrix (`/vendors/`) where it helps.
- 1,200 to 2,500 words. Plain, specific, dated ("read on {{TODAY}}"). Say what the data can't answer.
- No hype, no ranking of vendors, no advice dressed as fact; it is not legal advice.

The substance gate (spec 5.1) must pass, or the article is rejected and nothing is published:
- At least 5 distinct primary sources: vendor pages, regulators and legislation (gov.uk, legislation.gov.uk, ICO, FCA,
  NCSC, NHS England, eur-lex and other europa.eu sites, NIST, HHS) or standards bodies. Press, blogs, aggregators and
  comparison sites don't count; don't use them.
- Something new: a regulation mapping table in which every row links to the clause or official page it maps (columns
  like Requirement | Source | What the matrix records), or, in an `.mdx` article, an embedded `<ResidencyTable />`.
- Every number and every vendor fact is sourced. The first sentence in a section that uses a source links it; later
  sentences in that section refer back to it in words ("The same page says ...", "It also states ...") and don't link it
  again. Table rows keep a link each.
- **Link each source once per section** (`##` heading), and **each vendor profile once per article**. Later mentions of
  a vendor you already linked need no link. The gate fails a repeat.
- Standard and legal identifiers are names, not numbers: DCB0129/0160, ISO 27001, SOC 2, Article 9, NIS2, DSPT v8,
  45 CFR 164.504, Regulation (EU) 2016/679. Don't link them just because they contain digits. Dates and years aren't
  numbers either.
- **Name bodies exactly as the source does**, or quote the source. Never paraphrase a named body vaguely ("the national
  executive", "the regulator", "the department"). If the source uses an acronym it doesn't expand, quote it and say so.
- **Dated facts.** A deadline or effective date (due by, from, until, in force, retired) carries "as of <the day you read
  it>" in its sentence, for example "must be published by 31 December 2026 (as of 19 December 2026)". List each one in
  the frontmatter so the verification desk re-checks it within 7 days of the date:
  ```yaml
  dated_facts:
    - date: "2026-12-31"        # YYYY-MM-DD, or YYYY-MM if the source gives only a month
      as_of: "{{TODAY}}"
      source: https://...       # the page that states it
      quote: "..."              # copied verbatim from that page
  ```
- **Prices.** Put the source and the day you read it beside each price. List each one in the frontmatter, in the page's own
  words, so the daily fact check can look for it again. Amounts you worked out from it go in `gives`:
  ```yaml
  prices:
    - as_of: "{{TODAY}}"
      source: https://...       # the page that states it
      quote: "..."              # copied verbatim, at least 20 characters, with the price in it
      gives: ["$10,950"]        # only if the text shows figures worked out from this price
  ```
- **Judgements.** An unsourced judgement is allowed only when it is labelled "our reading", at most 2 per article. Any
  other judgement needs a source. The gate counts them; the second reader rejects an unlabelled one.
- **Unreadable sources.** If a key source won't load or comes back empty, read it again with
  `node scripts/render-text.mjs --save <url>` before you write around the gap. Only if that also fails,
  say plainly in the article which source you couldn't read and make no claim that depends on it.
- Never write "we tested", "in our benchmarks", "hands-on" or anything implying the site ran the products.

Run `node scripts/substance-gate.mjs {{TARGET}}` and fix every failure it lists before you finish. A second reader
(Haiku) then checks for claims that neither link nor refer back to a source, vague names for bodies, and unlabelled
judgements; any one of these rejects the article.

Commits (`.autopilot-commits.json`): one commit for the article (`content(articles): ...` or `content(guides): ...`)
and one for `docs/owner-log.md`. Write `low` in `.autopilot-risk`: the wrapper runs the gate and decides the route.
Put the article's URL in `.autopilot-urls.txt`.
