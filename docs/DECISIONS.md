# Simon's decisions

One dated line for every decision Simon makes, in any session (interactive or a desk run), written in that same
session with a PR. Newest first. Desks and interactive sessions read this file at start-up, next to `OWNERSHIP.md`.
A later line overrides an earlier one; say which one it replaces. Architecture decisions and ADRs stay in the root
`DECISIONS.md`; decisions the runs make themselves under the rules go in `docs/owner-log.md`.

Format: `- **YYYY-MM-DD** · the decision. Where it is applied.`

## Log

- **2027-01-02** · Next four releases, one a week at most, in this order, after the 12 vendors that passed the first check are live (planned dates; each moves if those 12 do):
  1. **Audit by harm, 18 January.** The 20 random facts stay as the fair measure. Separately every high-harm fact is checked each month: agreements, data location, ownership,
  certificates, isolation. Two rates, never mixed, and how many errors could have misled a purchase. January's audit is left as it is.
  2. **Certificates, 25 January.** Issuer, dates, company and product covered, and whether we've seen the report; "not stated" where the vendor doesn't say.
  3. **New comparisons, 1 February.** Subcontractors, uptime promise and credits, minimum commitment, data transfer fees, exit and deletion terms. Every vendor filled by about 15 February.
  4. **Buyer summary on each vendor page, 15 February.** Built only from our checked answers: proven, still open, contract gaps. No scores, no recommendations.
  Same proof rules, the 30% weekly share, no new keys. New comparisons add no page for Google while the ranking freeze lasts. This lifts the feature pause for these four.
- **2027-01-02** · A job is late only if a run was due by its own schedule and didn't finish. New, paused, waiting for allowance, repaired and waiting, or nothing to publish
  never calls Simon; neither does a first failure the box can retry. vpc-config PR #45.
- **2027-01-02** · A certificate shows "Report on request, not seen by us" only when the vendor offers a way to get the report, with how, and the report's type and date
  only if the vendor states them. If it only claims it: "Stated by the vendor". "Contractual" needs a report we opened or a public register. `data/cert-reports.yaml`, from PR #170.
- **2027-01-02** · Clear the queue of vendors faster, at the same standard: from the first run that works (Tuesday 5 January is the test) the discovery desk runs every
  day, two vendors a day, until `docs/CANDIDATES.md` is empty, then weekly again. Order: those that passed the first check, most likely to be compared first; replaces UK and EU first.
  A new vendor needs its must-read pages read in full and two blind readings with the rulebook's definitions. Fact checks go first when the week is tight, and it drops to one a day when the audit's errors rise.
- **2027-01-02** · Who a buyer signs with and who owns that company are two separate facts, for every vendor (`data/companies.yaml`). Where we looked and found no
  owner, the site says "No parent named" and where we looked. Hard cases go to Simon only when they set a rule for several vendors, with a middle option when both others lose something.
- **2027-01-02** · What an AI tool or search engine reads must be what a visitor sees. Every page is read both ways before every publish (`npm run same-text`),
  and a difference not allowed by name, with its reason, in `src/lib/same-text.mjs` stops it. A notice is written into a page only when it is true.
- **2027-01-02** · An agreement a vendor names only on its own blog is shown as "Stated on the vendor's blog", with the post's date, what it leaves out and
  "get it in writing". It never counts as contractual, or as an answer anywhere (`data/blog-statements.yaml`; first: Modal, HIPAA).
- **2027-01-02** · The second reader's model (Sonnet) sits in both seats of the daily fact check, as two separate blind readings: it passed the version
  rule on saved and on fresh runs. The rulebook's examples are tested apart from it. A version that passes goes live without asking Simon.
