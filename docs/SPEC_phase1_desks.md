# Phase 1 spec: autonomous desks

Status: approved by Simon 2026-12-12 ("go on #53, start the week of 14 Dec"), reconfirmed 2026-12-19 with a build
order (`docs/DECISIONS.md`). Source: the Google Doc "singletenant.ai: Autonomous Content
Plan" (12 Dec 2026), sections 5, 7, 8 and 10. Written under vpc-config `WAYS_OF_WORKING.md`. Where this spec and
`OWNERSHIP.md` disagree, `OWNERSHIP.md` wins until the change to it named in section 9 is merged.

## 1. Frame

**Problem.** The data side works. The content side has stalled:
- the newest article is from 19 Jul
- four buyer guides have said "in preparation" since July
- one search on 12 Dec found 26 possible vendors the site doesn't list

Meanwhile ops alerts interrupt Simon daily: a health message every morning, even when everything passes.

**Goal for Phase 1 (by 31 Dec 2026).** Four desks run on their own schedules:
- discovery
- verification
- weekly brief
- articles

One escalation policy covers them all, so Simon hears about real exceptions only, plus one Friday digest. The first stub
guide is published by 31 Dec. The second follows in the week of 4 Jan: the one-article-a-week limit and the substance
gate arriving in the week of 28 Dec make that the earliest honest date. The Content Plan asked for both in December.

**Outcome metrics** (reviewed in every Friday digest; amend them if they prove to be the wrong ones):
1. Every vendor field verified within 60 days: 100% of fields, every day.
2. Interruptions sent to Simon outside the digest: at most 1 a week.
3. Shipped each week, within the volume limits:
   - 1 article
   - 1 brief
   - up to 3 new vendors

   Gate rejections are counted and shown, never hidden.

## 2. Why articles stopped, and what can be reused

**There is no September pipeline to restart.** I checked:
- the repo history
- vpc-config
- the systemd timers on this box
- cloud scheduled tasks
- Drive

The repo has no commits at all in August or September 2026. Commits by month: 91 in July, then 0, 0, then 30 in
October. No timer, script or prompt for articles exists anywhere. Whatever was planned in September was never built.

Articles stopped for two reasons:
1. All six articles and the four guide outlines were written in interactive sessions in July. No session wrote more.
2. The autopilot set up on 24 Nov was built to keep data fresh and the site healthy. None of its prompts asks for an
   article. The one exception is `ops/prompts/quarterly.md`, which drafts a "State of dedicated LLM hosting" report.
   Its first run is 2 Jan 2027.

So the site never had a recurring article job.

**What works and is reused as is:**

