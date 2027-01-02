# Autopilot operating model

How singletenant.ai runs itself. `OWNERSHIP.md` holds the mandate and the fixed independence rules; this file holds
the machinery. Adopted 2026-11-24 from Simon's autopilot brief (v1, 23 Nov 2026), merged into the 23 Nov ownership
model (ADR 2026-11-24 in `DECISIONS.md`).

## Schedule (Europe/London, systemd timers `st-job@<job>` on the Minisforum, all `Persistent=true`)

| When | Job | What it does |
|---|---|---|
| Tuesday 07:40; while the queue is being cleared, every day 07:40 and 13:40 | `discovery` | Discovery desk (`ops/prompts/discovery.md`, Sonnet, $1.50 cap; Simon, 2 January 2027). One lead a run, from the front of `docs/CANDIDATES.md` (`scripts/candidates.mjs`), from the vendor's own pages. A profile is published only when its pages in `data/must-read.yaml` were read to the end and two blind Sonnet readings, shown the rulebook, gave the same answers (`src/lib/new-vendor.mjs`); what they don't both confirm is "Not verified". Then the 48-hour hold. Daily only after a first run has worked, and weekly again once the queue is empty. Fact checks come first when the week's share is tight; one a day when the monthly audit's errors rise. The sweep for new vendors runs in the first week of the month. When no vendor is added it fixes 1 or 2 rows of `docs/SOURCE_UPGRADES.md`. |
| Daily 06:50 | `health` | Scripted checks: CI on `main`, outbound source links, live smoke test, 404s, npm advisories, late answers (`npm run freshness`: one Telegram when any answer is within two weeks of 60 days; a rebuild when the late list changes). Merges any `autopilot-48h` PR that has qualified (below). Findings never start a Claude run or a fix PR (since 2026-12-12). **Escalation (since 19 Dec 2026, spec section 4):** only urgent items reach Telegram (the live smoke test failing after its 3 attempts, the 60-day alarm, spend refusals and the 80% pause, a desk failing twice in a row, a comment or issue from anyone but the owner); everything else, including day-50 warnings, link and 404 findings and npm advisories, goes to the Friday digest. A clean day sends nothing. Also runs the dataset step (vpc-config `dataset-release.sh`, `docs/AUTHORITY.md`): a `data-*` release for Zenodo, or a low-route PR refreshing `dataset/`, at most every 28 days. Known scanner paths (`wp-*`, `.env`, `xmlrpc.php`, `phpmyadmin`, `.git` and similar) never count as 404 findings. |
| Thursday 23:20 | search snapshot | `snapshot`: Search Console and Bing, read-only, saved on the box (no Drive copy since 24 Dec 2026: it needed a login to all of Drive). |
| Wednesday 07:40 | `article` | One article or guide a week (spec 3.4): the wrapper picks the topic (remaining stub guides, then `docs/keyword-map.md`'s backlog, top to bottom), Sonnet writes it ($1.20 cap), then `scripts/substance-gate.mjs` and a Haiku second pass ($0.05) check it. Pass: a PR labelled `desk:article` that merges on green. Fail: no PR; the rejection goes to the Friday digest. Skips Claude when the week's article limit is reached (`scripts/volume.mjs`: 1 article, 1 brief, 3 new vendors a week). Kill switch `.autopilot-paused-article`. |
| Mon, Wed, Fri 10:40 | `retrofit` | Existing pages brought up to the current writing rules and gate (Simon, 20 Dec 2026), without asking. When the rules fingerprint (gate, `ops/prompts/article.md`, the second-reader prompt) changes, every published article and guide is re-checked, highest Search Console traffic (28 days) first: `scripts/substance-gate.mjs --retrofit` plus the Haiku second reader read twice. Pages with fewer than 2 primary sources go first and must reach 2; one that can't is merged into a sourced page or retired with a 301 in `data/redirects.yaml` (48h PR either way), except protected pages (`data/protected-pages.yaml` plus anything the live homepage or nav links to), which are always sourced and never deleted: if one can't reach 2 sources, the PR opens anyway and the digest lists the gap. A page that passes is recorded; one that fails gets one Sonnet run ($0.75 cap, `ops/prompts/retrofit.md`) and, if it then passes, a 48h PR labelled `desk:retrofit`. At most one PR a run and 3 a week; pages with an open PR wait. Pauses at 80% of the spend cap. Kill switch `.autopilot-paused-retrofit`. |
| Friday 15:00 | `brief` | Scripted, no Claude run (`scripts/brief-desk.mjs`): writes "This week in single-tenant" at `src/content/briefs/<yyyy-ww>.md` from the week's `data/changelog.yaml` entries and the declined or parked rows of `docs/CANDIDATES.md`, every line linked to its source. Each brief covers everything since the last one; with fewer than 3 items nothing is published, the items carry into the next brief and the digest notes "skipped: too few items" (Simon, 19 Dec 2026). One per week (an existing file is left alone); merges on green CI, then live at `/brief/<yyyy-ww>/` and in `/brief/rss.xml`. Kill switch `.autopilot-paused-brief`. |
| Friday 18:00 | `digest` | Scripted, no Claude run (vpc-config `digest.py`): what shipped, open PRs, and every metric against the 14 Dec baseline (Search Console clicks, impressions, CTR, position with bursts flagged; indexed pages; edge and likely-human views; referring domains; vendors; 60-day freshness; pieces shipped; the search-override pages; spend), then open asks. Telegram, with a copy on the box (no watch Doc copy since 24 Dec 2026). Since 2026-12-14. |
| Daily 06:20 | `verify` | The daily fact check. `scripts/verify-desk.mjs` takes the answers with the oldest dates and opens every source page each of them cites (up to 20 pages for the readers, plus up to 20 already settled ones that are only compared, free; about 400,000 characters read a day; a pricing sheet counts as one). An answer is judged on all its sources together: each source only has to back its own part, with a quote from that page. A part no source backs is flagged by its own words, and a source that both readers found backs nothing comes off the answer. A page that is word for word what two readers confirmed is only dated, for 60 days after that reading; then it is read afresh, so by day 120 at the latest. Since 2 January 2027 both seats are blind (`data/readers.json`, `seats`): Sonnet reads the whole text of every page twice, as two separate readings of the same questions (`verify-second.md` with the shared rules in `_reading.md`; no tools, each capped by `secondCap`), and for answers neither reading is told what we publish. `src/lib/blind-pair.mjs` puts the first reply in the form the judge checks. Only a correction report still has Haiku as its first reader (`verify.md`), because it has to compare our answer with the page. Every quote is checked against the page by script. An answer both readers give gets today's date, source by source: only on the pages both of them quoted (low route). If both leave the same part of our own wording open, the sources of the rest are dated and that part is flagged. An answer changes only when both readers give the same new one (a separate 48h PR); if they differ, ours stays and the digest says so. What stays open joins `docs/SOURCE_UPGRADES.md`; a page that couldn't be read in full only goes in the digest and is tried again after a week. Our own wording (notes, summary lines) is confirmed or flagged, never edited. It pauses for a few days when the month's use is ahead of plan, and while the weekly Claude limit is 80% used. |
| Saturday 07:40 (last run 19 Dec 2026) | `apply` | Retired after 19 Dec (Phase 1 desks spec). Weekly research and apply, the rotation re-verify of the 4 profiles with the oldest `last_verified` (7, with a $7 budget, while any profile is 45+ days old), search tightening, PRs, then the digest in the watch Doc. |
| Off since 24 Dec 2026 (was first Saturday 09:40) | `monthly` | Timer disabled, code kept (Simon). Content and SEO review, the 45-day re-verification sweep, metrics, outreach drafts, stage gates. |
| Wednesday 12:40 | `growth` | Growth desk (Simon, 24 Dec 2026; first run 6 January 2027). Weekly and free: Search Console and Bing figures from the Thursday snapshot's read-only copy, AI agent and MCP requests, corrections. Once a month it judges last month's actions, then one Sonnet call without tools ($0.40 cap) picks at most three from numbered lists: improve a published article or guide (`retrofit`, 48h PR), choose the next backlog topic (`article`), or assess a vendor sooner (`discovery`; timing only, never the outcome). An approach that failed twice is dropped. It writes no promotion (Simon, 1 January 2027). It edits nothing itself. Kill switch `.autopilot-paused-growth`. |
| Sunday 12:40 | `score` | The weekly test of the readers (Simon, 2 Jan 2027; "Better readers" below). Opens the pages where vendors would say it, turns new corrections into test cases, and scores a waiting version (at most one a week), or the live one once a month, on the test set (a reading is capped at $1 for Sonnet and $0.20 for Haiku; one that is cut off is thrown away and made again, five readings each). It changes data files only, on the low route. Kill switch `.autopilot-paused-score`. |
| 3rd of the month 08:10 (tried daily to the 10th until published) | `audit` | Accuracy audit (since 24 Dec 2026): 20 facts drawn with the month as seed; a fresh Haiku session sees only each claim and the whole text of its pages (at most three readings; facts whose pages don't fit are left out that month) and must quote the page; anything unsupported gets one Sonnet reading ($0.20 a reading, $0.30 for the second). Results go to `/accuracy/` on the low route; failures are listed for correction and in the digest. `scripts/accuracy-audit.mjs`. Target since 24 Dec 2026: under 5% of the month's facts need correcting (`errorRate`; wrong facts and wrong sources, not scope-only changes). `accuracy-audit.mjs settle` closes failures the desks have dealt with, daily and free. |
| 4th of the month 08:40 | `ai-report` | Free AI-traffic report (private, since 24 Dec 2026; replaced the citation tracker the same day): Cloudflare requests by named AI user agent, the pages they fetch most, `.md` and markdown-negotiated responses, `llms.txt`, data files and `/mcp` traffic, as daily averages against the 17 to 23 Dec baseline (vpc-config `ai_report.py`, `baseline-ai-2026-12-24.json`; report in vpc-config `reports/singletenant-ai-traffic/`, headline in the digest). Bot visits are not citations, and the report says so. Search Console Generative AI data is not available through the API, so it is not included; the report reminds Simon to check Bing Webmaster Tools AI Performance and the Search Console Generative AI report by hand. No model calls, no cost. |
| Mondays 04:17 (GitHub Actions) | `archive.yml` | Internet Archive copies of evidence pages (archive.org refuses this box). The daily health run merges the artifact into `data/archive.yaml` and reconciles `data/changes.yaml` with git history (vpc-config `data-sync.sh`), in one low-route PR. |
| First Saturday of Jan, Apr, Jul, Oct, 11:40 | `quarterly` | "State of dedicated LLM hosting" data report from the site's own dated history. January 2027 is skipped; next April 2027, on that month's retrofit and discovery money. |
| Daily 08:00 | `mail` | Free, no model. Sorts mail to the site's address after the Worker has sent the owner a copy: corrections become correction reports, listing requests join `docs/CANDIDATES.md`. Never replies. |
| 5th of the month 09:20 | `manager` | Measures every function, ranks the gaps and sets up to three fixes going through the existing desks ($0.40 cap); next month it checks whether they worked. It can't change rules, code or limits. |
| Every 30 minutes and after a boot | `st-retry` | Runs a job that failed or was cut off once more. |

The wrapper is `vpc-config/scripts/singletenant/autopilot.sh <mode>`. Since 24 Dec 2026 (Simon) it doesn't run as root:

- `st-autopilot` runs the jobs and holds no key. `st-reader` does every step that opens a web page or shows page text to
  Claude; it holds no key either and can write only to a draft folder, from which content and data files alone are taken.
  `st-gate` holds the keys and decides pushes, merges and spend by its own rules (`platform/policy.py`).
- The code, dates, limits and schedules run from a read-only release that `platform/install.sh` takes from vpc-config
  `main`, and only when its `autopilot` CI check is green. Changing one is a vpc-config pull request, then an install.
- The gate never merges a PR that touches `.github/`, `.claude/`, `ops/`, `OWNERSHIP.md`, `CLAUDE.md`,
  `docs/DECISIONS.md`, `data/protected-pages.yaml` or the Wrangler and lefthook config; an interactive session does.
- A check on GitHub (vpc-config `heartbeat.yml`, hourly) sends a Telegram when the box or a job goes quiet.
- Every job leaves a receipt of what it read and did. A run that read nothing or did nothing fails and alerts.
- A desk's own PR whose checks have failed for a week is closed, and the desk starts again.
- Every function, its owner, cost and failure plan: vpc-config `platform/FUNCTIONS.md`. Rebuilding the box: `platform/RECOVERY.md`.
- Details and rollback: vpc-config `scripts/singletenant/platform/README.md`.

Logs: `journalctl -u 'st-job@*'` and `/var/lib/st-autopilot/logs`. A lock file means two runs never overlap: a later run waits up to 90 minutes, then gives up
and alerts. Prompts are in `ops/prompts/` (`_rules.md` is prepended to every mode). Prompts are read from `origin/main`,
so changing one is a reviewed change.

**Two readers** (Simon, 31 Dec 2026): no job changes a published answer on one reading. `scripts/second-reader.mjs` runs before every
desk's commit (the box's `answers_gate`, and `corrections.py`): it lists the changed answers, asks a reader who sees neither value, and
puts back whatever isn't confirmed. The owner log and the Friday digest name what was put back.

**The runs' share of the week** (Simon, 2 Jan 2027): all automatic runs together may use 30% of the weekly Claude limit. There is no
monthly amount and no share for each desk. vpc-config `platform/config.json` `week_budget_percent`, enforced by the gate; `month_plan`
there is what each desk usually uses, for the digest to compare with.

## Citation tracker (paused)

The API citation tracker (vpc-config `scripts/singletenant/citations/`: 20 frozen buyer questions, `questions-v1.json`,
asked of ChatGPT, Claude, Gemini and Perplexity with web search on) is paused since 24 Dec 2026 (Simon): its timer
`singletenant-autopilot@citations.timer` is disabled, and the code and the frozen questions are kept unchanged, so a
restart stays comparable with v1. It never ran with keys.

Future option, if it is restarted (Simon, 24 Dec 2026): one OpenRouter key for every engine instead of four provider
keys, with the web search engine set to `"native"` for every model, so each model searches with its own provider's
engine. Gemini needs this set explicitly. Re-check OpenRouter's current docs and prices before building it, and add the
model prices to the tracker's price table, which refuses any model it can't price.

## Merge policy

The wrapper decides the route. It takes the stricter of the run's own `.autopilot-risk` and a classification by path:

- **Low risk: merge when CI is green.** Sourced data refreshes, typos, broken-link fixes, metadata tightening and
  corrections. These are edits to existing vendor YAML, pairs, articles and guides, plus `data/`, `docs/` and
  `STATE.md`. Squash-merged as soon as the `ci` workflow passes.
- **Higher risk: label `autopilot-48h`** (scheduled runs; an interactive session's own PRs merge on green). A new or removed vendor, a new or deleted page or article, policy or legal
  wording (`/editorial-policy/`, `/methodology/`, `/disclosure/`, `/corrections/`, `/privacy/`, `/terms/`), schema,
  components, layouts, config, monetisation or redesign. The daily job merges it once it is 48 hours old, CI is green,
  it isn't labelled `autopilot-hold`, and no comment is waiting for a resolution. **A comment no longer stops a
  merge** (Simon, 24 Dec 2026): the next interactive session reads it, fixes any real issue it raises, and replies
  `[autopilot] Resolved: <what was done>` from the owner account; the PR then merges when checks pass. Only comments
  after that reply hold it again. Autopilot notes (owner account, `[autopilot]` prefix) and bots never hold a PR
  (vpc-config `objection.jq`, tests `test_objection.py`). A comment from anyone but the owner still alerts on Telegram.
- **Stacked PRs** (Simon, 19 Dec 2026): when a PR's branch is built on another open PR's branch, the daily job merges
  the base first and the stacked PR waits until its base has merged in the same run. A PR on a held or unlabelled base
  never merges, and nothing is closed by hand (vpc-config `deploy-lib.sh` `order_stacked`).
- **Default label (Simon, 19 Dec 2026).** Every PR a Claude session opens, interactive or scheduled, is labelled
  `autopilot-48h` at creation unless the wrapper routes it low, or it is for Simon's review, which is labelled
  `autopilot-hold`. The window is counted from when the PR was opened. As a safety net the daily health run labels any
  PR open 72 hours or more with none of `autopilot-48h`, `autopilot-low` or `autopilot-hold` (vpc-config
  `deploy-lib.sh`, `label_unlabelled`) and leaves an `[autopilot]` note on it; the Friday digest lists those PRs.
- **Rule changes always wait 48 hours (Simon, 24 Dec 2026).** A PR that touches `/editorial-policy/`, `/methodology/`,
  `/disclosure/`, `/corrections/`, `/privacy/` or `/terms/`, or the hold's own code, can't merge until its latest commit
  has been public for 48 hours. This holds for interactive sessions too, and nobody has to approve it. The required
  `policy-hold` check enforces it (`src/lib/policy-hold.mjs`, set by `.github/workflows/policy-hold.yml` from main's
  copy on every push and each half hour). A new commit restarts the clock unless every
  word of the page stays the same (Simon, 1 Jan 2027). Never merge past it with `--admin`; the only
  way round it is the automatic revert of a change that broke the live site. Keep `ops/`, `OWNERSHIP.md`,
  `docs/DECISIONS.md` and workflow edits out of such a PR, or the daily job can't merge it.
- **After every merge** the wrapper waits for the Cloudflare Workers build of the merge commit, then reads
  `/version.txt` (cache-busted, served `no-store`) until 15 reads in a row match that commit, because Cloudflare serves
  old and new builds side by side during a rollout; any other answer restarts the count. Only then does it run
  `npm run smoke`, up to 3 times with 30 s and 90 s pauses. It reverts the merge commit on `main` (`git revert`,
  pushed as `vpc`) only when the new build is live and all 3 attempts fail, then smoke-tests again and alerts.
  - A failed Cloudflare build is not reverted: the previous version is still live. It alerts instead.
  - A build that never goes live is not smoke-tested or reverted. It alerts instead.
  - A PR that can't be merged (a merge conflict) is left open and alerts once per head commit: "merge conflict, needs
    rebase". Nothing is deployed or reverted.
  - The logic and its regression tests are `vpc-config/scripts/singletenant/deploy-lib.sh` and `test_deploy_lib.py`.

GitHub enforces the gate too (since 2026-11-24, when Simon made the repo public): `main` is protected and requires
the `gates` and `policy-hold` checks, force-pushes and branch deletion are blocked, and auto-merge is enabled. Reviews aren't required,
because the autopilot merges its own low-risk PRs. Admins aren't bound (`enforce_admins: false`), which is how the
wrapper's automatic revert can still push to `main`. The wrapper keeps its own check as well: it never merges unless
the PR's `gates` check is `SUCCESS`. Because the repo is public, nothing secret may ever be committed, including in
`docs/`, logs and commit bodies.

## Kill switch

- A file `.autopilot-paused` in the repo root, on `origin/main` or in the jobs' checkout
  `/var/lib/st-autopilot/repo` (as root), pauses everything. Runs log "paused" and take no write action.
- The label `autopilot-hold` on a PR stops the autopilot touching that PR.
- A file `.autopilot-paused-<desk>` (for example `.autopilot-paused-verify`), in the same places, pauses one desk or run
  only (vpc-config `desk-lib.sh`, `desk_paused`).
- **Limits (Simon, 2 January 2027):** no Claude step starts if it could take the automatic runs past 30% of the weekly Claude limit, or
  from 80% of the week until it resets; real money has its own $5 a month. Free checks carry on (`desk-lib.sh` `spend_paused`, vpc-config `platform/README.md`). Per Simon's 19 Dec decision, work that would trip the pause moves to an interactive session.

## Guardrails on the headless run

- `.claude/settings.json` holds the allowlist (read, edit, web, `npm`/`node scripts`, read-only Search Console). It
  denies git, gh, curl, sudo, `rm -rf`, wrangler, credential paths, Search Console write tools, and Drive
  trash, share and update. It also denies edits to `.github/`, `.claude/settings.json`, `OWNERSHIP.md` and `ops/`,
  so a run can't loosen its own rules. The wrapper adds `--allowedTools`, `--max-budget-usd` and `--max-turns`.
  It never uses skip-permissions.
- Per-run caps: apply $4 / 120 turns; monthly $7 / 200; quarterly $5 / 150. The limits in `OWNERSHIP.md` are enforced by
  the gate, which opens each Claude step only if 1.5x its cap still fits, and meters the real cost itself (`platform/proxy.py`).
- CI (`.github/workflows/ci.yml`) runs the six gates plus `scripts/source-check.mjs`: a vendor field changed in a PR
  must carry a new or re-dated source.

## Reporting

- Each Saturday run appends a digest to the Google Doc "singletenant.ai: weekly watch", directly under the anchor
  paragraph "Applied by Claude Code (autopilot digests, newest first)" near the top. It lists what merged, what's
  waiting 48 hours, what was skipped and why, and "Needs Simon" (money, account, legal or judgement items only). No
  new Google Docs are created.
- Telegram gets a one-message summary per run and an alert on any failure (`OnFailure=notify-failure@`).
- `docs/owner-log.md` gets an entry per run; `STATE.md` holds the metrics and the stage gates.

## Schema changes

New fields (for example an isolation level) only by PR on the `autopilot-48h` route, with the migration, validation and
sourced back-filled values for every vendor in the same PR. A field is never half-populated.

## Better readers

We don't fix answers one by one; we make the two readers better and measure it (Simon, 2 January 2027).

1. **A mistake becomes a test case first.** Every correction of our own record that goes live joins the test set by itself, with the
   pages as they were and the answer we had (vpc-config `scripts/singletenant/testset/`, plus the box's own additions). Every third case
   is hidden: it is only ever counted, never shown or used to write a rule.
2. **A change is a new version.** What the readers are told is a prompt, the questions and a rulebook. `data/readers.json` names the live
   version and the ones that wait. The rulebook (`docs/RULEBOOK.md`, made from `data/rulebook/`) is frozen: its hash is checked.
3. **It is scored before it is used.** `scripts/reader-score.mjs` has both readers read the whole test set several times and counts
   four kinds of mistake apart: missed, overclaimed, wrong kind of answer, and wrong but agreed by both. They are never averaged.
4. **Once a week at most, a version goes live.** Both versions are read on the same cases, five times by each reader. The new one
   must make fewer mistakes of at least one kind (missed, overclaimed, wrong kind of answer), and no more of any other, in
   either reader, on the shown cases and on the hidden ones apart. Fewer and more both mean by more than chance; with no clear difference the old one stays.
   Putting wrong words in a prompt or question right is a factual correction: it needs nothing worse, not something better (`mayPublish`); say what was wrong.
   Cases a rulebook shows as examples don't decide between versions (`taughtBy`).
   Checked on 2 January 2027: today's version against itself comes out as no clear difference (`mayGoLive`, and its test with the real readings). CI fails when the live readers have no score (`tests/reader-score.test.mjs`). Scores: `data/reader-score.json`.
   A seriously misleading fact on the site doesn't wait for this: it is corrected the usual way.
   Starting score, 2 January 2027 (35 cases, ten readings each, averages): the first reader misses 7.6 of 23, overclaims 0.8 of 35, wrong kind 0.9;
   the second misses 2.6, overclaims 0.1, wrong kind 0. Both give the same wrong answer on 2.2. Most common miss: how isolated the hardware is.
   Since 2 January 2027 both seats are Sonnet, blind (version v3). On the same cases: 31.8 of 35 answers right from both readers (25.6 before), 1.1 where
   they differ (7.2 before), the same 2.2 wrong but agreed. With the wording of #160, both overclaimed the same case once in five runs: within chance, and
   worth watching, because two readings by one model can share a mistake.
   One thing changes at a time: the rulebook's examples (v2) are tested on top of v3, on their own.
   A third reader that looks for missed proof: its first trial only asked about answers the second reader already had right. Retried on 2 January 2027 on the
   two facts both readers always miss (Together AI's and Nscale's isolation), five times: it found neither. It quoted the right pages and judged them as the
   readers do, so what is missing there is a clearer rule, not another search. Two facts is a small test: try it again when there are more.
5. **"Not stated" has to be earned.** `data/must-read.yaml` lists the pages where each vendor would say it: terms, data agreement,
   trust centre, product documentation, regions, pricing. Only when all were found and read to the end may we say "Not stated".
6. **Nothing waits for a person.** An answer that two tries a week apart can't settle shows as "Not verified", with the question to
   ask the vendor (`data/unsettled.yaml`), and is tried again. A rule Simon settles becomes an example in the next rulebook.

## Correction reports

The form on `/corrections/` posts to the Worker (`worker/reports.mjs`), which keeps reports in a private KV namespace
(`worker/reports-store.mjs`). `FEATURES.reports` switches the form and the status page on; while it is off only the box can
reach them. Limits (size, per sender, per day, 90 days for raw text) are in `src/lib/reports.mjs`.

- **Private channel:** `/api/reports/{open,status,remove}` answers only requests signed with the box's Ed25519 key
  (`/etc/st-autopilot/credentials/reports-key`, read by the gate); the Worker holds the public half. Everyone else gets a 404.
- **Checks:** the box's daily `corrections` job (vpc-config `scripts/singletenant/corrections.py`), from 1 January 2027.
  Raw text goes to one Claude call with no tools, which may only name fact ids we already hold. A second call, which never
  sees the report, reads the vendor's page against those facts, and its quote must be on the page. A correction is a
  normal 48-hour pull request with a change-log entry; the report becomes "corrected" when that merges.
- **Published:** fixed wording, our field name, the page's own quote and its address. Never the sender's text.
- A report the readers can't settle ends as "needs a source" with the reason, and its answer goes first at the next fact check.
- Telegram only for a possible legal threat.
