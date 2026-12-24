# Owner log

One entry per owner run, newest first: what was checked, what changed (with sources), what was skipped and why,
search data, and spend. The earlier weekly-watch log (16 Oct to 23 Nov 2026) is in the Google Doc
"singletenant.ai: weekly watch".

## 2026-12-24: agent-readiness brief (interactive session)

**Shipped, all live and smoke-tested:** #82 (robots `ai-train=yes`, AI-agent baseline), #83 (data credibility: derived
`last_verified`, build gates, change log with 204 backfilled rows, `vendors.schema.json`, archive job, accuracy audit),
#84 (markdown twins and `Accept` negotiation), #85 (MCP server at `/mcp`), #86 (change-log sync fix).

**Accuracy audit, first run (December):** 18 of 20 facts supported (90%, 95% interval 70% to 97%); $0.34. Corrected
from it: Together AI data residency stated to Not verified (its pages no longer say where data is kept), with the note
and the Azure OpenAI PTU comparison; Vertex AI Provisioned Throughput pricing summary reworded to the three sources.
Together AI's terms re-read 24 Dec for parent jurisdiction ("Together Computer, Inc., a Delaware corporation").

**Also:** turned off Astro's `compressHTML`, which had dropped the space before 217 inline links site-wide. Brought
#55, #72, #74 and #75 up to the Phase 1 rules (derived `last_verified`, change-log rows; derived dates equal the old
hand-kept ones); they stay on the 48h route. Registered `ai.singletenant/vendors` in the official MCP registry
(domain proof at `/.well-known/mcp-registry-auth`; key on the Minisforum only).

