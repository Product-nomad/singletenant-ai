# Vendor candidates

The queue of vendors that might qualify for the database, and the record of how each was found and decided. The
discovery desk sweeps for new ones once a month and assesses the front of the queue (`ops/prompts/discovery.md`).

**Rules**
- A lead is a name and where it was seen. Search results, press, comparison listicles, directories and emails are
  leads, never sources. Qualification is decided only from the vendor's own pages against
  `/editorial-policy/#what-qualifies`, and a listing needs every field sourced.
- **Order:** the rows of the queue, top to bottom (Simon, 2 Jan 2027; replaces "UK and EU first", as the site is global). Vendors that
  passed the first check come first, and inside each group those a buyer is most likely to compare: large clouds and model makers
  with a documented dedicated option, then specialist GPU and chip hosts, then national and niche ones. A new lead goes where it
  fits by that rule, below the ones that passed. Once a month the growth desk may ask for a lead to be assessed sooner; that changes
  timing only, never the outcome or the evidence needed.
- **Pace:** two a day while this queue is being cleared, then one run a week. A profile is published only when its must-read pages
  were read to the end and two blind readings gave the same answers; see `ops/prompts/discovery.md`.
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
| 2027-01-02 | Well-known hosts we had missed: 18 vendors' own pages opened (interactive) | 7 |

