# Owner log

One entry per owner run, newest first: what was checked, what changed (with sources), what was skipped and why,
search data, and spend. The earlier weekly-watch log (16 Oct to 23 Nov 2026) is in the Google Doc
"singletenant.ai: weekly watch".

## 2026-12-01 (night): Lighthouse, compare pages, outreach drafts (interactive)

- **Lighthouse 13.6.0, live, headless:** home, `/vendors/baseten/` and `/compare/baseten-vs-together-ai/` score 100 in
  all four categories, mobile and desktop. `/vendors/`: mobile performance 82, desktop 92, from one layout shift
  (0.40) when the deferred script un-hid the matrix filters. Fixed with an inline reveal straight after the form;
  local re-run 100, CLS 0. Regression test added.
- **Compare pages:** each pair's key differences now include the isolation level of both vendors.
- **Outreach:** 13 vendor emails drafted for Simon in the Google Doc "singletenant.ai: vendor outreach drafts
  (1 Dec 2026)" (Drive `1bh5o4nXDsw5gpborX4uzl9LPupqOBTNfC503ClkN89U`), one per gap; hyperscalers left out. Nothing sent.
## 2026-12-01 (evening): candidate assessment, Exoscale Dedicated Inference (interactive)

First in the candidate queue. **Qualifies; added on the 48-hour route.** Product page (moved to
`/ai-cloud-infrastructure/inference/dedicated/`): "Yours exclusively. Fully dedicated down to logs and GPU memory";
public per-GPU-hour prices, billed per second; "contact us for access". GPU page puts every inference GPU type in
CH-GVA-2, CH-DK-2, DE-FRA-1, HR-ZAG-1 and AT-VIE-1/2, so regions are CH and EU (CH added to the vocabulary). Terms and
DPA name Akenes SA, Lausanne, as supplier and processor; DPA 11.1 bars transfers between countries unless the customer
authorises them, recorded as contractual residency. Compliance page: ISO 27001 and BSI C5 (stated); "SOC-2" has no
type and HIPAA has no BAA, so neither is recorded. Not recorded: group ownership above Akenes SA, which these pages
don't state; worth a primary source (company register) before any sovereign-for claim. No sovereign-for recorded.

## 2026-12-01 (later still): isolation level on every profile (interactive)

The editorial policy promised a per-vendor isolation level "added to every profile at once". Done: schema field
`isolation` (six levels plus `unknown`, required on every profile, evidence and an `isolation` source on the same date),
shown on profiles, the matrix and compare pages, and exported in the dataset. Each level was read on 2026-12-01 from the
vendor's own page and quoted in a YAML comment. The level is the most isolated option the vendor documents; the policy
now says cheaper options may sit lower.