- **2027-01-02** · A factual fix to what the readers are told needs no gain, only nothing worse beyond chance, and then publishes as planned
  (#160 does). Every other reader change must still be better. The searcher is "not properly tested": retry it only on facts both readers missed. (Retried the same day on both such facts, five times: found neither.)
- **2027-01-02** · A new reader version goes live only if it makes fewer mistakes of at least one kind (missed, overclaimed, wrong kind) and no more of any
  other, on the same cases as the old one, several readings each, with the hidden cases checked apart. If the difference could be chance, the old one
  stays. Today's version scored against itself must come out neither better nor worse. A reading that hits its cap is thrown away and made again. Replaces "nothing goes live if overclaims rise" below. `mayGoLive` in `src/lib/reader-score.mjs`.
- **2027-01-02** · The automatic runs may use up to 30% of Simon's weekly Claude subscription. This replaces the $40 a month on the meter, its
  stop at $32, each desk's share and the fact check's 5%. Not asked to change, so kept: each step's own cap, the pause at 80% of the week, and $5 a month of real money.
- **2027-01-02** · A repaired job stays quiet until its next scheduled run. Simon is told only if that run fails or doesn't start.
- **2027-01-02** · We stop fixing answers one by one and make the readers measurably better: a frozen rulebook, a test set of real past cases
  with some hidden, scores that keep missed, overclaimed, wrong kind and wrong-but-agreed apart, and one release a week at most. New mistakes become
  test cases first, and nothing goes live if overclaims rise. Seriously misleading facts can go sooner. `ops/README.md`, "Better readers".
- **2027-01-02** · "Not stated" only when every page where the vendor would say it was found and read in full. `data/must-read.yaml`.
- **2027-01-02** · Simon's help with hard cases is one-off training: at most 20, each settling a rule for many answers. No job ever waits for Simon.
  An answer the readers can't settle shows "Not verified" with the question to ask the vendor. Confirmed corrections become test cases by themselves.
- **2027-01-02** · Every rewrite is given the reasons its last draft was turned down. The quality check stays just as strict. Box: `last_draft.py` (vpc-config #37).
- **2027-01-02** · The group `dedicated-gpu` is shown as "Dedicated hardware": GPUs or other AI chips that no other customer shares. Infercom belongs in it. Codes and addresses stay. `src/lib/labels.mjs`, PR #160.
- **2027-01-02** · Amazon Bedrock is described in Amazon's own wording everywhere: you buy (provision) throughput. We don't say it is reserved, because its pages don't. Isolation level `provisioned-throughput`, PR #160.
- **2027-01-02** · On slow pages the reader waits until every panel has opened. If one won't, the page is recorded as not read in full, and nothing on it may be called "not stated". `scripts/open-page.mjs`.
- **2027-01-02** · Taglines and groups say only what the vendor's own pages say about that product. Reserved capacity is never called dedicated,
  private or isolated. A group's name can be corrected; its address stays. These are fact fixes, so the ranking freeze doesn't hold them, but they
  take the usual two readers, 48 hours and corrections log. `src/lib/labels.mjs`, `tests/labels.test.mjs`.
- **2027-01-02** · Messages keep "the two readers disagreed" apart from "a source doesn't back our wording". When an article is turned down, the
  message gives its topic and the reason in a few words, and never also says the weekly article is working again. `src/lib/verify-desk.mjs`, vpc-config.
- **2027-01-01** · No change to a title, an address or what Google can list because of ranking moves, until two weeks after Google's January 2027
  core update finishes. This holds for every job and for interactive sessions. Fixing wrong facts carries on as normal. Google's status page gives the
  end date; while it can't be read, the freeze stays. vpc-config `ranking_freeze.py`.
- **2027-01-01** · A rule page keeps its original 48-hour clock only if its final published wording is identical to what was on show for the whole 48
  hours. One different word restarts it. Replaces "pushing again restarts the clock" (24 Dec 2026). `src/lib/policy-hold.mjs`, in force once its own
  48 hours are over.
- **2027-01-01** · Every Telegram is at most four short sentences: no PR numbers, lists, file names or jargon. The Friday digest's four, in order:
  is the site healthy and does Simon need to do anything; the one thing that got better for buyers; the number that moved most and the
  likely reason ("we don't know why" when that is true); what is broken or at risk, left out when nothing is. The full report stays on the
  box for Claude and the monthly review, and Simon sees it only when he asks. A PR that helps buyers says how in its description on a line
  starting `Buyers:`, in one plain sentence; the digest uses it. vpc-config.
- **2027-01-01** · A check date may move back without a new source, only when nothing else in the answer changes (`src/lib/source-check.mjs`).
  NVIDIA NIM's isolation level is back at 12 December. The 18 sources one of Simon's sessions dated on 1 January keep that date and go to
  the front of the queue for both readers (`plan <today> attempts.json again.json`).
- **2027-01-01** · An agreed correction publishes after its 48 hours even if the change log or another answer changed while it waited. Both log
  entries stay, and every check runs again on the combined version. If the answer itself changed, or was read again and confirmed
  meanwhile, the correction isn't published and both readers look again. One still waiting a day after its hold ends is a Telegram.
- **2027-01-01** · No source gets a new date unless both readers quote it for the part it supports, in any job. If only part of an answer is
  confirmed, and both readers leave the same part open, the sources of the rest are dated and that part is flagged. A price sheet is
  dated only when both readers confirm every line and quote every page. A new date another job writes is taken back unless the second
  reader quotes that page. Five of the six answers dated on one
  reader's yes this morning have their earlier dates back; NVIDIA NIM's isolation level waits, because the source check refuses an earlier date.
  `src/lib/verify-desk.mjs`, `scripts/second-reader.mjs`, `tests/both-readers.test.mjs`.
- **2027-01-01** · The box's meter counts Sonnet at its list price, $2 in and $10 out (was $6 and $22.50), so the fact check can read more answers a day and
  aim for a full cycle of about three weeks, inside its $18.80 a month and 5% of Simon's weekly Claude limit. The pause at 80%, the evidence rules and the
  number of new articles don't change. One fault that stops several jobs is one Telegram, and a repair is told as "Fixed, waiting for the next run to prove
  it" with the time. vpc-config `platform/config.json`, `alerts.py`; `src/lib/verify-desk.mjs`.
- **2027-01-01** · The automatic runs use Simon's Claude plan, so their limits follow what is useful, not a cap that isn't real money: $40 a
  month on the meter with a stop at $32 (was $20 and $16), and a separate $5 a month for real money such as DataForSEO. The extra goes to fact
  checks and corrections first; no more new articles. Sonnet is the second reader for every answer. The runs wait once 80% of the weekly
  Claude limit is used. They are called automatic runs, not paid runs. Replaces the $20 cap of 12 December and "leave Sonnet off" of 1 January.
  vpc-config `platform/config.json`, `src/lib/second-reader.mjs`, `OWNERSHIP.md`.
- **2027-01-01** · Advice on when reserved capacity saves money says what share of the input is cached, and how much output
  there is. The Azure break-even figures are worked out in code from the recorded prices, so the three cost guides always
  match. Prices in written comparisons are listed and looked for every 28 days, like those in guides. `src/lib/ptu.mjs`.
- **2027-01-01** · Every published article and guide passes our own quality check, with prices, dates and claims read on the
  vendor's or regulator's page, not just linked. Each price shows its source and check date and is listed in the page's
  `prices`, so prices and dates are looked for again every 28 days, free. "Why Not verified" is merged into the
  methodology page. The growth desk writes no promotion drafts: the site isn't promoted (replaces that part of the
  2026-12-24 growth desk line). `src/lib/substance-gate.mjs`, vpc-config `scripts/singletenant/dated_facts.py`.
- **2027-01-01** · Google's platform is called the Gemini platform everywhere on the site, as on Google's own name-changes page. "Vertex AI" and
  the name in between, Gemini Enterprise Agent Platform, stay visible, because buyers still search for them. `vertex-ai-provisioned.yaml`.
- **2027-01-01** · No paid step without a readable spending ledger: if it is missing or empty, paid jobs stop and Simon is told once. The nightly
  off-site backup is removed; every existing copy stays. Sonnet as the second reader stays off until the 8 January forecast. vpc-config.
- **2027-01-01** · The daily fact check judges each answer against all its sources together. Each source only has to back its own part;
  facts like the parent company or category need a source that covers them. If part of an answer has no source, find one or flag that
  part only. The evidence rules aren't loosened. Sonnet as the second reader for every answer is costed, not switched on.
  `src/lib/verify-desk.mjs`, `ops/prompts/`.
- **2027-01-01** · The spending meter counts Haiku at $0.50 per million tokens in and $2.50 out (was $2 and $10). The $20 cap and the $16
  stop stay. `platform/config.json` in vpc-config.
- **2026-12-31** · The 60-day limit applies to the late answer, not the whole site. The oldest answers are always checked first. A free
  check that finds a source page word for word unchanged counts as checked and sets the date, for 60 days after a paid reading, so
  every page gets a full paid reading at least every 120 days. At 60 days an answer reads "Being re-checked" and is left out of
  counts, headlines and the shortlist until it is checked. Nothing is published only when more than a third of all answers are late
  (or a change brings the number down). Simon is warned two weeks before any answer goes late. Same budget.
- **2026-12-31** · The 45 comparison pages kept out of Google stay out. Review them on 24 March 2027 (the Friday digest carries the
  reminder). `src/lib/compare-search.mjs`.
- **2026-12-31** · The automatic jobs read to the standard of the 30 December re-read: whole pages with every panel opened, the
  same words get the same answer, and "couldn't read" is never "Not stated". Before a job changes a published answer, a second
  reader who sees neither our answer nor the first reader's must give the same one; if not, ours stays and is flagged. Within the
  existing budget: fewer answers a run, not less care. `ops/prompts/_reading.md`, `src/lib/second-reader.mjs`. How it fits: a
  site's hidden menu is read once, a page that is word for word what a paid reading confirmed is only dated (read afresh after 120
  days), $1.60 of the corrections desk's $3 a month goes to the fact check ($1.40) and the audit ($0.20), and a month's audit covers fewer than 20 facts
  if their pages don't fit three readings.
