# Changelog

User-visible and governance changes, newest first. Site data changes (vendor facts, verification dates) live in the public `/changelog/` page from v2; this file tracks the project itself.

## New vendors faster, at the same standard (branch `feat/catch-up`)

- 2027-01-02: The methodology page describes the readers as they are now: two separate readings by the same model, neither shown our answer, and what that can't catch.
- 2027-01-02: A new vendor no longer needs anyone to add it to the dedicated-or-shared page or to two tests by hand; that page says we haven't read its pages for the table yet. Found by building the whole site with a rehearsed vendor in it.
- 2027-01-02: The page reader no longer marks a page "not read in full" because of the cookie settings box of CookieYes, which several waiting vendors use.
- 2027-01-02: The page reader can list a page's links to contracts, security, prices and regions (`render-text.mjs --links`), so the desk finds a vendor's pages instead of guessing them. Two private rehearsals had given up too early. Oracle and IBM go last of the first twelve, because their own pages don't all open for us.
- 2027-01-02: Vendors waiting to be assessed are taken in the order buyers are most likely to compare them, two a day until the list is clear. Seven well-known hosts we had missed are on it.
- 2027-01-02: A new vendor is published only when the pages where it would say each thing were found and read to the end, and two separate blind readings gave the same answers. Anything else shows "Not verified".

## A report we have not seen says so (branch `feat/report-on-request`)

- 2027-01-02: Every certificate now shows one of three things: "Contractual" when we opened the report or certificate, or a public register lists it; "Report on request, not seen by us" with how to get it; or "Stated by the vendor" when it only claims it. The report type and date appear only where the vendor states them. The methodology, comparison pages, shortlist, dataset and MCP server say the same.

## Who you sign with, and who owns them (branch `feat/company-and-owner`)

- 2027-01-02: Every profile, comparison, text version and the MCP server now give two separate facts: the company you sign with and its country, and who owns it. "No parent named" comes with the places we looked.
- 2027-01-02: Corrected: Exoscale's owner at the top is América Móvil of Mexico, through Telekom Austria. We had said Austria.
- 2027-01-02: The check of what AI tools read now works both ways: a caveat on a page that its text version leaves out stops the publish. It found several, such as the note on agreements only a blog names; the text versions, the dataset and the MCP server now carry them.

## AI tools read what visitors see (branch `fix/same-for-machines`)

- 2027-01-02: The "daily update is overdue" notice was in every page's HTML, hidden by styling, so an AI tool or search engine could read it as true. It is now added only when the update really is late. The compare page's error message had the same fault.
- 2027-01-02: Before every publish, each page is read twice, as an AI tool reads it and as a visitor sees it. Any difference that could mislead stops the publish (`npm run same-text`).

## What a vendor says only on its blog (branch `feat/vendor-blog`)

- 2027-01-02: A profile now shows an agreement that the vendor names only on its own blog, with the post's date, what the agreement leaves out, and the advice to get it in writing. It is never counted as an answer. First: Modal's HIPAA agreement.

## Two blind readings by the better reader (branch `feat/blind-pair`)

- 2027-01-02: The daily fact check has the same questions read twice, separately, by the more careful of our two readers (Sonnet), and neither reading is told what we publish. On 35 settled cases both readings are right on 31.8, where the old pair was right on 25.6, and the two share no more mistakes than before (2.2).
- 2027-01-02: A factual correction to what the readers are told needs nothing worse beyond chance; every other change to them still has to be better.

## Readers that are tested before they change (branch `feat/reader-score`)

- 2027-01-02: The two readers are scored on real past cases, each kind of mistake counted apart. A new prompt, question or rulebook is a new version, and goes live only if it makes fewer mistakes of one kind, beyond chance, and no more of any other, on shown and hidden cases. CI fails when the live readers have no score.
- 2027-01-02: "Not stated" needs every page where the vendor would say it, found and read to the end. Otherwise the answer shows "Not verified".
- 2027-01-02: An answer that two tries a week apart can't settle shows "Not verified", with the question to ask the vendor, instead of waiting for someone to settle it.
- 2027-01-02: A correction report our readings can't settle ends with that reason in public. Before, it stayed open.

## Every tagline and category matches its sources (branch `fix/group-and-taglines`)

- 2027-01-02: The group `hyperscaler-dedicated` is shown as "Hyperscaler provisioned throughput" and `managed-selfhost` as "Managed model hosting". New group `self-hosted-software`. Codes and addresses are unchanged. One set of meanings (`CATEGORY_MEANINGS`) is used by both readers, the data page and the MCP server.
- 2027-01-02: NVIDIA NIM and OVHcloud change group; five taglines are corrected. A test stops reserved throughput being called dedicated, private or isolated.
- 2027-01-02: `dedicated-gpu` is shown as "Dedicated hardware": GPUs or other AI chips that no other customer shares. Infercom, on SambaNova chips, stays in it, and its page title no longer says GPU.
- 2027-01-02: New lowest isolation level, `provisioned-throughput`, for Amazon Bedrock: its pages say you buy throughput, not that capacity is reserved. The profile, six comparisons, two guides and the data files agree, and a test keeps them so.
- 2027-01-02: MCP server 1.6.0: the category filter accepts `self-hosted-software` and explains each code; the isolation filter accepts `provisioned-throughput`.

## The page reader waits for slow panels (branch `fix/reader-waits-for-panels`)

- 2027-01-02: The reader clicked on after a fixed 120 ms. On a slow page it missed panels that answered later, and when a button led to another page it could blame and skip the wrong one, without saying so. It now waits until each panel has opened and its text has stopped coming, and knows which click left the page.
- 2027-01-02: A panel that won't open, and whose text isn't in the page, marks the page "not read in full", so no job can record "not stated" from it. The first line names the panels.

## The fact check says why an answer isn't confirmed (branch `fix/say-why-not-confirmed`)

- 2027-01-02: The daily report keeps two lists apart: `split`, where the two readers found different answers, and `unbacked`, where a source doesn't state our answer or some of our words.

## NHS guide: a deadline that has passed (branch `content/nhs-date`)

- 2027-01-01: The NHS guide said some bodies "must" publish an interim security assessment by 31 December 2026. It now says they had to, and to ask for the result. The toolkit's page still states the date.

## Dates may move back; answers both readers must see again come first (branch `fix/date-back-and-first`)

- 2027-01-01: `source-check` accepts a check date that only moves back when nothing else in the answer changes. NVIDIA NIM's isolation level is dated 12 December again: one reader's yes had moved it.
- 2027-01-01: The daily check takes a list of answers to read before any other, whatever their date.

