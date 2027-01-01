# singletenant.ai — STATE

**Late answers (2026-12-31, Simon):** at 60 days an answer is hidden as "Being re-checked" (`src/lib/late.mjs`); the site stops
publishing only above a third late. Get vendors through `getVendors()` (`src/lib/vendors.ts`), never the collection: a test
insists. `full` on a vendor is the uncut record, only for deciding whether a page is indexed. Look at another day with
`BUILD_DAY=2027-02-03 npm run build`. The policy and methodology wording follows in its own 48-hour PR.

**Dedicated-or-shared pilot (2026-12-30, Simon):** `data/shared-parts/`, the 11 vendors we list that sell managed dedicated
inference, plus CoreWeave's Kubernetes service as a second view. Overview: `/dedicated-or-shared/`; vendors left out and why are in
`LEFT_OUT` (`src/lib/shared-parts.mjs`), and a test fails if a vendor is in neither list. Scores are for our own use:
`node scripts/shared-parts-check.mjs score`. `.github/workflows/shared-parts-check.yml` re-reads every source on the 2nd (catch-up
9th and 16th), free; the box's daily data sync turns the result (`data/shared-parts-checks.yaml`) into a PR. The verify desk then
settles each flagged answer (`scripts/shared-parts-desk.mjs`; vpc-config `autopilot.sh`, `parts_main`): dates only merge on green CI,
a changed answer waits 48 hours. Simon gets one Telegram when two tries a week apart couldn't settle it. By hand: re-read the part's
pages, fix the answer and set the part's own `checked`. To drop the pilot, delete the files and the workflow.

**Pages are read in full (2026-12-30, Simon):** the reader (`scripts/open-page.mjs`, `scripts/chromium.mjs`) clicks open every panel
and tab, and follows redirects; `tests/open-page.test.mjs` proves it on a page with hidden text. "Not stated" and `unknown` are only
for pages read that way.

**Tools first (2026-12-30, Simon):** the three buyer tools lead the homepage and `/llms.txt`. Which comparison pages Google may list
is a fixed list in `src/lib/compare-search.mjs`, from Search Console views 1 Oct to 30 Dec; only pairs with a vendor added later go by
the score. 44 of the 45 pages taken out belong to Exoscale, Infercom and Nscale, live since 24 Dec, so they had had no time to earn
views. Google's AI answers clicks are in the box's monthly AI report.

**Read like a careful buyer (2026-12-30, Simon):** all 343 answers read twice, the second time blind. Rules that change answers
most: residency needs words about data, not about where a workload runs; a home page is a sales page; "dedicated" counts only for the
part it clearly covers; an agreement is Contractual only if its text is public or public terms bind the vendor. Gaps carry the exact
question to send (`send` in `src/lib/open-questions.mjs` and `SEND` in `src/lib/shared-parts.mjs`; shown by
`src/lib/vendor-questions.mjs`). A page we couldn't read goes in `data/unread-pages.yaml`, never under "Not stated".