- **2026-12-30** · The shortlist, claim checker and dedicated-or-shared pages come first on the homepage and are linked where they help.
  The organisation's `sameAs` is the GitHub repo and MCP registry listing only: no LinkedIn or personal profiles. Comparison pages
  with no Google views in 90 days leave search but stay on the site; the rest are left alone. `src/lib/compare-search.mjs`.
- **2026-12-30** · Read like a careful buyer, and the same words get the same answer for every vendor: choosing where a
  workload runs is not a promise that data stays there; a home page is a sales page; "dedicated" needs words that clearly cover
  that part. If a page can't be read, say so instead of "Not stated". Each gap gives the exact question to ask the vendor. A
  reader who can't see our answers checks them, and differences are settled from the source.
- **2026-12-30** · "Not stated" is used only after reading everything a visitor could see: closed panels, tabs, other
  click-to-open text, and the page a redirect leads to. Gaps we got wrong are logged as our corrections. Applied in
  `scripts/open-page.mjs`, `ops/prompts/_rules.md` and the overview headline.
- **2026-12-30** · Dedicated-or-shared pilot, fourth round. The verify desk settles a flagged answer by itself: it reads the pages
  again and confirms, corrects or removes the answer, under the existing evidence rules, checks and budget, and Simon hears only
  when it can't decide. No paid runs before 1 January. The pilot covers every vendor we list that sells managed dedicated
  inference; other kinds of product are left out, with the reason. One overview page: alphabetical, eight parts, no scores or
  ranking, headline only while the data supports it, and "Not stated" must never read as "shared".
