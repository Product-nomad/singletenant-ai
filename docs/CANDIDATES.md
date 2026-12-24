# Vendor candidates

The queue of vendors that might qualify for the database, and the record of how each was found and decided. The
monthly run sweeps for new ones and assesses the front of the queue (`ops/prompts/monthly.md`, step 5); the weekly
run only adds leads it happens to see.

**Rules**
- A lead is a name and where it was seen. Search results, press, comparison listicles, directories and emails are
  leads, never sources. Qualification is decided only from the vendor's own pages against
  `/editorial-policy/#what-qualifies`, and a listing needs every field sourced.
- **Order:** UK- or EU-parented vendors with UK or EU capacity first, then everyone else; oldest lead first within
  each group.
- **Inbound requests** (a vendor asks to be listed) join the queue like any other lead, with the request noted. They
  don't jump the queue or get a faster or friendlier assessment, and the vendor never sees a profile before it's
  public. Simon may ask for one to be assessed sooner; that is about timing only, never the outcome.
- **Statuses:** `lead` (not assessed), `listed` (PR named), `declined` (reason; re-check date if the gap could close),
  `parked` (couldn't be assessed; reason and re-check date).
- A declined or parked vendor is re-checked on its date, or sooner if the weekly watch sees a relevant change.

## Discovery sweep (monthly)

Run every month and log the date here. Record only vendors not already in `src/content/vendors/` or in the tables
below.

1. **Search results.** For each query, the organic top 20 (Google, United Kingdom, English; DataForSEO SERP, about
   $0.002 a query) or WebSearch if DataForSEO is unavailable. Note any vendor selling its own dedicated or
   single-tenant inference.
   - single tenant llm hosting
   - dedicated llm inference
   - dedicated inference endpoints
   - private llm hosting
   - sovereign ai inference uk
   - sovereign llm hosting europe
   - provisioned throughput llm
   - dedicated gpu endpoints open source models
2. **New launches.** WebSearch for dedicated or single-tenant inference launches in the past month, and the Y
   Combinator company directory for "dedicated inference" and "inference".
3. **Directories.** Hugging Face's Inference Providers list, and the UK G-Cloud Digital Marketplace for AI inference
   hosting.

| Sweep date | How | New leads |
|---|---|---|
| 2026-12-01 | WebSearch (4 queries, interactive); seeding run | 19 (below) |
| 2026-12-12 | The 26 names in section 4 of the Autonomous Content Plan, each checked against the vendor's own pages (interactive; the discovery desk's first batch) | 19 new; 7 already queued were assessed too |

## Queue

