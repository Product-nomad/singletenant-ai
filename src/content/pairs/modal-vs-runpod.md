---
pair: modal-vs-runpod
last_verified: "2026-12-24"
verdict: >-
  Modal suits teams that want a managed endpoint and a contract term on where data is
  processed. RunPod suits teams that want to rent whole GPUs at a low hourly price and run
  the software themselves.
sources:
  - url: https://modal.com/pricing
    verified: "2027-01-01"
  - url: https://modal.com/docs/guide/endpoints
    verified: "2026-12-24"
  - url: https://www.runpod.io/pricing
    verified: "2027-01-01"
  - url: https://docs.runpod.io/pods/overview
    verified: "2026-12-24"
  - url: https://modal.com/legal/terms
    verified: "2026-12-24"
  - url: https://www.runpod.io/legal/data-processing-agreement
    verified: "2026-12-30"
prices:
  - as_of: "2027-01-01"
    source: https://modal.com/pricing
    quote: "Nvidia H100 SXM5 $ 0.001192"
    gives: ["$4.29"]
  - as_of: "2027-01-01"
    source: https://www.runpod.io/pricing
    quote: "Runpod rents the H100 PCIe at $2.89/hr on Secure Cloud"
  - as_of: "2027-01-01"
    source: https://www.runpod.io/pricing
    quote: "Runpod rents the H100 SXM at $4.39/hr on Secure Cloud"
facts:
  modal:
    data_residency: contractual
    parent_jurisdiction: US
    isolation: dedicated-gpus
    prices_public: "true"
    certifications:
      - GDPR_DPA contractual
      - SOC2_TYPE2 contractual
  runpod:
    data_residency: unknown
    parent_jurisdiction: US
    isolation: dedicated-gpus
    prices_public: "true"
    certifications:
      - GDPR_DPA contractual
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
      - SOC3 contractual
---

Both are US companies that people use to serve open models. They differ in how much they run for
you, and in how firmly they commit to a location.

[Modal](/vendors/modal/) [bills by the second](https://modal.com/pricing): an H100 is about $4.29
an hour, with processor and memory on top. Its [Endpoints](https://modal.com/docs/guide/endpoints)
run a model on dedicated capacity at the same rates. [RunPod](/vendors/runpod/) [rents whole
GPUs](https://www.runpod.io/pricing), billed by the second: on Secure Cloud an H100 is $2.89
(PCIe) or $4.39 (SXM) an hour.

RunPod has [two clouds](https://docs.runpod.io/pods/overview): Secure Cloud in professional
(T3/T4) data centres, and Community Cloud on vetted third-party machines. Use Secure Cloud for
business data.

Modal's [terms](https://modal.com/legal/terms) say it won't process customer data outside the
regions you choose without your written consent. That is a contract term. RunPod lets you pick a
region, but its [data processing agreement](https://www.runpod.io/legal/data-processing-agreement)
says that doesn't by itself fix where backups, logs or support access are. Our data therefore says
Not verified.
