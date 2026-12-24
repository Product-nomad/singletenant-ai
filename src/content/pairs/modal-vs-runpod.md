---
pair: modal-vs-runpod
last_verified: "2026-12-19"
verdict: >-
  Modal suits teams that want functions and dedicated endpoints on one
  per-second bill, with a contract term that keeps processing in the regions
  they configure. RunPod suits teams that want to rent whole GPUs at a flat
  hourly rate, with Secure Cloud data centres for production work, and can
  accept a stated rather than contractual position on where data stays.
sources:
  - url: https://modal.com/pricing
    verified: "2026-12-19"
  - url: https://modal.com/docs/guide/endpoints
    verified: "2026-12-19"
  - url: https://modal.com/legal/terms
    verified: "2026-12-19"
  - url: https://www.runpod.io/pricing
    verified: "2026-12-19"
  - url: https://docs.runpod.io/pods/overview
    verified: "2026-12-19"
  - url: https://trust.runpod.io
    verified: "2026-12-19"
---

Both are US GPU clouds people use to serve open models; they differ in how
they bill and in how firmly they commit to a location.

[Modal](/vendors/modal/) [bills GPU time per second](https://modal.com/pricing)
(an H100 is $0.001192 a second, about $4.29 an hour), and its
[Endpoints](https://modal.com/docs/guide/endpoints) deploy models on dedicated
capacity at those same compute rates. [RunPod](/vendors/runpod/)
[rents pods by the hour](https://www.runpod.io/pricing), billed per second: an
H100 SXM is $4.39 an hour and an H100 PCIe $2.89 on Secure Cloud, and the page
says an on-demand pod cannot be displaced by another customer.

RunPod offers [two clouds](https://docs.runpod.io/pods/overview): Secure Cloud
in T3/T4 data centres for production, and Community Cloud on vetted
third-party hosts. Its [trust centre](https://trust.runpod.io) lists SOC 2 Type
2, SOC 3 and ISO 27001:2022 and says workloads can be placed in the
jurisdictions a policy requires across 31 regions. That is a statement, not a
contract term. Modal's [terms](https://modal.com/legal/terms) let a customer
limit processing to the regions it specifies and commit Modal not to process
the data elsewhere, which is why we rate Modal's residency Contractual and
RunPod's Stated.