## No date on one reader's word (branch `fix/both-readers-dates`)

- 2027-01-01: A source gets a new date only when both readers quote it, in every job: the daily fact check, its half-confirmed answers, price sheets, and dates that other jobs write. `tests/both-readers.test.mjs` runs the real scripts on a copy of the site's data and compares every date.
- 2027-01-01: Four more answers dated on one reader's yes this morning have their earlier dates back (AWS Bedrock data residency, Google Provisioned Throughput's summary line, and NVIDIA NIM's summary line and deployment models). Its isolation level still has today's date: `source-check` refuses an earlier one.

## Both readers, every time (branch `fix/nim-note`)

- 2027-01-01: Fixed: the daily fact check still dated an answer when only its second reader confirmed it. Now both must. NVIDIA NIM's note was dated on one reader's yes this morning; its earlier date is back. The note itself was checked against its sources and is right.

## A full fact-check cycle in about three weeks (branch `feat/three-weeks`)

- 2027-01-01: The daily fact check reads up to 20 pages and 400,000 characters a day (was 10 and 300,000). Both readers still read every page whole, and the evidence rules are the same.

## Two readers for every answer (branch `feat/sonnet-second`)

- 2027-01-01: The daily fact check dates an answer only when two readers give it: the first reader, and Sonnet, which sees neither our answer nor the first one's. Until now the second reader saw only changes and open answers, and was often the smaller model. If Sonnet can't read, the answer keeps its old date and is read again in a week.
- 2027-01-01: New monthly limits for the automatic runs, a separate limit for real money, and a pause when the owner's weekly Claude limit is 80% used (`OWNERSHIP.md`).

## Azure break-even with cached input (branch `content/cached-breakeven`)