- **2026-12-30** · Dedicated-or-shared pilot, third round: compare managed dedicated inference with managed dedicated
  inference (CoreWeave's Kubernetes findings are a labelled second view). No "X of 8" on public pages: list what is
  answered and what is open; the score is for our own use. "Vendor staff can get in" becomes the limit the vendor states.
  Every source is re-read monthly, free; a changed or missing one flags the answer. Added Fireworks AI, Hugging Face and
  Baseten, the managed dedicated products with the most search views.
- **2026-12-30** · Dedicated-or-shared pilot, second round: change it and test Nscale Dedicated Inference. Only evidence about
  the dedicated product counts; other services are notes. "Customer's choice" becomes what you get by default and what
  changes if you ask; an unstated default is said; shared but kept apart says both; each gap is an open question. A low
  score alone doesn't end the idea; telling a buyer nothing new does. No new pages. `data/shared-parts/`.
- **2026-12-30** · Pilot on CoreWeave only: can public evidence show what is dedicated and what is shared? Eight parts, on its
  existing profile, labelled a pilot, no paid runs, usual evidence rules (`data/shared-parts/`). Lifts the feature pause
  for this one pilot; the rest of the proof ladder still waits for February 2027.
- **2026-12-30** · The MCP registry never falls behind the live server: each release is published to it automatically, with
  the access the box already had, and Simon is alerted only if the two versions differ for more than a day. vpc-config
  `mcp_registry.py`, `st-registry.timer`, `registry_check`.
- **2026-12-30** · Any change to our MCP tools must be visible to the people and AI tools using them: a changed tool
  definition always gets a new version number (`data/mcp-versions.json`, `tests/mcp-versions.test.mjs`, listed on
  `/mcp/`). We don't sign up to or claim anything on SealKeeper.
- **2026-12-28** · No answer rests on weak evidence. A page that says its content is AI-generated can't be a source; a blog,
  article, press or sales page can't be the evidence for a certificate or contract (`src/lib/source-kind.mjs`, enforced by
  the vendor schema, `source-check.mjs` and `render-text.mjs`). The claim checker lists every part it didn't check.
- **2026-12-28** · Simon keeps signing in to Claude monthly; no one-year token. Next sign-in by 26 January 2027.
- **2026-12-28** · The site shows what AI hosts haven't publicly proved. Three on-page tools: open questions
  (`/open-questions/`, `src/lib/open-questions.mjs`), shortlist links that show what has changed, and a claim checker
  (`/check-claim/`, `src/lib/claims.mjs`). No downloads, sign-up, tracking, stored user data, ranking, paid runs or new
  comparison pages. Say "no public evidence found", never that a vendor failed or refused. Lifts the 24 December feature
  pause for these three only.
- **2026-12-28** · "The vendor's evidence changed" and "we corrected our own record" are kept apart: every change row has
  a `cause` (`vendor`, `record` or null for not known). Never guess it. An open question's clock starts the day we first
  recorded no public evidence, and the page says so; a certificate we looked for goes in `data/no-evidence.yaml`.
- **2026-12-28** · Documents that don't name the product make one question per vendor, and data location leads the page.
  The claim checker says "We don't recognise this claim" when unsure and never guesses.
- **2026-12-28** · Alerts are three short lines: what's wrong, whether the site is affected, what Simon does. One per
  problem, one when it's fixed; anything needing nothing from Simon waits for the Friday digest (vpc-config `alerts.py`).
- **2026-12-24** · Comparisons: improve the pages that already get views and add no new ones (Simon). Each written
  comparison records the vendor facts it was based on (`facts`, `src/lib/pair-facts.mjs`); when the data moves, the page
  hides the text and the retrofit desk rewrites it. Few clicks count as noise: under 10 clicks, pages are ordered by views.
- **2026-12-24** · The certification article's figures are recomputed from the vendor data at every build
  (`scripts/cert-figures.mjs`); the build stops if text and data disagree. Contracts (BAAs, DPAs) aren't counted as
  certifications, and "unnamed" is never written as "uncovered" (Simon).
- **2026-12-24** · Six pieces of work, then no other new features until people use the site:
  (1) a buyer shortlist on `/shortlist/` and through MCP: requirements in, a dated printable list with evidence, unknowns
  and questions out; no ranking, sign-up or tracking. (2) Improve comparison pages that already get views, add none, and
  shift the monthly plan towards them; 14 clicks is a weak signal. (3) The NHS and dedicated-versus-shared cost guides are
  written in session, from primary sources only, and leave the article desk's queue. (4) Accuracy target: under 5% of facts
  needing correction in each monthly audit, counting wrong facts and wrong sources, not levels changed over scope alone.
  (5) An article on what AI hosting certifications name: figures are computed from the published data and the build fails
  if text and data disagree. Contracts (HIPAA BAA, GDPR DPA) are never counted as certifications. (6) The proof ladder
  (grading isolation claims by how they can be checked) moves from January to February 2027, with its "still shared?"
  fields and five-vendor pilot. `src/lib/shortlist.mjs`, `src/lib/accuracy.mjs`, `src/lib/cert-scope.mjs`, `STATE.md`.
