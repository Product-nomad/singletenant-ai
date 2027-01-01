---
pair: baseten-vs-modal
last_verified: "2026-12-24"
verdict: >-
  Baseten suits teams that need prompts and outputs to stay inside their own cloud
  account, or a dedicated single-tenant environment. Modal suits teams that want lower
  list prices per GPU, or a contract term on where data is processed.
sources:
  - url: https://www.baseten.co/pricing
    verified: "2027-01-01"
  - url: https://modal.com/pricing
    verified: "2027-01-01"
  - url: https://docs.baseten.co/hosting-options/single-tenant
    verified: "2026-12-24"
  - url: https://docs.baseten.co/hosting-options/self-hosted
    verified: "2026-12-24"
  - url: https://modal.com/legal/terms
    verified: "2026-12-24"
  - url: https://modal.com/docs/guide/region-selection
    verified: "2026-12-24"
  - url: https://www.baseten.co/terms-and-conditions/
    verified: "2026-12-24"
  - url: https://modal.com/docs/guide/security
    verified: "2026-12-24"
  - url: https://docs.baseten.co/deployment/regional-environments
    verified: "2026-12-30"
prices:
  - as_of: "2027-01-01"
    source: https://modal.com/pricing
    quote: "Nvidia H100 SXM5 $ 0.001192"
    gives: ["$4.29"]
  - as_of: "2027-01-01"
    source: https://www.baseten.co/pricing
    quote: "H100 80 GiB VRAM $0.10833 $6.50"
facts:
  baseten:
    data_residency: stated
    parent_jurisdiction: US
    isolation: customer-vpc
    prices_public: "true"
    certifications:
      - FEDRAMP contractual
      - GDPR_DPA contractual
      - HIPAA_BAA contractual
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
      - SOC3 contractual
  modal:
    data_residency: contractual
    parent_jurisdiction: US
    isolation: dedicated-gpus
    prices_public: "true"
    certifications:
      - GDPR_DPA contractual
      - SOC2_TYPE2 contractual
---

Both serve your models on GPUs they manage. They differ in price, where the workload can run, and
how firmly they commit to a location.

[Baseten](/vendors/baseten/) [bills GPUs by the minute](https://www.baseten.co/pricing): an H100
is about $6.50 an hour. [Modal](/vendors/modal/) [bills by the second](https://modal.com/pricing):
an H100 is about $4.29 an hour, with processor and memory on top.

Baseten has more hosting options. It also offers
[single-tenant](https://docs.baseten.co/hosting-options/single-tenant) hosting on infrastructure
dedicated to you, and a [self-hosted](https://docs.baseten.co/hosting-options/self-hosted) option
that keeps prompts and outputs inside your own cloud account.

Modal's [terms](https://modal.com/legal/terms) say it won't process customer data outside the
regions you choose without your written consent. That is a contract term. Its [guide to
regions](https://modal.com/docs/guide/region-selection) adds that a chosen region costs 1.15 to
1.75 times the base price. Baseten's [regional
environments](https://docs.baseten.co/deployment/regional-environments) keep every copy of a
model, and the requests sent to it, in one region. That is in its documentation, not its contract
terms, so we record it as Stated.

For health data, Baseten's [terms](https://www.baseten.co/terms-and-conditions/) offer a HIPAA
business associate agreement as an addendum. Modal's [security
guide](https://modal.com/docs/guide/security) offers HIPAA on its Enterprise plan. Both are US
companies.