**Spend (Claude, this session's paid runs):** audit $0.34, MCP tests $0.012. Month so far: $12.34 of $20 (Claude $11.42, DataForSEO $0.92).

## 2026-12-19: verification desk built (interactive session)

Decisions made under the rules (decide and log), for the desk in `docs/SPEC_phase1_desks.md` 3.1:
- **Date-only refreshes get no `data/changelog.yaml` entry.** The profile's "Last verified" date already shows them,
  and a daily entry would bury real changes in `/changelog/` and the weekly brief. Value changes get an `updated`
  entry with their source.
- **A difference on a field with more than one source is listed for review, not edited.** In a trial on 19 Dec,
  Haiku proposed downgrading Bedrock's residency from `contractual` because the FAQ only states it, while the AWS
  Customer Agreement (clause 1.4) holds the commitment. A page with weaker evidence isn't a contradiction.
- **Whole pages, not 60,000 characters.** The desk renders with `RENDER_TEXT_LIMIT=500000`, so a quote near the end
  of a long agreement can still be checked. The default for other callers is unchanged.
- **Trial, 19 Dec, today's 4 oldest pages (all Bedrock, dated 2026-12-05):** 9 claims, 2 confirmed with exact quotes
  (agreement clause 1.4 for residency; the HIPAA reference for the BAA), 7 not confirmed, Haiku cost $0.015 (13
  turns). Not committed: the trial ran on the build branch.

## 2026-12-19: Nscale Dedicated Inference added (interactive session)

Every field read on 2026-12-19 (AI services and dedicated pages, security page, privacy policy, website terms, docs on
environments, placements and deploying a model).
- **Qualifies (dedicated nodes):** "An environment cluster is a set of GPU nodes in one region, dedicated to your
  workloads"; "Dedicated hardware. The model runs on your environment cluster. No other customer shares it."
- **Beta:** "Deploying models into Environments is in beta for private cloud organizations." Publicly documented, so it
  qualifies; said in the notes and changelog.
- **Parent GB:** privacy policy, Nscale Limited, company number 16925886 (England and Wales), and Nscale Global
  Holdings Limited, London. The website terms name Nscale AS (a Norwegian company form); the group structure isn't set
  out, so the UK holding company named in the privacy policy is used.
- **Not verified:** regions (the docs say clusters sit in one region chosen by VPC, but name none) and residency (no
  commitment found). ISO 27001 and SOC 2 Type 2 are `stated` (documents through the account team only).

## 2026-12-19: Infercom Dedicated Capacity added (interactive session)

Every field read on 2026-12-19 at its source with `scripts/render-text.mjs` (dedicated page, about, legal notice, DPA
v1.4 PDF, ISO certificate PDF).
- **Qualifies (dedicated nodes):** "on single-tenant hardware nobody else touches"; the comparison table: "Reserved
  (single-tenant)" against the per-token API's "Shared (multi-tenant)"; "Every listed model runs on one rack".
- **Residency contractual:** DPA 2(1): processing "exclusively in a Member State of the European Union or in another
  contracting state of the Agreement on the European Economic Area", with no routing outside for "fallback, overflow
  or load-balancing".
- **Recorded in the notes, not hidden:** SambaNova Systems, Inc. (US) operates the software stack as a sub-processor
  under SCCs, with access to account identifiers and request metadata; the DPA says prompts and outputs are not
  transferred to the United States.
- **Parent LU:** Infercom SCS, RCS Luxembourg B298727 (legal notice); "a Luxembourg company, controlled in Europe,
  with no US parent company" (about). `LU` added to `src/schemas/jurisdictions.mjs` (EU bloc).
- **Not recorded:** dedicated pricing (flat monthly, on request: `public: false`).
- Built on the Exoscale branch (#72), which also edits the jurisdictions file; the health run merges #72 first.

## 2026-12-19: Exoscale Dedicated Inference added (interactive session)

Every field read on 2026-12-19 at its source with `scripts/render-text.mjs`. Redoes closed PR #40 on current main.
- **Qualifies (dedicated GPUs):** "A physical GPU allocated exclusively to a deployment rather than shared with other
  customers" (docs overview); product page: "Fully dedicated down to logs and GPU memory".
- **Changed since the 1 Dec draft:** the parent is now `AT`, not `CH`. The terms say the supplier, Akenes SA
  (Lausanne), is "a subsidiary of the A1 Telekom Austria Group", and A1's imprint gives Telekom Austria AG,
  registered at the Commercial Court Vienna. The methodology records the parent company's country. The RTX Pro 6000
  rate rises from EUR 2.15 to EUR 2.80 an hour on 1 March 2027 (product page), and the A40 (EUR 1.05) is now listed.
- **Not recorded:** SOC 2 (listed with no type), HIPAA (no BAA), and who owns A1 Telekom Austria (its shareholder page
  rendered empty).
- `AT` and `CH` were added to `src/schemas/jurisdictions.mjs` (Austria in the EU bloc).

## 2026-12-19: weekly apply (last scheduled run)

**Result: no site data changed.** No profile could be completed, so no source date or `last_verified` moved. Budget
was kept low: nothing found justified more spend. Pages read on 2026-12-19 with `scripts/render-text.mjs`, searched for
the claimed terms.

**Rotation re-verify.**
- **Bedrock Provisioned Throughput: re-read, held at 2026-12-05.** Still supported: PT doc (fixed-cost throughput, MUs,
  no commitment, 1 month, 6 months; custom models need PT), supported-regions table (us-east-1, us-west-2, ap-south-1,
  ap-southeast-2, eu-central-1, eu-west-1, eu-west-2, eu-west-3), regions page (eu-west-2 is Europe (London), United
  Kingdom), pricing page (1-month examples), SOC, ISO 27001:2022, HIPAA, C5 lists (Bedrock named; Marketplace excluded
  for SOC, ISO and C5), service terms (DPA, SCCs and UK GDPR addendum incorporated; 50.12.3 PT commitments
  noncancellable), agreement (Washington law; content stays in the chosen Regions), FAQ (content stored at rest in the
  Region of use; not shared with model providers). **Held back by FedRAMP:** the AWS FedRAMP page still lists Bedrock
  with the footnote "The FedRAMP certification for Amazon Bedrock serverless models...". The profile on this branch
  still says `contractual`; the 14 Dec decision to move it to `stated` (PR #55) is not in this branch's base. I did
  not duplicate it, to avoid a conflict, so the profile can't move until #55 lands. Re-run it next time.
- **Azure OpenAI PTU: re-read, held at 2026-12-05.** Billing page (hourly per PTU; Azure Reservations of one month or
  one year; "Foundry reserves and holds that PTU capacity") and deployment-types page (Global, Data Zone US/EU/APAC,
  Regional Provisioned; data at rest stays in the designated geography) still support their fields. **Unreadable
  source:** https://www.microsoft.com/licensing/docs/view/Microsoft-Products-and-Services-Data-Protection-Addendum-DPA
  is a download landing page (the November 2026 edition is a file link), so HIPAA, GDPR and residency wording can't be
  read from it; https://www.microsoft.com/en-gb/privacy/privacystatement returned no matching lines; the SOC 2 page
  returned no lines for "Foundry" or "OpenAI". Old dates kept. Next time: find the DPA file URL and extract it.
- **Baseten and Civo: not re-read in full.** Both were fully verified on 2026-12-12, a week ago. Baseten's changelog URL
  tried (`docs.baseten.co/changelog/overview`) returned 404. Civo's pricing page shows a "36 months" commitment tab and
  "commitment pricing available per term"; prices don't render, so the 6 to 36 month wording is neither confirmed nor
  contradicted. Dates unchanged.

**Watch input.** Other vendors' changelogs, trust pages and region pages were not swept, to stay inside budget. Policy
scope (UK, EU, US) not researched. Nothing new for `docs/CANDIDATES.md`.

**Search tightening.** Skipped: no page was edited this run.

**Open items for the next run.** PRs #54 (RightNow AI removal) and #55 (Bedrock FedRAMP to `stated`) are not in this
branch's base, so check they merged. This was the last scheduled apply run (`ops/README.md`).

**Asks added.** None.

**Traffic (Cloudflare, 2026-12-12 to 2026-12-18).** 6,200 page views (edge, includes crawlers), 3,017 daily uniques
summed, 17,307 requests; dataset downloads CSV 14, JSON 17; llms.txt 10; likely humans 175 page views from 92 visitors.
AI-referral sessions aren't measurable on this plan.

## 2026-12-14: interactive session (owner asks cleared)

Simon's course correction (14 Dec): decide what the methodology decides and log it; ask only about accounts, money,
legal or anything sent in his name. Applied to the open asks, each source re-read on 2026-12-14:
- **RightNow AI removed** (rule: `/methodology/` inclusion criteria, "publicly documents a dedicated or single-tenant
  deployment option"). Its Dedicated docs and `/dedicated` page now describe only a kernel kit run on the customer's
  own GPUs; "Deploying the kit on RightNow GPUs is coming soon". PR #54 (48h) adds `data/retired-vendors.yaml` so the
  slug stays valid in the changelog and its old URLs 301.
- **Bedrock Provisioned Throughput FedRAMP: contractual to stated** (rule: `/methodology/#evidence-levels`, a
  certification must cover the product profiled). AWS footnotes Bedrock's FedRAMP certification as covering
  "serverless models"; PT isn't named. PR #55 (low).
- **Scaleway and Google browser ask closed:** PR #50 had already re-sourced both before the 16 Dec line.
- **28 Nov render-text ask closed:** fixed in vpc-config `096c02b`; the 5 Dec and 12 Dec runs used the renderer.
- **RunPod conflict wording:** left open for Simon.
- **The rule itself** is in `OWNERSHIP.md` and `ops/prompts/_rules.md` (PR #56, 48h), with the cap wording corrected
  to the combined $20 a month.

Spend: none from the autonomous cap (interactive session).

## 2026-12-12: weekly apply

**Checked (all read on 2026-12-12 with `scripts/render-text.mjs`; pages searched for the claimed terms, not read end
to end).**
- **Baseten, Civo, RunPod, CoreWeave: fully re-verified, `last_verified` 2026-12-12, no field changed.** Baseten:
  regional-deployments doc (US and EU only), trust centre (SOC 2, ISO 27001:2022, HIPAA, GDPR; SOC 3 report listed),
  terms (California law, BAA by agreement, DPA automatic), pricing, single-tenant, self-hosted and egress docs and
  changelog. Civo: GPU page (ISO 27001 and SOC 2 Type II stated), UK sovereign page, pricing (6 to 36 month
  commitments), Companies House (Civo Limited active; one PSC, British, resident in the UK). RunPod: pricing,
  trust centre (SOC 2 Type 2, SOC 3, ISO 27001:2022, GDPR, DPA; HIPAA "program"), networking doc (17 data centres, same
  countries as the site), pods overview, terms (Delaware law). CoreWeave: security page (CKS single-tenant nodes;
  "aligns" with ISO 27001, so still not listed), pricing (on-demand, spot, reserved up to 60%), terms (New York),
  CKS docs, UK data-centre release (13 Jan 2025), security blog (SOC 2 Type II for Bare Metal and CKS), DPA.
- **RightNow AI: re-verified and corrected** (see below).
- **Azure OpenAI PTU: re-read, nothing changed, dates left at 2026-12-05.** Billing, deployment-types, SOC 2, ISO 27001,
  C5 and FedRAMP pages all still support their fields. The Microsoft DPA and privacy statement returned no matching text
  (unreadable source), so the profile can't move.
- **Bedrock Provisioned Throughput: re-read, nothing changed, dates left at 2026-12-05.** PT docs (no commitment, 1
  month, 6 months), supported-regions table, pricing examples, SOC, ISO, C5, HIPAA and agreement pages agree. The
  Bedrock FAQ answers are collapsed (unreadable source), and the service terms weren't re-read.
- **Open question, Bedrock FedRAMP:** the AWS FedRAMP page lists Amazon Bedrock but footnotes it: "The FedRAMP
  certification for Amazon Bedrock serverless models includes secure transmission, execution environment, access
  controls, encryption, and monitoring capabilities." The profile lists FedRAMP for Provisioned Throughput at
  "contractual". The page doesn't say whether PT is inside scope. I left the entry (the service is listed) and asked
  Simon.
- **Other vendors (10):** not swept this run beyond the rotation, to stay inside budget. RunPod's December release
  notes (Ray clusters 9 Dec, Overdrive for Serverless 7 Dec, SDK 3 Dec, external volumes 2 Dec): No field on site.
  Baseten's changelog page showed no December entries. CoreWeave's release-notes page isn't a product changelog.
- **Policy scope (UK, EU, US):** not researched this run.

**Changed** (`data/changelog.yaml`, type `corrected`, rightnow-ai):
- The pricing page now says "Prices are being updated. Your quote in the console shows the price before you pay." and
  lists no GPU-hour rates, so "H100 $8.00, B300 $11.20" is removed and `pricing.public` is `false`.
- https://www.rightnowai.co/dedicated now redirects to the Optimizations page (kernel kits you serve on your own
  GPUs). The dedicated-deployments doc (updated 5 Dec) still describes Dedicated, but says "To optimize a model now,
  use Optimizations... The rest of this section is for a request already made under Dedicated." The tagline and note
  now cite the docs; the "on whole machines" wording came from the old page and is dropped. Category and deployment
  model are unchanged, pending Simon's view (ask added). Sources:
  https://www.rightnowai.co/pricing, https://www.rightnowai.co/docs/open-models/dedicated-deployments,
  https://www.rightnowai.co/docs/open-models/optimizations.
- Gates: tests 142/142, lint clean, typecheck 0 errors, validate 17/17 and changelog 58 entries, build 183 pages,
  linkcheck 0 broken internal links.

**Skipped.** Search tightening: of the pages in the 10 Dec snapshot at positions 8 to 20 that this run touched
(`/vendors/rightnow-ai/` at 8.0 with 2 impressions, `/compare/baseten-vs-coreweave/` at 16.5 with 4), titles come from
shared templates and the impressions are too few to justify a template change. The Scaleway and Vertex AI profiles
were not touched (the 5 Dec ask stands; 16 Dec is the 60-day line).

**Asks added.** RightNow AI: does the Dedicated product still qualify? Bedrock FedRAMP scope for Provisioned
Throughput.

**Traffic (Cloudflare, 2026-12-05 to 2026-12-11).** 4,222 page views (edge, includes crawlers), 2,916 daily uniques
summed, 11,427 requests; dataset downloads CSV 6, JSON 6; llms.txt 4. AI-referral sessions aren't measurable on this
plan.

**Spend.** DataForSEO $0. Claude: about $1.5.

## 2026-12-11: daily health

**Checked.** The wrapper reported two 404 paths in the last 24 hours: `/wp-admin/` (49 requests) and `/submit-tool`
(3). A repository search (excluding dependencies and build output) found no reference to either. `/wp-admin/` is the
WordPress admin path and this site is a static Astro build, so I infer these are automated probes. I infer that
`/submit-tool` is a guess at a directory submission form. The requesters themselves weren't inspected.

**Changed.** Nothing on the site. No redirect was added: the site has no tool submission page, and sending
`/submit-tool` to `/contact/` would suggest that it takes submissions. No source or `last_verified` dates moved.
Gates: tests 142/142, lint clean, typecheck 0 errors, validate 17/17 vendor files, build 183 pages, linkcheck 0
broken internal links.

**Skipped.** No content edits. No new asks. The 5 December ask (Scaleway and Google terms, needed before 16
December) is still listed as open.

**Traffic (Cloudflare, 2026-12-04 to 2026-12-10).** 4,332 page views (edge, includes crawlers), 2,914 daily uniques
summed, 11,875 requests; dataset downloads CSV 7, JSON 6; llms.txt 5. AI-referral sessions aren't measurable on this
plan.

**Spend.** DataForSEO $0. Claude: one short health run.

## 2026-12-10: daily health

**Checked.** The wrapper reported one finding: 8 requests for `/wp-config` returning 404 in the last 24 hours. A
search of the repository found no reference to that path. `wp-config` is a WordPress configuration file name and this
site is a static Astro build, so I infer these are automated vulnerability probes, not readers or AI tools looking
for a page. The requesters themselves weren't inspected.

**Changed.** Nothing on the site. A 404 is the right response, so no redirect was added. No source or
`last_verified` dates moved.

**Skipped.** No content edits. No new asks. The 5 December ask (Scaleway and Google terms, needed before 16
December) is still listed as open.

**Traffic (Cloudflare, 2026-12-03 to 2026-12-09).** 4,516 page views (edge, includes crawlers), 2,990 daily uniques
summed, 11,859 requests; dataset downloads CSV 10, JSON 9; llms.txt 6. AI-referral sessions aren't measurable on
this plan.

**Spend.** DataForSEO $0. Claude: one short health run.

## 2026-12-07: daily health

**Checked.** The wrapper reported three outbound links timing out on
/compare/aws-bedrock-provisioned-vs-huggingface-inference-endpoints/ (all cited by
`src/content/vendors/huggingface-inference-endpoints.yaml`). I re-ran each one on 2026-12-07 with
`scripts/render-text.mjs`, and all three loaded:
- https://huggingface.co/docs/inference-endpoints/en/about: page renders ("Inference Endpoints (dedicated)").
- https://huggingface.co/docs/inference-endpoints/security: "The Hugging Face Hub, and Inference Endpoints, is SOC2
  Type 2 certified."
- https://huggingface.co/docs/inference-endpoints/en/faq: regions answer renders (AWS us-east-1 and eu-west-1, Azure
  eastus, GCP us-east4).

**Changed.** Nothing. The timeouts were temporary and the URLs are still valid, so no source was repointed. No
`last_verified` or field dates were moved, because this run only checked that the links load and didn't re-verify
each field.

**Skipped.** No content edits; no redirects needed (no 404 findings). No asks added.

**Traffic (Cloudflare, 2026-11-30 to 2026-12-06).** 4,794 page views (edge, includes crawlers), 3,276 daily uniques
summed, 13,376 requests; dataset downloads CSV 12, JSON 10; llms.txt 7. AI-referral sessions aren't measurable on
this plan.

**Spend.** DataForSEO $0. Claude: one short health run.

## 2026-12-05: monthly review

**Re-verification sweep.** All sources read on 2026-12-05 with `scripts/render-text.mjs`; where it couldn't extract a
passage (Nebius, AWS FAQs, Microsoft privacy statement, Google purchase page), through the web-fetch agent's quotes.
Pages were checked by searching for the claimed terms, not read end to end.

- **Fully re-verified (`last_verified` 2026-12-05):** AWS Bedrock PT, Azure OpenAI PTU, CoreWeave, Databricks, Fireworks,
  Hugging Face, Modal, Nebius, NVIDIA NIM, OVHcloud, Together AI. Baseten, Civo, RunPod (24 Nov) and RightNow (1 Dec)
  were inside 45 days and not re-read.
- **Outstanding:** Scaleway (only the ISO 27001 trust centre and DPA PDF moved) and Vertex AI (residency and notes
  sources on cloud.google.com/terms/service-terms not moved: storage by region was quoted, ML processing by multi-region
  was only in a model summary). Both stay at 2026-10-17; the 60-day line is 16 Dec.
- **Unreadable source:** https://www.scaleway.com/en/inference/ (HTTP 403 bot check; not circumvented),
  https://www.scaleway.com/en/generative-apis/, /en/legal-notice/, /en/contracts/, /en/security-and-compliance/ (no
  matching text); https://cloud.google.com/terms/service-terms. Nebius's price list redirects to a blocked page.

**Changed** (see `data/changelog.yaml`):
- Fireworks: HIPAA BAA added at "stated" (https://trust.fireworks.ai/faq).
- Nebius: contracting-entity wording corrected (agreement section 17); "per 1M" unit and "prices require sign-in"
  removed as unconfirmed.
- CoreWeave: ISO badge claim removed (not visible on the trust centre). Databricks: "AWS single-tenant" and "HIPAA
  options" removed. Azure: "formerly Azure AI Foundry" removed (no longer on the cited page). OVHcloud: SecNumCloud
  wording updated; DPA now cited to the contracts page, level unchanged.
- Source URLs changed or added: Databricks rename (product-name-changes page), Vertex pricing (purchase page).
- No compare page changed indexability (built sitemap matched the live one on inspection).

**To review next:** AWS's FedRAMP page footnotes Bedrock with a description of "serverless models"; check whether
Provisioned Throughput is inside that certification. The OVHcloud DPA PDF wasn't opened; read it before considering
"contractual". Nebius and CoreWeave badge details may be rendered in ways the tool misses.

**Search intent.** Snapshot 2026-12-03: 6 clicks, 1,269 impressions, position 21.9. The Azure PTU guide is the top
page (179 impressions, position 11.6); NVIDIA NIM's profile draws definition and pricing queries at about position 29;
"data sovereignty vs data residency" ranks beyond 80. No wording changed: not reviewed page by page, so no claim that
each page is the best of its kind. Bing query API returned `InvalidUrl`; Bing figures are from the snapshot.

**Pruning.** Search Console pages, 1 Aug to 3 Dec: apart from the RightNow pairs (added 1 Dec), I found no indexed
compare pair without impressions (checked by eye). No noindex or redirect proposed.

**New page.** None. `/blog/what-is-single-tenant-llm-hosting/` already covers the first idea (146 impressions,
position 11.2).

**Candidate, Exoscale Dedicated Inference.** Appears to qualify at the dedicated-GPU level: its docs define a "Dedicated
GPU" as "allocated exclusively to a deployment rather than shared with other customers"
(https://community.exoscale.com/product/concrete-ai/dedicated-inference/overview/). Per-second GPU billing and European
data centres are on https://www.exoscale.com/ai-cloud-infrastructure/dedicated-inference/. **Not listed:** compliance,
DPA, residency terms, regions for this product and parent company weren't sourced; the run went to re-verification.

**Monetisation gates:** none met (4,867 edge page views a week including crawlers; gate 1 is about 50,000 a month from
developers, and 6 Google clicks a week). No "apply to X" ask.

**Metrics:** row added to `STATE.md`. **Asks added:** browser reading of Scaleway and Google terms; three outreach
drafts. **Spend:** Claude about $3; DataForSEO $0.

## 2026-12-02: daily health

**Checked:** the one finding from the health checks, 6 requests for `/aws-credentials` returning 404 in the last 24
hours. A search of the repository (excluding `node_modules`) found no reference to that path.

**Changed:** nothing on the site. **No redirect added:** the path name suggests an automated probe for leaked cloud
credentials (an inference: only the path and count were available, not who requested it). The site has no page at or
near it by that name, so the 404 is the right answer.

**Metrics (Cloudflare, 25 Nov to 1 Dec 2026):** 4,456 page views (edge, includes crawlers), 2,241 daily uniques summed,
14,086 requests, 13 CSV and 13 JSON dataset downloads, 7 `llms.txt` requests. AI-referral sessions aren't measurable on
this plan.

**Not done:** no sources re-read, no source dates moved, no search data queried. **Asks added:** none.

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

