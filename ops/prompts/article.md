## Article desk (spec 3.4)

This week's topic, chosen by the wrapper from the backlog (stub guides first, then the "New pages needed" table in
`docs/keyword-map.md`): **{{TOPIC}}**

Write it into `{{TARGET}}`. {{TARGET_NOTE}}

What makes it worth publishing:
- It answers the buyer question in the topic, for a compliance or procurement reader in a regulated organisation, from
  the site's own vendor data (`src/content/vendors/`) and primary sources you read in this run. Link the vendor profiles
  (`/vendors/<slug>/`) for every vendor you mention, and the matrix (`/vendors/`) where it helps.
- 1,200 to 2,500 words. Plain, specific, dated ("read on {{TODAY}}"). Say what the data can't answer.
- No hype, no ranking of vendors, no advice dressed as fact; it is not legal advice.

The substance gate (spec 5.1) must pass, or the article is rejected and nothing is published:
- At least 5 distinct primary sources: vendor pages, regulators and legislation (gov.uk, legislation.gov.uk, ICO, FCA,
  NCSC, NHS England, eur-lex and other europa.eu sites, NIST, HHS) or standards bodies. Press, blogs, aggregators and
  comparison sites don't count; don't use them.
- Something new: a regulation mapping table in which every row links to the clause or official page it maps (columns
  like Requirement | Source | What the matrix records), or, in an `.mdx` article, an embedded `<ResidencyTable />`.
- Every sentence (and table row) with a number or a vendor name carries its own link. A sentence that continues a sourced
  point still needs a link of its own; dates, years and standard names ("ISO 27001", "Article 9") don't count as numbers.
- Never write "we tested", "in our benchmarks", "hands-on" or anything implying the site ran the products.

Run `node scripts/substance-gate.mjs {{TARGET}}` and fix every failure it lists before you finish. A second reader
(Haiku) then checks for claims without a link in their sentence; one such sentence rejects the article.

Commits (`.autopilot-commits.json`): one commit for the article (`content(articles): ...` or `content(guides): ...`)
and one for `docs/owner-log.md`. Write `low` in `.autopilot-risk`: the wrapper runs the gate and decides the route.
Put the article's URL in `.autopilot-urls.txt`.
