---
pair: baseten-vs-coreweave
last_verified: "2026-12-24"
verdict: >-
  Baseten suits teams that want a managed inference service, with the option to run it
  inside their own cloud account. CoreWeave suits teams with the engineers to run their
  own serving software on isolated servers.
sources:
  - url: https://www.coreweave.com/security
    verified: "2026-12-24"
  - url: https://www.baseten.co/pricing
    verified: "2027-01-01"
  - url: https://www.coreweave.com/pricing
    verified: "2027-01-01"
  - url: https://docs.baseten.co/hosting-options/single-tenant
    verified: "2026-12-24"
  - url: https://docs.baseten.co/hosting-options/self-hosted
    verified: "2026-12-24"
  - url: https://docs.baseten.co/deployment/regional-environments
    verified: "2026-12-30"
prices:
  - as_of: "2027-01-01"
    source: https://www.coreweave.com/pricing
    quote: "NVIDIA HGX H100 8 80 128 2,048 61.44 $64.56 $22.24 $8.07"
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
  coreweave:
    data_residency: unknown
    parent_jurisdiction: US
    isolation: isolated-network
    prices_public: "true"
    certifications:
      - GDPR_DPA contractual
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
---

These sit at different layers. [Baseten](/vendors/baseten/) runs your model for you.
[CoreWeave](/vendors/coreweave/) rents the machines: it says [every
node](https://www.coreweave.com/security) in its Kubernetes service is single-tenant, and you run
the serving software.

Baseten [bills GPUs by the minute](https://www.baseten.co/pricing): an H100 is about $6.50 an
hour. [CoreWeave's price list](https://www.coreweave.com/pricing) has a single H100 for inference
at $8.07 an hour and an eight-GPU server at $64.56, with up to 60% off for committed use.

Baseten doesn't only sell shared infrastructure. It also offers
[single-tenant](https://docs.baseten.co/hosting-options/single-tenant) hosting on infrastructure
dedicated to you, and a [self-hosted](https://docs.baseten.co/hosting-options/self-hosted) option
that keeps prompts and outputs inside your own cloud account.

Baseten's [regional environments](https://docs.baseten.co/deployment/regional-environments) keep
every copy of a model, and the requests sent to it, in one region. That is in its documentation,
not its contract terms, so we record it as Stated. We found no promise from CoreWeave about where
data is kept, so our data says Not verified.

Both are US companies.
