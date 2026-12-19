---
pair: baseten-vs-modal
last_verified: "2026-12-19"
verdict: >-
  Baseten suits teams that need inference payloads to stay inside their own
  cloud account, which its self-hosted option provides, or that want replicas
  pinned to the US or the EU on a managed service. Modal suits teams that want
  per-second billing at lower list GPU rates and a contract term limiting
  processing to the regions they configure.
sources:
  - url: https://www.baseten.co/pricing
    verified: "2026-12-19"
  - url: https://docs.baseten.co/hosting-options/self-hosted
    verified: "2026-12-19"
  - url: https://docs.baseten.co/deployment/regional-deployments
    verified: "2026-12-19"
  - url: https://www.baseten.co/terms-and-conditions/
    verified: "2026-12-19"
  - url: https://modal.com/pricing
    verified: "2026-12-19"
  - url: https://modal.com/legal/terms
    verified: "2026-12-19"
  - url: https://modal.com/docs/guide/region-selection
    verified: "2026-12-19"
---

Both serve models on GPUs they manage; the split is where the workload can run
and how it is billed.

[Baseten](/vendors/baseten/) [bills dedicated deployments per minute](https://www.baseten.co/pricing):
an H100 is $0.10833 a minute, about $6.50 an hour. [Modal](/vendors/modal/)
[bills per second](https://modal.com/pricing), about $4.29 an hour for an H100,
and its list rates are lower for every GPU both publish.

Baseten's [self-hosted option](https://docs.baseten.co/hosting-options/self-hosted)
runs the workload plane in the customer's own cloud account, so inference
payloads stay in the customer's VPC while Baseten runs the control plane. On
its own cloud, [regional deployments](https://docs.baseten.co/deployment/regional-deployments)
restrict every replica to one region, `us` or `eu`. Its
[terms](https://www.baseten.co/terms-and-conditions/) offer a Business
Associate Agreement as an addendum that applies only once executed or
referenced in an order form.

Modal's [terms](https://modal.com/legal/terms) commit it to process customer
data only in the regions the customer configures. Its
[region selection guide](https://modal.com/docs/guide/region-selection) notes
that, by default, inputs are routed through its servers in Virginia before
reaching a container, so set a region explicitly if location matters.