| Vendor | Found | How | Parent / capacity (as claimed by the lead, unverified) | Status |
|---|---|---|---|---|
| Exoscale Dedicated Inference | 2026-10-26 | Weekly watch | European; parent to be checked | lead, gate passed 2026-12-12: "A physical GPU allocated exclusively to a deployment rather than shared with other customers" ([docs](https://community.exoscale.com/product/concrete-ai/dedicated-inference/overview/)). Profile due week of 14 Dec |
| Doubleword | 2026-12-01 | Search: NVIDIA UK sovereign AI blog | UK; "dedicated inference lab" | lead |
| Nublue | 2026-12-01 | Search: vendor page | UK; managed GPU hosting incl. inference | lead |
| stack8s | 2026-12-01 | G-Cloud listing | UK; sovereign LLM endpoints across UK and EU clouds; listing says per-token, so likely shared | lead |
| NexGen Cloud | 2026-12-01 | Search: Forrester blog | UK parent; European infrastructure | lead |
| Infercom (with SambaNova) | 2026-12-01 | Search: Luxembourg press | LU; token API to dedicated racks | lead, gate passed 2026-12-12: "Larger models on capacity reserved for you in Munich, run by us" ([infercom.ai](https://infercom.ai/)). Profile due week of 14 Dec |
| Lyceum | 2026-12-01 | Search: vendor magazine | EU; dedicated endpoints said to be in beta | lead |
| Novita AI | 2026-12-01 | Search: vendor page and blog | US and EU regions; dedicated endpoint on reserved GPUs | lead |
| GMI Cloud | 2026-12-01 | Search: vendor blog | APAC, North America, Europe; "single-tenant GPU isolation" | lead |
| Hyperbolic | 2026-12-01 | Search: vendor blog | Dedicated model hosting "provisioned for one customer" | lead |
| DigitalOcean Dedicated Inference | 2026-12-01 | Search: vendor docs | US parent; public preview | lead |
| Modular | 2026-12-01 | Search: vendor pricing | Dedicated endpoints on reserved GPUs | lead |
| Atlantic.Net Cloud Platform Inference | 2026-12-01 | Search: vendor page | US; managed inference endpoints | lead |
| Scan (DGX as a service) | 2026-12-01 | Search: vendor page | UK; NVIDIA managed service provider | lead |
| Nscale | 2026-12-12 | Content Plan section 4 | UK; managed inference on its own GPUs | lead, gate passed 2026-12-12: "Start serverless on shared Nscale GPUs, and move to dedicated endpoints on reserved capacity" ([vendor page](https://www.nscale.com/services/ai-services)). Profile due week of 14 Dec |
| Cerebras Dedicated Inference | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12: "Dedicated Inference reserves capacity for your organization" ([docs](https://inference-docs.cerebras.ai/dedicated/overview)). Profile due week of 21 Dec |
| Crusoe Managed Inference (self-serve deployments) | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12: "the number of dedicated GPU replicas you allocate to the endpoint" ([docs](https://docs.crusoe.ai/self-serve-deployments/overview/)). Profile due week of 21 Dec |
| Oracle OCI Generative AI dedicated AI clusters | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12: "In dedicated mode, you get dedicated GPU capacity for hosting and fine-tuning models" ([docs](https://docs.oracle.com/en-us/iaas/Content/generative-ai/modes.htm)). Profile due week of 21 Dec |
| IBM watsonx.ai deploy on demand | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12: "These models are single-tenant models" ([docs](https://dataplatform.cloud.ibm.com/docs/content/wsj/analyze-data/deploy-on-demand-overview.html?context=wx)). Profile due week of 28 Dec |
| Cohere private deployment | 2026-12-12 | Content Plan section 4 | CA; customer-run deployment | lead, gate passed 2026-12-12 (customer VPC or on-premises level): "Private deployments allow organizations to implement and run AI models within a controlled, internal environment" ([docs](https://docs.cohere.com/docs/private-deployment-overview)). Profile due week of 28 Dec |
| Sakura Internet AI Engine private edition | 2026-12-12 | Content Plan section 4 | JP | lead, gate passed 2026-12-12: "専有型のAI推論サービス" (dedicated AI inference service) and "フルマネージドで専有環境" ([vendor page](https://ai.sakura.ad.jp/sakura-ai/)). Profile due week of 28 Dec |
| Core42 Sovereign AI Infrastructure | 2026-12-12 | Content Plan section 4 | AE | lead, gate passed 2026-12-12: "Run it on GPUs dedicated to you in Core42 data centers in the UAE" ([vendor page](https://www.core42.ai/products/sovereign-ai-infrastructure)). Profile due week of 4 Jan |
| SambaNova (SambaCloud to dedicated SambaStack) | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12 on marketing wording only: "scale to dedicated or on-premises SambaStack deployments" ([vendor page](https://sambanova.ai/solutions/ai-natives-enterprises)); the profile needs docs for each field. Profile due week of 4 Jan |
| Groq (GroqMetal) | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12 on marketing wording only: "GroqMetal Dedicated bare-metal infrastructure" ([vendor page](https://groq.com/platform)); no docs page for dedicated capacity found yet. Profile due week of 4 Jan |

## Decided

| Vendor | Found | How | Decision | Date |
|---|---|---|---|---|
| RightNow AI | 2026-12-01 | Inbound request from the vendor | listed, PR #35 (dedicated nodes stated; US only). **Removed 2026-12-14**: Dedicated is no longer publicly documented (now a kernel kit run on the customer's own GPUs), so it fails the inclusion criteria | 2026-12-14 |
| Argyll Data Development (with SambaNova) | 2026-12-01 | Search: UK trade press, May 2026 | parked: Argyll's own site wasn't found (argyll.ai is an unrelated music site); the hardware partner's [case study](https://sambanova.ai/case-study/argyll) describes a sovereign shared inference cloud and no capacity reserved for one customer. Re-check 2027-03-01 | 2026-12-12 |
| Verda (formerly DataCrunch) | 2026-12-01 | Search: vendor blog | parked: the LLM gateway is per-token ("Pay per token", [verda.com/inference](https://verda.com/inference)), which alone doesn't qualify; the [serverless containers docs](https://docs.verda.com/serverless-containers/) don't say whether GPUs are reserved for one customer. Re-check 2027-03-01 | 2026-12-12 |
| UpCloud (with ConfidentialMind) | 2026-12-01 | Search: vendor blog | parked: upcloud.com refused automated reads (HTTP 403) and no AI inference docs page exists. Re-check 2027-01-02 | 2026-12-12 |
| Aleph Alpha | 2026-12-01 | Search: Hugging Face dataset (llmradar) | parked: the docs page on deployment redirected to the docs home on 12 Dec; search snippets of Aleph Alpha's docs say PhariaAI is self-hosted, which would be the on-premises level. Re-read the docs directly 2027-01-02 | 2026-12-12 |
| Mistral AI | 2026-12-01 | Search: vendor news | parked: the deployment docs now redirect to [AI Studio](https://docs.mistral.ai/studio), which covers agents, not dedicated inference capacity; the dedicated tier named in search results wasn't found on a page that loads. Re-check 2027-01-02 | 2026-12-12 |
| IONOS AI Model Hub | 2026-12-12 | Content Plan section 4 | parked: the [docs page](https://docs.ionos.com/cloud/ai/ai-model-hub) rendered only navigation and the Learn page returned HTTP 503; no dedicated option seen. Re-check 2027-01-02 | 2026-12-12 |
| STACKIT AI Model Serving | 2026-12-12 | Content Plan section 4 | declined: "The term Shared Models refers to models that are used communally by all clients" ([service description](https://docs.stackit.cloud/products/data-and-ai/ai-model-serving/basics/service-description/)). Re-check 2027-03-01 | 2026-12-12 |
| Public AI | 2026-12-12 | Content Plan section 4 | declined: [publicai.co](https://publicai.co/) offers a free public inference utility (Apertus and other public models); no dedicated or reserved option documented. Re-check 2027-06-01 | 2026-12-12 |
| Lambda Inference API | 2026-12-12 | Content Plan section 4 | parked: the API docs page didn't render for automated reads; search snippets of it say the API was sunset in favour of self-hosting on GPU instances, which wouldn't qualify. Confirm 2027-01-02 | 2026-12-12 |
| Fluidstack | 2026-12-12 | Content Plan section 4 | parked: [fluidstack.io](https://fluidstack.io/) documents GPU clusters but no inference service (/inference returns 404). Re-check 2027-03-01 | 2026-12-12 |
| Snowflake Cortex Provisioned Throughput | 2026-12-12 | Content Plan section 4 | parked: docs.snowflake.com returned 404 to automated reads; search snippets describe reserved throughput, which would qualify at the reserved-throughput level as the hyperscalers do. Re-read 2027-01-02 | 2026-12-12 |
| du National HyperAI | 2026-12-12 | Content Plan section 4 | parked: du.ae product URLs return 404; only press coverage found. Re-check 2027-03-01 | 2026-12-12 |
| RackCorp LLMaaS | 2026-12-12 | Content Plan section 4 | parked: "dedicated, isolated data processing per client" on [the product page](https://www.rackcorp.com/rackcorp-ai/llmaas/) doesn't say the capacity is reserved for one client, and the same page describes load-balanced GPU nodes. Re-check 2027-03-01 | 2026-12-12 |
| MapleLLM | 2026-12-12 | Content Plan section 4 | parked: the "Dedicated route" pins workloads "to dedicated channels with their own quotas" ([maplellm.com](https://maplellm.com/)), which reads as routing, not capacity reserved for one customer. Re-check 2027-03-01 | 2026-12-12 |
