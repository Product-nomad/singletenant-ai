---
pair: databricks-model-serving-vs-modal
last_verified: "2026-12-24"
verdict: >-
  Databricks suits teams whose data and models already live there, or that need a vendor
  with FedRAMP authorisations or ISO 27001. Modal suits teams that want to run their own
  code and models for less per GPU hour, with a contract term on where data is processed.
sources:
  - url: https://modal.com/pricing
    verified: "2026-12-24"
  - url: https://www.databricks.com/product/pricing/model-serving
    verified: "2026-12-24"
  - url: https://docs.databricks.com/aws/en/machine-learning/model-serving/
    verified: "2026-12-24"
  - url: https://modal.com/legal/terms
    verified: "2026-12-24"
  - url: https://docs.databricks.com/aws/en/resources/databricks-geos
    verified: "2026-12-24"
  - url: https://www.databricks.com/trust/compliance/fedramp
    verified: "2026-12-24"
  - url: https://www.databricks.com/legal/baa
    verified: "2026-12-24"
  - url: https://modal.com/docs/guide/security
    verified: "2026-12-24"
facts:
  databricks-model-serving:
    data_residency: unknown
    parent_jurisdiction: US
    isolation: reserved-throughput
    prices_public: "true"
    certifications:
      - FEDRAMP contractual
      - GDPR_DPA contractual
      - HIPAA_BAA contractual
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
  modal:
    data_residency: contractual
    parent_jurisdiction: US
    isolation: dedicated-gpus
    prices_public: "true"
    certifications:
      - GDPR_DPA contractual
      - HIPAA_BAA stated
      - SOC2_TYPE2 contractual
---

[Databricks Model Serving](/vendors/databricks-model-serving/) serves models inside a data platform.
[Modal](/vendors/modal/) runs any model or code you give it on GPUs it manages.

Modal's list price is lower for the same chip. It [bills by the second](https://modal.com/pricing):
an H100 is about $4.29 an hour, with processor and memory on top. On Databricks, GPU serving is
[priced in Databricks units](https://www.databricks.com/product/pricing/model-serving): an H100 uses
100 an hour, which is $7.00 at the listed $0.070 each, with the cloud machine included. Both can
[scale to zero](https://docs.databricks.com/aws/en/machine-learning/model-serving/) when idle.

Location is the clearest difference. Modal's [terms](https://modal.com/legal/terms) say it won't
process customer data outside the regions you choose without your written consent. That is a
contract term. Databricks says customer content stays in the same
[Geo](https://docs.databricks.com/aws/en/resources/databricks-geos) as your workspace unless an
administrator allows processing in another one, with exceptions for some services. We found no
promise that covers Model Serving by name, so our data says Not verified.

Databricks lists [FedRAMP authorisations](https://www.databricks.com/trust/compliance/fedramp) on
AWS and Azure. The page doesn't say whether Model Serving is included, so ask. For health data, it
publishes a standard [HIPAA agreement](https://www.databricks.com/legal/baa), while Modal offers
HIPAA on its [Enterprise plan](https://modal.com/docs/guide/security). Both are US companies.
