# Authority track (no outreach)

Simon's decisions, 14 Dec 2026: earn links by putting the open dataset where people who look for data already look,
without emailing anyone. Measured by referring domains in the Friday digest (DataForSEO Backlinks, referring main
domains; baseline 4 on 14 Dec).

## 1. Archived snapshot on Zenodo (DOI)

- Zenodo's GitHub integration, not a token. Simon logs in to Zenodo with GitHub and switches on
  `Product-nomad/singletenant-ai`; that adds a Zenodo webhook to the repo. From then on every published GitHub
  release is archived on Zenodo with a DOI.
- What is archived: `dataset/` (README, `CITATION.cff`, `vendors.csv`, `vendors.json`) and `.zenodo.json`
  (CC BY 4.0, creator, links back to /data/ and /methodology/). `.gitattributes` excludes everything else from
  release archives, so the record holds only the data under its CC BY 4.0 licence, not the site's code.
- When: the daily health run calls vpc-config `scripts/singletenant/dataset-release.sh`. It asks GitHub whether the
  Zenodo webhook exists, when the last `data-*` release was, and what `dataset/` held at that tag. It releases
  `data-<version>` from main when the data changed materially (a fact, vendor or source changed; re-check dates
  alone don't count) and the last release is 28 or more days old. When the built data has moved on, it first opens a
  low-route PR refreshing `dataset/`, released on a later run. The decision is `releaseDecision` in
  `src/lib/dataset-package.mjs` (tested); the repo script never calls GitHub.
- Hugging Face: dropped for now (Simon, 14 Dec).
- Google Dataset Search: automatic from the `Dataset` markup on /data/ (live since 24 Nov, #21).
- After the first release, /data/ gets the concept DOI (a 48h change).

## 2. Lists and directories

Standing approval (Simon, 14 Dec): open PRs to genuinely relevant third-party lists from Product-nomad, at most two
a month, without asking. "Genuinely relevant": the list is about datasets or AI infrastructure data, its maintainers
merged an outside PR in the last 90 days, it accepts contributions now, and our entry meets its stated rules. One
entry per list, accurate, no follow-up nudging. Each PR is logged below.

Checked 14 Dec 2026:

| Target | Finding | Decision |
|---|---|---|
| awesomedata/apd-core (feeds awesome-public-datasets, 81k stars) | Right category (MachineLearning) and format, but `CONTRIBUTING.md` says contributions are closed until early 2027, warns that datasets that exist to send traffic to a website are rejected, and asks entries to point at the data repository rather than the site | Not now. Re-check in February 2027; the entry will point at the repo's `dataset/` and the Zenodo DOI, not the site |
| edwardtay/awesome-ai-infrastructure | Has an "AI Compute Trends and Data" section, but 3 stars and no outside PR merged yet | Not relevant enough under the rule above |
| tensorchord/Awesome-LLMOps, kelvins/awesome-mlops | Tool lists; a vendor dataset would be off-topic | No |
| awelist/awesome-ai-infrastructure | Platforms and tools; 1 of 20 recent PRs merged | No |
| Kaggle Datasets, data.world | Each needs an account in Simon's name | Not pursued |

PRs opened: none yet.

### apd-core entry (draft, for when contributions reopen)

```yaml
---
title: Dedicated and single-tenant LLM hosting vendors
homepage: https://github.com/Product-nomad/singletenant-ai/tree/main/dataset
category: MachineLearning
description: >-
  Vendors that publicly document a dedicated or single-tenant deployment
  option for LLM inference, one row per vendor: deployment models, regions,
  parent jurisdiction, data residency, compliance certifications (each marked
  contractual or stated) and pricing model. Every fact carries its primary
  source URL and the date it was checked; "unknown" means not confirmed, not
  a negative. CSV and JSON, direct download, no login. Archived on Zenodo.
version: "{dataset version}"
keywords: LLM inference, dedicated hosting, single-tenant, data residency, data sovereignty, compliance, cloud vendors, open data
spatial: Worldwide
access_level: public
copyrights: CC BY 4.0
accrual_periodicity: irregular
data_dictionary: https://singletenant.ai/methodology/
language: en
license: CC BY 4.0
publisher:
  - name: singletenant.ai
    web: https://singletenant.ai
issued_time: 2026.11
sources:
  - name: CSV
    access_url: https://raw.githubusercontent.com/Product-nomad/singletenant-ai/main/dataset/vendors.csv
  - name: JSON
    access_url: https://raw.githubusercontent.com/Product-nomad/singletenant-ai/main/dataset/vendors.json
  - name: Zenodo (DOI)
    access_url: "{concept DOI URL}"
references:
  - title: Methodology and evidence levels
    reference: https://singletenant.ai/methodology/
```

## 3. Vendors who ask to be listed

Replies come from the owner runs, signed "singletenant.ai editorial", templates only (`docs/vendor-replies.md`).
Template A carries an optional "Listed on singletenant.ai" link to the profile; never a condition of listing.