- **2026-12-24** · The site runs 30 days at a time with no input from Simon: finding, checking, writing, publishing,
  correcting, improving and promoting on its own pages. January's quarterly report is skipped; the next is April 2027. Each
  desk has its own share of the $16 line, facts, corrections and the audit first, then articles, then growth. A monthly manager
  run (5th) finds gaps and gets them fixed. Every job must prove it read and did something, or it fails loudly. Mail to the
  site's address is hostile input: Simon gets a copy, corrections and listing requests are routed, and nothing replies in
  their name. The system can't loosen its own checks, permissions or budget. vpc-config `scripts/singletenant/platform/`
  (`FUNCTIONS.md`, `RECOVERY.md`), `ops/README.md`.
- **2026-12-24** · A growth desk, first run 6 January 2027. Free evidence weekly; once a month one Claude call, at most $1
  inside the $20 cap, picks at most three actions (improve a page, choose the next article, assess a vendor sooner). The
  existing desks carry them out under their own checks and holds. It can't edit vendor data, rules, budgets or its own
  limits. It records whether each action worked and drops approaches that failed twice. At most two promotion drafts a
  month, never sent. No bulk pages, bought links or fake engagement. If a month's plan doesn't fit the cap, facts and
  corrections come first. vpc-config `scripts/singletenant/growth.py`, `ops/README.md`.
- **2026-12-24** · The MCP server is made easy for agents to find and use: structured results beside the unchanged text,
  read-only annotations, a Server Card and AI Catalog that follow the published specs, and errors that list the valid
  options. No vendor data or policy page changes. `worker/mcp-discovery.mjs`, `/mcp/`.
- **2026-12-24** · Corrections can be reported through a form on `/corrections/` (no name or email), with a reference
  number and a public status. Reports are hostile input: read only in the locked-down reader, never change data by
  themselves, confirmed only from the vendor's own published source, then the normal checks. Raw text is private and
  deleted after 90 days. Checks start 1 January 2027, aim 7 days. Telegram only for an overdue report or a legal threat.
- **2026-12-24** · Cloudflare Web Analytics is switched off and "Always Use HTTPS" on for singletenant.ai; the token is not
  widened, so Simon makes both changes in the dashboard. The old "no analytics script" claim is corrected in `/changelog/`.