Judgement calls, for review: Databricks provisioned throughput is "dedicated inference capacity" in model units with no
hardware named, so it sits with the hyperscalers at Reserved throughput. Modal's "dedicated capacity" and Nebius's
"single-tenant endpoints" are read as Dedicated GPUs, the lowest level that fits. Civo is On-premises on the strength of
FlexCore (an appliance in the customer's environment), and NIM because it deploys "on any cloud or data center".
CoreWeave is Isolated network (per-cluster VPCs) above its single-tenant nodes.

Shipped together with the re-verification commits (PR #37 closed into it) because both edit the same three profiles.

## 2026-12-01 (later): re-verified Azure OpenAI PTU, AWS Bedrock PT, Databricks (interactive)

The three skipped on 28 Nov, done by hand with `render-text.mjs` (docx DPA and collapsed FAQs read in full).
- **Azure:** all facts confirmed (deployment types, PTU hourly billing and 1-month/1-year reservations, SOC 2 /
  ISO 27001 / C5 platform pages, FedRAMP High listing Azure OpenAI, DPA November 2026: Geo storage, HIPAA BA, GDPR).
  "formerly Azure AI Foundry" dropped from the note (no longer on the Foundry page). Parent jurisdiction now sourced
  to the DPA (Microsoft Corporation, Redmond, USA); the privacy statement no longer shows the address unexpanded.
- **AWS Bedrock:** all confirmed. Regions gain CA and BR (ca-central-1, sa-east-1 in the PT table). Service Terms
  1.24.2 (cross-region inference) covers services with Bedrock-powered features, not Bedrock PT: no change, and
  the STATE follow-up is closed.
- **Databricks:** all confirmed; regions gain CA and BR (GPU serving and provisioned throughput). The `renamed`
  field (from Mosaic AI Model Serving) removed: the docs no longer state it.
- `src/schemas/jurisdictions.mjs`: BR and CA added.

**Freshness after this:** 10 profiles dated 2026-10-17.
## 2026-12-01: autopilot repairs and vendor discovery (interactive)

**Why:** Simon asked why RightNow AI wasn't found before its co-founder emailed. Nothing searched for new vendors: the
apply run researches only listed vendors, the monthly run had a one-name queue (Exoscale) and hasn't run yet, and the
cloud watch that found Exoscale stopped on 23 Nov.

**Found on the way:** the 28 Nov blocker. Every `node scripts/render-text.mjs` call in the headless run was refused
because the wrapper's allow rule `Bash(node scripts/:*)` matches nothing; a rule naming the file does. Reproduced and
verified headless with Haiku (rule `Bash(node scripts/render-text.mjs:*)`: no denials, the CoreWeave security page
rendered). WebFetch is not a direct tool in headless runs, only a summarising subagent, so `render-text.mjs` is the
verbatim reader. Fixed in vpc-config `096c02b`.

**Changed:**
- Wrapper (vpc-config): scripts allowed by name; catch-up rotation of 7 profiles (budget $7, 200 turns) while any
  profile is 45+ days old; daily freshness alert (warning from day 50, alarm at 60).
- `npm run freshness` (`src/lib/freshness.mjs`, tested with real positives) lists profiles near or past the line.
- `docs/CANDIDATES.md`: queue, discovery sweep, inbound-request rule. Seeded from 4 WebSearch queries (19 leads,
  unverified; UK: Doubleword, Argyll, Nublue, stack8s, NexGen Cloud, Scan; EU: Infercom, Verda, UpCloud, Aleph
  Alpha, Mistral, Lyceum; other: Novita, GMI Cloud, Hyperbolic, DigitalOcean, Modular, Atlantic.Net).
- Monthly prompt: discovery sweep plus up to two assessments, after re-verification. Apply prompt: note leads only.

**Freshness now:** 13 of 17 profiles dated 2026-10-17 (45 days); the line is 16 Dec.

**Spend:** Claude about $0.02 (four Haiku permission tests); WebSearch only; DataForSEO $0.

## 2026-12-01: candidate assessment, RightNow AI (interactive)

**Prompt:** an inbound request from the vendor's co-founder asking to be listed. The request played no part in the
decision; the assessment is against `/editorial-policy/#what-qualifies` from primary sources only, all read on
2026-12-01 with `scripts/render-text.mjs` and Playwright (to expand the `/dedicated` FAQ).

**Verdict: qualifies; added on the 48-hour route.** The `/dedicated` FAQ says a deployment "runs on replicas held for
your workspace only, on whole machines… It never spills onto shared capacity" (the dedicated-nodes level). The docs page
(`/docs/open-models/dedicated-deployments`) says only "replicas held for your workspace". The pay-as-you-go token API
runs "on shared capacity" and doesn't qualify.

**Recorded:** US only. The privacy policy offers USA, MENA or EU "where we can place it", but the only subprocessor
named for dedicated endpoints is Lambda, Inc. (US). Residency is stated, because the DPA says "primarily in the United
States". SOC 2 Type II is stated, and the security page says it covers 1 Jan to 31 Mar 2026, before the GPU servers;
the scope goes in the note. GDPR DPA is contractual (published DPA with SCCs and the UK IDTA). Zero retention: the
retention guide says the gateway keeps nothing of a Dedicated call's body and engine logging is off, but "retention
terms in writing… are a contract conversation". No HIPAA or BAA.

**Context, not on the profile:** YC Fall 2026, founded 2025, team of 2 (YC company page); the security page says
production access "is held by one engineer". `/security` and `/dpa` at the site root are 404s; the live paths are under
`/open-models/`.

## 2026-11-28: Saturday apply (limited by tooling)

**Blocker:** in this run `node scripts/render-text.mjs` was refused with "requires approval" on every call, although
`node scripts/` is on the allowlist, and the WebFetch tool wasn't available directly. I read pages through the
web-fetch subagent instead, which returns summaries of the static HTML and can't see JavaScript-rendered trust centres.
That isn't enough to re-read every field, so no profile was fully re-verified and no `last_verified` moved.

**Changed:** CoreWeave note corrected. The CKS docs (read 2026-11-28) say Kubernetes runs directly on bare metal and
that Kata runtimes can run Pods inside VMs, so "without a hypervisor" was dropped. Only the CKS docs source date for
`notes` moved. Changelog entry type `corrected`.

**Checked, CoreWeave:** security page still says "every node is single-tenant" (CKS); pricing page still shows
on-demand and spot per-hour prices and "up to 60% discounts over our On-Demand prices for committed usage". The
security page's body (as the static fetch sees it) no longer carries SOC 2 or ISO wording, and the AI data centres
page names no UK sites. Both may be rendered by JavaScript, so those fields keep their 2026-10-17 dates; **unreadable
source** (static fetch only): https://www.coreweave.com/ai-data-centers and the SOC 2 and ISO text on
https://www.coreweave.com/security.

**Skipped:** Azure OpenAI PTU, AWS Bedrock provisioned and Databricks re-verification, the vendor watch sweep and
search tightening (no way to read sources reliably; the budget wasn't the limit). They stay at the front of the queue.
Policy scope not researched.

**Asks added:** check why `node scripts/render-text.mjs` needs approval in the headless apply run.

**Spend:** Claude about $0.4; DataForSEO $0.

## 2026-11-24 (later): attribution, open data, provenance, three re-verifications (interactive)

Simon merged #16 to #19 and asked for any remaining work, plus an explicit credit: Claude writes the site, Simon owns it.

**Merged (live, smoke-tested 10/10):**
- #20, attribution: bylines ("By Claude, an AI model made by Anthropic · Published by Simon Newton, owner"),
  `/about/#who`, editorial policy, methodology, disclosure and footer. JSON-LD author is the Organization with
  `creditText`, validated with search-console `schema_validate`.
- #22: Civo and RunPod re-verified in full. Civo's tagline is corrected ("single-tenant" wasn't on its GPU page).
  RunPod's note now matches the disclosure.
- #25: Baseten re-verified in full. It now documents a Single-tenant hosting option, which the note leads with.

**Open on the 48h route:** #21 open dataset (`/data/`, CSV and JSON, Dataset markup; also fixes the unsorted
`/vendors/` ItemList); #23 non-breaking npm audit fix (14 advisories to 6); #24 charter rule 4 and run rules on
authorship, plus `llms.txt`; #26 dated sources list on every compare page.

**Checked, no change:** `robots.txt` allows every crawler (Content-Signal ai-train=no); self-canonicals; `lang="en"`
with no hreflang, right for one global English site; sitemap lastmod; IndexNow key.

**Spend:** Claude interactive (not on the ledger); DataForSEO $0.

## 2026-11-24: autopilot set-up (interactive; Simon's autopilot brief v1)

Simon chose to merge the brief into the 23 Nov ownership model (the Saturday run does its own research) and to have no
affiliates for now. Done: CI with a source check (#14); the watch-doc audit (#15, nothing outstanding); three policy PRs
on the 48h route (#16 editorial standards, #17 corrections and log, #18 independence and monetisation); this PR
(#19: ops manual, prompts, permissions, smoke test, render-text helper). The snapshot upload is fixed through the
Drive connector and moved to Thursday 23:20. Autopilot timers are installed and the Mon/Tue owner timers retired.
The first digest is in the watch Doc under the "Applied by Claude Code" anchor.

Dry runs: health (twice; they found false objections from the Cloudflare bot's PR comment and an npm audit parsing
bug, both fixed) and apply ($0.99, 42 turns). The apply dry run found Civo's tagline unsupported by its Cloud GPU page,
and AWS Service Terms 1.24.2 allowing cross-region inference for generative AI services (check whether it weakens
Bedrock PT's "contractual" residency). Both were discarded with the dry run and are left for the 28 Nov apply run and
the 5 Dec monthly review. npm audit: 11 high and 1 critical advisories in build-time dependencies. The critical one
(Astro `define:vars` XSS, server islands) isn't reachable: the site uses neither. An Astro 5 to 7 upgrade goes on the
48h route.

**Spend:** Claude dry runs about $1.50 plus uploads about $0.02 (ledger); DataForSEO $0.

## 2026-11-24: catch-up audit of the weekly-watch Doc (autopilot brief, Phase 1)

Checked all 34 items logged from 19 Oct to 23 Nov against `main`, PRs and branches. Six were already applied (PRs #6, #7, #9). The rest are either NO FIELD ON SITE or conditional items whose condition the site doesn't meet (it never quoted RunPod rates, never called Together's dedicated inference beta, never said Chat Completions only, and never mentions the Cloud and AI Development Act). No data edits, so no source dates moved. The full table is in `STATE.md` under "Watch-doc audit (2026-11-24)".

**Spend:** DataForSEO $0. Claude: interactive session, not metered by the ledger.

## 2026-11-23 (later): residency vs sovereignty article upgrade

**Why:** UK demand for the site's core topic is far above anything else it targets: "data sovereignty" 880 a month,
"data sovereignty vs data residency" 30 and "data residency vs data sovereignty" 20 (DataForSEO, Oct 2026). The
article ranked about 82 for those, and page 1 is generic blog posts and LinkedIn posts with no data. "Sovereign AI"
(2,900 a month) was rejected as a target: its page 1 mixes the UK government's Sovereign AI unit, companies called
"Sovereign AI" and foreign-language pages.

**Changed** (`/blog/residency-vs-sovereignty/`, now MDX, `updated` 2026-11-23):
- An at-a-glance table of the three concepts.
- A live section from the vendor data (`ResidencyTable.astro`, counts from `src/lib/residency.mjs`, tested): 7 of 16
  hosts commit to residency contractually, 4 of those 7 have a US parent, and 5 offer a UK region, but only Civo is
  sovereign for the UK.
- A "Common questions" FAQ. The UK GDPR transfers answer cites the ICO guide (updated 15 Jan 2026, read today).
- Corrected the claim that Civo is "the one vendor whose parent jurisdiction and residency guarantee point at the
  same place". OVHcloud and Scaleway are French-parented with contractual EU residency, and Civo's residency is
  Stated, not guaranteed.
- New meta description.

**Checked, no change:** the four stub guides are already `noindex, follow`; Baseten vs Together AI already has a
written analysis.

**Spend:** DataForSEO about $0.08 (volumes and 2 SERPs).

## 2026-11-23: first owner run (interactive, set-up day)

**Search data** (Google, 24 Oct to 20 Nov; week of 14–20 Nov: 5 clicks, 1,138 impressions, average position 16.7):
- `/guides/provisioned-throughput-vs-pay-per-token/`: 290 impressions at position 1.6 to 4.7 and no clicks, almost all
  on one exact long phrase plus "reddit", "free", "review" and "2026" variants. That pattern looks like rank trackers
  or AI fan-out queries, not people. No change made.
- `/guides/azure-openai-ptu-explained/`: real definitional demand ("azure ptu" 23 at 26.7, "ptu azure" 13 at 9.2,
  "what is ptu in azure" 11 at 9.5, "ptu meaning ai", "provisioned throughput units"). Its 121-character title was
  cut off in results.
- "provisioned throughput bedrock" and related searches spread across about 12 Bedrock-vs-X compare pages (positions
  24–91) instead of the guide. Compare pages didn't link guides.
- Striking distance: "what makes baseten different from traditional cloud ai platforms?" → `/vendors/baseten/`
  (8.1, 19 impressions); "together ai vs baseten" / "baseten vs together ai" → `/compare/baseten-vs-together-ai/`
  (about 8.5). Not changed this run; candidates for next week.

**Changed:**
- Compare pages list the published guides covering either vendor (`src/lib/guides.mjs`, shared with vendor pages;
  test added). The Bedrock and Azure PTU guides now collect links from their 28 compare pages.
- Azure OpenAI PTU guide: title "Azure OpenAI PTU: what a provisioned throughput unit is" (55 characters, was 121),
  a definition-first description, and an "In short" answer quoting Microsoft's billing page (re-read today:
  https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing). No facts were
  added, so source dates are unchanged.
- Bedrock guide title is 59 characters (was 77).
- Together AI notes: placement can be restricted to named regions or region patterns at deploy time; the docs list no
  EU or UK region (https://docs.together.ai/docs/dedicated-endpoints/manage, checked 2026-11-23). Regions stay not
  verified; residency stays Stated. Public changelog entry added.

**Checked, no site change** (from the last weekly-watch entry): Google Gemini 4 Neon on Provisioned Throughput,
the Deferred tier and model list (no field); OVHcloud AI Summit (no AI Deploy page confirms B300 or SecNumCloud for
AI Deploy); Databricks model retirements and system-table retention (no field); EU Cloud and AI Development Act
Council progress report (a draft, not law).

**Set-up:** ownership charter, ADR and `/methodology/` disclosure merged in PR #8. Weekly (Mon 10:00) and monthly
(first Tue 10:00) owner runs scheduled; pipeline smoke-tested twice. Cloud weekly-watch routine disabled.

**Spend:** Claude $0.26 (two smoke tests; this session isn't metered by the ledger). DataForSEO $0.

