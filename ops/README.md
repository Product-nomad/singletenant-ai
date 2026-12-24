# Autopilot operating model

How singletenant.ai runs itself. `OWNERSHIP.md` holds the mandate and the fixed independence rules; this file holds
the machinery. Adopted 2026-11-24 from Simon's autopilot brief (v1, 23 Nov 2026), merged into the 23 Nov ownership
model (ADR 2026-11-24 in `DECISIONS.md`).

## Schedule (Europe/London, root systemd timers on the Minisforum, all `Persistent=true`)

| When | Job | What it does |
|---|---|---|
| Daily 06:50 | `health` | Scripted checks: CI on `main`, outbound source links, live smoke test, 404s, npm advisories, profile freshness (`npm run freshness`: Telegram warning from day 50, alarm from day 60). Merges any `autopilot-48h` PR that has qualified (below). Findings only alert on Telegram: no Claude run, no fix PR (since 2026-12-12). Also runs the dataset step (vpc-config `dataset-release.sh`, `docs/AUTHORITY.md`): a `data-*` release for Zenodo, or a low-route PR refreshing `dataset/`, at most every 28 days. Known scanner paths (`wp-*`, `.env`, `xmlrpc.php`, `phpmyadmin`, `.git` and similar) never count as 404 findings. |
| Thursday 23:20 | search snapshot | `gsc-weekly-snapshot@singletenant.ai`: Search Console and Bing, read-only, saved locally and uploaded to Drive as "singletenant.ai search snapshot YYYY-MM-DD". |
| Wednesday 07:40 | `article` | One article or guide a week (spec 3.4): the wrapper picks the topic (remaining stub guides, then `docs/keyword-map.md`'s backlog, top to bottom), Sonnet writes it ($3 cap), then `scripts/substance-gate.mjs` and a Haiku second pass ($0.05) check it. Pass: a PR labelled `desk:article` that merges on green. Fail: no PR; the rejection goes to the Friday digest. Skips Claude when the week's article limit is reached (`scripts/volume.mjs`: 1 article, 1 brief, 3 new vendors a week). Kill switch `.autopilot-paused-article`. |
| Mon, Wed, Fri 10:40 | `retrofit` | Existing pages brought up to the current writing rules and gate (Simon, 20 Dec 2026), without asking. When the rules fingerprint (gate, `ops/prompts/article.md`, the second-reader prompt) changes, every published article and guide is re-checked, highest Search Console traffic (28 days) first: `scripts/substance-gate.mjs --retrofit` plus the Haiku second reader read twice. Pages with fewer than 2 primary sources go first and must reach 2; one that can't is merged into a sourced page or retired with a 301 in `data/redirects.yaml` (48h PR either way), except protected pages (`data/protected-pages.yaml` plus anything the live homepage or nav links to), which are always sourced and never deleted: if one can't reach 2 sources, the PR opens anyway and the digest lists the gap. A page that passes is recorded; one that fails gets one Sonnet run ($0.75 cap, `ops/prompts/retrofit.md`) and, if it then passes, a 48h PR labelled `desk:retrofit`. At most one PR a run and 3 a week; pages with an open PR wait. Pauses at 80% of the spend cap. Kill switch `.autopilot-paused-retrofit`. |
| Friday 15:00 | `brief` | Scripted, no Claude run (`scripts/brief-desk.mjs`): writes "This week in single-tenant" at `src/content/briefs/<yyyy-ww>.md` from the week's `data/changelog.yaml` entries and the declined or parked rows of `docs/CANDIDATES.md`, every line linked to its source. Each brief covers everything since the last one; with fewer than 3 items nothing is published, the items carry into the next brief and the digest notes "skipped: too few items" (Simon, 19 Dec 2026). One per week (an existing file is left alone); merges on green CI, then live at `/brief/<yyyy-ww>/` and in `/brief/rss.xml`. Kill switch `.autopilot-paused-brief`. |
| Friday 18:00 | `digest` | Scripted, no Claude run (vpc-config `digest.py`): what shipped, open PRs, and every metric against the 14 Dec baseline (Search Console clicks, impressions, CTR, position with bursts flagged; indexed pages; edge and likely-human views; referring domains; vendors; 60-day freshness; pieces shipped; the search-override pages; spend), then open asks. Telegram plus the watch Doc. Since 2026-12-14. |
| Saturday 07:40 (last run 19 Dec 2026) | `apply` | Retired after 19 Dec (Phase 1 desks spec). Weekly research and apply, the rotation re-verify of the 4 profiles with the oldest `last_verified` (7, with a $7 budget, while any profile is 45+ days old), search tightening, PRs, then the digest in the watch Doc. |
| First Saturday 09:40 | `monthly` | Content and SEO review, the 45-day re-verification sweep, metrics, outreach drafts, stage gates. |
| First Saturday of Jan, Apr, Jul, Oct, 11:40 | `quarterly` | "State of dedicated LLM hosting" data report from the site's own dated history. |

The wrapper is `vpc-config/scripts/singletenant/autopilot.sh <mode>`; units are in `vpc-config/scripts/singletenant/units/`.
They run as root because only root holds working Claude and `gh` logins; git work runs as `vpc`. Logs go to
`/root/logs/singletenant/`. A lock file means two runs never overlap: a later run waits up to 90 minutes, then gives up
and alerts. Prompts are in `ops/prompts/` (`_rules.md` is prepended to every mode). Prompts are read from `origin/main`,
so changing one is a reviewed change.

## Merge policy

The wrapper decides the route. It takes the stricter of the run's own `.autopilot-risk` and a classification by path:

- **Low risk: merge when CI is green.** Sourced data refreshes, typos, broken-link fixes, metadata tightening and
  corrections. These are edits to existing vendor YAML, pairs, articles and guides, plus `data/`, `docs/` and
  `STATE.md`. Squash-merged as soon as the `ci` workflow passes.
- **Higher risk: label `autopilot-48h`.** A new or removed vendor, a new or deleted page or article, policy or legal
  wording (`/editorial-policy/`, `/methodology/`, `/disclosure/`, `/corrections/`, `/privacy/`, `/terms/`), schema,
  components, layouts, config, monetisation or redesign. The daily job merges it once it is 48 hours old, CI is green,
  it isn't labelled `autopilot-hold`, and it has no comment or review other than the autopilot's own (comments start
  with `[autopilot]`). **Any other comment counts as an objection**, so writing anything on the PR stops it.
- **Default label (Simon, 19 Dec 2026).** Every PR a Claude session opens, interactive or scheduled, is labelled
  `autopilot-48h` at creation unless the wrapper routes it low, or it is for Simon's review, which is labelled
  `autopilot-hold`. The window is counted from when the PR was opened. As a safety net the daily health run labels any
  PR open 72 hours or more with none of `autopilot-48h`, `autopilot-low` or `autopilot-hold` (vpc-config
  `deploy-lib.sh`, `label_unlabelled`) and leaves an `[autopilot]` note on it; the Friday digest lists those PRs.
- **After every merge** the wrapper waits for the Cloudflare Workers build of the merge commit, then reads
  `/version.txt` (cache-busted, served `no-store`) until the live site serves that commit. Only then does it run
  `npm run smoke`, up to 3 times with 30 s and 90 s pauses. It reverts the merge commit on `main` (`git revert`,
  pushed as `vpc`) only when the new build is live and all 3 attempts fail, then smoke-tests again and alerts.
  - A failed Cloudflare build is not reverted: the previous version is still live. It alerts instead.
  - A build that never goes live is not smoke-tested or reverted. It alerts instead.
  - A PR that can't be merged (a merge conflict) is left open and alerts once per head commit: "merge conflict, needs
    rebase". Nothing is deployed or reverted.
  - The logic and its regression tests are `vpc-config/scripts/singletenant/deploy-lib.sh` and `test_deploy_lib.py`.

GitHub enforces the gate too (since 2026-11-24, when Simon made the repo public): `main` is protected and requires
the `gates` check, force-pushes and branch deletion are blocked, and auto-merge is enabled. Reviews aren't required,
because the autopilot merges its own low-risk PRs. Admins aren't bound (`enforce_admins: false`), which is how the
wrapper's automatic revert can still push to `main`. The wrapper keeps its own check as well: it never merges unless
the PR's `gates` check is `SUCCESS`. Because the repo is public, nothing secret may ever be committed, including in
`docs/`, logs and commit bodies.

## Kill switch

- A file `.autopilot-paused` in the repo root, on `origin/main` or in the canonical checkout
  `/home/vpc/projects/singletenant-ai`, pauses everything. Runs log "paused" and take no write action.
- The label `autopilot-hold` on a PR stops the autopilot touching that PR.

## Guardrails on the headless run

- `.claude/settings.json` holds the allowlist (read, edit, web, `npm`/`node scripts`, read-only Search Console). It
  denies git, gh, curl, sudo, `rm -rf`, wrangler, credential paths, Search Console write tools, and Drive
  trash, share and update. It also denies edits to `.github/`, `.claude/settings.json`, `OWNERSHIP.md` and `ops/`,
  so a run can't loosen its own rules. The wrapper adds `--allowedTools`, `--max-budget-usd` and `--max-turns`.
  It never uses skip-permissions.
- Per-run caps: apply $4 / 120 turns; monthly $7 / 200; quarterly $5 / 150; Doc digest and
  Drive upload use Haiku, $0.25 each. The month cap from `OWNERSHIP.md` ($20 for Claude and DataForSEO together, per UTC calendar month) is enforced by
  `spend.py` before each run.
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