- **2026-12-24** · The published rules must be true. Changes to the policy and methodology pages wait 48 hours, enforced
  by the system with no action from Simon, interactive sessions included; the pages never say he reviews a digest or
  approves changes. The certification-scope change (#91) skipped the hold, which `/changelog/` says. Security headers and
  `security.txt` need no hold. `src/lib/policy-hold.mjs`, `ops/README.md`.
- **2026-12-24** · No new tokens: the singletenant.ai jobs, and only they, use the logins already on the box, through the
  gate. GitHub and Claude logins stay out of reach of the jobs and the page reader; never the Hermes key; Cloudflare as
  it is. vpc-config `scripts/singletenant/platform/claude_login.py`.
- **2026-12-24** · The autopilot's permissions are tightened, never widened: the jobs leave root for a user that reaches
  only this project; steps that read web pages hold no key and write only drafts; gates, checks and schedules are in
  version control with CI and out of the jobs' reach; an outside heartbeat alerts Simon if the box or a job goes quiet.
  vpc-config `scripts/singletenant/platform/`, `ops/README.md`.
- **2026-12-24** · The first-Saturday `monthly` run is turned off now, before 2 January (timer disabled; code, prompt and
  unit kept). If the discovery desk's first run (5 January) fails, Telegram says so at once. Replaces the 2026-12-19
  stopgap line. vpc-config `alert-first-discovery` in the state folder, `desk-lib.sh` `desk_outcome`.
- **2026-12-24** · No paid desk runs before 1 January: the article, retrofit and discovery desks wait for that date, as
  the verification desk does. vpc-config `autopilot.sh`, `not-before-<desk>`.
- **2026-12-24** · After a merge, 15 `/version.txt` reads in a row must match the new commit before the smoke test.
  vpc-config `deploy-lib.sh` `wait_live`.
- **2026-12-24** · singletenant.ai runs autonomously: Simon doesn't review or approve PRs. Claude's own PRs merge to
  `main` (a production deploy) once all CI checks pass. A comment no longer stops a merge: resolve it, then merge on
  green. Simon is contacted only for new spend, DNS, secrets, permissions or loosening a check, as one yes/no question
  on Telegram; reports never end with PRs for him to review. Replaces the "stop on any comment" rule of 2026-11-24.
- **2026-12-24** · Approved: the source check counts a source dated today as re-read (PR #91).
- **2026-12-24** · Every certification records a scope (product, service, company or unclear), separate from its
  evidence level: level is the strength of the evidence, scope is what it covers. A level is never lowered for scope
  alone; an unclear scope quotes the source; the build fails without one. MCP `search_vendors` lists product-scope
  matches apart and unclear scope under unknown. /methodology/#cert-scope, repo PR #91.
- **2026-12-24** · No paid audit runs for this work; any needed wait until 1 January 2027. The re-checks of facts
  dated 5 December (60-day line 3 February) are spread across January by the verify desk, within the $20 cap.
- **2026-12-24** · Citation tracker paused before its first run (timer disabled; code and `questions-v1.json` kept);
  replaced by a free monthly AI-traffic report from Cloudflare analytics (4th, 08:40), private, which says plainly that
  bot visits are not citations and reminds Simon to check Bing AI Performance and Search Console Generative AI by hand.
  Future option: one OpenRouter key, web search engine "native" for every model. Replaces the citation-tracker line
  below. `ops/README.md`.
- **2026-12-24** · Full accuracy audit of every fact outside the December sample ($4 cap), published separately on
  `/accuracy/`; failures corrected or marked unknown and logged. Once an OpenAI or Gemini key exists, that model is the
  audit's second reader; until then `/accuracy/` says Claude models do the checking. `/methodology/#accuracy-audit`.
- **2026-12-24** · Goal: the most credible, verifiable reference on single-tenant AI hosting, for people and agents;
  credibility beats traffic or revenue ("agent-readiness" brief). YAML stays the single source of truth; "unknown"
  means unconfirmed, never "no". `OWNERSHIP.md` mission; `CHANGELOG.md` Phases 0 to 4.
- **2026-12-24** · Each phase of the brief goes on its own branch and merges as soon as its gates pass (no 48-hour
  wait for these phase PRs; the label stays `autopilot-48h` for the record). PRs #82 to #86.
- **2026-12-24** · `robots.txt` says `Content-Signal: search=yes, ai-input=yes, ai-train=yes`; the editorial policy
  says training is allowed and the site blocks no crawler. `public/robots.txt`, `/editorial-policy/#ai-use`.
- **2026-12-24** · `last_verified` is the oldest check date among a record's current facts, derived at build, never
  typed. The build fails on a fact with no source, a future date, or a fact more than 60 days past its check; an
  overdue fact is re-checked or marked unknown, never re-dated. `/methodology/#last-verified`, `scripts/data-gates.mjs`.
- **2026-12-24** · Structured change log (`data/changes.yaml`, `/data/changes.json`, RSS) and a JSON Schema for
  `vendors.json` with additive changes only; a breaking change to `vendors.json` needs Simon. `/data/`.
- **2026-12-24** · Monthly accuracy audit: a fresh AI session checks 20 random facts against their sources only;
  results, failures included, are published at `/accuracy/`, which says plainly the audit is done by AI; errors are
  corrected and logged. `singletenant-autopilot@audit.timer` (3rd, 08:10).
- **2026-12-24** · Markdown twins of vendor, jurisdiction, guide and methodology pages (noindex), served on
  `Accept: text/markdown`; a read-only MCP server at `/mcp` (no login, no writes, no caller data; logs tool, filters,
  time), listed in the official MCP registry as `ai.singletenant/vendors`. It never ranks or recommends.
- **2026-12-24** · Citation tracker: 20 frozen buyer questions (v1) asked monthly to ChatGPT, Claude, Gemini and
  Perplexity through their APIs with web search, $5 a run at most, inside the $20 monthly cap (other APIs' spend now
  counts in `spend.py` as `api_usd`); engines without a key are skipped; reports stay private (vpc-config).
  `singletenant-autopilot@citations.timer` (4th, 08:40).
- **2026-12-20** · "Needs work" PRs don't sit: the daily health run lists any PR whose latest reviewer verdict is
  "needs work" and older than 72 hours in the Friday digest; every interactive session checks for them at start-up and
  fixes them before new work; one still unfixed 14 days after the verdict is closed with a `[autopilot]` note and logged
  in the digest. Built with the reviewer, after the first real article run.
- **2026-12-20** · Article desk gets a planner step before the writer, built after the first real article run (22 Dec):
  Sonnet, $0.25 cap, writes an outline file (target queries from `docs/keyword-map.md`, required primary sources,
  requirement-map rows, dated facts to include). The writer writes only from that outline, and the second reader also
  checks the article delivers it. The 1.5x headroom check covers the whole run (planner plus writer, 1.5 x $1.75) before
  the planner starts, so a run never stops between the two.
- **2026-12-20** · PRs from interactive sessions are reviewed before they get `autopilot-48h`, built after the first
  real article run: a read-only reviewer subagent in vpc-config's Claude Code setup (no edit or write tools) checks the
  diff against the stated intent and this file, and posts a short verdict on the PR starting `[autopilot] Review:`
  (so it isn't read as an objection). "Needs work" means no merge label until it's fixed and re-reviewed, and the 72h
  default labeller skips those PRs. Scheduled desks keep their own gates.
- **2026-12-20** · Cornerstone pages are protected from MERGE and RETIRE: `what-is-single-tenant-llm-hosting` and any
  page linked from the homepage or the nav. The retrofit sources them (vendor documentation, standards bodies'
  definitions of multi-tenancy and isolation, our methodology) and never deletes them; if one can't reach 2 primary
  sources, it opens a 48h PR with what it found and the digest lists the gap. List: `data/protected-pages.yaml` plus
  the live homepage's links (all pages count as protected if it can't be read); a test keeps them out of
  `data/redirects.yaml` (PR #80; vpc-config `autopilot.sh retrofit`).
- **2026-12-20** · Per-run budget flags are soft (a $0.01 cap spent $0.10), so before any run the spend guard requires
  headroom of 1.5x that run's cap below the $16 pause line, and the ledger records actual against capped cost per run;
  overshoots show in the Friday digest (vpc-config `spend.py`, `digest.py`). To fit Tuesday's first real article run,
  the article desk's cap is now $1.50 (was $3; the 19 Dec dry runs cost $0.66 and $0.83).
- **2026-12-20** · No page stays without primary sources, because the homepage promises every fact links to one. In
  the retrofit, pages under 2 primary sources go first (`what-is-single-tenant-llm-hosting` and `why-not-verified`)
  and must reach 2 (`substance-gate.mjs --retrofit`, PR #79). A page that can't be sourced is merged into a sourced
  page or retired, with a 301 in `data/redirects.yaml` (PR #80), as a 48h PR either way. Applied by the retrofit desk.
- **2026-12-20** · Accepted: highest search traffic first (ties: oldest); older pages exempt from the 5-source and
  mapping-table bars (now: at least 2 sources); the second reader reads twice and only agreed flags count; version
  names ("the November 2024 update") and FCA Handbook references are not numeric claims or deadlines.
- **2026-12-20** · Standing rule: when the writing rules or the substance gate change, existing content is brought up
  to the new rules automatically, oldest-traffic-first, as separate 48h PRs, at most 3 a week so new content isn't
  crowded out, without asking Simon. Applied by the retrofit desk (vpc-config `autopilot.sh retrofit`,
  `retrofit_queue.py`; Mon/Wed/Fri): it re-checks every published page when the rules fingerprint changes, highest
  Search Console traffic first (ties: oldest first), one PR a run, label `desk:retrofit`. Existing pages are held to
  every rule except the new-piece bars (5 primary sources, a mapping table): `substance-gate.mjs --retrofit`, PR #79.
  CI follows this since 24 Dec: `substance-gate.mjs <base>` holds a page already published on the base to that bar, and
  new pieces, stubs and drafts to the full one. Until then it used the full bar for every page, so no retrofit PR for a
  page with under 5 sources or no table could have merged.
- **2026-12-20** · Retrofit everything published under the old rules: the UK public sector and FCA guides, the three
  PTU, Bedrock and throughput guides, and the six older articles. FCA guide first, by hand (PR #81); the rest by the
  retrofit desk.
- **2026-12-20** · Standard and legal identifiers (DCB0129/0160, ISO 27001, SOC 2, Article 9, DSPT and the like) are
  names, not numeric claims, and need no link of their own. Substance gate, PR #79; spec 5.1.
- **2026-12-20** · Articles link each source once per section and refer back to it after that; each vendor profile is
  linked once per article. Gate (fails a repeat) and writer rules, PRs #79 and #80; the second reader accepts refer-backs.
- **2026-12-20** · Named bodies are named exactly as the source names them, or quoted; never a vague paraphrase. Writer
  rules (#80) and the Haiku second reader (vpc-config `autopilot.sh`), which rejects a vague name.
- **2026-12-20** · Dated facts (deadlines, effective dates) carry "as of <date>" and a `dated_facts` entry; the
  verification desk re-checks each within 7 days of its date (vpc-config `dated_facts.py`, digest). The DSPT
  31 December 2026 deadline is the first case. Gate and schema #79, writer rules #80.
- **2026-12-20** · Unsourced judgements only when labelled "our reading", at most 2 an article; the gate counts them and
  the second reader rejects an unlabelled one. PRs #79, #80; vpc-config `autopilot.sh`.
- **2026-12-20** · If a key source can't be read, the writer retries it with `scripts/render-text.mjs` (Chromium, then
  Firefox) before writing around the gap. Writer rules, PR #80.
- **2026-12-20** · Confirmed: broken outbound links arrive as 48h fix PRs from the daily health run, not as digest lines
  (restates 2026-12-19; proved by a dry run with empty state that reached "would open a 48h link-fix PR" for the ICO
  link, which is already fixed in PR #78).
- **2026-12-19** · Broken links in our own content are fixed, not just reported. The health run finds the source's
  current URL, or an archived copy if the page is gone, opens a fix PR on the 48h route and lists it in the digest.
  The first was the ICO transfers link on the UK public sector guide (#78).
- **2026-12-19** · The brief desk stays model-free ($0). A brief is published only when it has at least 3 items;
  otherwise the items carry into the next week's brief and the digest logs "skipped: too few items".
- **2026-12-19** · Next after the brief desk: the substance gate (spec 5.1, with fixture tests), then the article desk
  with the weekly volume limits (Wednesdays 07:40). Topics: the remaining stub guides first, then the keyword-map
  backlog. One article goes end to end as a dry run, then one real run, before the timer is enabled.
- **2026-12-19** · Stacked PRs: the health run merges a PR's base first when one PR is built on another (#70 before
  #71), and nothing is closed by hand. vpc-config `deploy-lib.sh` `order_stacked`, `autopilot.sh` `merge_qualified`.
- **2026-12-19** · Verification second pass: a claim the first reader can't confirm is re-checked by Sonnet (capped at
  $0.10 a run) before it counts as unconfirmed. Claims still unconfirmed go to a source-upgrade queue for the
  discovery desk instead of waiting for the day-50 warning. The Friday digest reports the confirmation rate.
  `docs/SOURCE_UPGRADES.md`, #70, #71.
- **2026-12-19** · Escalation routing comes before the brief desk: urgent items only on Telegram, everything else in
  the Friday digest, and no more daily "all checks pass" messages. vpc-config `desk-lib.sh` `notify`.
- **2026-12-19** · Verification desk details: the 4 pricing sheets (`data/pricing/`) are in its rotation from version
  1; it must be live well before 24 Jan; Telegram only on a second consecutive failure, plus one message when it goes
  live. Built in #70 and vpc-config `autopilot.sh verify`.
- **2026-12-19** · The first-Saturday `monthly` run on 2 Jan stays as a stopgap. It is retired the day the discovery
  desk goes live, with a line here. vpc-config `singletenant-autopilot@monthly.timer`.
- **2026-12-19** · Phase 1 desks spec (#53) reconfirmed. Build order: verification desk (live before any profile
  reaches day 50), then the 80% pause and desk kill switches, discovery desk with Exoscale, Infercom and Nscale, brief
  desk (first brief may slip to 1 Jan), substance gate, then the article desk (first run once the gate passes its
  tests). Build in interactive sessions where possible, to save the cap. `docs/SPEC_phase1_desks.md`.
- **2026-12-19** · This ledger: every Simon decision gets a dated line here in the same session, with a PR. Desks and
  interactive sessions read it at start-up. `OWNERSHIP.md`, `ops/prompts/_rules.md`.
- **2026-12-19** · Merge conflicts in the changelogs and spec are resolved by the runs as PRs merge. No Telegram alert
  for a rebase. vpc-config `deploy-lib.sh`, Friday digest.
- **2026-12-19** · Every PR a Claude session opens gets `autopilot-48h` at creation unless it is for Simon's review
  (`autopilot-hold`). The daily health run labels any PR open 72 hours with no merge label. `ops/README.md`.
- **2026-12-19** · #55, #57, #59 and #60 approved (labelled `autopilot-48h`).
- **2026-12-19** · Compare pages: index only pairs with search impressions or keyword-map volume, each with a 2–3
  sentence sourced verdict first. The rest stay noindex. Started with Modal vs RunPod, Baseten vs Modal and Databricks
  vs Together AI (#67).
- **2026-12-19** · Vendor pricing sections for RunPod, Modal, CoreWeave and Baseten, as the first slice of the
  pricing tracker in its data structure (`data/pricing/`, #67).
- **2026-12-19** · If a desk run would trip the 80% pause, its work moves to an interactive session. The Friday digest
  shows the projected month-end spend.
- **2026-12-19** · Keyword research: up to $1 of DataForSEO, counted against the cap (`docs/keyword-map.md`, #66).
- **2026-12-19** · Mission statement, used at the top of /about/, in `OWNERSHIP.md` and as every desk's brief, ending
  "there is no paid placement" (replaces "nothing is paid for"). New homepage hero (#65).
- **2026-12-14** · Saturday `apply` run retired after its last run on 19 Dec (the verification desk replaces its
  rotation). vpc-config `singletenant-autopilot@apply.timer`.
- **2026-12-14** · Decide and log: if the methodology or editorial policy answers a question, the runs decide it and
  log it. Simon is asked only about accounts, money, legal, or anything sent in his name. `OWNERSHIP.md`.
- **2026-12-14** · Vendor-reply email through Resend's free tier; Workers Paid declined. `docs/OWNER_ASKS.md`.
- **2026-12-14** · Hugging Face copy of the dataset dropped. `docs/AUTHORITY.md`.
- **2026-12-14** · Zenodo through its GitHub integration (Simon enables the repo; no token): a `data-*` release at
  most every 28 days. `docs/AUTHORITY.md`.
- **2026-12-14** · Standing approval for up to two PRs a month from Product-nomad to genuinely relevant third-party
  lists. `OWNERSHIP.md`.
- **2026-12-14** · Template replies to vendor listing requests are sent by the runs, signed "singletenant.ai
  editorial", never in Simon's name, with no promises on timing, placement or outcome. `OWNERSHIP.md`.
- **2026-12-12** · Phase 1 desks spec (#53) approved: "go on #53, start the week of 14 Dec". Not recorded at the time;
  recorded and reconfirmed 19 Dec.
- **2026-12-12** · No newsletter: the weekly brief is a page and an RSS feed only (Content Plan decision 10.3).
- **2026-12-12** · Articles auto-merge once every gate, including the substance gate, passes (Content Plan 10.2).
- **2026-12-12** · No hands-on testing: content never claims testing that didn't happen; reviews are desk research and
  say so (Content Plan 10.1).
- **2026-12-12** · Spend cap: $20 a month across all autonomous runs, Claude and DataForSEO together; interactive
  sessions don't count (Content Plan 10.1; was $40 Claude and $20 DataForSEO).