**Open questions, claim checker, shortlist links (2026-12-28, Simon's brief; `docs/DECISIONS.md`):** `/open-questions/` is
computed from the vendor data, so a sourced answer closes its question. When a certificate goes missing or a vendor is added,
record the search in `data/no-evidence.yaml` (a test insists). After `changes.mjs sync`, set each new row's `cause`: `vendor`
if the vendor's evidence changed, `record` if we corrected ourselves, null if not known. The pause below still holds for
everything else.

**Feature pause (Simon, 24 Dec 2026):** no new features after the buyer shortlist until people use what exists. The proof
ladder (how each isolation claim can be checked: vendor says so, contract, independent audit, hardware proof), its "still
shared?" fields and the wider pilot start in **February 2027**, not January. Fact checks, corrections, articles, page
improvements and vendor assessments carry on.

**Agent readiness (2026-12-24, Simon's brief; all live):** Phase 0 robots `ai-train=yes`, AI-agent baseline (`docs/baseline-ai-2026-12-24.md`, #82). Phase 1 derived `last_verified`, build gates, structured change log + `/data/changes.json` + RSS, `vendors.schema.json`, Internet Archive job, monthly AI accuracy audit at `/accuracy/` (Dec: 18/20) (#83). Full audit of the other 133 facts on 24 Dec: 74 supported; of 59 not confirmed, 31 corrected and 28 kept with reasons; 24 had one reading (spend limit) (#89). Phase 2 markdown twins, `Accept` negotiation via `worker/index.mjs`, parity check (#84). Phase 3 read-only MCP server at `/mcp`, in the MCP registry as `ai.singletenant/vendors` (#85). Phase 4 citation tracker (vpc-config `scripts/singletenant/citations/`) paused the same day (Simon) and replaced by the free monthly AI-traffic report (`ai-report`, 4th; `ops/README.md`). Sync fix #86. New monthly timers: audit (3rd), ai-report (4th). Decisions in `docs/DECISIONS.md` (#69).

**Autonomous month (2026-12-24):** new jobs `mail`, `manager`, backup and retry; shares of the month's money; receipts; rehearsed with a free stand-in for January (vpc-config `platform/tests/rehearse_month.py`). First things to read: the 1 January digest, and the manager's first review on 5 January (`ops/README.md`).

**Growth desk (2026-12-24):** first run Wednesday 6 January 2027, 12:40 (vpc-config `growth.py`; `ops/README.md`). Check its first picks in the 8 January digest.

**MCP server 1.4.2 (2026-12-30; five more countries in two tools; 1.4.1 added the icon; since 1.4.0 `get_changes` rows carry `cause`):** output schemas, read-only annotations, Server Card, AI Catalog, errors that list options. To release a new version: raise `server.json`, add an entry to `data/mcp-versions.json` (the failing test prints the fingerprints), and merge; the box publishes it to the MCP registry within the hour (vpc-config `mcp_registry.py`). `tests/mcp-versions.test.mjs` fails if a tool definition changes without that. When AI Catalog 1.0 is published, change `specVersion` in `worker/mcp-discovery.mjs`.

**Resume here (2026-12-19, third handover):** done: brief minimum of 3 items with carry-over (#77); broken links fixed automatically by health (vpc-config `link_fix.py`, 48h PRs; the ICO link is #78); substance gate (#79); article desk and weekly volume limits (#80, vpc-config `autopilot.sh article`). Two end-to-end dry runs passed on the NHS guide ($0.83 and $0.66; vendor claims checked against the data). Weekly timer off; `singletenant-autopilot-article-first.timer` (daily 09:30) makes the one real run once #79 and #80 are on main, then enables the Wednesday timer and sends the "live" Telegram.
Next: check that first real run (log `/root/logs/singletenant/`, draft at `<date>-article-draft.md`). Deferred: the Lighthouse floor (spec 5.1). Wayback fallback untested (archive.org blocked in the interactive sandbox).

**Goal**: An evidence-linked reference database for dedicated/single-tenant LLM hosting, aimed at compliance and procurement buyers in regulated industries (legal, healthcare, regulated finance, public sector). An **independent reference site, not a sales site** (reposition 2026-10-17). Credibility comes first; monetisation is secondary and kept apart from the data under `/disclosure/`: affiliate links, plus labelled ads, sponsorship and a newsletter, all prepared behind flags that are off. Consulting has been removed (ADR 2026-10-17, which supersedes decision 7).
**Phase**: **Shipped, iterating**. v2 plus the v2.1 audit-fix/analysis layer and a 2026-07-13 polish pass are live on `main` (15-vendor bench, legal pages, 105 compare pages, sitemap, three articles, RSS). Auto-deploys to `singletenant.ai` from `main`.
**Status**: v2 serves on `singletenant.ai` via Cloudflare Workers static assets. A read-only post-ship integrity audit (`docs/example_runs/v2-launch/audit-report.md`) found two medium issues, both fixed in v2.1; pieces A1–G merged from `feat/v2.1-analysis` into `main` via PR #3 on 2026-07-13. Pieces 0–13 (v2) plus A1–G (v2.1) complete; a 2026-07-13 polish pass (P1–P6) followed. **Still owed** (browser-gated, deferred to Simon): Lighthouse ≥ 90 perf/SEO/a11y and screenshots against live — the two Lighthouse findings that were code-fixable (a11y heading order, perf font CLS + render-blocking) were addressed in the polish pass and now need a live re-measure to confirm the scores. Piece 14 (drift watch) still open.
**Last touched**: 2026-12-24.

**Operating model (autopilot, since 2026-11-24)**: Simon's autopilot brief merged into the 23 Nov ownership model (ADR
2026-11-24; machinery in `ops/README.md`, charter `OWNERSHIP.md`). Root systemd timers on the Minisforum: daily health
06:50 (also merges qualified `autopilot-48h` PRs), Thursday 23:20 search snapshot, Saturday 07:40 apply, first-Saturday
09:40 monthly review, quarterly report. Wrapper `vpc-config/scripts/singletenant/autopilot.sh`; prompts `ops/prompts/`;
logs `/root/logs/singletenant/`; limits since 1 January 2027: $40 a month of Claude use on the meter (stop at $32), $5 of real
money, and a pause at 80% of the weekly Claude limit (`OWNERSHIP.md`). Low-risk PRs merge on green CI; higher-risk ones wait 48 hours. Every merge is smoke-tested
live (`npm run smoke`) and reverted on failure. Kill switch: `.autopilot-paused`, or label `autopilot-hold`. Digests go
to the watch Doc under the anchor "Applied by Claude Code (autopilot digests, newest first)". GitHub can't require
checks (private free-plan repo), so the wrapper enforces green CI.

**Fixed 2026-12-01:** the 28 Nov apply verified nothing because the wrapper's `Bash(node scripts/:*)` rule matched no
command, so every `render-text.mjs` call was refused (vpc-config `096c02b`; scripts now allowed by file name, verified
headless). While any profile is 45+ days old the Saturday rotation takes 7, not 4 (budget $7), so 5 and 12 Dec cover
14 profiles. The daily health run now alerts on Telegram from day 50 and alarms at day 60 (`npm run freshness`).

**Vendor discovery (2026-12-01):** nothing searched for new vendors after the cloud watch stopped on 23 Nov; RightNow
AI reached us by email (listed, PR #35). `docs/CANDIDATES.md` now holds the queue (19 leads seeded), the monthly
discovery sweep and the inbound-request rule; the monthly run assesses up to two candidates.

**Authorship (Simon, 2026-11-24):** the site credits Claude (an AI model made by Anthropic) as the writer and Simon
Newton as owner. The single source is `src/lib/authorship.mjs`: bylines, `/about/#who`, `/editorial-policy/#how-made`,
and the JSON-LD `creditText` (author = the Organization, founder Simon, because schema.org has no AI author type).

**Open follow-ups:** Astro 5 to 7 upgrade (clears the last 6 npm advisories; 48h route); a `single-tenant`
deployment-model value plus label for Baseten's documented Single-tenant option; AWS Service Terms 1.24.2 checked
5 Dec 2026: it covers the generative AI features of the services listed in 1.24, not Bedrock itself, so no change to
Bedrock PT residency; the vendor now styles itself "Runpod" (site says "RunPod");
Phase 2 items 4 to 8 are all live (About, compare-page sources, /data/, structured data, llms.txt). Astro 7 upgrade in #31 (48h).

**Monetisation stage gates** (`OWNERSHIP.md`): stage 0 now (no ads, affiliates or tracking). Stage 1, contextual
display ads (EthicalAds-type, about 50,000 page views a month from a developer audience): Cloudflare counts about
3,800 edge page views a week (17 to 23 Nov), but that includes crawlers; Google sends about 5 clicks a week, so human
readership is far below the gate. Stage 2, sponsorship: needs steady growth, external citations and a working vendor-correction loop; none yet.

**Monthly metrics** (the monthly run appends a row):

| Month | Google clicks/wk | Impressions/wk | Avg position | Pages indexed | Bing clicks/impr. | Edge page views/wk (incl. crawlers) | AI referrals | Dataset downloads | Source |
|---|---|---|---|---|---|---|---|---|---|
| Baseline, week 15 to 21 Nov 2026 | 5 | 1,076 | 16.9 | not measured | 0 / 14 | 3,797 (17 to 23 Nov) | not measurable (no referrer data on this Cloudflare plan) | 0 (/data/ not yet live) | snapshot 2026-11-24; Cloudflare GraphQL 2026-11-24 |
| Dec 2026, week 24 to 30 Nov | 6 | 1,269 | 21.9 | not measured (124 sitemap URLs submitted) | 0 / 30 | 4,867 (28 Nov to 4 Dec) | not measured | CSV 12, JSON 11 (28 Nov to 4 Dec); llms.txt 9 | snapshot 2026-12-03; Cloudflare, last 7 full days to 4 Dec |

**5 Dec review.** Top queries by impressions (27 Nov to 3 Dec, Search Console): nvidia nim (50), data sovereignty vs
data residency (14), siliconflow.com vendor (14), llm hosting providers (13), ovh ai endpoints (13), ptu azure (11),
ptu azure openai (11), azure ptu (10). Against the 15 Feb 2027 targets, clicks (6 of 30 a week) and impressions (1,269
of 3,000) are off track: most high-impression queries rank beyond position 20 and compare pages draw few clicks.
Referring domains and AI citations are not measured. Tactics unchanged this month: finish re-verification first.

**Top risk, updated 5 Dec:** 15 of 17 profiles are verified after 17 Oct. Scaleway and Vertex AI are still dated
2026-10-17 and pass the 60-day line on 2026-12-16 (see `docs/OWNER_ASKS.md`).

## Watch-doc audit (2026-11-24)

Every item in the Google Doc "singletenant.ai: weekly watch" from 19 Oct to 23 Nov 2026, checked against `main`
(`2c566d7`), all PRs (#1 to #13 are merged; none open) and every branch. Statuses:
**APPLIED** (on `main`, PR named); **IN OPEN PR**; **NOT APPLIED** (a change is due but not made);
**NO FIELD ON SITE** (nothing on the site holds this fact); **NO CHANGE DUE** (the item was conditional, such as "only
if the profile says X", and the site doesn't say X). Searches covered `src/content`, `src/pages`, `src/components`,
`src/layouts` and `data/`.

| Week | Item | Status | Evidence |
|---|---|---|---|
| 19 Oct | Scaleway Milan 3 AZs; Stockholm, Frankfurt planned 2027 | NO FIELD ON SITE | No AZ field; regions are buckets (EU). Scaleway's availability page lists Dedicated Deployment in Paris only (PR #7) |
| 19 Oct | Scaleway B300 Copenhagen, MI355X Stockholm | NO FIELD ON SITE | No general-GPU field; not Managed Inference hardware (PR #7) |
| 19 Oct | Scaleway cached-token pricing (serverless) | APPLIED | PR #7, notes |
| 19 Oct | Baseten egress allow-lists (12 Oct) | APPLIED | PR #7, notes |
| 19 Oct | Google rename to Gemini Enterprise Agent Platform | APPLIED | PR #6 `renamed` field, notes |
| 19 Oct | Google PT order changes (10 and 28 Sep) | APPLIED | PR #7, `pricing.model` |
| 26 Oct | Together dedicated inference GA, beta paths retired (22 Oct) | NO CHANGE DUE | Site never calls it beta or links beta paths |
| 26 Oct | Fireworks serverless removals (effective 7 Nov) | NO CHANGE DUE | Site names none of the removed models |
| 26 Oct | Databricks DeepSeek V4.1 Flash retirement | NO FIELD ON SITE | Profile lists no models |
| 26 Oct | Baseten metrics, API-key revocation | NO FIELD ON SITE | |
| 26 Oct | Exoscale Dedicated Inference (candidate vendor) | Review only | Phase 4 candidate assessment |
| 2 Nov | CoreWeave Denmark, EU-NORTH-05A (27 Oct) | NO CHANGE DUE | Regions already include EU; no page lists CoreWeave locations by country |
| 2 Nov | RunPod October rate rises | NO CHANGE DUE | `pricing.model` quotes no rates; no page quotes RunPod rates |
| 2 Nov | Google metadata-only request logging (30 Oct) | NO CHANGE DUE | No text says nothing is logged |
| 2 Nov | Databricks retirements, Unity Gateway | NO FIELD ON SITE | |
| 2 Nov | Baseten, Fireworks product changes | NO FIELD ON SITE | |
| 2 Nov | UK Budget Data Centre Covenant | Review only | Criteria not yet published |
| 9 Nov | Google PT for fine-tuned models with premium (4 Nov); tuned models on global endpoints (2 Nov) | NO CHANGE DUE | `pricing.model` doesn't say base models only; residency text doesn't discuss global endpoints |
| 9 Nov | Together Messages and Responses APIs (3 Nov) | NO CHANGE DUE | Site never says Chat Completions only |
| 9 Nov | RunPod Serverless rises; "save 25%" and worker discount dropped | NO CHANGE DUE | Site never quoted rates, the 25% claim or worker discounts |
| 9 Nov | Fireworks Ultra-fast Serverless, removals effective | NO FIELD ON SITE | |
| 9 Nov | CADA Irish compromise; telemetry carve-out | NO CHANGE DUE; carve-out review only | No page mentions the Cloud and AI Development Act |
| 16 Nov | Together Messages and Responses on dedicated (4 to 5 Nov) | NO CHANGE DUE | As above |
| 16 Nov | Fireworks no longer stores datasets (15 Nov) | NO CHANGE DUE | Profile covers no dataset storage |
| 16 Nov | Baseten Responses, Chat Completions, Messages GA on BIS (9 Nov) | NO CHANGE DUE | Site never says Chat Completions only |
| 16 Nov | Google order statuses, new PT models | NO FIELD ON SITE | |
| 16 Nov | RunPod 12 Nov rates, Batch discount | NO CHANGE DUE | As above |
| 16 Nov | Databricks retirements | NO FIELD ON SITE | |
| 16 Nov | European Parliament CADA draft report | Review only | Draft, subscription source |
| 23 Nov | Together region and region-pattern pinning (26 Oct, 18 Nov) | APPLIED | PR #9, notes |
| 23 Nov | Google Gemini 4 Neon, Deferred tier | NO FIELD ON SITE | Checked in PR #9 |
| 23 Nov | OVHcloud AI Summit (B300, SNC) | NO CHANGE DUE | No AI Deploy page lists B300 or SecNumCloud |
| 23 Nov | Databricks retirements, system-table retention | NO FIELD ON SITE | Checked in PR #9 |
| 23 Nov | CADA Council compromise (13 Nov) | NO CHANGE DUE | No page mentions CADA. A dated "where it stands" tracker is a Phase 4 candidate |

**Result: nothing is NOT APPLIED or IN OPEN PR.** No vendor data changes from the catch-up, so no `last_verified`
dates moved. Review-only items carried forward: Exoscale Dedicated Inference as a candidate vendor; the UK Budget Data
Centre Covenant; the EU telemetry carve-out; the European Parliament draft report. Content ideas carried forward:
"What is a single-tenant AI system?" (check `/blog/what-is-single-tenant-llm-hosting/` and `/methodology/` first),
"Dedicated isn't the same as isolated" and "Cloud and AI Development Act: where it stands".

**v2.6 search optimisation 1 (2026-10-22, branch `gsc-optimise-1`, merged to `main`)**: 14 compare pages with sourced pair analysis indexed by override (83 of 120 indexed); pricing-led titles and data-led meta descriptions (`src/lib/titles.mjs`); pricing first on vendor and compare pages; three published guides (`/guides/azure-openai-ptu-explained/`, `/guides/bedrock-provisioned-throughput/`, `/guides/provisioned-throughput-vs-pay-per-token/`). Data corrections: Nebius residency Contractual (DPA 6.1), Together Stated. **Re-check GSC on or after 2026-11-19**: compare-page CTR (baseline 0.7%), Azure PTU cluster clicks (baseline 0 of ~350 impressions), fireworks-ai-vs-nebius (146 imp, 2 clicks) and nebius-vs-together-ai (58 imp). Gotcha: after a schema default is added, clear `node_modules/.astro/data-store.json` locally or the build reads stale entries.

**v2.5 jurisdiction-neutral model (2026-10-22, branch `generic-jurisdiction-model`, merged to `main` directly at Simon's request)**: category is functional only (eu-/uk-sovereign removed: Civo, Nebius, Scaleway to dedicated-gpu, OVHcloud to managed-selfhost); geography is `sovereignty.parent_jurisdiction` (ISO, Civo GB), `regions` (codes) and new sourced `sovereign_for` (Civo GB; OVHcloud, Scaleway EU; Nebius none), all on the hand-extended map `src/schemas/jurisdictions.mjs` (add a line per new country; build fails otherwise). Matrix jurisdiction + sovereign-for filters; legacy `?category=eu-sovereign|uk-sovereign` rewritten to `?sovereign=`; `/jurisdictions/` index; article `jurisdiction` field; single contact address simon@singletenant.ai, LinkedIn removed. Indexed compare pairs 75 to 68 (old geographic category double-counted jurisdiction); `sovereign_for` now feeds the jurisdiction dimension (parent OR sovereign_for, counted once), with no effect on current data; restoring the seven pairs would need a threshold change or `INDEX_OVERRIDES.index`. No Search Console data on this box: demand by country is unmeasured. ADR in DECISIONS.md.

**v2.4 reposition (2026-10-17, branch `reposition/2026-10`, PR open)**: independent-reference reposition. Consulting copy removed, `/editorial-policy/` added, disclosure extended, vendor `last_verified` + `sources[]` added, "Last verified" stamps added, low-value compare pairs set to noindex,follow (53 of 120 after re-verification), guides and glossary scaffolded as stubs, ad slot, sponsored label and newsletter added behind flags that are off. Findings and the indexed set are in `AUDIT.md`. The ADR is in DECISIONS.md (supersedes decision 7). Gates: tests 72/72, lint, typecheck 0/0, validate 16/16, build 160 pages, linkcheck 0 broken, local Lighthouse 100 across all four categories on six page types. **Vendor re-verification done 2026-10-17** (AUDIT.md 3.1): all 87 facts re-checked against the rendered text of their primary sources and still supported; ISO 27001 added for Baseten and RunPod (89 facts now); Baseten regions narrowed to us/europe; UK added to Databricks; moved pages repointed; every `last_verified` is 2026-10-17. Two compare pairs fell below 40 (67 indexed, 53 noindex). **Second, field-level pass the same day (AUDIT.md 3.2)**: `sources[]` is now per field (`{field, url, verified}`) with schema-enforced coverage, and `last_verified` equals the oldest source date. Every field on all 16 profiles confirmed; AWS +uk, Azure +apac, Modal +dedicated-endpoints, Nebius +HIPAA_BAA and dedicated-endpoint pricing corrected; one NVIDIA note claim (DGX Cloud private offers) unconfirmed and removed. Still 67 indexed (four pairs swapped). Next re-check due by 2026-12-16 (60-day line).

**Canonical repo path**: `/home/vpc/projects/singletenant-ai`. This is the only working copy to use. A stale duplicate at `/home/vpc/brain/projects/singletenant-ai` caused a redundant picker implementation on 2026-07-18 and has been retired (see Lessons). Verify `pwd` against this path before any git work.

**v2.2 orientation shipped 2026-07-18**: the human-orientation layer (SPEC v2.2 O1–O5 — problem-first hero, intent-entry chips, two-vendor compare picker replacing the removed hub, human labels for all rendered enums + mapping test, first-visit matrix column set with show-all toggle) fast-forwarded `feat/v2.2-orientation` into `main` and deployed live with Simon's authorization. Gates green (lint, typecheck 0 errors, 44/44 tests, validate 15/15, build 134 pages). Site/UX change, not data: CHANGELOG.md only, nothing in the public `/changelog/`.

## Vendor data (15/15, pieces 6a–6k complete)

`src/content/vendors/` holds all 15 vendors at the planned 6/3/3/3 balance — **dedicated-gpu**: baseten, modal, runpod, together-ai, fireworks-ai, coreweave; **hyperscaler-dedicated**: aws-bedrock-provisioned, azure-openai-ptu, vertex-ai-provisioned; **managed-selfhost**: huggingface-inference-endpoints, nvidia-nim, databricks-model-serving (Databricks qualified as the third candidate from primary sources — no 6/3/2/4 rebalance needed); **eu-sovereign**: ovhcloud, scaleway, nebius. Every populated fact carries evidence_url + verified date (2026-07-07/08); `npm run validate` green. RunPod is an existing affiliate — its affiliate link must not render before the piece 8 disclosure pages land (no `affiliate_url` is set in any YAML yet, so nothing renders today).

## What's done

- v1 (May 2026): Astro 5 + Tailwind 4 + MDX scaffold, 4 vendor profiles, 12 comparison pages, 1 article, editorial "Buyer's Brief" design. Live on Cloudflare.
- Branches reconciled: `fix/cloudflare-deploy` and the 2026-05-20 audit merged to `main`; `v2` branched from `main` (4eca61c).
- **Piece 0 (2026-07-07)**: governance scaffold closed — `THREAT_MODEL.md`, `CONTEXT.md` created; `DECISIONS.md` records the spec §2 locked-decision table; `CHANGELOG.md` started; README phase marker moved Frame → Build. Tooling wired: Biome (lint+format), lefthook pre-commit (typecheck + tests + lint), `node --test` (`npm test` green; lint, `astro check`, and build all clean). Baseline evidence in `docs/example_runs/v2-baseline/`: `wget` mirror of live v1 (`site/`) + full-page screenshots of home, vendors, vendor detail, compare index, compare pair, about (`screenshots/`).
- **Piece 1 (2026-07-07)**: vendor schema v2 in `src/schemas/vendor.mjs` (shared by `content.config.ts` and the test suite) — evidence_url + verified date required per populated fact, `unknown` only without evidence, strict against v1 leftovers, `-vs-` slugs rejected. All 4 vendor YAMLs migrated with facts re-verified against primary sources fetched 2026-07-07; unsourced v1 editorial content dropped. Templates render v2 facts ("Not verified" for unknowns) pending the piece 4–5 rebuild; homepage stats computed from data. 14 tests green.
- **Pieces 2–5 (2026-07-07)**: design tokens (Inter + JetBrains Mono self-hosted, serif fonts removed); shell restyle (Issue/newsletter framing killed — no `/newsletter/` route ever existed, so nothing to redirect); VendorMatrix (filterable, JS-optional, homepage hero + `/vendors/`); evidence-linked vendor detail template (EvidenceLink + LastVerified per section, "Not verified" for unknowns). See CHANGELOG.md for detail.
- **Pieces 6a–6k (2026-07-07/08)**: bench extended 4 → 15 via parallel research agents, one commit per vendor, `npm run validate` as merge gate; all facts primary-sourced; spot-checked evidence URLs (HTTP 200 + claim-on-page) before each commit batch. Databricks Model Serving qualified as the third managed-selfhost candidate (published BAA at databricks.com/legal/baa; ISO 27001 incl. AWS single-tenant; FedRAMP), so the 6/3/2/4 rebalance fallback wasn't needed. Notable per-vendor caveats (unknowns and scope limits) recorded in each YAML's notes.
- **Piece 7 (2026-07-08)**: changelog system — `data/changelog.yaml` (Zod schema `src/schemas/changelog.mjs`: typed entries, ISO dates, newest-first enforced, vendor slugs cross-checked) drives `/changelog/` and the homepage "Last data change" stat; static review stamp removed; validate + tests cover it; CHANGELOG.md cross-references the site changelog.
- **Piece 8 (2026-07-08)**: legal/compliance pages — `/privacy/`, `/terms/`, `/disclosure/` and the `/methodology/` correction process; affiliate disclosure gating wired so a `affiliate_url` only renders once `/disclosure/` exists (tested).
- **Piece 9 (2026-07-08)**: all 105 compare pages regenerated for the 15-vendor set; `-vs-` slug ADR (`DECISIONS.md`); per-page data-derived differences summary (`src/lib/compare.mjs`, `differencesSummary`) as the thin-page SEO mitigation — every line computed from the two YAML records, `unknown` → "not verified".
- **Piece 10 (2026-07-09)**: integrity copy audit — overclaim greps (`comprehensive|all major|read by`, plus a broader marketing-phrase sweep) returned no substantive hits; the strongest data-backed claim (methodology's "a populated fact always carries a URL and a date") is enforced by the schema and 28 passing tests. The one open sub-item — the "Edited by Simon Wilson" editorial attribution, an unverified placeholder — was **resolved 2026-07-09 (`0b3f524`)**: Simon confirmed his name is **Simon Newton** (LinkedIn vanity slug is the reversed `/in/newton-simon/`, chosen because `simon-newton` was taken). `fix(copy)` corrected all six instances across about/privacy/contact/article/config/README and wired the contact-page LinkedIn placeholder to the live profile.
- **Piece 11 (2026-07-09, `bb12dcc`)**: SEO/meta — generated `public/_redirects` (`/compare/` index → `/vendors/`; every reverse-ordered compare pair → its canonical alphabetical page; 6 reverse URLs were live in v1); hand-rolled `/rss.xml` endpoint and a real 1200×630 `og-default.png` (sharp) to fix BaseLayout references that pointed at nonexistent targets; homepage WebSite/Organization JSON-LD; sitemap regenerated (105 canonical compares only, no reverse/index leakage). `gen:redirects` + `gen:og` npm scripts. `feat(seo): v2 meta, sitemap, redirects`.
- **Piece 13 (2026-07-09)**: `.claude/skills/evidence-linked-directory/SKILL.md` captures the method (evidence invariant, unknown-not-guess, canonical routing, thin-page mitigation) and the three gotchas below; lessons appended here.

## v2.1 sprint (2026-07-12, branch `feat/v2.1-analysis`)

Post-ship audit fixes plus an analysis layer. One commit per piece, gates green before each (lint, `node --test`, `astro check`, `npm run validate`), pushed per piece.

- **Post-ship audit**: read-only integrity audit of the launched v2, report at `docs/example_runs/v2-launch/audit-report.md`. All 62 evidence URLs returned 200. Two medium findings fixed (A1, A2); low findings deferred to v3.
- **A1, Databricks SOC 2 evidence**: the `SOC2_TYPE2` evidence_url pointed at the HIPAA page. Repointed to `https://www.databricks.com/trust/compliance/soc`, which names the SOC 2 Type II report (verified 2026-07-12). Public changelog entry added.
- **A2, `_redirects`**: `compare/[slug].astro` promised reverse-pair 301s via `_redirects` but none existed. Added `scripts/gen-redirects.mjs`, wired into `npm run build`, emitting `public/_redirects` with 105 reverse-to-canonical rules (gitignored as generated). Cloudflare Workers static assets honour `_redirects` up to 2,000 rules.
- **B, region verification**: the 8 empty-region vendors researched from primary sources. Populated: modal, runpod, databricks-model-serving (US, Europe, Asia-Pacific) and huggingface-inference-endpoints (US, Europe). Recorded not verified with provenance comments: baseten, together-ai, nvidia-nim, vertex-ai-provisioned. One commit per vendor, changelog entry per populated vendor. Regions still carry no schema evidence field (v3 candidate).
- **C, editor identity**: `/about/` gains a "Who runs this" section naming Simon Newton (military intelligence, delivery at Ocado Technology, independent applied AI builder, LinkedIn). The prior "Simon Wilson" attribution is replaced site-wide (about, privacy operator, article author default and existing byline, README).
- **D, article**: "The jurisdiction problem: why an EU region is not EU sovereign" (`/blog/jurisdiction-eu-region-not-sovereign/`). Residency versus sovereignty, CLOUD Act (18 U.S.C. 2713) cited, all 15 vendors walked and linked to their profiles.
- **E, article**: "Why this site says Not verified so often" (`/blog/why-not-verified/`). The methodology as a piece, using the A1 bug as the worked example.
- **RSS**: dependency-free `/rss.xml` endpoint (`src/pages/rss.xml.ts`). BaseLayout linked it but no feed existed. All three articles appear.
- **F, monthly dispatch template**: `src/content/templates/monthly-dispatch.md`, excluded from the build (not a configured collection; verified absent from `dist/`).
- **G, close-out**: this STATE update and the CHANGELOG entry; deferred audit items logged to v3.

Article writing rules held throughout: analyst tone, UK English, no em dashes, every vendor claim linked to its profile or a primary source.

## Polish pass (2026-07-13, on `main`)

Six small pieces, one commit each, gates checked directly (exit codes) before every commit.

- **P1 — em dashes + gate** (`b8e219d`): rewrote every em dash (U+2014) under `src/` (reader copy, page titles, the `X | singletenant.ai` title separator, and code/CSS comments) as commas/colons/full stops. `npm run validate` now walks `src/` and fails with file:line on any U+2014, so the no-em-dash house rule (already an article-writing rule) can't regress. Also switched the compare-table empty-tags cell from a bare dash to "Not verified" (see resolved v3 item below).
- **P2 — CoreWeave ISO 27001 note** (`7699f99`): the note already explained the ISO 27001 exclusion but cited nothing; attached the primary source (CoreWeave's security page uses "aligns … to industry-standard SOC2 and ISO 27001 frameworks", verified live 2026-07-13 at `https://www.coreweave.com/security`). Changelog entry added. The task premise ("profile doesn't explain it") was outdated — the fix was the missing citation, not a new sentence.
- **P3 — homepage og:title** (`600813e`): added an optional `ogTitle` prop to BaseLayout (og:title/twitter:title fall back to the branded `<title>` but can be overridden); homepage social title is now "singletenant.ai | evidence-linked single-tenant LLM hosting data" while `<title>` stays the bare brand. Subpages already had descriptive og:titles and were left alone.
- **P4 — category vs residency** (`e48684f`): one-sentence footnote under the matrix table (in VendorMatrix, so it appears on both the homepage and `/vendors/`) explaining that category reflects parent jurisdiction while a residency guarantee is a separate per-vendor verified fact, so an EU-sovereign vendor (e.g. Nebius) can still read "Not verified". Links to the jurisdiction article.
- **P5 — heading hierarchy** (`34e8aaa`): fixed two h1→h3 skips Lighthouse flagged — ConsultingCTA's h3 (rendered directly under the hero h1 on the homepage) and the compare page's "quick verdict" vendor-card h3s, all promoted to h2. Semantics only; every promoted heading already carried an inline `font-size`, so rendering is unchanged. A script over all 133 built pages confirms zero heading-level skips.
- **P6 — font CLS/preload** (`b82c5a9`): preload the two latin woff2 the site paints with (Inter body, JetBrains Mono) in BaseLayout, hrefs imported via `?url` so they match the `@fontsource` `@font-face` src (no double-download). `font-display: swap` was already set by `@fontsource` (verified in built CSS). Browser Lighthouse/screenshots remain gated out of this sandbox — Simon to confirm CLS < 0.1 live.

## Structured-data pass (2026-07-13, on `main`, shipped live)

JSON-LD audit + extension across the programmatic templates, two commits, gates checked directly (exit codes) before each, pushed and verified live on `singletenant.ai`. All markup emits only facts the pages already render (SPEC §5 integrity): no `aggregateRating`, `review`, `offers`/`price`, and no `FAQPage` (the compare pages have no visible Q&A to back it). Shared builders live in `src/lib/schema.mjs` (same pattern as `labels.mjs`/`compare.mjs`); `tests/jsonld.test.mjs` guards the integrity rule with a recursive forbidden-keys assertion applied to every graph.

- **S1 — vendor + compare templates** (`dfb7412`): `/vendors/` directory now emits a `Dataset` (`variableMeasured` = the 5 tracked dimensions, `keywords`, `dateModified` from the changelog) plus an `ItemList` enumerating all 15 vendors, plus a `BreadcrumbList` — it previously had no structured data. Vendor profiles: the bare `SoftwareApplication` gained a `provider` Organization and a `dateModified` from the vendor's latest verified fact, plus a breadcrumb. The 105 compare pages: a `Dataset` whose `about` is the two vendors' `SoftwareApplication`s, plus a breadcrumb — also previously bare. 11 new tests (37 total after S1).
- **S2 — article templates** (`add8f5c`): `ArticleLayout` moved off its inline object onto the shared `articleSchema` builder — `Article` (headline, `author` Person = Simon Newton, `datePublished`/`dateModified`) plus a Home > Blog > title breadcrumb. The `publisher` Organization now carries the site `url` + `logo` the inline object was missing (it emitted `name` only). Added 3 article tests (40/40 total), including the same forbidden-keys guard.
- **Gates each commit**: `npm test` 40/40, `lint` clean, `typecheck` 0/0, `validate` clean, `build` 133 pages; emitted `ld+json` extracted and JSON-parsed from a built page of each type.
- **Live verification (post-push)**: deploy went live ~30s after push. Spot-checked all four page types on production — every block is well-formed JSON, URLs absolute, dates from real data, ItemList lists 15 vendors, compare `Dataset.about` carries both apps, and a live forbidden-keys scan found none.
- **Google validation — CONFIRMED 2026-07-13**: Rich Results Test run against a live article, `/vendors/`, and a profile (`/vendors/modal/`). All three parse; the `SoftwareApplication` reports "1 valid item, eligible for rich results". Every flag returned is a non-critical *optional* field: Article missing `image`, Dataset missing `license`, SoftwareApplication missing `offers` + `aggregateRating`. The last two are deliberate — they are exactly the fabrication-risk fields the integrity rule refused to invent, so they stay permanently absent. The two fillable gaps (`image`, `license`) are logged as v3 candidates below. The piece-12 Lighthouse ≥ 90 + screenshots remain separately owed.

## Orientation layer (2026-07-18, branch `feat/v2.2-orientation`, PR open)

Human-orientation pass (SPEC v2.2 O1–O5): make a first-time visitor able to answer "what is this and is it for me?" in five seconds. One commit per piece, gates checked directly and via the lefthook pre-commit; browser-driven verification of every interactive change. PR open against `main`, pending Simon's review + merge (auto-deploy fires on merge, not before). Site/UX change, so CHANGELOG.md only, nothing in the public `/changelog/`.

- **O1 — problem-first hero** (`5054753`): `<h1>` leads with the reader's problem and the offer (comparison of the 15 vendors on compliance, data residency, jurisdiction; count build-time-derived); methodology promise demoted to the subline. `og:title`/meta description unchanged, still consistent.
- **O2 — intent entry chips** (`751d9c1`, picker `ef3a001`): three no-JS, 44px chips under the hero for the EU-sovereignty, compare, and newcomer intents. EU chip deep-links `/vendors/?category=eu-sovereign`; `VendorMatrix` honours the param as progressive enhancement (full table without JS). `/compare/` returns as a **two-vendor picker** (not the removed 105-pair hub) — new DECISIONS.md ADR supersedes the 2026-07-08 removal, and `gen-redirects.mjs` drops the `/compare/ → /vendors/` 301 that would shadow it.
- **O3 — human labels for every rendered enum** (`f7850dd`): deployment/region/category/cert tokens routed through `src/lib/labels.mjs` in matrix, profile, compare, and `ComparisonTable`; new `DEPLOYMENT_LABELS`/`REGION_LABELS` + helpers. Raw hyphenated schema tokens no longer reach any cell; tokens unchanged in YAML/JSON-LD/URLs. `tests/labels.test.mjs` fails the build on any unmapped value (44/44 tests).
- **O4 — first-visit column set** (`303d22f`): homepage matrix defaults to 5 columns (Vendor, Category, Regions, Compliance, Data residency) with a "Show all columns" toggle for Deployment + Pricing (new `collapsible` prop); `/vendors/` unchanged; no-JS shows the full table. Toggle stayed cheap, no VendorMatrix restructuring, so the O4 stop-and-report hatch was not triggered.
- **O5 — 5-second pass + close-out**: above-the-fold read confirms offer-before-methodology, no raw token visible, chips land correctly; docs updated; PR opened with before/after homepage screenshots.
- **Gates**: `npm test` 44/44, `lint` clean, `typecheck` 0 errors, `validate` clean (no em dashes), `build` green. Interactive behaviour (picker routing, EU deep-link filter, column toggle) verified in headless Chromium against `astro preview`.

## v2.3 sovereignty sprint (2026-07-19, branch `feat/v2.3-sovereignty`, PR open)

UK and sovereignty-washing sprint (SPEC v2.3 S1 to S7). One commit per piece, gates checked directly (exit codes) before each, plus a headless functional check of the chip filter. PR open against `main`, pending Simon's review of the three new articles before merge (auto-deploy fires on merge, not before). Per-vendor data changes go to the public `/changelog/`; the articles, schema and chip are project/site changes in CHANGELOG.md only.

- **S1 UK region bucket** (`e82df13` plus three data commits): `uk` added to the regions enum with label and mapping test; `/methodology/` defines the five buckets, with europe narrowed to EU/EEA excluding the UK (redefinition landed in the same change that first uses `uk`, per the gotcha). Re-verified all vendors from primary sources; UK added to Baseten, CoreWeave and Modal where a source named it, never inferred from "europe".
- **S2 UK-sovereign category + Civo** (`b02d1d9`, `ec41709`): research gate concluded outcome (a). Civo qualified from Companies House and its own primary pages (UK-resident sole PSC, no foreign parent; single-tenant GPU via VFIO passthrough; UK residency; ISO 27001, SOC 2). Fifth category `uk-sovereign` added (enum, label, blue CategoryTag, matrix footnote). 16 vendors, 120 compare pages, counts derived from data. The marketing listicles that prompted the hypothesis were not cited.
- **S3 jurisdiction consistency gate** (`0494453`): article re-walked against final v2.3 data, now sixteen vendors with Civo as the UK-sovereign entry; corrected entry in the public changelog.
- **S4 sovereignty washing** (`bb431e5` schema, `6993701` article): article `keywords` field added; "Sovereignty washing" scores the hyperscaler sovereign-cloud pitch against the EU framework's SOV-2, 939 words. `_redirects` regenerated for Civo's reverse pairs (`6545669`).
- **S5 UK buyer's position** (`09f2a71`): separates the EU-UK adequacy renewal (a transfers finding, valid to 27 Dec 2031) from sovereignty, applies the jurisdiction lens UK-side, and gives the honest inventory with Civo as the one UK-parented option, 1000 words.
- **S6 residency vs sovereignty guide** (`2c583d3`): definition-first evergreen guide, the cluster's SEO hub, 624 words.
- **S7 chip + interlink close-out** (`7bbfc55`, this update): "UK & EU sovereignty options" chip filters both sovereign categories via a comma-separated deep link, no-JS fallback intact (verified headless: 4 of 16 for the pair, Civo alone for a single value, all 16 with no param); every cluster article links two others plus the matrix; RSS carries the three new pieces.
- **Gates each piece**: validate 16/16 plus no em dashes, lint clean, 49/49 tests, typecheck 0 errors, build 153 pages, each new article within its word band. All legal and regulatory facts fetched at write time from primary or near-primary sources (EC, ICO/EDPB, FCA, gov.uk, Cornell LII, the EU framework document), none from model memory.

## What's next (spec pieces, in order)

1. ~~**Piece 12** — validate + ship~~ **SHIPPED 2026-07-09** (`main` @ `1cd24c3`): security-review clean, lint/tests/typecheck green, live HTTP spot-check passed (301s + copy verified). **Still owed** (browser-gated, deferred to Simon): Lighthouse ≥ 90 perf/SEO/a11y, screenshots, and a `docs/example_runs/v2-launch/` snapshot — run against the live site and log when done.
2. **Piece 14** — weekly report-only evidence drift watch (`~/bin/singletenant-review.sh` + user timer; HTTP-checks every `evidence_url`; Telegram summary, token from `~/.hermes/.env`; never edits data — decision 4).

## Open items

- ~~Value checkpoints~~ — confirmed by Simon 2026-07-07 (DECISIONS.md decision 6): ≥10 referring domains; ≥15% returning-visitor share; ≥1 unsolicited consulting enquiry, at 90 days post-launch.
- ~~**Consulting CTA target**~~: moot. Consulting copy removed in the 2026-10-17 reposition.
- **Replace value checkpoint 3** (decision 6 "at least 1 unsolicited consulting enquiry"): needs a non-consulting metric (e.g. newsletter subscribers once live, or inbound corrections and submissions).
- ~~**Vendor re-verification**~~: done 2026-10-17 (AUDIT.md 3.1). Next due by 2026-12-16. Method that worked: render every source URL in headless Chromium (Playwright in node_modules, browsers in ~vpc/.cache/ms-playwright), save `innerText`, grep each claim; curl for Cloudflare-challenged trust pages (trust.runpod.io) and PDF downloads (Databricks BAA/DPA); Mintlify docs serve `.md` for collapsed accordions.
- ~~**Consistency** (AUDIT.md 3.2)~~: resolved by the evidence levels (AUDIT.md 3.3, `6772da5`): one rule (contractual / stated / not verified) for every cert and residency fact, documented at /methodology/#evidence-levels; renamed products display "Old (now New)". Indexed compare pairs 67 -> 75.
- **Pair scoring vs three-level residency** (AUDIT.md 3.3): decide whether Contractual vs Stated should count as a full residency difference.
- **Residency methodology** (AUDIT.md 3.1): decide whether an enforced, documented product control (Fireworks US-only, Baseten US/EU regional deployments, Vertex multi-region endpoints) counts as a residency guarantee, or only contractual terms do (current rule).
- **Compare rival pairs** (AUDIT.md 2.3): write pair-specific editorial for the hyperscaler trio and OVHcloud vs Scaleway before overriding them to indexed, or leave them noindexed.
- **Newsletter enablement**: Email Routing on the zone, deploy `workers/newsletter`, set FORM_DESTINATION, re-date /privacy/, then flip `FEATURES.newsletter`. Decide on double opt-in and a sending service before the first send.
- **Editorial cadence**: monthly manual review, tracked in the public `/changelog/` — formalise on `/methodology/` at piece 8.

## v3 candidates (explicitly out of scope for v2 — decision 4, spec §9)

- Automated data collectors (data-platform pattern). v2 freshness = manual review + visible changelog + report-only drift watch.
- Dark mode.
- Any API over the vendor data.
- **Region evidence**: give `regions` the same value plus evidence_url plus verified structure as compliance, pricing and sovereignty (surfaced in v2.1 piece B; regions currently carry no in-product evidence, only a YAML provenance comment).
- **OVHcloud certifications URL** is a 2-hop redirect to `/en/compliance/`; point the four OVHcloud cert evidence_urls at the final URL (audit section 2, low).
- **Shared trust-centre evidence**: baseten, runpod, nebius, fireworks-ai and ovhcloud cite one landing URL for several certs rather than per-cert pages; deep-link where the trust centre allows (audit section 2, low).
- ~~**Compare-table empty-array parity**: empty tag fields render `-` in the compare table while other unknowns render "Not verified"; make them consistent (audit section 3, low; not triggered by current data).~~ **Resolved 2026-07-13 (P1, `b8e219d`)**: empty tags now render "Not verified" to match the sibling branch.
- **Article `image` for JSON-LD**: articles emit no `image` (Google flags it as an optional Article field). A per-article og-image — even a templated one rendering the title — would earn richer Discover/search display and let `articleSchema` add an `image`. Ties into `scripts/gen-og.mjs`, which already exists. Nice-to-have, zero urgency.
- ~~**Dataset `license`**: the `/vendors/` and compare `Dataset`s carry no `license` (Google flags it as optional; it slightly helps Dataset Search). Adding one (e.g. `CC BY 4.0`, attribution required) is a *business decision*, not a technical one.~~ **Resolved 2026-07-13**: business decision made — data may be reused with attribution, so both Datasets now declare CC BY 4.0 (`DATA_LICENSE` in `src/lib/schema.mjs`), and the site footer carries a human-readable CC BY 4.0 note (`rel="license"` link) so the licence is visible to readers, not just in JSON-LD.

## Key files

- `SPEC_singletenant_v2.md` — the v2 build spec; piece table is the plan of record.
- `DECISIONS.md` / `CHANGELOG.md` / `THREAT_MODEL.md` / `CONTEXT.md` — governance set.
- `src/content.config.ts` — Zod schemas; single source of truth for vendor data validation (schema v2 lands here in piece 1).
- `src/content/vendors/*.yaml` — the database, one file per vendor.
- `src/pages/vendors/[slug].astro`, `src/pages/compare/[slug].astro` — programmatic page generation.
- `docs/example_runs/v2-baseline/` — frozen v1 evidence (mirror + screenshots).
- `tests/wiring.test.mjs`, `biome.json`, `lefthook.yml` — quality gates run by lefthook pre-commit.

## Lessons

- Captured into `.claude/skills/evidence-linked-directory/SKILL.md` (piece 13). The three gotchas below are the skill's Gotchas section.
- Never pipe gate commands (`npm run validate`, `git commit`) through `tail`/`head` — the pipe masks the exit code and caused two silent commit failures on 2026-07-07. Run the command bare, check `$?` directly, and verify commits landed via `git log`.
- Verify the repo path before any git work. Two working copies of this repo existed: `/home/vpc/projects/singletenant-ai` (canonical) and `/home/vpc/brain/projects/singletenant-ai` (stale). On 2026-07-18 a session worked in the stale copy and produced a redundant compare-picker implementation plus a mislabeled CHANGELOG entry (the real picker already existed on `feat/v2.2-orientation` in the canonical copy). The stale copy was reset to `origin/main` and retired; the canonical path is recorded at the top of this file. Always confirm `pwd` matches it before branching or committing.
- Pass multi-line commit messages via `git commit -F <file>`, not a here-doc. Running git as `vpc` from a root shell means the here-doc is nested inside `sudo -u vpc bash -c '…'`; the delimiter got mangled on 2026-07-13 and a commit body truncated to one word. Write the message to a temp file in the repo, `chown vpc`, `commit -F`, then remove it — and read the committed body back with `git log -1 --format=%B` to confirm.
- Research agents can leave valid uncommitted work when a session dies — check `git status` for orphaned YAMLs before relaunching agents, and validate + commit them first (recovered 4 vendors that way on 2026-07-08).
- Spot-check that each evidence_url actually contains the claim, not just that it returns 200 — the Databricks HIPAA_BAA cert initially cited a page saying only "HIPAA compliance options"; the fix was pointing at the published BAA (`databricks.com/legal/baa`).
- Record `unknown` when the primary source doesn't clearly support the claim; don't infer from a launch blog or a rebrand. Vertex AI Provisioned Throughput's public GSU price list and regional availability weren't verifiable, so `pricing.public` and `data_residency_guarantee` stayed `unknown` and `regions` empty rather than being back-filled from marketing copy (2026-07-08).
- A schema-enforced evidence invariant pays off downstream: the piece 10 integrity copy audit found nothing to fix because unsourced claims were already impossible to commit. Enforce integrity in code, not in a late review pass.
- Meta references must resolve — the v2 BaseLayout shipped a `rel=alternate` to `/rss.xml` and an `og:image` at `/og-default.png`, neither of which ever existed (both inherited unnoticed from v1). Every `<link>`/`og:*`/feed reference needs a real target: build it or drop the tag (piece 11).
- A live evidence link can still be the wrong source. The Databricks SOC 2 evidence_url returned HTTP 200 but pointed at the HIPAA page, not a SOC 2 page, so a link-health check passed while the citation was wrong. Only reading the page for the specific claim catches it. Caught by the v2.1 post-ship audit, fixed in piece A1.
