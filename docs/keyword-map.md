# Keyword map

Built 19 Dec 2026 for the mission: *the independent global reference for dedicated and single-tenant LLM hosting*.
Each cluster lists its target queries and the page that should rank for them, or "new page needed". Refresh it at most
once a quarter; it is an input to the article desk backlog (`docs/SPEC_phase1_desks.md` section 3.4), not a schedule.

**Sources and dates.**
- Search volume (monthly average), keyword difficulty (0 to 100) and intent: DataForSEO Labs, Google, United States, United Kingdom (English) and Germany (German), fetched 19 Dec 2026.
- Global volume: Google Ads search volume for all locations, fetched the same day.
- Search Console: sc-domain:singletenant.ai, 19 Sep to 17 Dec 2026 (90 days); "impr" is total impressions in that window and "pos" the average position.
- Cost: $0.80 of DataForSEO, recorded in the spend ledger against the $20 monthly cap.

**Method.**
- 38 seed terms across the seven clusters were expanded with DataForSEO keyword suggestions (30 US, 4 UK, 4 German); 118 hand-written candidates and every Search Console query with 3 or more impressions were added. 1,104 queries in all, 959 after merging spelling variants ("self-hosted llm", "self hosting llm") that share one volume.
- **Fit** with the mission, 0 to 3. 3: about dedicated, single-tenant, provisioned or private LLM hosting, or a compliance, residency or cost question about it. 2: an adjacent buyer question (sovereign cloud, the CLOUD Act, GDPR or HIPAA-compliant AI, self-hosting). 1: generic or consumer intent (a vendor's company name, "is chatgpt private", the bare name of a standard). 0: dropped.
- **Quick win**: the site already ranks 5 to 20 for the query (10+ impressions), or its difficulty is 20 or less with 100+ monthly searches and fit 2 or more.
- The full joined table (1,104 queries, every column) is kept out of this public repo, on the Minisforum at `/root/.local/state/singletenant-owner/keywords/2026-12-19-joined.csv`.
- Volumes are estimates and rounded by Google; small numbers (under 50) are noise. Empty cells mean no data, not zero.

## Quick wins (existing pages)

Ranked by demand times fit. "(noindex)" pages exist but are kept out of search; "(stub)" guides are unpublished.

| # | Page | Queries (US vol / KD; Search Console impr, pos) | Action |
|---|---|---|---|
| 1 | `/vendors/runpod/` | runpod pricing (720 / 19; 3 impr, pos 53.7) | Add a section aimed at the query. |
| 2 | `/vendors/modal/` | modal pricing (1000 / 34; 16 impr, pos 69.6) | Add a section aimed at the query. |
| 3 | `/` | inference providers (480 / 17)<br>llm hosting providers (30 / 0; 94 impr, pos 49.1)<br>llm inference providers (40 / 1) | Add a section aimed at the query. |
| 4 | `/vendors/coreweave/` | coreweave pricing (1000 / 13; 10 impr, pos 71.6) | Add a section aimed at the query. |
| 5 | `/guides/azure-openai-ptu-explained/` | azure ptu (90 / 18; 95 impr, pos 20.7)<br>azure openai ptu (20 / 8; 49 impr, pos 22.0)<br>azure ptu pricing (30 / 10; 1 impr, pos 29.0)<br>ptu ai (17 impr, pos 13.6) | Answer the query in the title, H1 or first paragraph. |
| 6 | `/compare/coreweave-vs-nebius/` | coreweave vs nebius (480 / 7; 23 impr, pos 21.1) | Add a section aimed at the query. |
| 7 | `/blog/residency-vs-sovereignty/` | data sovereignty vs data residency (70 / 5; 101 impr, pos 83.0) | Add a section aimed at the query. |
| 8 | `/guides/nhs-health-data/ (stub)` | nhs dspt (20 / ?) | Publish the stub guide. |
| 9 | `/vendors/baseten/` | baseten pricing (260 / 15; 9 impr, pos 77.3)<br>what makes baseten different from traditional cloud ai platforms? (19 impr, pos 8.1) | Answer the query in the title, H1 or first paragraph. |
| 10 | `/guides/bedrock-provisioned-throughput/` | bedrock provisioned throughput (110 / 13; 51 impr, pos 23.8) | Add a section aimed at the query. |
| 11 | `/vendors/azure-openai-ptu/` | azure openai vs openai (50 / 0) | Add a section aimed at the query. |
| 12 | `/vendors/nvidia-nim/` | nvidia nim price (20 / 0; 9 impr, pos 53.8) | Add a section aimed at the query. |
| 13 | `/compare/modal-vs-runpod/` | runpod vs modal (110 / 0; 7 impr, pos 8.0) | Answer the query in the title, H1 or first paragraph. |
| 14 | `/vendors/aws-bedrock-provisioned/` | aws bedrock provisioned throughput (40 / 0; 5 impr, pos 11.8) | Answer the query in the title, H1 or first paragraph. |
| 15 | `/vendors/vertex-ai-provisioned/` | vertex ai provisioned throughput (30 / 0; 5 impr, pos 14.2) | Answer the query in the title, H1 or first paragraph. |
| 16 | `/compare/baseten-vs-modal/ (noindex)` | baseten vs modal (110 / 0; 15 impr, pos 39.5) | Make it indexable: searched pair. |
| 17 | `/compare/aws-bedrock-provisioned-vs-vertex-ai-provisioned/` | vertex ai vs bedrock (40 / 0) | Add a section aimed at the query. |
| 18 | `/compare/databricks-model-serving-vs-fireworks-ai/` | databricks foundation model apis vs together ai vs fireworks (238 impr, pos 5.7) | Answer the query in the title, H1 or first paragraph. |
| 19 | `/compare/databricks-model-serving-vs-modal/` | databricks vs modal for ai infrastructure (210 impr, pos 5.0) | Answer the query in the title, H1 or first paragraph. |
| 20 | `/compare/azure-openai-ptu-vs-baseten/` | openai ptu (19 impr, pos 13.3) | Answer the query in the title, H1 or first paragraph. |

## New pages needed (article desk backlog)

Ranked by the sum of volume times fit over each topic's fit 2+ queries. The article desk takes these after the stub guides (`docs/SPEC_phase1_desks.md` 3.4). Every page must be built from the vendor data and primary sources, like the rest of the site.

The top ten not blocked on data form the backlog, in this order (Backlog column).

| # | Backlog | Proposed page | Score | Lead queries (global vol) | Note |
|---|---|---|---|---|---|
| 1 | 1 | Sovereign AI cloud: which LLM hosts are sovereign, and for whom | 30,850 | aws european sovereign cloud (2400), eu sovereign cloud (1600), europe sovereign cloud (1600), european sovereign cloud (1600) | Lead with the matrix's sovereign_for data and the EU-region-is-not-sovereignty argument; links /blog/jurisdiction-eu-region-not-sovereign/. |
| 2 | 2 | Self-hosting an LLM vs a dedicated endpoint vs a shared API | 29,550 | self host llm (5400), on premise llm (3600), best self hosted llm (320), local llm hosting (140) | Much of this demand is hobbyist; aim at the business decision (managed self-host vs dedicated vs API) using the deployment-model data. |
| 3 | 3 | HIPAA-eligible dedicated LLM hosting: who signs a BAA, for which deployment | 16,400 | hipaa compliant ai (6600), hipaa compliant ai tool (480), hipaa compliant ai platform (140), is claude ai hipaa compliant (140) | From the BAA fields on every profile. Searchers want tools; we answer for hosting. |
| 4 | 4 | GDPR-compliant LLM hosting: DPAs, EU regions and transfers by vendor | 13,070 | gdpr compliant ai (5400), dsgvo konforme ki (320), dsgvo ki (210), ki dsgvo konform (210) | Includes German queries (DSGVO); EU regions, DPAs and parent jurisdiction per vendor. |
| 5 | 5 | The CLOUD Act and LLM hosting: what a US parent company means for your data | 10,620 | us cloud act (3600), cloud act usa (590), eu cloud act (260), what is the cloud act (210) | Ties parent jurisdiction to the data; one of the site's core arguments. |
| 6 | 6 | Dedicated GPU-hour prices across LLM hosts | 5,880 | gpu cloud pricing (1300), modal gpu pricing (590), h100 gpu price per hour (70), dedicated gpu price per hour (0) | Only dedicated LLM hosting prices the profiles already source; not a GPU rental tracker. |
| 7 | 7 | Private ChatGPT for business: the dedicated and single-tenant options | 1,860 | private llm hosting (90), private llm model (90), best private llm (50), most private llm (50) | Overlaps with the self-host page; could merge. |
| 8 | 8 | FedRAMP and LLM hosting: authorised deployments compared | 920 | fedramp ai (320), bedrock fedramp (30), fedramp ai tools (30), azure openai fedramp (20) | Small volume but high-value buyers; FedRAMP fields exist. |
| 9 | 9 | EU and UK data residency for LLMs, vendor by vendor | 710 | openai data residency (210), azure openai data residency (20), bedrock data residency (10), eu data residency llm (0) | Per-vendor residency guarantees from the data. |
| 10 | blocked | LLM hosting by country (Canada, Switzerland, Australia, Japan, UAE, Germany) | 440 | llm hosting deutschland (70), souveräne cloud deutschland (30), swiss sovereign cloud (30), canada data residency (10) | Blocked on data: the jurisdiction map covers US, GB, FR, NL and EU only. Needs discovery of vendors with capacity there first. |
| 11 | 10 | Does the provider train on your data? API, enterprise and dedicated terms compared | 120 | does openai train on api data (40) | Demand is mostly consumer ChatGPT; aim at API and enterprise terms, where the evidence is. |
| 12 |  | SOC 2, ISO 27001 and ISO 42001 across LLM hosts | 120 | claude ai soc 2 (10), is claude ai soc 2 compliant (10), soc 2 llm (0) | Bare standard names were scored as fit 1; little hosting-specific demand. |

DORA had no measurable demand: "dora ai" (1,900 a month in the US) is the Dora website builder, not the EU regulation, so it was dropped.

## Clusters

Top target queries per cluster by demand times fit, plus any query with 20+ Search Console impressions. QW marks a quick win.

### Core category

| Query | US vol | US KD | UK vol | DE vol | Global vol | Intent | GSC impr | GSC pos | Fit | Page | QW |
|---|---|---|---|---|---|---|---|---|---|---|---|
| inference providers | 480 | 17 |  |  | 1600 | navigational |  |  | 3 | `/` | QW |
| llm hosting providers | 30 | 0 | 10 | 10 | 140 | commercial | 94 | 49.1 | 3 | `/` | QW |
| llm inference providers | 40 | 1 | 10 |  | 110 | navigational |  |  | 3 | `/` | QW |
| private llm hosting | 30 | 1 | 10 | 10 | 90 | commercial |  |  | 3 | new page needed: private |  |
| aws llm hosting | 20 | 0 |  |  | 70 | commercial |  |  | 3 | `/` |  |
| hostinger llm hosting | 20 | 8 |  |  | 70 | informational |  |  | 3 | `/` |  |
| hetzner llm hosting | 10 |  |  |  | 70 | informational |  |  | 3 | `/` |  |
| cloud llm hosting | 20 |  |  |  | 50 | commercial |  |  | 3 | `/` |  |
| llm hosting services | 10 | 0 | 10 | 10 | 50 | commercial |  |  | 3 | `/` |  |
| dedicated inference |  |  |  |  | 50 |  | 3 | 85.0 | 3 | `/` |  |
| open-source llm hosting | 10 |  |  |  | 40 | commercial |  |  | 3 | `/` |  |
| private ai hosting | 10 |  | 10 |  | 30 | commercial |  |  | 3 | new page needed: private |  |
| ionos llm hosting |  |  |  | 30 |  |  |  |  | 3 | `/` |  |
| cloudflare llm hosting | 10 |  | 10 |  | 10 | commercial |  |  | 3 | `/` |  |
| llm hosting enterprise europe |  |  |  |  |  |  | 34 | 69.5 | 3 | `/` |  |
| singletenant.ai |  |  |  |  |  |  | 31 | 1.1 | 3 | `/` |  |
| single tenant ai hosting platform for enterprise |  |  |  |  |  |  | 24 | 3.0 | 3 | `/vendors/` |  |

### Vendor products

| Query | US vol | US KD | UK vol | DE vol | Global vol | Intent | GSC impr | GSC pos | Fit | Page | QW |
|---|---|---|---|---|---|---|---|---|---|---|---|
| nvidia nim | 5400 | 71 | 880 | 1600 | 49500 | transactional | 280 | 31.9 | 1 | `/vendors/nvidia-nim/` |  |
| together ai | 18100 | 44 | 1600 | 1300 | 49500 | informational |  |  | 1 | `/vendors/together-ai/` |  |
| baseten | 18100 | 0 | 1900 | 590 | 33100 | informational | 3 | 60.3 | 1 | `/vendors/baseten/` |  |
| modal pricing | 1000 | 34 | 140 |  | 2900 | informational | 16 | 69.6 | 2 | `/vendors/modal/` | QW |
| ptus | 260 | 57 |  |  | 1000 | informational | 4 | 9.0 | 3 | `/guides/azure-openai-ptu-explained/` |  |
| nebius token factory | 720 | 33 | 140 | 260 | 2900 | navigational | 4 | 79.0 | 1 | `/vendors/nebius/` |  |
| nvidia nim models | 480 | 77 | 50 | 90 | 2900 | informational |  |  | 1 | `/vendors/nvidia-nim/` |  |
| provisioned throughput | 210 | 32 |  |  | 880 | informational | 66 | 27.3 | 3 | no fit page |  |
| runpod serverless | 320 | 36 | 70 | 90 | 1900 | transactional |  |  | 1 | `/vendors/runpod/` |  |
| modal gpu | 590 | 11 | 90 | 70 | 1900 | transactional | 4 | 29.0 | 1 | `/vendors/modal/` |  |
| baseten ai | 590 | 31 | 70 | 40 | 1300 | informational |  |  | 1 | `/vendors/baseten/` |  |
| nvidia nims | 390 | 71 |  | 40 | 1300 | informational | 5 | 40.4 | 1 | `/vendors/nvidia-nim/` |  |
| azure ptu | 90 | 18 |  | 20 | 390 | navigational | 95 | 20.7 | 3 | `/guides/azure-openai-ptu-explained/` | QW |
| nvidia inference microservices | 320 | 58 |  |  | 1000 | informational | 6 | 26.8 | 1 | no fit page |  |
| amazon bedrock provisioned throughput | 50 | 0 |  |  | 90 | informational | 34 | 20.2 | 3 | `/guides/bedrock-provisioned-throughput/` |  |
| azure openai provisioned throughput | 20 | 3 | 10 | 10 | 50 | informational | 20 | 22.4 | 3 | `/vendors/azure-openai-ptu/` |  |
| azure openai ptu | 20 | 8 | 10 | 10 | 140 | navigational | 49 | 22.0 | 3 | `/guides/azure-openai-ptu-explained/` | QW |
| bedrock provisioned throughput | 110 | 13 |  |  | 260 | informational | 51 | 23.8 | 3 | `/guides/bedrock-provisioned-throughput/` | QW |
| huggingface endpoints | 30 | 16 | 10 | 10 | 110 | navigational | 126 | 29.8 | 1 | `/vendors/huggingface-inference-endpoints/` |  |
| inference endpoints | 70 | 16 |  |  | 320 | informational | 35 | 39.3 | 1 | `/vendors/huggingface-inference-endpoints/` |  |
| nvidia nim pricing | 50 | 31 | 10 | 10 | 320 | commercial | 34 | 46.7 | 3 | `/vendors/nvidia-nim/` |  |
| ovh ai | 20 |  |  | 30 | 480 | informational | 28 | 22.6 | 1 | `/vendors/ovhcloud/` |  |
| ovh ai endpoints | 10 |  |  |  | 880 | navigational | 86 | 25.4 | 1 | `/vendors/ovhcloud/` |  |
| ovhcloud ai endpoints | 40 | 0 |  |  | 590 | commercial | 63 | 27.4 | 1 | `/vendors/ovhcloud/` |  |
| ptu microsoft | 10 | 17 |  |  | 50 | navigational | 23 | 17.0 | 3 | `/guides/azure-openai-ptu-explained/` | QW |
| tripleten nebius | 10 |  |  |  | 40 | informational | 21 | 25.5 | 1 | `/vendors/nebius/` |  |
| nividia nim |  |  |  |  |  |  | 62 | 40.7 | 1 | `/vendors/nvidia-nim/` |  |
| what is ptu in azure |  |  |  |  | 50 |  | 22 | 10.0 | 3 | `/guides/azure-openai-ptu-explained/` | QW |
| azure open ai ptu |  |  |  |  | 30 |  | 20 | 21.8 | 3 | `/guides/azure-openai-ptu-explained/` |  |
| should i switch from google vertex ai to fireworks ai, or is it not worth it? |  |  |  |  |  |  | 22 | 8.2 | 1 | `/compare/fireworks-ai-vs-vertex-ai-provisioned/` | QW |

### Vendor vs vendor

| Query | US vol | US KD | UK vol | DE vol | Global vol | Intent | GSC impr | GSC pos | Fit | Page | QW |
|---|---|---|---|---|---|---|---|---|---|---|---|
| coreweave vs nebius | 480 | 7 | 40 |  | 880 | informational | 23 | 21.1 | 2 | `/compare/coreweave-vs-nebius/` | QW |
| azure openai vs openai | 50 | 0 | 10 | 10 | 170 | commercial |  |  | 3 | `/vendors/azure-openai-ptu/` | QW |
| runpod vs modal | 110 | 0 | 10 | 10 | 170 | informational | 7 | 8.0 | 2 | `/compare/modal-vs-runpod/` | QW |
| baseten vs modal | 110 | 0 |  |  | 140 | informational | 15 | 39.5 | 2 | `/compare/baseten-vs-modal/ (noindex)` | QW |
| scaleway vs ovh | 10 |  | 10 | 10 | 140 | commercial | 9 | 59.7 | 2 | `/compare/ovhcloud-vs-scaleway/ (noindex)` |  |
| vertex ai vs bedrock | 40 | 0 |  |  | 140 | informational |  |  | 2 | `/compare/aws-bedrock-provisioned-vs-vertex-ai-provisioned/` | QW |
| databricks foundation model apis vs together ai vs fireworks |  |  |  |  |  |  | 238 | 5.7 | 3 | `/compare/databricks-model-serving-vs-fireworks-ai/` | QW |
| baseten competitors | 140 | 0 |  |  | 210 | commercial | 2 | 72.5 | 1 | `/vendors/baseten/` |  |
| databricks vs modal for ai infrastructure |  |  |  |  |  |  | 210 | 5.0 | 2 | `/compare/databricks-model-serving-vs-modal/` | QW |
| digital sovereignty vs data sovereignty | 20 |  | 10 | 10 | 30 | commercial |  |  | 3 | `/blog/residency-vs-sovereignty/` |  |
| together ai alternatives | 30 | 1 |  | 10 | 110 | commercial |  |  | 1 | `/vendors/together-ai/` |  |
| baseten vs together ai | 40 | 7 |  |  | 50 | commercial | 65 | 7.5 | 2 | `/compare/baseten-vs-together-ai/` | QW |
| cloud act vs gdpr | 10 | 49 | 10 |  | 40 | informational |  |  | 2 | new page needed: cloud-act |  |
| scaleway vs ovhcloud |  |  |  |  | 40 |  | 5 | 50.8 | 2 | `/compare/ovhcloud-vs-scaleway/ (noindex)` |  |
| runpod vs baseten |  |  |  |  |  |  | 31 | 47.1 | 2 | `/compare/baseten-vs-runpod/ (noindex)` |  |
| fireworks ai vs coreweave |  |  |  |  |  |  | 62 | 7.9 | 2 | `/compare/coreweave-vs-fireworks-ai/` | QW |
| databricks vs together ai for open model inference |  |  |  |  |  |  | 71 | 7.2 | 3 | `/compare/databricks-model-serving-vs-together-ai/` | QW |
| nebius vs baseten |  |  |  |  | 10 |  | 31 | 9.7 | 2 | `/compare/baseten-vs-nebius/` | QW |
| baseten vs coreweave |  |  |  |  |  |  | 23 | 24.3 | 2 | `/compare/baseten-vs-coreweave/` |  |

### Sovereignty and residency

| Query | US vol | US KD | UK vol | DE vol | Global vol | Intent | GSC impr | GSC pos | Fit | Page | QW |
|---|---|---|---|---|---|---|---|---|---|---|---|
| sovereign ai | 40500 | 28 | 2900 |  | 49500 | informational |  |  | 1 | new page needed: sovereign |  |
| data sovereignty | 2400 | 19 | 880 | 390 | 9900 | informational |  |  | 1 | new page needed: sovereign |  |
| cloud act | 880 | 41 | 260 | 1000 | 8100 | informational |  |  | 1 | new page needed: cloud-act |  |
| cloud sovereign | 880 | 35 |  |  | 5400 | informational |  |  | 1 | new page needed: sovereign |  |
| aws european sovereign cloud | 480 | 52 | 260 | 590 | 2400 | commercial |  |  | 2 | new page needed: sovereign |  |
| oracle sovereign ai | 3600 | 9 | 10 |  | 3600 | informational |  |  | 1 | new page needed: sovereign |  |
| eu sovereign cloud | 260 | 47 | 140 | 260 | 1600 | informational |  |  | 2 | new page needed: sovereign | QW |
| europe sovereign cloud | 260 | 47 | 140 |  | 1600 | commercial |  |  | 2 | new page needed: sovereign | QW |
| european sovereign cloud | 260 | 47 | 140 | 260 | 1600 | informational |  |  | 2 | new page needed: sovereign | QW |
| what is sovereign ai | 1300 | 28 | 260 |  | 2900 | informational |  |  | 1 | new page needed: sovereign |  |
| aws sovereign cloud | 210 | 54 | 140 | 320 | 1300 | commercial |  |  | 2 | new page needed: sovereign |  |
| microsoft sovereign cloud | 210 | 46 | 50 | 90 | 1000 | commercial |  |  | 2 | new page needed: sovereign |  |
| data sovereignty meaning | 170 | 20 | 210 | 30 | 1900 | informational |  |  | 1 | new page needed: sovereign |  |
| sovereign cloud meaning | 110 | 30 | 50 |  | 720 | informational |  |  | 2 | new page needed: sovereign | QW |
| data sovereignty vs data residency | 70 | 5 | 30 | 10 | 390 | informational | 101 | 83.0 | 3 | `/blog/residency-vs-sovereignty/` | QW |

### Compliance

| Query | US vol | US KD | UK vol | DE vol | Global vol | Intent | GSC impr | GSC pos | Fit | Page | QW |
|---|---|---|---|---|---|---|---|---|---|---|---|
| iso 42001 | 6600 | 47 | 3600 | 2400 | 49500 | informational |  |  | 1 | new page needed: certs |  |
| hipaa compliant ai | 6600 | 22 | 10 |  | 6600 | navigational |  |  | 2 | new page needed: hipaa |  |
| gdpr compliant ai | 5400 | 12 | 20 |  | 5400 | informational |  |  | 2 | new page needed: gdpr | QW |
| fca ai | 10 |  | 260 |  | 480 | informational |  |  | 2 | `/guides/fca-regulated-firms/` |  |
| nhs dspt | 20 |  | 390 |  | 480 | informational |  |  | 2 | `/guides/nhs-health-data/ (stub)` | QW |
| hipaa compliant ai tool | 390 | 20 |  |  | 480 | commercial |  |  | 2 | new page needed: hipaa | QW |
| fedramp ai | 320 | 30 | 10 |  | 320 | informational |  |  | 2 | new page needed: fedramp |  |
| dsgvo konforme ki |  |  |  | 320 |  |  |  |  | 2 | new page needed: gdpr |  |
| is claude ai hipaa compliant | 110 | 0 |  |  | 140 | informational |  |  | 3 | new page needed: hipaa | QW |
| dsgvo ki |  |  |  | 210 |  |  |  |  | 2 | new page needed: gdpr |  |
| ki dsgvo konform |  |  |  | 210 |  |  |  |  | 2 | new page needed: gdpr |  |
| claude ai hipaa compliant | 90 | 0 |  |  | 110 | navigational |  |  | 3 | new page needed: hipaa | QW |
| hipaa compliant llm | 90 | 0 | 10 |  | 110 | informational |  |  | 3 | new page needed: hipaa | QW |
| openai baa | 210 | 7 | 10 |  | 320 | navigational |  |  | 1 | new page needed: hipaa |  |
| is nebius hipaa compliant |  |  |  |  |  |  | 55 | 15.3 | 1 | `/vendors/nebius/` | QW |

### The buyer's problem

| Query | US vol | US KD | UK vol | DE vol | Global vol | Intent | GSC impr | GSC pos | Fit | Page | QW |
|---|---|---|---|---|---|---|---|---|---|---|---|
| self host llm | 3600 | 2 |  | 140 | 5400 | navigational |  |  | 3 | new page needed: selfhost | QW |
| on premise llm | 2900 | 3 |  | 40 | 3600 | informational |  |  | 3 | new page needed: selfhost | QW |
| private llm | 3600 | 17 | 110 | 110 | 5400 | informational |  |  | 1 | new page needed: private |  |
| private chatgpt | 3600 | 18 |  | 20 | 3600 | navigational |  |  | 1 | new page needed: private |  |
| hosting your own llm | 2900 | 6 | 20 | 10 | 2900 | informational | 1 | 87.0 | 1 | new page needed: selfhost |  |
| is chatgpt private | 1300 | 9 | 390 |  | 2400 | informational |  |  | 1 | new page needed: training |  |
| are chatgpt chats private | 590 | 12 | 210 |  | 1300 | informational |  |  | 1 | new page needed: training |  |
| best self hosted llm | 110 | 3 | 20 |  | 320 | commercial |  |  | 3 | new page needed: selfhost | QW |
| chatgpt private mode | 260 | 13 | 70 | 50 | 720 | informational |  |  | 1 | new page needed: training |  |
| how private is chatgpt | 390 | 12 | 110 |  | 720 | informational |  |  | 1 | new page needed: training |  |
| are chatgpt conversations private | 320 | 13 | 40 |  | 480 | informational |  |  | 1 | new page needed: training |  |
| local llm hosting | 50 | 8 | 10 | 10 | 140 | informational |  |  | 3 | new page needed: selfhost | QW |
| how to make chatgpt private | 260 | 16 | 50 |  | 390 | informational |  |  | 1 | new page needed: training |  |
| is chatgpt private and secure | 210 | 26 | 70 |  | 390 | informational |  |  | 1 | new page needed: training |  |

### Cost

| Query | US vol | US KD | UK vol | DE vol | Global vol | Intent | GSC impr | GSC pos | Fit | Page | QW |
|---|---|---|---|---|---|---|---|---|---|---|---|
| runpod pricing | 720 | 19 | 170 | 170 | 4400 | commercial | 3 | 53.7 | 2 | `/vendors/runpod/` | QW |
| gpu cloud pricing | 260 | 46 | 50 | 40 | 1300 | commercial |  |  | 3 | new page needed: gpu-price |  |
| coreweave pricing | 1000 | 13 | 170 | 20 | 1900 | commercial | 10 | 71.6 | 2 | `/vendors/coreweave/` | QW |
| huggingface pricing | 170 | 42 | 40 | 50 | 1000 | informational | 5 | 74.0 | 2 | `/vendors/huggingface-inference-endpoints/` |  |
| modal gpu pricing | 210 | 33 | 30 | 20 | 590 | commercial | 3 | 62.0 | 3 | new page needed: gpu-price |  |
| together ai pricing | 210 | 24 | 20 | 20 | 480 | commercial | 2 | 63.0 | 2 | `/vendors/together-ai/` |  |
| baseten pricing | 260 | 15 |  | 10 | 390 | informational | 9 | 77.3 | 2 | `/vendors/baseten/` | QW |
| h100 rental price | 260 | 30 | 30 |  | 720 | informational |  |  | 1 | new page needed: gpu-price |  |
| nvidia nim price | 20 | 0 | 10 | 10 | 140 | commercial | 9 | 53.8 | 3 | `/vendors/nvidia-nim/` | QW |
| provisioned throughput vs pay-per-token for llm serving |  |  |  |  |  |  | 281 | 3.8 | 3 | `/guides/provisioned-throughput-vs-pay-per-token/` |  |
| llm inference cost | 40 | 0 |  | 10 | 90 | informational |  |  | 3 | `/guides/tco-dedicated-vs-shared/ (stub)` |  |
| modal sandbox pricing | 70 | 34 |  |  | 110 | commercial | 4 | 84.5 | 2 | `/vendors/modal/` |  |
| azure openai ptu pricing | 20 | 11 | 10 | 10 | 70 | commercial | 18 | 27.2 | 3 | `/guides/azure-openai-ptu-explained/` |  |
| h100 price per hour | 90 | 25 | 10 | 10 | 210 | informational |  |  | 1 | new page needed: gpu-price |  |
| azure openai ptu vs payg |  |  |  |  |  |  | 21 | 59.3 | 3 | `/guides/provisioned-throughput-vs-pay-per-token/` |  |
| nebius token factory prices dedicated endpoint after:2026-09-18 |  |  |  |  |  |  | 43 | 9.3 | 3 | `/vendors/nebius/` | QW |

### By country

| Query | US vol | US KD | UK vol | DE vol | Global vol | Intent | GSC impr | GSC pos | Fit | Page | QW |
|---|---|---|---|---|---|---|---|---|---|---|---|
| us cloud act | 480 | 43 | 390 | 720 | 3600 | informational |  |  | 2 | new page needed: cloud-act |  |
| cloud act usa | 30 |  | 40 | 50 | 590 | informational |  |  | 2 | new page needed: cloud-act |  |
| sovereign ai uk | 40 | 11 | 390 |  | 590 | informational |  |  | 1 | `/blog/uk-buyer-position/` |  |
| sovereign financial cloud uae | 10 |  |  |  | 320 | commercial |  |  | 1 | new page needed: country |  |
| what is the us cloud act | 50 | 40 | 20 |  | 140 | informational |  |  | 2 | new page needed: cloud-act |  |
| llm hosting deutschland | 10 |  |  | 70 | 70 | informational |  |  | 3 | new page needed: country |  |
| canada data sovereignty | 20 | 22 | 10 |  | 210 | informational |  |  | 1 | new page needed: country |  |
| canada sovereign ai | 20 |  |  |  | 140 | informational |  |  | 1 | new page needed: country |  |
| sovereign ai australia | 10 |  |  |  | 110 | informational |  |  | 1 | new page needed: country |  |
| us cloud act 2018 | 10 |  | 10 |  | 50 | informational |  |  | 2 | new page needed: cloud-act |  |
| us cloud act pdf | 10 |  | 10 |  | 30 | informational |  |  | 2 | new page needed: cloud-act |  |
| souveräne cloud deutschland |  |  |  | 30 |  |  |  |  | 2 | new page needed: country |  |
| swiss sovereign cloud |  |  |  |  | 30 |  |  |  | 2 | new page needed: country |  |
| canada data residency | 10 |  | 10 |  | 10 | informational |  |  | 2 | new page needed: country |  |

## Dropped as off-mission despite volume

- "sovereign ai" (40,500 US): national AI policy and funds, not hosting. Kept at fit 1; the sovereign cloud page targets the hosting side.
- "together ai", "baseten", "nvidia nim" bare names (5,400 to 18,100 US): navigational to the vendor; the profiles already exist.
- "iso 42001" (6,600 US): people looking up the standard itself.
- Vendor careers, funding, valuation, offices and founders; "chained together ai drama"; AI scribes and note-takers; consumer apps named "private llm"; Ollama and home-lab self-hosting.

## Digest summary

Read by the Friday digest (vpc-config `scripts/singletenant/digest.py`). Keep the two lists, ten lines each.

Quick wins:
1. /vendors/runpod/: runpod pricing
2. /vendors/modal/: modal pricing
3. /: inference providers
4. /vendors/coreweave/: coreweave pricing
5. /guides/azure-openai-ptu-explained/: azure ptu
6. /compare/coreweave-vs-nebius/: coreweave vs nebius
7. /blog/residency-vs-sovereignty/: data sovereignty vs data residency
8. /guides/nhs-health-data/ (stub): nhs dspt
9. /vendors/baseten/: baseten pricing
10. /guides/bedrock-provisioned-throughput/: bedrock provisioned throughput

New pages:
1. Sovereign AI cloud: which LLM hosts are sovereign, and for whom
2. Self-hosting an LLM vs a dedicated endpoint vs a shared API
3. HIPAA-eligible dedicated LLM hosting: who signs a BAA, for which deployment
4. GDPR-compliant LLM hosting: DPAs, EU regions and transfers by vendor
5. The CLOUD Act and LLM hosting: what a US parent company means for your data
6. Dedicated GPU-hour prices across LLM hosts
7. Private ChatGPT for business: the dedicated and single-tenant options
8. FedRAMP and LLM hosting: authorised deployments compared
9. EU and UK data residency for LLMs, vendor by vendor
10. Does the provider train on your data? API, enterprise and dedicated terms compared
