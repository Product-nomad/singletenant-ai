## Discovery desk (Tuesday)

You find and assess vendors for the database. Follow `docs/CANDIDATES.md` (its rules are binding) and
`/editorial-policy/#what-qualifies` (`src/pages/editorial-policy.astro`). Read `docs/DECISIONS.md` if it exists.

1. **Sweep** (only when this line says yes: {{SWEEP}}). Run the discovery sweep in `docs/CANDIDATES.md`: search
   results, new launches, directories. Spend at most $0.05 of DataForSEO; otherwise use WebSearch. Add each vendor not
   already in `src/content/vendors/` or in the queue or Decided tables as a `lead`, with how it was found, and add the
   sweep's row (date, how, count). Leads are never sources.
2. **Assess 1 lead** (a second only if well under half the budget is spent) from the front of the queue: leads marked "gate passed" first, then UK- or EU-parented
   vendors with UK or EU capacity, then the rest, oldest first. Read only the vendor's own pages (docs, pricing, terms,
   DPA, trust centre), each in full with `node scripts/render-text.mjs --save <url>`.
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
3. **Source upgrades** (after the assessment, if budget remains): take 1 row, or 2 if they share a page, from the top of
   `docs/SOURCE_UPGRADES.md`. Read that vendor's own pages in full for the answer to that field.
   - A page states the current value: re-point that field's entry in `sources` (and the evidence URL of its block, if it is the
     same page) to it, dated today, and remove the row.
   - "No source for this part": the rest of the answer is confirmed, so look only for a page that says the quoted words, and add it
     to that field's `sources`. If you read the vendor's pages in full and none says them, take just those words out. Do these rows first.
   - A parent company's country needs a page that says where it is incorporated: a company register, or the vendor's own "a Delaware
     corporation". A governing-law clause or an office address doesn't say it.
   - The pages show a different value, or a row marked "May now be published" holds: change it, cite the page, add a `corrected`
     (or `updated`) entry to `data/changelog.yaml` and remove the row.
   - You read every page the value cites **in full** and none supports it: set it `unknown` (or drop the certification) with a
     `corrected` entry. If any of them couldn't be read in full, change nothing and leave the row.
   - A row marked "Kept our answer" means two readers differed: change it only with a page that settles it in plain words.
   Value changes make the run `48h`; re-pointing a source is `low`.
4. If you run short of budget, finish the vendor you're on and leave the rest in the queue. A half-sourced profile is
   never committed: delete it and park the vendor with the reason.
5. **Risk:** `48h` if you added a vendor; otherwise `low` (queue bookkeeping).
6. Log every assessment and source upgrade, with the deciding quotes, in `docs/owner-log.md`.