**Re-check of reading-blocked parks, 2026-12-14.** The seven vendors parked on 12 Dec because a page couldn't be read
(UpCloud, IONOS, Lambda, Snowflake, Mistral, Aleph Alpha, Fluidstack) were re-read with the new `render-text.mjs`
(Chromium new headless with a desktop user agent, Firefox retry; PR #58). Every page now loads in Chromium. Gate passed:
UpCloud, Aleph Alpha, Mistral AI Compute. Declined: Snowflake (PT docs withdrawn), Lambda Inference API (winding down),
IONOS (shared per-token), Fluidstack (no inference service). New lead: Lambda 1-Click Clusters and Private Cloud. The
queue's profile weeks were shifted so the three EU-parented passes come first, per the order rule.

## Queue

| Vendor | Found | How | Parent / capacity (as claimed by the lead, unverified) | Status |
|---|---|---|---|---|
| Cohere private deployment | 2026-12-12 | Content Plan section 4 | CA; customer-run deployment | lead, gate passed 2026-12-12 (customer VPC or on-premises level): "Private deployments allow organizations to implement and run AI models within a controlled, internal environment" ([docs](https://docs.cohere.com/docs/private-deployment-overview)) |
| Mistral AI Compute | 2026-12-01 | Search: vendor news | FR; Europe | lead, gate passed 2026-12-14 at the dedicated-GPU level: "Reserve dedicated, high-performance GPUs in Europe", with SLAs "across training and inference" ([Mistral Compute](https://mistral.ai/cloud/compute/)). The per-token Inference API alone wouldn't qualify; the pricing page's Enterprise "private deployments" are sales-only and not counted. re-read 2026-12-14 with the new renderer (Chromium) |
| Cerebras Dedicated Inference | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12: "Dedicated Inference reserves capacity for your organization" ([docs](https://inference-docs.cerebras.ai/dedicated/overview)) |
| Groq (GroqMetal) | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12 on marketing wording only: "GroqMetal Dedicated bare-metal infrastructure" ([vendor page](https://groq.com/platform)); no docs page for dedicated capacity found yet |
| Crusoe Managed Inference (self-serve deployments) | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12: "the number of dedicated GPU replicas you allocate to the endpoint" ([docs](https://docs.crusoe.ai/self-serve-deployments/overview/)) |
| SambaNova (SambaCloud to dedicated SambaStack) | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12 on marketing wording only: "scale to dedicated or on-premises SambaStack deployments" ([vendor page](https://sambanova.ai/solutions/ai-natives-enterprises)); the profile needs docs for each field |
| Aleph Alpha PhariaAI | 2026-12-01 | Search: Hugging Face dataset (llmradar) | DE; customer premises or customer cloud | lead, gate passed 2026-12-14 at the on-premises and customer-cloud levels: "We support installation on your premises" and "onto any cloud provider that has Kubernetes"; "We do not currently provide a SaaS offering for PhariaAI" ([deployment options](https://docs.aleph-alpha.com/phariaai-install-config-guide/latest/installation/before-you-start/deployment-options.html)), re-read 2026-12-14 with the new renderer (Chromium) |
| UpCloud GPU servers (lead came via ConfidentialMind) | 2026-12-01 | Search: vendor blog | FI; EU capacity | lead, gate passed 2026-12-14 at the dedicated-GPU level: "No shared hardware. Each GPU is always dedicated to a single server.", with LLM inference among the listed uses ([GPU servers](https://upcloud.com/products/gpu-servers/)); upcloud.com 403'd on 12 Dec, re-read 2026-12-14 with the new renderer (Chromium) |
| Core42 Sovereign AI Infrastructure | 2026-12-12 | Content Plan section 4 | AE | lead, gate passed 2026-12-12: "Run it on GPUs dedicated to you in Core42 data centers in the UAE" ([vendor page](https://www.core42.ai/products/sovereign-ai-infrastructure)) |
| Sakura Internet AI Engine private edition | 2026-12-12 | Content Plan section 4 | JP | lead, gate passed 2026-12-12: "専有型のAI推論サービス" (dedicated AI inference service) and "フルマネージドで専有環境" ([vendor page](https://ai.sakura.ad.jp/sakura-ai/)) |
| IBM watsonx.ai deploy on demand | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12: "These models are single-tenant models" ([docs](https://dataplatform.cloud.ibm.com/docs/content/wsj/analyze-data/deploy-on-demand-overview.html?context=wx)). Last of the twelve (2027-01-02): IBM's contract page opens in our reader without its text, so look for the same terms at another address or as a PDF, starting from https://cloud.ibm.com/docs/overview?topic=overview-terms |
| Oracle OCI Generative AI dedicated AI clusters | 2026-12-12 | Content Plan section 4 | US | lead, gate passed 2026-12-12: "In dedicated mode, you get dedicated GPU capacity for hosting and fine-tuning models" ([docs](https://docs.oracle.com/en-us/iaas/Content/generative-ai/modes.htm)). Last of the twelve (2027-01-02): www.oracle.com never sends its pages to the box's reader, though docs.oracle.com and its contract PDFs open, so its security and price pages must come from there |
| Amazon SageMaker AI real-time endpoints | 2027-01-02 | Vendor's own docs, read with our reader | US | lead (not assessed): a model hosted on instances of your own account; a different product from Bedrock ([docs](https://docs.aws.amazon.com/sagemaker/latest/dg/realtime-endpoints.html)) |
| Alibaba Cloud Model Studio dedicated deployment | 2027-01-02 | Vendor's own docs, read with our reader | CN | lead (not assessed): "the number of Model Units, with dedicated resources" ([docs](https://www.alibabacloud.com/help/en/model-studio/model-deployment-introduction)) |
| DigitalOcean Dedicated Inference | 2026-12-01 | Search: vendor docs | US parent; public preview | lead |
| Replicate deployments | 2027-01-02 | Vendor's own docs, read with our reader | US | lead (not assessed): "private, dedicated API endpoints"; the words are about the address, so look for what they say of the hardware ([docs](https://replicate.com/docs/topics/deployments)) |
| DeepInfra private models | 2027-01-02 | Vendor's own docs, read with our reader | US | lead (not assessed): "Deploy your own LLM on dedicated A100/H100/H200/B200/B300 GPUs" ([docs](https://docs.deepinfra.com/private-models/custom-llms)) |
| Lambda 1-Click Clusters and Private Cloud | 2026-12-14 | Lambda's own page, while re-checking its Inference API | US | lead (not assessed): its docs include serving Llama 3.1 405B on a 1-Click Cluster ([docs](https://docs.lambda.com/public-cloud/)) |
| FriendliAI Dedicated Endpoints | 2027-01-02 | Vendor's own docs, read with our reader | US or KR | lead (not assessed): "GPU instances dedicated entirely to you" ([docs](https://friendli.ai/docs/guides/dedicated-endpoints/introduction)) |
| Anyscale | 2027-01-02 | Well-known host; its docs page did not open on 2 Jan | US | lead (not assessed) |
| Novita AI | 2026-12-01 | Search: vendor page and blog | US and EU regions; dedicated endpoint on reserved GPUs | lead |
| GMI Cloud | 2026-12-01 | Search: vendor blog | APAC, North America, Europe; "single-tenant GPU isolation" | lead |
| Modular | 2026-12-01 | Search: vendor pricing | Dedicated endpoints on reserved GPUs | lead |
| Hyperbolic | 2026-12-01 | Search: vendor blog | Dedicated model hosting "provisioned for one customer" | lead |
| Spheron Model Store | 2027-01-02 | Vendor's own docs, read with our reader | Not known | lead (not assessed): "on dedicated GPUs behind an OpenAI-compatible HTTPS endpoint" ([docs](https://docs.spheron.network/)) |
| NexGen Cloud | 2026-12-01 | Search: Forrester blog | UK parent; European infrastructure | lead |
| Lyceum | 2026-12-01 | Search: vendor magazine | EU; dedicated endpoints said to be in beta | lead |
| Doubleword | 2026-12-01 | Search: NVIDIA UK sovereign AI blog | UK; "dedicated inference lab" | lead |
| Scan (DGX as a service) | 2026-12-01 | Search: vendor page | UK; NVIDIA managed service provider | lead |
| Atlantic.Net Cloud Platform Inference | 2026-12-01 | Search: vendor page | US; managed inference endpoints | lead |
| Nublue | 2026-12-01 | Search: vendor page | UK; managed GPU hosting incl. inference | lead |
| stack8s | 2026-12-01 | G-Cloud listing | UK; sovereign LLM endpoints across UK and EU clouds; listing says per-token, so likely shared | lead |

## Decided

| Vendor | Found | How | Decision | Date |
|---|---|---|---|---|
| Snowflake Cortex Provisioned Throughput | 2026-12-12 | Content Plan section 4 | declined: no longer publicly documented. On 2026-12-14 the Provisioned Throughput guide, its CREATE command and its usage view all return HTTP 404 to every client (both browsers and curl) while other Cortex pages load, and none of the 170 pages in the [Cortex docs index](https://docs.snowflake.com/en/user-guide/snowflake-cortex/llms.txt) mentions it; only the May 2025 GA release note remains. Re-check 2027-03-01 | 2026-12-14 |
| Lambda Inference API | 2026-12-12 | Content Plan section 4 | declined: being withdrawn. "As the Inference API winds down, you can continue deploying and scaling models seamlessly on NVIDIA GPU instances" ([lambda.com/inference](https://lambda.com/inference), re-read 2026-12-14 with the new renderer (Chromium)). Its GPU clusters are queued as a separate lead | 2026-12-14 |
| IONOS AI Model Hub | 2026-12-12 | Content Plan section 4 | declined: a shared per-token inference service; its "dedicated REST API endpoints" are API URLs, not reserved capacity, and the overview and FAQ document no dedicated option ([overview](https://docs.ionos.com/cloud/ai/ai-model-hub/ai-model-hub), re-read 2026-12-14 with the new renderer (Chromium); the 12 Dec 503 is gone). Re-check 2027-03-01 | 2026-12-14 |
| Fluidstack | 2026-12-12 | Content Plan section 4 | declined: no inference service documented. Its site now reads fully but describes only building and operating compute campuses ([fluidstack.io](https://fluidstack.io/), re-read 2026-12-14 with the new renderer (Chromium)). Re-check 2027-03-01 | 2026-12-14 |
| Nscale | 2026-12-12 | Content Plan section 4 | listed, PR "data(vendor): add Nscale Dedicated Inference" (single-tenant GPU nodes, beta; parent GB; regions and residency not published) | 2026-12-19 |
| Infercom (with SambaNova) | 2026-12-01 | Search: Luxembourg press | listed, PR "data(vendor): add Infercom Dedicated Capacity" (single-tenant racks in Munich, dedicated nodes; contractual EU/EEA processing; parent LU) | 2026-12-19 |
| Exoscale Dedicated Inference | 2026-10-26 | Weekly watch | listed, PR "data(vendor): add Exoscale Dedicated Inference" (dedicated GPUs, CH and EU zones, contractual residency; parent AT via A1 Telekom Austria) | 2026-12-19 |
| RightNow AI | 2026-12-01 | Inbound request from the vendor | listed, PR #35 (dedicated nodes stated; US only). **Removed 2026-12-14**: Dedicated is no longer publicly documented (now a kernel kit run on the customer's own GPUs), so it fails the inclusion criteria | 2026-12-14 |
| Argyll Data Development (with SambaNova) | 2026-12-01 | Search: UK trade press, May 2026 | parked: Argyll's own site wasn't found (argyll.ai is an unrelated music site); the hardware partner's [case study](https://sambanova.ai/case-study/argyll) describes a sovereign shared inference cloud and no capacity reserved for one customer. Re-check 2027-03-01 | 2026-12-12 |
| Verda (formerly DataCrunch) | 2026-12-01 | Search: vendor blog | parked: the LLM gateway is per-token ("Pay per token", [verda.com/inference](https://verda.com/inference)), which alone doesn't qualify; the [serverless containers docs](https://docs.verda.com/serverless-containers/) don't say whether GPUs are reserved for one customer. Re-check 2027-03-01 | 2026-12-12 |
| STACKIT AI Model Serving | 2026-12-12 | Content Plan section 4 | declined: "The term Shared Models refers to models that are used communally by all clients" ([service description](https://docs.stackit.cloud/products/data-and-ai/ai-model-serving/basics/service-description/)). Re-check 2027-03-01 | 2026-12-12 |
| Public AI | 2026-12-12 | Content Plan section 4 | declined: [publicai.co](https://publicai.co/) offers a free public inference utility (Apertus and other public models); no dedicated or reserved option documented. Re-check 2027-06-01 | 2026-12-12 |
| du National HyperAI | 2026-12-12 | Content Plan section 4 | parked: du.ae product URLs return 404; only press coverage found. Re-check 2027-03-01 | 2026-12-12 |
| RackCorp LLMaaS | 2026-12-12 | Content Plan section 4 | parked: "dedicated, isolated data processing per client" on [the product page](https://www.rackcorp.com/rackcorp-ai/llmaas/) doesn't say the capacity is reserved for one client, and the same page describes load-balanced GPU nodes. Re-check 2027-03-01 | 2026-12-12 |
| MapleLLM | 2026-12-12 | Content Plan section 4 | parked: the "Dedicated route" pins workloads "to dedicated channels with their own quotas" ([maplellm.com](https://maplellm.com/)), which reads as routing, not capacity reserved for one customer. Re-check 2027-03-01 | 2026-12-12 |
