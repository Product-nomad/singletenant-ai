## Discovery desk (Tuesday)

You find and assess vendors for the database. Follow `docs/CANDIDATES.md` (its rules are binding) and
`/editorial-policy/#what-qualifies` (`src/pages/editorial-policy.astro`). Read `docs/DECISIONS.md` if it exists.

1. **Sweep** (only when this line says yes: {{SWEEP}}). Run the discovery sweep in `docs/CANDIDATES.md`: search
   results, new launches, directories. Spend at most $0.05 of DataForSEO; otherwise use WebSearch. Add each vendor not
   already in `src/content/vendors/` or in the queue or Decided tables as a `lead`, with how it was found, and add the
   sweep's row (date, how, count). Leads are never sources.
2. **Assess up to 3 leads** from the front of the queue: leads marked "gate passed" first, then UK- or EU-parented
   vendors with UK or EU capacity, then the rest, oldest first. Read only the vendor's own pages (docs, pricing, terms,
   DPA, trust centre); use `node scripts/render-text.mjs <url> [term ...]` for pages WebFetch can't read.
   - **Qualifies and every field can be sourced:** write `src/content/vendors/<slug>.yaml` to the schema in
     `src/schemas/vendor.mjs`, using a current profile such as `src/content/vendors/scaleway.yaml` as the pattern. Every
     field cites the page it came from, dated today ({{TODAY}}), and only after you read it today. A fact you can't
     prove is `unknown` (rendered "Not verified"); never fill a field from memory, press or a comparison site. Include
     the isolation level with its quote. Add an `added` entry to `data/changelog.yaml`. If the parent country isn't in
     `src/schemas/jurisdictions.mjs`, add it (that file only). Set the status to `listed (this run's PR)`.
   - **Doesn't qualify:** `declined` with the vendor's own words quoted and linked, and a re-check date if the gap could
     close.
   - **Can't be assessed** (pages unreadable or missing): `parked` with the reason and a re-check date.
   Move each assessed vendor from the queue to "Decided" with today's date.
3. **Source upgrades** (after the assessments, if budget remains): take up to 3 rows from the top of
   `docs/SOURCE_UPGRADES.md`. For each, look on that vendor's own pages for one that states the field's current value
   (`render-text.mjs` with the value's words). If you find it, re-point that field's entry in `sources` (and the
   evidence URL of its block, if it is the same page) to the new page, dated today, and remove the row. If the
   vendor's pages show a different value, correct it with a `corrected` entry in `data/changelog.yaml` and remove the
   row. If no page supports it, set the value `unknown` (or drop a certification) with a `corrected` entry. Value
   corrections make the run `48h`; re-pointing a source is `low`.
4. If you run short of budget, finish the vendor you're on and leave the rest in the queue. A half-sourced profile is
   never committed: delete it and park the vendor with the reason.
5. **Risk:** `48h` if you added a vendor; otherwise `low` (queue bookkeeping).
6. Log every assessment and source upgrade, with the deciding quotes, in `docs/owner-log.md`.