- 2027-01-01: The Azure PTU, provisioned vs pay-per-token and cost guides said reserved units hardly ever save money. That holds only with little caching. They now show the break-even at 0%, 50%, 80%, 90% and 95% cached input, with the assumptions, and say that GPT-6 and later differ.
- 2027-01-01: Those figures are worked out from the prices recorded in the guides (`src/lib/ptu.mjs`, `npm run build` stops if they don't match). After a price changes: `node scripts/ptu-figures.mjs --write`.
- 2027-01-01: Written comparisons list their prices too (26 of them), show the day they were read, and are held to the same check.

## Every article and guide passes the quality check (branch `content/pass-the-gate`)

- 2027-01-01: The Azure, Bedrock, UK public sector, UK buyer and sovereignty pages were read again against the vendors' and regulators' own pages and corrected, along with the two cost guides and six Bedrock comparisons. Prices show their source and the day they were read.
- 2027-01-01: Articles and guides list every price in `prices` (source, date, the page's own words). The quality check fails a price that isn't listed (`priceFailures` in `src/lib/substance-gate.mjs`), and the daily fact check looks for each one again every 28 days, free.
- 2027-01-01: "Why this site says Not verified so often" is retired; its address leads to the methodology page (`data/redirects.yaml`).

## Google's Gemini platform (branch `data/gemini-platform`)

- 2027-01-01: Google's platform is named the Gemini platform on every page that names it. A renamed product can carry the name it had in between (`renamed.between` in the vendor record and the open dataset), shown on the profile and findable in the matrix search and in structured data.

## The 60-day limit applies to one answer (branch `feat/late-answers`)

- 2026-12-31: An answer last checked 60 days ago or more reads "Being re-checked" and is left out of every count, headline, filter, comparison, shortlist, download and AI-tool reply until it is checked. One shared step does it (`src/lib/late.mjs`); pages get vendors only through `src/lib/vendors.ts`. If a date passes between builds, `src/scripts/late.ts` hides the answer on the day, and says so on every page when the daily build is overdue.
- 2026-12-31: One late answer no longer stops a build. The build fails only when more than a third of all answers are late, unless the change brings the number down (`src/lib/data-gates.mjs`).
- 2026-12-31: The daily check also compares up to 20 settled pages a day, free. An unchanged page is dated, for 60 days after its last paid reading, so no answer is shown on a full reading older than 120 days.
- 2026-12-31: Dataset: `being_rechecked` on each vendor (JSON and CSV). MCP server 1.5.0: `being_rechecked` on a fact. `BUILD_DAY=YYYY-MM-DD` builds the site as on another day.

## Tools first (branch `feat/tools-first`)

- 2026-12-30: The shortlist, claim checker and dedicated-or-shared pages lead the homepage and `/llms.txt`, and vendor profiles, comparisons and guides link to them (`src/lib/tools.mjs`, `src/components/ToolLinks.astro`).
- 2026-12-30: Those three pages have structured data. The organisation links to the GitHub repo and the MCP registry listing (`SAME_AS` in `src/lib/schema.mjs`).
- 2026-12-30: 45 comparison pages with no views in Google in 90 days are kept out of search; 78 stay in. Which pages are in is now a fixed list (`src/lib/compare-search.mjs`), so a corrected fact no longer moves pages in or out. All 171 stay on the site.

## Read like a careful buyer (branch `fix/careful-buyer`)

- 2026-12-30: Every answer (343: 13 facts for 19 vendors, plus the 96 pilot answers) was read a second time by readers who couldn't see ours. They agreed on about 270. The rest were settled from the source and read again by readers who could not see our answers.
- 2026-12-30: Choosing where a workload runs is not a promise about data. A home page is a sales page. An agreement is Contractual only if its text is public or public terms bind the vendor. `isMarketingPage` and the vendor schema enforce the first two where they can; the methodology text is in its own 48-hour PR.
- 2026-12-30: Each profile and `/open-questions/` give the exact words to send a vendor for every gap, and list the pages we couldn't read (`data/unread-pages.yaml`).
- 2026-12-30: The page reader waits for the text instead of the "loaded" signal (Databricks never sends it, Azure takes 20 seconds) and leaves alone a menu that leads to another page.
- 2026-12-30: MCP server 1.4.2: two tools accept five more countries.

## Pages are read in full (branch `fix/read-everything`)

- 2026-12-30: The page reader opens accordions, tabs, "show more" and other click-to-open text, reads frames and web components, and follows redirects (`scripts/open-page.mjs`, `scripts/chromium.mjs`). It had missed Together AI's "hardware no one else shares", in a closed panel. A test page with hidden text must be read in full (`tests/open-page.test.mjs`). A page that hangs when something on it is clicked is read without clicks and marked "not read in full".
- 2026-12-30: The sources behind every unanswered question were read again: eight pilot answers and seven vendor facts corrected, logged in `/changelog/` as our corrections.
- 2026-12-30: Hidden cookie settings are skipped: US visitors get extra text there, which raised two false flags in the first re-check on GitHub. A flag now prints the new sentence in the run log.
- 2026-12-30: The `/dedicated-or-shared/` headline is about the network, storage and control plane, and counts itself.

## Pilot, fourth round: flags settle themselves, eleven vendors, one overview (branch `pilot/close-the-loop`)

- 2026-12-30: `/dedicated-or-shared/` lists every vendor in the pilot, A to Z, by the eight parts, with a markdown twin. No scores. The headline and its counts are worked out at each build, and the headline goes if the data stops supporting it.
- 2026-12-30: Exoscale, Infercom, Modal, Nebius, Scaleway and Together AI added. The eight vendors we cover that sell another kind of product are named on the page with the reason.
- 2026-12-30: `scripts/shared-parts-desk.mjs` settles a flagged answer without a person: by script when the page says the same again or no longer mentions the part, otherwise by two separate readings that must agree, with every quote checked against the page. The re-check can now read PDF contracts.
- 2026-12-30: The re-check skips code embedded in a page. Nebius's contract page raised a false flag because its docs builder's data changed, not its words (branch `pilot/skip-page-code`).

## Pilot, third round: five vendors and a monthly re-check (branch `pilot/five-vendors`)

- 2026-12-30: Fireworks AI, Hugging Face Inference Endpoints and Baseten added. CoreWeave's main answer is now Dedicated Inference; its Kubernetes findings are a second view. Nscale's section says it is a beta for private cloud customers, and its host server is "Not stated" because nothing covers virtual machines.
- 2026-12-30: Pages list what is answered and what is open instead of a score. Staff access shows the limit the vendor states.
- 2026-12-30: `scripts/shared-parts-check.mjs` re-reads every source monthly. A changed or missing source shows "Being re-checked" on that answer; after 60 days without a good reading the answer comes off.

## Pilot, second round: default answers, and Nscale (branch `pilot/nscale-shared`)

- 2026-12-30: The section now says what a buyer gets by default and what changes on request, and names what keeps customers apart where something is shared. Only evidence about the dedicated product counts, so CoreWeave is 5 of 8 (its caching evidence is for Serverless Inference). Nscale Dedicated Inference added: 2 of 8.
- 2026-12-30: Each gap is a question on `/open-questions/`, in its own section, dated from the day we first looked.

## MCP server 1.4.1: icon (branch `mcp/icon`)

- 2026-12-30: `server.json` and the Server Card list the site's icon: `favicon.svg`, and `icon-256.png`, a PNG copy of it, because MCP clients only have to support PNG and JPEG. If `favicon.svg` changes, make the PNG again. No tool changed.

## Pilot: what is dedicated and what is shared, CoreWeave only (branch `pilot/coreweave-shared`)

- 2026-12-30: `/vendors/coreweave/` says, for eight parts of the service, whether each is dedicated, shared, the customer's choice or has no public evidence, with the page's own words, link and check date. Data in `data/shared-parts/coreweave.yaml`; also in the markdown twin. Not in the dataset, the MCP tools or any other profile. The section leaves the page if its sources aren't re-read within 60 days.

## MCP server 1.4.0: every tool change has a version (branch `mcp/version-lock`)

- 2026-12-30: Version 1.4.0. `get_changes` gained the optional output field `cause` on 28 December (#122) while the server still said 1.3.0; SealKeeper reported it. No other tool definition has changed without a version.
- 2026-12-30: `data/mcp-versions.json` holds a fingerprint of every tool for each version. `tests/mcp-versions.test.mjs` fails if a definition changes without a new version, or if a version already on `main` is rewritten. `/mcp/` lists the versions and what changed.

## Source rules and a claim checker that skips nothing (branch `fix/evidence-strength`)

- 2026-12-28: A page that says its content is AI-generated can't be a source, and a blog, article, press or sales page can't be the evidence for a certificate or contract (`src/lib/source-kind.mjs`; vendor, pair, guide, brief and pricing schemas; `source-check.mjs` reads every new address; `render-text.mjs` refuses such a page).
- 2026-12-28: `/check-claim/` recognises common wording on data location and training, answers each place named, and lists every part it didn't check.

## Open questions, claim checker and shortlist links that remember (branch `feat/open-questions`)

- 2026-12-28: `/open-questions/`: every fact with no public evidence found, with the days since we first recorded that. Questions close when the data gains a sourced answer.
- 2026-12-28: `/check-claim/`: fixed rules, in the browser, on what a pasted claim proves. Unknown wording gets "We don't recognise this claim".
- 2026-12-28: Shortlist links keep the day and a short code of that day's answers after the `#`. Opened later, they list vendor changes and our own corrections separately.
- 2026-12-28: `changes.json` rows gain `cause` (additive): `vendor`, `record` or null.

## MCP server 1.2.0: discovery, structured results, clear errors (branch `mcp/reliable-discovery`)

- 2026-12-24: All four tools publish an `outputSchema` and return `structuredContent`; the text output is the same JSON as before. All four carry read-only annotations (`readOnlyHint`, not destructive, idempotent, closed world) and a title. Schemas in `worker/mcp-schemas.mjs`.
- 2026-12-24: Discovery. Server Card at `/mcp/server-card` (SEP-2127, Final; `ext-server-card` at `28db12c`) and AI Catalog at `/.well-known/ai-catalog.json` (v0.9 release candidate, `579333f`), both from `server.json` (`worker/mcp-discovery.mjs`), with CORS, ETag and one-hour caching. The catalog says `specVersion` `0.9`, as its spec requires; change it when 1.0 is published. `<link rel="ai-catalog">` on `/`, `/data/` and `/mcp/`.
- 2026-12-24: `serverInfo.name` is now `ai.singletenant/vendors` (was `singletenant-ai`), so the live server, card and registry agree.
- 2026-12-24: Errors name the bad value and list the valid options. Fixed three silent failures: a misspelt filter was ignored and returned every vendor; `get_changes` returned an empty success for an unknown vendor or an impossible date. `parent_jurisdiction` no longer accepts `APAC` or `GLOBAL`, which are not jurisdictions and never matched. Text that isn't a slug is never logged.

## Agent readiness, Phase 3: read-only MCP server (branch `agents/mcp`)

- 2026-12-24: `https://singletenant.ai/mcp`: a stateless Streamable HTTP MCP server in the site's Worker, built with Cloudflare's `createMcpHandler` (`agents/mcp/server`) and `@modelcontextprotocol/server` as Cloudflare's current docs describe. Four tools over the published `vendors.json` and `changes.json`: `search_vendors` (category, isolation, region, parent jurisdiction, certification, evidence level), `get_vendor`, `compare_vendors` (2 to 4) and `get_changes` (since a date, optionally one vendor). Every fact returns its evidence level, source URL, check date and profile URL. Vendors with an unknown fact for a filter come back in a separate list, never as non-matches (an unlisted certification is unconfirmed, not "does not hold"). Alphabetical; never ranked.
- 2026-12-24: No login, no writes, nothing stored about callers. Inputs validated by zod schemas; rate limit 60 requests a minute per IP (Workers Rate Limiting binding; the IP is the counter key only). Each call logs one line (tool, filters, time); Workers invocation logs are off. Privacy policy updated (`/privacy/#mcp`, last updated 24 Dec 2026).
- 2026-12-24: `/mcp/` setup page (Claude Code, Claude connectors, generic config, MCP Inspector), linked from `llms.txt` and `/data/`. `server.json` and `/.well-known/mcp-registry-auth` (public key only) for the official MCP registry under `ai.singletenant/vendors`.
- 2026-12-24: Tested with MCP Inspector 2.20.0 CLI (all four tools, invalid input, rate limit) and with Claude Code (headless Haiku through the server, $0.006). 9 unit tests in `tests/mcp-tools.test.mjs`.
- 2026-12-24: New dependencies, pinned exactly: `agents` 0.38.1 (provides `createMcpHandler`, which the brief names; only `agents/mcp/server` is bundled), `@modelcontextprotocol/server` 2.6.0 (its MCP server class, a peer dependency), `zod` 4.6.7 (tool input schemas; already installed through Astro, now direct), `wrangler` 4.177.0 (dev: local runs and bundle checks). Worker bundle 231 KiB gzipped. Schema enums moved to `src/schemas/enums.mjs` (no imports) so the Worker can share them.

## Agent readiness, Phase 2: markdown pages (branch `agents/markdown`)

- 2026-12-24: Markdown twins of every vendor profile (`/vendors/<slug>.md`), published guide (`/guides/<slug>.md`), `/jurisdictions.md` and `/methodology.md`, built from the same source as the HTML (`src/lib/markdown.mjs`): vendor YAML and price sheets, guide files, and, for methodology, the built page converted by a converter that fails on any tag it doesn't know. Each fact carries its evidence level, source URL and check date; gaps say "Not verified" and are listed under Unknowns.
- 2026-12-24: Each page links its twin with `<link rel="alternate" type="text/markdown">`. `.md` files are sent with `X-Robots-Tag: noindex` and `text/markdown`. `llms.txt` is now generated (`src/pages/llms.txt.ts` from `src/llms-base.txt`) and lists every twin, plus `vendors.csv`.
- 2026-12-24: `Accept` negotiation: a small Worker (`worker/index.mjs`) runs only on `/vendors/*`, `/guides/*`, `/methodology/` and `/jurisdictions/` (`assets.run_worker_first`) and serves the twin when the request ranks `text/markdown` above `text/html`. Browsers always get HTML. Both representations carry `Vary: Accept`. Other paths are plain static assets and never invoke the Worker (free tier: 100,000 Worker requests a day).
- 2026-12-24: `scripts/md-parity.mjs` (new CI step after linkcheck) checks every twin against its built page: each fact's value, source and date for vendors, sources and dates for guides, and identical text for methodology. Unit tests prove it catches a wrong value, a stale date and a dropped sentence.

## Agent readiness, Phase 1: data credibility (branch `data/credibility`)

- 2026-12-24: `last_verified` is derived at build: the oldest check date among a record's current facts (`oldestCheck` in `src/schemas/vendor.mjs`), removed from all 16 vendor YAML files. A hand-written value is still accepted only if it matches. Defined on `/methodology/#last-verified`. Scripts outside Astro read vendors through `src/lib/vendor-files.mjs` so they see the derived value.
- 2026-12-24: Build gates (`scripts/data-gates.mjs`, run by `npm run build` before Astro): a fact with no source, any check or change date after today, or a fact (or price sheet) more than 60 days past its check fails the build. Fix by re-checking or marking unknown, never by moving a date.
- 2026-12-24: Structured change log `data/changes.yaml` (id, date, type, vendor, field, old, new, source_url, reason, commit): 204 rows backfilled from first-parent git history since schema v2 (7 Jul 2026); null where a value or source can't be recovered. `scripts/changes.mjs` backfills, syncs a branch, and checks a PR (new CI step). `/changelog/` now shows the field rows under each entry; `/data/changes.json` (+ schema) and the RSS feed `/data/changes.xml` publish them. vpc-config: desks run `changes.mjs sync` before committing vendor changes; the daily health run reconciles the log with history (`data-sync.sh`).
- 2026-12-24: JSON Schema for `vendors.json` at `/data/vendors.schema.json`, generated from `src/schemas/dataset.mjs` (zod 4 `toJSONSchema`, no new dependency). The build validates `vendors.json` against it; a test fails on any non-additive change against the frozen `data/schema/vendors.schema.v1.json`. `vendors.json` gains `$schema`, `changes` and optional `archive_url` (additive).
- 2026-12-24: Internet Archive copies of evidence pages: `scripts/archive-sources.mjs` (existing capture within 7 days of the check, else Save Page Now), recorded in `data/archive.yaml` and exposed as `archive_url` in `vendors.json`. archive.org refuses TLS from the Minisforum, so it runs weekly in GitHub Actions (`.github/workflows/archive.yml`) and the health run turns the artifact into a low-route PR. Non-blocking.
- 2026-12-24: Monthly accuracy audit, published at `/accuracy/` (`src/lib/accuracy.mjs`, `scripts/accuracy-audit.mjs`, prompts `ops/prompts/audit*.md`). 20 facts drawn with the month as seed; a fresh Haiku session sees only each claim and its source text and must quote the page; anything not supported by an on-page quote gets a Sonnet second reading. First run (Dec 2026): 18 of 20 supported (90%, 95% interval 70% to 97%), $0.34. Both failures corrected: Together AI residency to Not verified (note and the Azure PTU compare text too), Vertex AI pricing summary reworded.
- 2026-12-24: `compressHTML: false`. Astro 7's HTML compression dropped the space before inline links in 217 places ("listed on the<a>corrections page"), live since the upgrade.

## Agent readiness, Phase 0: baseline and robots (branch `ops/ai-baseline`, 48-hour route)

- 2026-12-24: robots.txt Content Signal is now `search=yes, ai-input=yes, ai-train=yes` (was `ai-train=no`), at Simon's request. The editorial policy's "How AI systems may use this site" section says the same, and a test (`tests/robots.test.mjs`) fails if the two disagree. Cloudflare's bot settings were checked over the API; none blocks AI crawlers or rewrites robots.txt.
- 2026-12-24: AI user-agent baseline for 17 to 23 Dec in `docs/baseline-ai-2026-12-24.md`, measured by vpc-config `scripts/singletenant/cf-ai-agents.sh` so later months can repeat it.

## Homepage hero and mission statement (branch `content/homepage-hero-mission`, 48-hour route)

- 2026-12-19: New homepage hero ("Your data can't share a GPU. Here's who can host it."), with the subline and trust line Simon wrote. The stat strip shows vendors, jurisdictions (the sections /jurisdictions/ lists from vendor data) and the last data change, all computed at build time (`src/lib/home-stats.mjs`); the copy holds no count. The homepage `<title>` is now search-led ("Dedicated & Single-Tenant LLM Hosting for Enterprise") and the meta and og descriptions open with the hero line. Homepage CTR before and after is reported in the Friday digest.
- 2026-12-19: Mission statement (Simon) at the top of /about/, in `OWNERSHIP.md`, in `ops/prompts/_rules.md` (the brief every run reads) and in the desks spec. `src/lib/mission.mjs` holds it; a test keeps all four copies identical.

## Compare verdicts and GPU pricing slice (branch `content/compare-verdicts-pricing`, 48-hour route)

- 2026-12-19: Three searched compare pairs indexed (Modal vs RunPod, Baseten vs Modal, Databricks Model Serving vs Together AI), each with written analysis and a two-sentence "Who each suits" verdict from sources read on 19 Dec. Pair analyses checked from that date must carry a verdict (`tests/pairs.test.mjs`). Other pairs without search demand stay noindex.
- 2026-12-19: GPU price tables on the RunPod, Modal, CoreWeave and Baseten profiles, from `data/pricing/<vendor>.yaml` (schema `src/schemas/pricing.mjs`): rates stored as published, per-GPU-hour derived (`src/lib/pricing.mjs`). The first slice of the pricing tracker; other vendors are added sheet by sheet.

## Guides, December 2026 (branch `content/uk-guides-2026-12`, 48-hour route)

- 2026-12-14: "Buying single-tenant LLM hosting in the UK public sector" published from its stub. 14 primary sources (gov.uk classification and Cloud First policies, NCSC Cloud Security Principles 2 and 3, G-Cloud 15 on gca.gov.uk, Procurement Act 2023 ss41, 45 and 47, PPN 09/14, the ATRS hub, the AI Playbook, ICO transfer guidance), all read on 14 Dec with the site renderer. New: a requirement map linking each clause to the matrix field that answers it and the question left for the vendor. Back-links from the five profiles with a UK region.
- 2026-12-14: "Dedicated LLM hosting for FCA-regulated firms" published from its stub. 13 primary sources (FCA Handbook SYSC 8.1, SYSC 15A.2 and SUP 15.3; FG16/5; PS21/3; PS26/2 and the material third-party reporting page, from 18 March 2027; the critical third parties page; PRA SS2/21 and its November 2024 text; PRA SS1/23; ICO controller and processor definitions), all read on 14 Dec. New: a requirement map from each rule to the matrix field and the contract question. Back-links from the two profiles with a self-hosted option.

## v2.6 search optimisation 1 (2026-10-22, branch `gsc-optimise-1`, merged to main)

Driven by Search Console data Simon supplied (21 Jul to 20 Oct 2026: compare pages 72% of impressions, 87% of clicks, CTR 0.7%, position ~19-25; unclicked Azure PTU, Bedrock PT and pricing clusters). Every new claim re-fetched and checked 2026-10-22.

- 2026-10-22: Data corrections found while re-fetching: Nebius residency Stated to Contractual (DPA 6.1), Together AI residency Not verified to Stated (dedicated endpoints page). Public changelog entries; jurisdiction article corrected.
- 2026-10-22: Pair analysis. New `pairs` collection; 14 compare pages carry sourced, pair-specific analysis and are indexed via `INDEX_OVERRIDES.index` (the two restored pairs plus the 12 threshold-excluded pairs with at least 100 impressions). Indexed compare pages 68 to 83.
- 2026-10-22: Titles and meta. Compare titles "{A} vs {B}: pricing & compliance compared", trimmed to ~60 characters; vendor titles "{name}: {type} pricing, regions & compliance"; brand suffix only when it fits. Compare meta descriptions lead with the biggest verified difference. Optional `short_name` for long product names. Pricing is the first data block on vendor and compare pages.
- 2026-10-22: Guides. Three published guides (Azure OpenAI PTU, Bedrock provisioned throughput, provisioned vs pay-per-token) with per-source dates, vendor back-links and guide sources lists.
- Checks: tests 118/118, lint, typecheck, validate 16/16, build 164 pages, linkcheck 0 broken, JSON-LD valid on new and restored pages, sitemap includes them, built output has only simon@singletenant.ai and no LinkedIn.

## v2.5 jurisdiction-neutral model (2026-10-22, branch `generic-jurisdiction-model`, merged to main)

- 2026-10-22: Single contact address. Every email and mailto: is simon@singletenant.ai (editor@ and newsletter@ retired); LinkedIn links removed from /about/, /contact/, README and the linkcheck comment.
- 2026-10-22: Data model (ADR in DECISIONS.md). Category is functional only; `eu-sovereign` and `uk-sovereign` removed. New `src/schemas/jurisdictions.mjs` vocabulary (GB, US, NL, FR, EU bloc, APAC/GLOBAL areas). `parent_jurisdiction` ISO-only (Civo UK to GB); regions as codes; new sourced `sovereign_for` with schema-enforced consistency. Public `/changelog/` entry for the four recategorised vendors.
- 2026-10-22: UI. Matrix gains Parent jurisdiction and Sovereign for filters (`?jurisdiction=`, `?sovereign=` deep links; legacy `?category=eu-sovereign|uk-sovereign` rewritten). Homepage chip is "Filter by jurisdiction"; matrix footnote explains category vs parent jurisdiction vs residency without naming countries; methodology rewritten (regions, jurisdiction, sovereign-for rule); profile and compare tables show Sovereign for; header links Jurisdictions.
- 2026-10-22: Content. Articles take a `jurisdiction` front-matter field (two EU, one GB). New `/jurisdictions/` index grouping vendors (parent, sovereign for, capacity) and articles; only jurisdictions with verified data appear, and no per-jurisdiction pages. The jurisdiction article, UK buyer article and UK public sector stub are reworded to the new model (Nebius is EU-parented but not recorded as EU sovereign).
- 2026-10-22: Structured data. Provider `address.addressCountry` from parent jurisdiction; Dataset `variableMeasured` adds Regions and Sovereign for; articles carry `spatialCoverage`; `/jurisdictions/` emits a CollectionPage. Tests 101/101; build 161 pages; linkcheck 0 broken; local Lighthouse 100/100/100/100 on five pages. Compare pairs indexed 75 to 68.
- 2026-10-22: Compare scoring. The jurisdiction dimension scores once if parents differ or `sovereign_for` differs. No change on current data: the seven pairs dropped in v2.5 already differed on parent and stay noindex (26 to 38); 68 indexed.

## v2.4 reposition as an independent reference (2026-10-17, branch `reposition/2026-10`, PR open)

Turns the site from a reference site with a consulting funnel into an independent reference site, prepares monetisation surfaces that stay switched off, and acts on the findings in `AUDIT.md`. These are site, governance and schema changes, so they are recorded here only. No vendor fact changed, so nothing is added to the public `/changelog/`. Adding `last_verified` and `sources` re-recorded existing data and verified nothing new.

- 2026-10-17: Audit (`AUDIT.md`). Covers self-promotion, thin and duplicate content, missing dates and broken links per page; a distinctiveness score for each of the 120 compare pairs; vendor freshness (every fact is more than 60 days old); and a structured-data review. Adds `npm run linkcheck` (internal links always; `--external` for outbound).
- 2026-10-17: Editorial trust. Consulting and services copy removed everywhere (ConsultingCTA deleted; nav, footer, /contact/ and /about/ rewritten). New `/editorial-policy/` (sourcing, verification, corrections, conflicts), linked from the footer and /methodology/. `/disclosure/` covers advertising and sponsorship as well as referrals: none of them influences the matrix, rankings or inclusion, and sponsored content is always labelled. The methodology's category count was corrected from four to five.
- 2026-10-17: Vendor schema gains `last_verified` (the oldest fact date, which the schema enforces) and `sources[]` (which must contain every evidence URL). "Last verified DD Mon YYYY" now shows on vendor, compare and guide pages, and each vendor profile lists its sources. The sitemap carries a data-backed `lastmod`.
- 2026-10-17: Indexability. Compare pairs scoring below 40 on distinctiveness render `noindex, follow` and are left out of the sitemap (53 of 120 after re-verification). They stay reachable from vendor profiles and the /compare/ picker. Organization gains a stable `@id`, and a BreadcrumbList now appears on every page except the homepage.
- 2026-10-17: Content scaffold. A `guides` collection and `/guides/` hub with four stub outlines (UK public sector, FCA-regulated firms, NHS/health data, TCO), and `/glossary/` with six stub terms. Stubs are noindex, left out of the sitemap and not linked until published.
- 2026-10-17: Monetisation prep, all off. `AdSlot` (fixed sizes, so no CLS) and `SponsoredLabel` (rendered automatically for an article with a `sponsor` field), plus a newsletter signup on guides and the changelog. All three sit behind `src/config/features.mjs`, which defaults to off. The newsletter Worker in `workers/newsletter/` is built and tested but not deployed. Supersedes DECISIONS.md decision 7 (see the new ADR).
- 2026-10-17: Vendor re-verification. All 87 facts across 16 vendors re-checked against the rendered text of their primary sources; all still supported. ISO 27001 added for Baseten and RunPod; Baseten regions narrowed to US and Europe; UK added to Databricks Model Serving; moved evidence pages repointed (CoreWeave, OVHcloud, Scaleway, Civo, Nebius, Together AI, Vertex AI); notes corrected where vendor wording changed. Every `last_verified` is now 2026-10-17. Two compare pairs fell below the index threshold (67 indexed, 53 noindex). Details in `AUDIT.md` 3.1; public `/changelog/` has one entry per data change.
- 2026-10-17: Field-level verification. Vendor `sources[]` becomes per field (`{field, url, verified}`); the schema requires a source for every claimed field, rejects sources for unclaimed fields, ties each fact's evidence link and date to its field's source, and sets `last_verified` to the oldest source date. Vendor pages list sources by field with dates. All fields on all 16 profiles re-checked: AWS gains UK, Azure gains APAC, Modal gains Dedicated Endpoints, Nebius gains HIPAA BAA and corrected dedicated pricing; four notes corrected; one NVIDIA claim removed as unconfirmed. Details and offering flags in `AUDIT.md` 3.2. Tests 76/76.
- 2026-10-17: Evidence levels and renames (decisions 9 and 10). Certifications carry `level` (contractual | stated) and residency is an evidence level; shown on vendor, compare and matrix pages, with a residency filter, a contractual-only toggle and a name search in the matrix; rule at /methodology/#evidence-levels. Regraded all 16 vendors; removed three unnamed HIPAA BAAs and OVHcloud SecNumCloud; added Together ISO 27001; four articles corrected. `renamed {from, to}` renders "Old (now New)"; slugs unchanged; `alternateName` in JSON-LD. Changelog entries gain `sources[]`. Indexed compare pairs 67 to 75 (AUDIT.md 3.3). Tests 84/84.
- 2026-10-17: Lighthouse, run locally for the first time (headless Chromium, mobile emulation, `astro preview`). Six page types score 100/100/100/100 for performance, accessibility, best practices and SEO, with CLS 0. A live re-run is still advisable.

## v2.3 sovereignty sprint (2026-07-19, branch `feat/v2.3-sovereignty`, PR open)

UK and sovereignty-washing content sprint (SPEC v2.3, S1 to S7): a UK region bucket, a UK-sovereign vendor category with the first UK-parented vendor (Civo), and a four-piece sovereignty article cluster. Per-vendor data changes (UK regions, Civo) are recorded in the public `/changelog/`; the schema, article and chip changes below are project or site changes recorded here only, per the data-only rule. PR open against `main` for Simon's review of the three new articles before merge.

- 2026-07-18: UK region bucket (S1). "uk" added to the regions enum (schema, `labels.mjs`, mapping test); `/methodology/` now defines five buckets (us, uk, europe meaning EU/EEA excluding the UK, apac, global). Narrowing europe to exclude the UK changes the meaning of existing rows, so region facts were re-verified from primary sources and UK added only where a source names it explicitly: Baseten, CoreWeave and Modal. Per-vendor entries in the public `/changelog/`.
- 2026-07-18: UK-sovereign category and Civo (S2, research gate). The gate confirmed at least one UK-parented single-tenant GPU host clears the existing inclusion bar from primary sources: Civo (Companies House 09568551, UK-resident sole person with significant control, no foreign parent; single-tenant GPU via VFIO passthrough; UK Sovereign Cloud residency; ISO 27001 and SOC 2). A fifth vendor category `uk-sovereign` was added (schema enum, label, distinct blue CategoryTag colour, matrix footnote) and Civo added as its first member. Homepage vendor count and compare matrix derive from data (16 vendors, 120 compare pages). Added entry in the public `/changelog/`.
- 2026-07-18: Jurisdiction article re-walked for the v2.3 data (S3). The walk now covers sixteen vendors with Civo as the UK-sovereign entry, and the closing note points at both sovereign filters. Corrected entry in the public `/changelog/`.
- 2026-07-19: Article `keywords` field (S4). An optional string array added to the articles schema alongside `target_keyword`, recording the query cluster each piece targets. Defaulted and optional, so existing articles validate unchanged.
- 2026-07-19: Sovereignty article cluster (S4 to S6). Three new pieces: "Sovereignty washing: reading hyperscaler sovereign cloud claims against the EU framework" (analysis, 939 words), "The UK buyer's position: adequacy, the CLOUD Act, and what UK-sovereign actually exists" (analysis, 1000 words), and "Data residency vs data sovereignty vs operational sovereignty" (definitional guide and the cluster's SEO hub, 624 words). Every regulatory and legal fact is fetched from a primary or near-primary source at write time: the EU Cloud Sovereignty Framework, 18 U.S.C. 2713, the French Senate testimony reporting, the EC EUR 180M sovereign-cloud award, the EU-UK adequacy renewal, the Data (Use and Access) Act commencement, FCA operational-resilience and critical-third-parties guidance, and the FCA/BoE/HM Treasury frontier-AI statement. UK English, no em dashes.
- 2026-07-19: UK & EU sovereignty chip and interlink pass (S7). The hero sovereignty chip becomes "UK & EU sovereignty options" and deep-links `/vendors/?category=eu-sovereign,uk-sovereign`; VendorMatrix now accepts a comma-separated category deep link and filters to that set, with single-value links and the no-JS full-table fallback unchanged (verified headless: four of sixteen shown for the pair, Civo alone for the single value, all sixteen with no param). Every sovereignty-cluster article links at least two others plus the matrix, and `_redirects` was regenerated for Civo's reverse compare pairs.

## v2.2 orientation layer (2026-07-18, branch `feat/v2.2-orientation`)

Human orientation pass (SPEC v2.2 O1–O5). This is a site/UX change, not a vendor-data change, so it is recorded here only; nothing is added to the public `/changelog/`, which by its own description tracks changes to the vendor database. Version label to be finalised on merge (the 2026-07-13 batch below already carries the `v2.2` tag).

- 2026-07-18: Problem-first homepage hero (O1). The `<h1>` now leads with the reader's problem ("Choosing where to run LLMs in a regulated environment?") and states the offer (a comparison of the 15 vendors on compliance, data residency, and jurisdiction, count derived at build time); the methodology promise is demoted to a supporting subline. `og:title` and the meta description from v2.1 are unchanged and remain consistent with the new heading.
- 2026-07-18: Intent entry chips (O2). A row of three keyboard-accessible, no-JS links under the hero routes the three first-visit intents: EU sovereignty (deep-links `/vendors/?category=eu-sovereign`, which `VendorMatrix` now honours as progressive enhancement and degrades to the full table without JS), compare two vendors (`/compare/`), and the definitional guide. Chips are 44px minimum touch targets and wrap on mobile.
- 2026-07-18: `/compare/` returns as a two-vendor picker (O2 dependency). The 2026-07-08 ADR had removed the compare hub as thin content and 301'd `/compare/` to `/vendors/`. It comes back as a picker (two selects + Compare, routing to the canonical pair URL), not a list of all 105 pairs, so the thin-content objection does not apply; a new DECISIONS.md entry supersedes the hub-removal ADR, and `scripts/gen-redirects.mjs` no longer emits the `/compare/ → /vendors/` 301 (it would shadow the page). Progressively enhanced: with JS off, a single line points at `/vendors/`.
- 2026-07-18: Human labels for every rendered enum (O3). Deployment models, regions, categories, and compliance certs now render through `src/lib/labels.mjs` in the matrix, vendor profiles, compare pages, and `ComparisonTable`; raw hyphenated schema tokens (e.g. `provisioned-throughput`) no longer reach any table cell. Tokens are unchanged in YAML, JSON-LD, and URLs. New `tests/labels.test.mjs` walks the vendor data and fails the build if any value is unmapped.
- 2026-07-18: First-visit column set for the homepage matrix (O4). The homepage defaults to a 5-column scan set (Vendor, Category, Regions, Compliance, Data residency) with a "Show all columns" toggle that reveals Deployment and Pricing; `/vendors/` still shows every column. Progressive enhancement: the static table ships with all columns, so a no-JS reader always sees the full matrix.

## v2.2 (2026-07-13, branch `main`)

- 2026-07-13: Structured data (JSON-LD) audited and extended across the vendor and compare page templates. Shared builders now live in `src/lib/schema.mjs` and emit, per page: the `/vendors/` directory as a `Dataset` plus an `ItemList` enumerating all 15 vendors; each vendor profile as an enriched `SoftwareApplication` (now carrying a `provider` Organization and a `dateModified` from its latest verified fact) plus a `BreadcrumbList`; and each of the 105 comparison pages as a `Dataset` whose `about` is the two vendors' `SoftwareApplication`s, plus a `BreadcrumbList`. The comparison pages previously carried no structured data at all. Only facts the pages already render are emitted, no ratings, reviews, or prices; `tests/jsonld.test.mjs` enforces that integrity rule in code. This earns Google Dataset Search and rich-result eligibility and gives AI engines a clean, citable data graph. Rich Results Test validation against the live URLs is browser-gated and deferred to Simon, alongside the outstanding Lighthouse checks.

- 2026-07-13: Article pages moved onto the same shared builders. `ArticleLayout` now calls `articleSchema` (in `src/lib/schema.mjs`) instead of an inline object, emitting the post as an `Article` (headline, `author` Person, `datePublished`/`dateModified`) plus a Home > Blog > title `BreadcrumbList`. The `publisher` Organization now carries the site `url` + `logo` it was missing, matching every other template, and the same forbidden-keys test guards the article graph.

## v2.1 (2026-07-12, branch `feat/v2.1-analysis`)

Post-ship audit fixes and an analysis layer. Full detail in STATE.md; per-vendor data changes are in the public `/changelog/`.

- 2026-07-12: Post-ship integrity audit (`docs/example_runs/v2-launch/audit-report.md`) and fixes. The Databricks SOC 2 evidence link was corrected (it had pointed at the HIPAA page), and `_redirects` was shipped for the 105 reverse compare pairs via `scripts/gen-redirects.mjs` (Workers static assets honour it, 2,000-rule limit). Low findings (OVHcloud 2-hop redirect, shared trust-centre URLs) deferred to v3.
- 2026-07-12: Region verification (piece B). Regions populated from primary sources for Modal, RunPod, Databricks Model Serving and Hugging Face Inference Endpoints; Baseten, Together AI, NVIDIA NIM and Vertex AI recorded not verified with provenance comments.
- 2026-07-12: Editor identity (piece C). The `/about/` "Who runs this" section names Simon Newton; the prior "Simon Wilson" attribution is replaced site-wide (about, privacy operator, article author default and existing byline, README).
- 2026-07-12: Analysis articles and feed. "The jurisdiction problem: why an EU region is not EU sovereign" and "Why this site says Not verified so often" published; a dependency-free `/rss.xml` feed added (BaseLayout linked it but no endpoint existed); a monthly dispatch template added under `src/content/templates/` (not published).

## Unreleased (v2 build, branch `v2`)

- 2026-07-08 — Changelog system (piece 7): `data/changelog.yaml` (Zod-validated, newest-first, vendor slugs cross-checked against the vendor files) now drives the public `/changelog/` page and the homepage "Last data change" stat; the stat computed from verification dates is removed. `npm run validate` covers the changelog alongside the vendor YAMLs. Data changes are recorded there from now on — this file keeps tracking the project itself.

- 2026-07-08 — Vendor bench complete at 15 (pieces 6b–6k): CoreWeave (dedicated GPU); OVHcloud, Scaleway, Nebius (EU sovereign); Hugging Face Inference Endpoints, NVIDIA NIM, Databricks Model Serving (managed self-host — Databricks qualified as the third candidate from primary sources, so no 6/3/2/4 rebalance needed); Amazon Bedrock Provisioned Throughput, Azure OpenAI PTU, Vertex AI Provisioned Throughput (hyperscaler dedicated, compliance scope checked per service). All facts from primary sources fetched 2026-07-07/08; unverifiable facts recorded `unknown`.

- 2026-07-07 — Vendor bench extension started (pieces 6a–6k): `npm run validate` added (schema check over every vendor YAML without a full build — the merge gate for vendor research). Fireworks AI added as the first new vendor, all facts from primary sources fetched 2026-07-07 (docs security page, pricing page, privacy policy); data-residency guarantee recorded `unknown` — none found at review.

- 2026-07-07 — Vendor detail template (piece 5): profile pages rebuilt as evidence-linked facts tables — Deployment, Compliance, Pricing, Sovereignty sections, each with an `EvidenceLink` (primary-source link showing its domain) and a `LastVerified` per-section date chip; `CertBadge` renders each certification with its source and verification date; unverified fields render "Not verified". Editorial sidebar layout replaced by full-width tables.

- 2026-07-07 — VendorMatrix (piece 4): filterable vendor comparison matrix is now the homepage hero and the `/vendors/` directory (same component). Dense table, sticky header, mono values; category buttons + compliance-cert checkboxes filter rows, keyboard-operable, with an aria-live result count. Progressive enhancement: the filter bar ships `hidden` and is revealed by script — with JS disabled the full table renders. `CategoryTag` (text label + muted hue, colour never load-bearing) and `src/lib/labels.mjs` (shared enum display labels) added. VendorCard grids replaced on home + directory; homepage editorial intro removed.

- 2026-07-07 — Shell restyle (piece 3): newspaper masthead/date strap replaced with a compact single-row header (wordmark + nav); footer newsletter block removed and `NewsletterSignup.astro` (Buttondown) deleted along with its CSS; dead v1 footer links dropped (`/for/financial-services/`, `/blog/category/guide/`, `/rss.xml`); "Issue 01 · The Buyer's Brief" framing removed from homepage and header. No `/newsletter/` route ever existed in v1 (verified against the baseline mirror), so no redirect was needed; `_redirects` lands at piece 11.

- 2026-07-07 — Design tokens v2 (piece 2): Fraunces + Source Serif 4 removed (Google Fonts imports gone; no remote font requests remain). Inter + JetBrains Mono self-hosted via `@fontsource-variable`, imported in `BaseLayout.astro`. Tailwind `@theme` tokens moved to the data-product palette: `#111` ink on `#FAFAF8` off-white, `#2456D6` accent, plus 4 muted category-tag hues (dedicated-gpu / hyperscaler-dedicated / managed-selfhost / eu-sovereign, each with a soft background variant). `--font-display`/`--font-body` kept as aliases to Inter until the piece 3–5 template rebuild removes their usages.

- 2026-07-07 — Vendor schema v2 (piece 1): every populated fact now carries an evidence_url + verified date, enforced by Zod (`src/schemas/vendor.mjs`, shared by Astro and the test suite). All 4 v1 vendor YAMLs migrated with facts re-verified against primary sources (trust centres, pricing pages, terms); unverifiable facts recorded as `unknown` and rendered "Not verified". Unsourced v1 editorial fields (descriptions, sweet spots, company facts) removed from the data set; templates render schema v2 facts pending the piece 4–5 rebuild.

- 2026-07-07 — v2 build started per `SPEC_singletenant_v2.md` (piece 0). Governance scaffold added (this file, `DECISIONS.md`, `THREAT_MODEL.md`, `CONTEXT.md`); README phase marker updated Frame → Build; STATE.md rewritten (newsletter removed from revenue framing, v1 vendor YAMLs enumerated). Tooling: Biome (lint+format), lefthook pre-commit (typecheck + tests + lint), `node --test`. Baseline evidence of live v1 in `docs/example_runs/v2-baseline/` (wget mirror + full-page screenshots).

## 1.0 (2026-05, "Buyer's Brief" editorial v1)

- Initial scaffold: 4 vendors (Baseten, Modal, RunPod, Together AI), 1 article, 12 comparison pages, editorial design (Fraunces/Source Serif). Deployed on Cloudflare Workers static assets.
