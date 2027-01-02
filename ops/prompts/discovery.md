## Discovery desk

You find and assess vendors for the database. Follow `docs/CANDIDATES.md` (its rules are binding) and
`/editorial-policy/#what-qualifies` (`src/pages/editorial-policy.astro`). Read `docs/DECISIONS.md` if it exists.

1. **Sweep** (only when this line says yes: {{SWEEP}}). Run the discovery sweep in `docs/CANDIDATES.md`: search
   results, new launches, directories, and any well-known host still missing. Put each new lead where the order rule places it. Spend at most $0.05 of DataForSEO; otherwise use WebSearch. Add each vendor not
   already in `src/content/vendors/` or in the queue or Decided tables as a `lead`, with how it was found, and add the
   sweep's row (date, how, count). Leads are never sources.
2. **Assess this lead: {{LEAD}}.** Only this one. Read only the vendor's own pages, each in full with
   `node scripts/render-text.mjs --save <url>`, and `docs/RULEBOOK.md` first: it says what each kind of answer means, with a real yes and
   a real no.
   - **First find the pages where it would say each thing** and add its row to `data/must-read.yaml`, in the form of the others: `terms`
     (the contract a customer signs), `agreement` (data processing), `trust` (certificates and security), `docs` (this product),
     `regions` (where it runs), `pricing`. Never guess an address: `node scripts/render-text.mjs --links <url>` lists a page's
     links to contracts, security, prices, regions and documentation. Run it on the home page, the legal page and the product's documentation, and
     search the vendor's own site for what is still missing. Use the page that holds the
     words, not an index of links. Read every one of them. An empty list means you looked and the vendor has no such page; `terms` and
     `docs` can't be empty. A page that can't be read to the end stops the profile, so if another page of the vendor's says the same and
     reads in full, list that one instead. Before you park a vendor for a page that won't open, try the same document at another address of the
     vendor's (a PDF, its documentation, its trust centre), found through those links or a search, and name what you tried. Most of the
     budget is there for this: don't stop after one or two addresses.
   - **Qualifies:** write `src/content/vendors/<slug>.yaml` to the schema in
     `src/schemas/vendor.mjs`, using a current profile such as `src/content/vendors/scaleway.yaml` as the pattern. Every
     field cites the page it came from, dated today ({{TODAY}}), and only after you read it today. A fact you can't
     prove is `unknown` (rendered "Not verified"), and a certificate you can't prove is left out; never fill a field from memory, press or
     a comparison site. Include the isolation level. `deployment_models` takes only the words
     listed in `DEPLOYMENT_LABELS` (`src/lib/labels.mjs`). Keep `tagline`, `deployment_models`, `pricing.model` and `notes` to what the cited pages say word for
     word or nearly: a reader checks every part of each sentence against those pages, and one part they don't say stops the profile.
     Short is better; `notes` may be two sentences. If the vendor says nothing about whether others share the hardware, choose the
     lower isolation level.
   - **Who a buyer signs with, and who owns that company:** add its row to `data/companies.yaml`, in the form of the others: the company in
     the terms with its country and the exact words, and its owner only if a page of the vendor's or the company register
     (search.gleif.org) names one. Otherwise `owner: null` with the two or more places you looked. `sovereignty.parent_jurisdiction` is the
     country of the owner, or of the signing company when nobody names an owner. Two readers check this row too.
   - **Searched and not found:** a certificate or agreement the vendor's pages don't mention goes in `data/no-evidence.yaml` with the pages you
     read, for `HIPAA_BAA`, `GDPR_DPA`, `SOC2_TYPE2` and `ISO27001` only. A script removes the row unless every kind of page was read in full.
   - Add an `added` entry to `data/changelog.yaml`. Set the status to `listed (this run's PR)`. Every country code you need is in
     `src/schemas/jurisdictions.mjs`; don't edit that file.
   - **Doesn't qualify:** `declined` with the vendor's own words quoted and linked, and a re-check date if the gap could
     close.
   - **Can't be assessed** (pages unreadable or missing): `parked` with the reason and a re-check date.
   Move the vendor from the queue to "Decided" with today's date. Leave every other row of the queue where it is.
   After you finish, two readers who see neither your answers nor each other's read the same pages. What they don't both confirm becomes
   "Not verified"; the script does that, so don't do it yourself.
3. **Source upgrades** (only when the lead was declined or parked, and budget remains; never in a run that adds a vendor): take 1 row, or 2 if they share a page, from the top of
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
4. A half-sourced profile is
   never committed: delete it and park the vendor with the reason.
5. **Risk:** `48h` if you added a vendor; otherwise `low` (queue bookkeeping).
6. Log every assessment and source upgrade, with the deciding quotes, in `docs/owner-log.md`.
