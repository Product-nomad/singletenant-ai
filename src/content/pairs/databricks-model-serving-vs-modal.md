---
pair: databricks-model-serving-vs-modal
last_verified: "2026-12-24"
verdict: >-
  Databricks suits teams whose data and models already live there, or that need a vendor
  with FedRAMP authorisations or ISO 27001. Modal suits teams that want to run their own
  code and models for less per GPU hour, with a contract term on where data is processed.
sources:
  - url: https://modal.com/pricing
    verified: "2027-01-01"
  - url: https://www.databricks.com/product/pricing/model-serving
    verified: "2027-01-01"
  - url: https://docs.databricks.com/aws/en/machine-learning/model-serving/
    verified: "2026-12-24"
  - url: https://modal.com/legal/terms
    verified: "2026-12-24"
  - url: https://docs.databricks.com/aws/en/resources/databricks-geos
    verified: "2026-12-30"
  - url: https://www.databricks.com/trust/compliance/fedramp
    verified: "2026-12-24"
  - url: https://www.databricks.com/legal/baa
    verified: "2026-12-24"
  - url: https://modal.com/docs/guide/security
    verified: "2026-12-24"
  - url: https://docs.databricks.com/aws/en/security/privacy/fedramp
    verified: "2026-12-30"
prices:
  - as_of: "2027-01-01"
    source: https://modal.com/pricing
    quote: "Nvidia H100 SXM5 $ 0.001192"
    gives: ["$4.29"]
  - as_of: "2027-01-01"
    source: https://www.databricks.com/product/pricing/model-serving
    quote: "$0.070 / DBU Includes cloud instance cost"
    gives: ["$7.00"]
figures:
  - name: Databricks units an H100 uses in an hour
    value: 100
    as_of: "2027-01-01"
    source: https://www.databricks.com/product/pricing/model-serving
    quote: "H100 or equivalent 1GPU 100.00 8GPU 800.00"
facts:
  databricks-model-serving:
    data_residency: stated
    parent_jurisdiction: US
    isolation: reserved-throughput
    prices_public: "true"
    certifications:
      - C5 stated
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

[Databricks Model Serving](/vendors/databricks-model-serving/) serves models inside a data
platform. [Modal](/vendors/modal/) runs any model or code you give it on GPUs it manages.

Modal's list price is lower for the same chip. It [bills by the
second](https://modal.com/pricing): an H100 is about $4.29 an hour, with processor and memory on
top. On Databricks, GPU serving is [priced in Databricks
units](https://www.databricks.com/product/pricing/model-serving): an H100 uses 100 an hour, which
is $7.00 at the listed $0.070 each, with the cloud machine included. Both can [scale to
zero](https://docs.databricks.com/aws/en/machine-learning/model-serving/) when idle.

Location is the clearest difference. Modal's [terms](https://modal.com/legal/terms) say it won't
process customer data outside the regions you choose without your written consent. That is a
contract term. Databricks says it processes customer content in the same
[Geo](https://docs.databricks.com/aws/en/resources/databricks-geos), a group of regions, as your
workspace unless cross-Geo processing is on. It is on by default outside the US and EU. That is
product documentation, so we record it as Stated.

Databricks lists [FedRAMP authorisations](https://www.databricks.com/trust/compliance/fedramp) on
AWS and Azure. Its [documentation](https://docs.databricks.com/aws/en/security/privacy/fedramp)
lists Model Serving for custom models as covered on AWS, in named US regions. For health data, it
publishes a standard [HIPAA agreement](https://www.databricks.com/legal/baa), while Modal offers
HIPAA on its [Enterprise plan](https://modal.com/docs/guide/security). Both are US companies.
