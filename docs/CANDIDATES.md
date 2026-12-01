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

## Queue

| Vendor | Found | How | Parent / capacity (as claimed by the lead, unverified) | Status |
|---|---|---|---|---|
| Exoscale Dedicated Inference | 2026-10-26 | Weekly watch | European; parent to be checked | lead (first in queue: named in the monthly prompt since 23 Nov) |
| Doubleword | 2026-12-01 | Search: NVIDIA UK sovereign AI blog | UK; "dedicated inference lab" | lead |
| Argyll Data Development (with SambaNova) | 2026-12-01 | Search: UK trade press, May 2026 | UK; sovereign inference cloud, SambaNova hardware | lead |
| Nublue | 2026-12-01 | Search: vendor page | UK; managed GPU hosting incl. inference | lead |
| stack8s | 2026-12-01 | G-Cloud listing | UK; sovereign LLM endpoints across UK and EU clouds; listing says per-token, so likely shared | lead |
| NexGen Cloud | 2026-12-01 | Search: Forrester blog | UK parent; European infrastructure | lead |
| Infercom (with SambaNova) | 2026-12-01 | Search: Luxembourg press | LU; token API to dedicated racks | lead |
| Verda (formerly DataCrunch) | 2026-12-01 | Search: vendor blog | FI; LLM gateway in beta | lead |
| UpCloud (with ConfidentialMind) | 2026-12-01 | Search: vendor blog | FI; dedicated GPU clusters, sovereign AI offer | lead |
| Aleph Alpha | 2026-12-01 | Search: Hugging Face dataset (llmradar) | DE; on-premises and private EU deployment | lead |
| Mistral AI | 2026-12-01 | Search: vendor news | FR; regional endpoints; dedicated option unknown | lead |
| Lyceum | 2026-12-01 | Search: vendor magazine | EU; dedicated endpoints said to be in beta | lead |
| Novita AI | 2026-12-01 | Search: vendor page and blog | US and EU regions; dedicated endpoint on reserved GPUs | lead |
| GMI Cloud | 2026-12-01 | Search: vendor blog | APAC, North America, Europe; "single-tenant GPU isolation" | lead |
| Hyperbolic | 2026-12-01 | Search: vendor blog | Dedicated model hosting "provisioned for one customer" | lead |
| DigitalOcean Dedicated Inference | 2026-12-01 | Search: vendor docs | US parent; public preview | lead |
| Modular | 2026-12-01 | Search: vendor pricing | Dedicated endpoints on reserved GPUs | lead |
| Atlantic.Net Cloud Platform Inference | 2026-12-01 | Search: vendor page | US; managed inference endpoints | lead |
| Scan (DGX as a service) | 2026-12-01 | Search: vendor page | UK; NVIDIA managed service provider | lead |

## Decided

| Vendor | Found | How | Decision | Date |
|---|---|---|---|---|
| RightNow AI | 2026-12-01 | Inbound request from the vendor | listed, PR #35 (dedicated nodes stated; US only) | 2026-12-01 |
