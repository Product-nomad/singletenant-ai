---
pair: baseten-vs-together-ai
last_verified: "2026-12-24"
verdict: >-
  Baseten suits teams that want a model pinned to one region, or kept inside their own
  cloud account. Together AI suits teams that want a single-tenant GPU at a lower list
  price, with less to set up.
sources:
  - url: https://www.baseten.co/pricing
    verified: "2027-01-01"
  - url: https://www.together.ai/pricing
    verified: "2027-01-01"
  - url: https://www.together.ai/dedicated-inference
    verified: "2026-12-30"
  - url: https://docs.baseten.co/hosting-options/single-tenant
    verified: "2026-12-24"
  - url: https://docs.baseten.co/hosting-options/self-hosted
    verified: "2026-12-24"
  - url: https://docs.baseten.co/deployment/regional-environments
    verified: "2026-12-30"
  - url: https://support.together.ai/articles/8079447813-eu-data-centers-and-dedicated-model-deployment
    verified: "2026-12-30"
prices:
  - as_of: "2027-01-01"
    source: https://www.together.ai/pricing
    quote: "NVIDIA HGX H100 $5.49"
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
  together-ai:
    data_residency: stated
    parent_jurisdiction: US
    isolation: dedicated-nodes
    prices_public: "true"
    certifications:
      - GDPR_DPA stated
      - HIPAA_BAA stated
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
---

Both are US companies that run your model on dedicated GPUs. They differ in price, hosting options
and what they say about location.

[Baseten](/vendors/baseten/) [bills GPUs by the minute](https://www.baseten.co/pricing): an H100
is about $6.50 an hour. [Together AI](/vendors/together-ai/) [publishes GPU
prices](https://www.together.ai/pricing): $5.49 an hour for an H100. It also sells reserved
capacity in throughput units.

Together says each dedicated deployment runs on [single-tenant, isolated
GPUs](https://www.together.ai/dedicated-inference). Baseten goes further on where that can be. It
also offers [single-tenant](https://docs.baseten.co/hosting-options/single-tenant) hosting on
infrastructure dedicated to you, and a
[self-hosted](https://docs.baseten.co/hosting-options/self-hosted) option that keeps prompts and
outputs inside your own cloud account.

Baseten's [regional environments](https://docs.baseten.co/deployment/regional-environments) keep
every copy of a model, and the requests sent to it, in one region. That is in its documentation,
not its contract terms, so we record it as Stated. Together's [help
centre](https://support.together.ai/articles/8079447813-eu-data-centers-and-dedicated-model-deployment)
says inference and storage can stay in the EU, on its larger plans and arranged through sales.
That isn't in its contract terms, so we record it as Stated.