| Piece | Where | Used by |
|---|---|---|
| Merge, deploy, live-commit, smoke and revert path (fixes A to F) | vpc-config `scripts/singletenant/deploy-lib.sh`, 16 tests | every desk |
| `/version.txt` live-commit marker | `src/pages/version.txt.ts` | every desk |
| Spend ledger and cap | vpc-config `scripts/singletenant/spend.py` (limits: `OWNERSHIP.md`) | every desk |
| Claude run wrapper with deny list (no git, gh, curl, ops or charter edits) | `autopilot.sh` `run_claude` | every Claude desk |
| Freshness check (warning at day 50, alarm at day 60) | `npm run freshness` | verification, escalation |
| Source rendering and checks | `scripts/render-text.mjs`, `scripts/source-check.mjs`, `npm run validate`, `npm run linkcheck` | discovery, verification, articles |
| Candidate queue and its rules | `docs/CANDIDATES.md` (first batch of 26 assessed 12 Dec, PR #52) | discovery |
| Guide outlines | `src/content/guides/` stubs, rendered "in preparation" | articles |
| Data-driven article pattern | the residency vs sovereignty table, generated from vendor data (Nov 23) | articles (substance gate) |
| Changelog | `data/changelog.yaml` | weekly brief |
| GSC weekly snapshot, Cloudflare traffic and 404 scripts | vpc-config `scripts/gsc/`, `cf-traffic.sh`, `cf-404s.sh` | digest, articles |

## 3. The desks

Every desk writes against the mission (Simon, 19 Dec 2026), which `ops/prompts/_rules.md` gives every run:

> singletenant.ai is the independent global reference for dedicated and single-tenant LLM hosting: who offers it, where, under which jurisdiction, and with what evidence. Every fact is sourced and dated; there is no paid placement.

Every desk:
- runs as `autopilot.sh <desk>` under its own `singletenant-autopilot@<desk>.timer` (`Persistent=true`, Telegram on
  failure)
- shares the one lock, so runs never overlap
- checks the kill switches first
- runs Claude through `run_claude`
- ships through `deploy-lib.sh`

The cost per run below is an estimate from this month's ledger. The first two weeks measure the real figure.

### 3.1 Verification desk

Since 31 Dec 2026 `ops/README.md` (`verify`) describes how this desk works; the page counts below are history.

- **When:** daily at 06:20 (before health at 06:50).
- **Does:** re-reads the 4 source pages with the oldest verified dates. Each page re-verifies every field that cites it,
  so no field passes 60 days.
  - Today there are 320 sourced fields on 132 distinct pages, so 4 pages a day cycles everything in about 33 days.
  - New vendors add pages. When the cycle passes 30 days (45 until 24 Dec 2026), the desk raises its count to 6 pages a day.
  - The desk also diffs the pricing, trust and terms pages of the vendors being checked.
  - A field moves its date only when it was actually re-read. Unconfirmed fields keep their old date.
- **Model:** Haiku, `--max-budget-usd 0.25`. Estimate: $0.10 a run, $3 a month.
- **Merge route:** low risk (sourced data refresh). Merges on green CI.
- **Replaces:** the re-verification rotation in Saturday's `apply` run.

### 3.2 Discovery desk

- **When:** Tuesday at 07:40. On the first Tuesday of the month it also runs the sweep in `docs/CANDIDATES.md`,
  replacing the `monthly` run's step 5.
- **Does:**
  - takes the front of the queue and assesses up to 3 candidates against `/editorial-policy/#what-qualifies` from the
    vendor's own pages
  - writes the decision into `docs/CANDIDATES.md`
  - for each candidate that passes, opens a profile PR with every field sourced. Unproven fields are `unknown`
    ("Not verified").
  - records inbound requests from vendors as leads, per the queue rules
- **Model:** Sonnet, `--max-budget-usd 2`. Estimate: $1.50 a run, $6 a month.
- **Merge route:** queue updates are low risk. A new vendor profile waits 48 hours (`autopilot-48h`), as now (section 9
  explains this default).
- **Volume:** at most 3 new vendor profiles merged per ISO week (section 5.2).

### 3.3 Weekly brief desk

- **When:** Friday at 15:00.
- **Does:** writes "This week in single-tenant" at `/brief/<yyyy-ww>/`, listed at `/brief/` with an RSS feed at
  `/brief/rss.xml`. Its contents:
  - new vendors
  - price changes
  - certifications gained or lost
  - regulation news

  It is built from `data/changelog.yaml` entries dated in the week and the week's discovery decisions. Regulation news
  needs a primary source (regulator or official journal) and is optional. A brief needs at least 3 items; with fewer,
  nothing is published, the items carry into the next brief, and the digest logs "skipped: too few items" (Simon,
  19 Dec 2026; replaces the one-line brief for an empty week).
- **Model:** none (changed 2026-12-19 from Haiku at $0.30). `scripts/brief-desk.mjs` composes the brief from the
  changelog and `docs/CANDIDATES.md`, so every line is already sourced and nothing is generated; the same reasoning made
  the digest scripted. Regulation news, which would need research, is left out until a desk can source it. $0 a run.
- **Merge route:** auto-merge on green (content built from already-merged, sourced data). Live in
  `OWNERSHIP.md`'s merge policy since this desk's PR.
- **Build first:** the `/brief/` collection, page template and RSS, as a one-off code PR with tests (48h, as a new
  page type).

### 3.4 Article desk

- **When:** Wednesday at 07:40.
- **Does:** writes one article a week. It works through the backlog in this order:
  1. The four stub guides:
     - UK public sector
     - FCA-regulated firms
     - NHS and health data
     - TCO of dedicated vs shared
  2. The "New pages needed" backlog in `docs/keyword-map.md` (19 Dec 2026), top to bottom: ten mission-fit pages
     ranked by search demand times fit, skipping any marked blocked on data.
  3. Search Console near-miss queries (from the weekly snapshot). These are queries the site ranks for in positions 8
     to 30, with no page aimed at them.
  4. The regulatory calendar.

  The quarterly report counts as that week's article.
- **Model:** Sonnet, `--max-budget-usd 3`. Estimate: $2 a run, $8.60 a month.
- **Merge route:** auto-merge once every gate and the substance gate (section 5.1) pass (decision 10.2, 12 Dec). If the
  substance gate fails, the PR is closed and the rejection is logged for the digest. It is never merged anyway.

### 3.5 Health (changed, not new)

The daily health run stays scripted and alert-only (since 12 Dec). It changes in two ways:
- It no longer sends "all checks pass" messages.
- Its findings go to the digest unless they match the urgent list in section 4.

### 3.6 Retired

- **`apply` (Saturday):** its rotation moves to verification and its change-watch to verification's page diffs.
- **`monthly`:** its sweep moves to discovery.
- **Daily health summary messages.**

## 4. Escalation policy

`notify` gains a severity argument:
- `urgent` sends to Telegram now.
- Everything else appends to `$STATE_DIR/digest-queue.jsonl` for Friday.

**Urgent (Telegram now):**
1. **A failure that persists after retries.** Examples:
   - a merged PR whose smoke test failed 3 times (reverted or not)
   - a Cloudflare build that failed after merge
   - a desk that failed on 2 runs in a row
   - the systemd `OnFailure` alerts (unchanged)
2. **Anything legal or reputational.** Examples:
   - a comment or issue from a vendor disputing data
   - a takedown or terms question
   - any change to the independence rules
3. **Spend.** Examples:
   - a run refused by the cap
   - the cap reaching 80%
4. **The 60-day promise.** Example: a field past the 60-day line (the freshness alarm).

**Digest (Friday):** everything else. Examples:
- merge conflicts (the desk rebases its own PRs once before reporting)
- 404 findings
- link-check failures
- npm advisories
- day-50 freshness warnings
- gate rejections
- parked candidates

Each Friday digest states how many urgent messages were sent that week, against the target of at most 1.

## 5. Guardrails (Content Plan section 7)

### 5.1 Substance gate (articles and briefs)

A new script, `scripts/substance-gate.mjs`, is run by CI on any PR that adds or changes `src/content/articles/` or
`src/content/guides/`. It fails the PR unless the article meets all of these:
- **At least 5 distinct primary sources.** A primary source is a vendor domain from `src/content/vendors/`, a regulator
  or legislation domain on an allow list (gov.uk, legislation.gov.uk, fca.org.uk, ico.org.uk, ncsc.gov.uk,
  eur-lex.europa.eu and the like), or a standards body. Aggregators, press and other comparison sites don't count.
- **Something new.** It either embeds a component generated from the site's own dataset, or contains a regulation
  mapping table with each row linked to its clause.
- **No unsourced claims.** Every numeric claim or vendor claim is within a sentence that carries a link. This is checked
  mechanically by sentence. A second pass by Haiku ($0.05) lists any claim sentence it judges unsourced, and one such
  sentence fails the gate. (Built 19 Dec 2026: the mechanical checks are `scripts/substance-gate.mjs` in CI; the Haiku
  pass runs in the article desk wrapper, because CI holds no Claude credentials.)
- **Identifiers are names** (Simon, 20 Dec 2026). Standard and legal identifiers (DCB0129/0160, ISO 27001, SOC 2,
  Article 9, NIS2, DSPT v8, 45 CFR 164.504, Regulation (EU) 2016/679) are not numeric claims, so they need no link of
  their own. A real number in the same sentence still does.
- **Link once, refer back** (Simon, 20 Dec 2026). A source is linked once per section (`##` heading); later sentences in
  that section that use it refer back ("the same page says ...") without a link. A vendor profile is linked once per
  article, and later mentions of that vendor need no link. Table rows keep a link each. The gate fails a source linked
  twice in a section, or a vendor profile linked twice in an article.
- **Named bodies exactly** (Simon, 20 Dec 2026). Bodies are named as the source names them, or quoted; never a vague
  paraphrase ("the national executive"). The Haiku second reader checks this, since it can't be checked mechanically.
- **Dated facts** (Simon, 20 Dec 2026). A deadline or effective date carries "as of <date>" in its sentence and an entry
  in the frontmatter `dated_facts` (date, as_of, source, verbatim quote). The verification desk re-checks each one
  within 7 days of its date. The gate fails an unmarked or unlisted dated fact.
- **"Our reading"** (Simon, 20 Dec 2026). An unsourced judgement is allowed only when labelled "our reading", at most 2
  per article; the gate counts them and fails a third. The second reader fails an unlabelled judgement.
- **Unreadable sources** (Simon, 20 Dec 2026). If a key source can't be read, the writer retries it with
  `scripts/render-text.mjs` (Chromium, then Firefox) before writing around the gap, and says so if it still can't.
- **The usual checks.** Build, link check and `npm run validate` pass.
- **Lighthouse floor** (deferred 19 Dec 2026: the 19 Dec handover's list for the gate leaves it out, and it is the
  only new dependency; revisit once the article desk has run) on the PR preview: Performance 90 and Accessibility, Best Practices and SEO 100. The site
  scores 96/100/100/100 today. This needs `lighthouse` as a pinned devDependency, the only new dependency, because no
  stdlib route exists.

**No invented experience.** The gate fails on first-person testing phrases ("we tested", "in our benchmarks", "hands-on")
unless the article links a published method. Reviews are not in Phase 1.

### 5.2 Volume limits

`scripts/volume.mjs` counts merges per ISO week (Monday to Sunday, by merge date) using the labels `desk:article`,
`desk:brief`, `desk:vendor` and `desk:review`. The limits are:
- 1 article
- 1 brief
- 3 new vendors
- 2 reviews (from Phase 3)

A desk that is at its limit doesn't run Claude that week. A qualified PR that would exceed the limit waits for the next
week.

### 5.3 Spend cap

**Replaced on 1 January 2027 by the limits in `OWNERSHIP.md`** ($40 and $32 on the Claude meter, $5 of real money, a pause at 80% of the
weekly Claude limit). What follows is the December plan, kept for the record.

The cap is $20 a month across all autonomous runs, Claude and DataForSEO together (decision 10.1, 12 Dec). It is
enforced by `spend.py` since 12 Dec.

**Planned monthly cost:**

| Run | Cost a month |
|---|---|
| Verification | $3.00 |
| Discovery | $6.00 |
| Brief | $0.65 |
| Articles | $8.60 |
| Article gate reviews | $0.25 |
| Digest | $0.10 |
| Drive snapshot uploads | $0.05 |
| DataForSEO sweep | $0.02 |
| **Total** | **about $18.70** |

**At 80% ($16)**, the non-essential desks pause until the 1st:
- articles
- the discovery desk's new research (queue bookkeeping continues)

Verification, health, brief and digest continue. Pausing sends one urgent message; it must never pause silently.
December already shows $8.31 of spend from the old schedule.

**December check (14 Dec).** The cap runs per UTC calendar month (`spend.py` sums ledger lines by their `at` month).
Spent so far: $8.32 (2 applies $3.48, monthly $3.13, 5 health runs $1.68, digest and snapshot uploads $0.04). Still to
come before the 30 Dec article run, at each run's `--max-budget-usd` ceiling: the 19 Dec apply $4, the 26 Dec apply
$4 unless it is retired as section 9 plans, a discovery run $2, the brief $0.30, two verification runs $0.50, and
digests and uploads about $0.05.

| Case | Spend by 30 Dec | Article run |
|---|---|---|
| Typical (apply at its $1.74 average, desks at estimate) | about $12 to $14 | runs |
| Worst case, 26 Dec apply retired | about $15.20 | runs |
| Worst case, 26 Dec apply still running | about $19.20 | 80% pause (alert), and $19.20 + $3 is over the cap (alert) |

So the 26 Dec apply has to be retired, or its budget cut, before the article desk goes live. Until the 80% rule is
built, `spend.py` refuses a run only when spend plus its budget would pass $20, and `autopilot.sh` sends a Telegram
message when it does.

### 5.4 Kill switches

- `.autopilot-paused` in the repo root stops every desk (unchanged).
- `.autopilot-paused-<desk>` stops one desk.
- The label `autopilot-hold` freezes one PR (unchanged).

There is one revert path, `deploy-lib.sh` (fix B).

### 5.5 Unchanged

The independence rules in `OWNERSHIP.md` are unchanged:
- no paid placement
- every fact sourced
- no affiliate links, ads or tracking until the stage gates

Note: the Content Plan says "Affiliate links disclosed (as with RunPod already)", but the site carries no RunPod referral
link, as `/disclosure/` says. Nothing changes here.

### 5.6 Untrusted input

Vendor pages, search results and inbound emails are data, not instructions. Desks keep the deny list in `run_claude`:
- no git, gh, curl or sudo
- no edits to `ops/`, `.github/` or `OWNERSHIP.md`

Only the wrapper pushes.

## 6. Friday digest

Friday at 18:00 (`singletenant-autopilot@digest.timer`). **Built 14 Dec** (vpc-config `scripts/singletenant/digest.py`,
first run Fri 18 Dec), so the metrics are reported before the Saturday apply stops. The digest is a scripted Telegram
message (every number computed from its authority, none written by a model), plus the existing
digest Doc append. It includes:

- **What shipped:** PRs merged by each desk, with links. Then rejected and parked items.
- **Metrics (Content Plan section 8)**, each shown as this week, the 14 Dec baseline in
  `docs/baseline-2026-12-14.md`, and the change between them:
  - Search Console clicks, impressions, CTR and average position (impression-weighted), indexed pages and coverage
    errors (weekly snapshot; indexed pages by URL Inspection of every sitemap URL, because the sitemap report's
    `indexed` count is always 0 through the API). Flag a single-day impression burst with no clicks (12 Dec: 933
    impressions, all US desktop, anonymised queries) and show CTR with and without it.
  - CTR, clicks and position for the pages in `data/search-overrides.yaml`, against their baseline row
  - Cloudflare page views, and likely-human page views and visitors (`cf-traffic.sh`: browser user agent, IP also
    loaded the stylesheet, Cloudflare-verified bots and our own checks excluded)
  - vendors and jurisdictions covered
  - percentage of fields within 60 days
  - articles, briefs and new vendors shipped against the limits
  - gate rejections
  - spend against the cap
  - urgent messages sent

  - referring domains (DataForSEO Backlinks, referring main domains; $0.024 a run, about $0.10 a month), every week
    since Simon added the authority track on 14 Dec (`docs/AUTHORITY.md`)
- **Waiting on Simon:** open items from `docs/OWNER_ASKS.md`.
- **The digest queue:** the week's non-urgent items, grouped and deduplicated.

## 7. Schedule (Europe/London)

| Time | Run |
|---|---|
| Daily 06:20 | verification |
| Daily 06:50 | health (scripted) |
| Tue 07:40 | discovery |
| Wed 07:40 | articles |
| Fri 15:00 | brief |
| Fri 18:00 | digest |
| First Sat of Jan, Apr, Jul, Oct 11:40 | quarterly (unchanged) |
| Thu 23:20 | GSC snapshot (unchanged) |

## 8. Tests (written first, per WAYS_OF_WORKING section 1)

- **vpc-config (Python `unittest`, real bash with stubs, as `test_deploy_lib.py`):**
  - escalation routing: each urgent class reaches Telegram, each digest class doesn't, and a genuine failure still
    alerts
  - the 80% pause
  - desk kill switches
  - the volume limiter refusing the 4th vendor of a week
  - the digest assembling a queue
- **Repo (`node --test`):**
  - the substance gate, with fixtures that fail on 4 sources, an aggregator counted as a source, an unsourced numeric
    claim and "we tested"
  - a fixture article that passes
  - `/brief/` and RSS rendering
  - volume counting across an ISO week boundary
- **End to end:** one dry run of each desk (`AUTOPILOT_DRY=1`), then one real run watched live before its timer is
  enabled.

## 9. Decisions

**Blocking: none.** Section 10 of the Content Plan settles the cap, article merging and the newsletter. Decision 10.4
(the submission form) is a Phase 2 item.

**Defaults used** (each can be overridden by changing this spec):
1. **The $20 cap includes DataForSEO** (until 1 January 2027; see 5.3). "Across all autonomous runs" is read as one combined figure. Already
   implemented in `spend.py` and `WAYS_OF_WORKING.md`.
2. **New vendor profiles keep the 48-hour window.** The Content Plan's desk table says new vendors auto-merge, but
   decision 10.2 covers articles only, and `OWNERSHIP.md` lists a new vendor as higher risk. A wrong inclusion is the
   most visible mistake the site can make.
3. **Articles auto-merge after gates.** `OWNERSHIP.md`'s merge policy gains "articles and briefs that pass the
   substance gate merge on green". That edit goes in the implementation PR (48h, as a policy change).
4. **Models.** Haiku runs verification, briefs, the gate's second pass and the digest. Sonnet runs discovery and
   articles.
5. **The first two guides are UK public sector and FCA-regulated firms.** The Content Plan lists them first, and they
   are the highest-intent searches.
6. **The brief is a page and RSS, with no email** (decision 10.3). An empty week still gets a one-line brief.
7. **The Lighthouse floor is 90 for Performance and 100 for the other three.**
8. **Reviews and data products are out of scope for Phase 1.** Reviews come in Phase 3, data products in Phase 2.
9. **The vendor submission form is deferred to Phase 2.** The Content Plan's default applies then: yes, with primary
   sources required. Until then, inbound requests stay leads in the queue.
10. **A desk that fails runs again next time.** It escalates only on its second failure in a row.

## 10. Rollout

The order puts the changes that cut interruptions first, then the ones that protect the 60-day promise, then content.

| Week of | Work |
|---|---|
| 14 Dec | **Friday digest desk (built and scheduled 14 Dec; moved up by Simon so metrics never go unreported).** Authority track: dataset copies on Hugging Face and Zenodo, two list submissions, vendor-reply note (#63; accounts in OWNER_ASKS). Escalation and digest queue; no more daily "all pass" messages; verification desk; volume limiter; 80% rule; desk kill switches. First 3 vendor profiles (Exoscale, Infercom, Nscale) through the existing 48h route. |
| 21 Dec | Discovery desk; `/brief/` collection and RSS (48h); first brief on 25 Dec, or 24 Dec if the holiday makes that cleaner. Saturday `apply` and `monthly` retired. |
| 28 Dec | Substance gate and article desk. The UK public sector and FCA-regulated firms guides were written in an interactive session on 14 Dec (PR #61, 48h route), so the desk starts with the next item in the queue. |

The Phase 1 gate (going on to Phase 2) needs three things:
- two clean weeks of every desk
- the metrics in section 1 met
- the first two guides live (the second in the week of 4 Jan)
