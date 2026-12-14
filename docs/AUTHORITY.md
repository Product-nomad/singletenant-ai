# Authority track (no outreach)

Simon's decision, 14 Dec 2026: earn links by putting the open dataset where people who look for data already look,
without emailing anyone. Measured by referring domains in the Friday digest (DataForSEO Backlinks, referring main
domains; baseline 4 on 14 Dec).

## 1. Copies of the dataset

| Where | What | Status |
|---|---|---|
| Hugging Face Datasets | `vendors.csv`, `vendors.json`, dataset card (CC BY 4.0, links to /data/) | waiting on Simon's account (OWNER_ASKS) |
| Zenodo | the same files, `CITATION.cff`, a DOI; each new version of the data is a new Zenodo version | waiting on Simon's account (OWNER_ASKS) |
| Google Dataset Search | automatic from the `Dataset` markup on /data/ | live since 24 Nov (#21) |

`scripts/publish-dataset.mjs` builds the package from `dist/data/` and uploads it: a dry run by default, `--draft`
for a reviewable Zenodo draft, and `--publish` to mint the DOI (permanent). Tokens are saved on the box with
`dataset-token-save hf` and `dataset-token-save zenodo`. Republish when the dataset version changes, at most monthly.
After the first publish, /data/ gets the DOI and the Hugging Face link.

## 2. Lists and directories

Checked 14 Dec 2026 for fit (datasets or AI-infrastructure data, not tool lists) and whether maintainers still merge.

| Target | Fit | Activity | Decision |
|---|---|---|---|
| awesomedata/apd-core (feeds awesome-public-datasets, 81k stars) | YAML entry under MachineLearning; similar CC BY datasets with Hugging Face copies are listed | merging weekly, last 10 Dec; 100+ open PRs | submit after the HF and Zenodo copies exist |
| edwardtay/awesome-ai-infrastructure | has an "AI Compute Trends and Data" section | small (3 stars), no merges yet | submit, low priority |
| tensorchord/Awesome-LLMOps, kelvins/awesome-mlops | tool lists; a vendor dataset would be off-topic | active | not submitted |
| awelist/awesome-ai-infrastructure | platforms and tools | 1 of 20 recent PRs merged | not submitted |
| Kaggle Datasets, data.world | dataset directories | need an account each | optional, only if Simon wants them |

Submissions are pull requests from the Product-nomad GitHub account, so they wait for Simon's go-ahead
(OWNER_ASKS). One entry per list, accurate, no follow-up nudging.

### apd-core entry (draft)

```yaml
---
title: Dedicated and single-tenant LLM hosting vendors
homepage: https://singletenant.ai/data/
category: MachineLearning
description: >-
  Vendors that publicly document a dedicated or single-tenant deployment
  option for LLM inference, one row per vendor: deployment models, regions,
  parent jurisdiction, data residency, compliance certifications (each marked
  contractual or stated) and pricing model. Every fact carries its primary
  source URL and the date it was checked; "unknown" means not confirmed, not
  a negative. CSV and JSON, direct download, no login. Updated as vendors
  change, with a public changelog.
version: "{dataset version}"
keywords: LLM inference, dedicated hosting, single-tenant, data residency, data sovereignty, compliance, cloud vendors, open data
spatial: Worldwide
access_level: public
copyrights: CC BY 4.0
accrual_periodicity: weekly
data_dictionary: https://singletenant.ai/methodology/
language: en
license: CC BY 4.0
publisher:
  - name: singletenant.ai
    web: https://singletenant.ai
organization:
  - name: singletenant.ai
    web: https://singletenant.ai
issued_time: 2026.11
sources:
  - name: CSV
    access_url: https://singletenant.ai/data/vendors.csv
  - name: JSON
    access_url: https://singletenant.ai/data/vendors.json
  - name: Hugging Face copy
    access_url: "{HF URL}"
  - name: Zenodo (DOI)
    access_url: "{DOI URL}"
references:
  - title: Methodology and evidence levels
    reference: https://singletenant.ai/methodology/
```

## 3. Vendors who ask to be listed

Replies include an optional "Listed on singletenant.ai" link to the vendor's profile (`docs/vendor-replies.md`).
Never a condition of listing.
