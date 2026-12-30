---
pair: databricks-model-serving-vs-together-ai
last_verified: "2026-12-24"
verdict: >-
  Databricks suits organisations already on the platform, or that need a vendor with
  FedRAMP authorisations or a published HIPAA agreement. Together AI suits teams that want
  a single-tenant GPU at a public hourly price without adopting a data platform.
sources:
  - url: https://docs.databricks.com/aws/en/machine-learning/foundation-model-apis/deploy-prov-throughput-foundation-model-apis
    verified: "2026-12-24"
  - url: https://www.databricks.com/product/pricing/model-serving
    verified: "2026-12-24"
  - url: https://www.together.ai/pricing
    verified: "2026-12-24"
  - url: https://www.together.ai/dedicated-inference
    verified: "2026-12-30"
  - url: https://www.databricks.com/trust/compliance/fedramp
    verified: "2026-12-24"
  - url: https://www.databricks.com/legal/baa
    verified: "2026-12-24"
  - url: https://docs.together.ai/docs/dedicated-endpoints/manage
    verified: "2026-12-30"
  - url: https://docs.databricks.com/aws/en/resources/databricks-geos
    verified: "2026-12-30"
facts:
  databricks-model-serving:
    data_residency: stated
    parent_jurisdiction: US
    isolation: reserved-throughput
    prices_public: "true"
    certifications:
      - FEDRAMP contractual
      - GDPR_DPA contractual
      - HIPAA_BAA contractual
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
  together-ai:
    data_residency: stated
    parent_jurisdiction: US
    isolation: dedicated-gpus
    prices_public: "true"
    certifications:
      - GDPR_DPA stated
      - HIPAA_BAA stated
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
---

[Databricks Model Serving](/vendors/databricks-model-serving/) is a serving layer inside a data
platform. [Together AI](/vendors/together-ai/) is an inference provider on its own.

Databricks sells [provisioned
throughput](https://docs.databricks.com/aws/en/machine-learning/foundation-model-apis/deploy-prov-throughput-foundation-model-apis)
for foundation models, on demand or reserved. For other models, GPU serving is [priced in Databricks
units](https://www.databricks.com/product/pricing/model-serving): an H100 uses 100 an hour, which is
$7.00 at the listed $0.070 each. Together [publishes GPU prices](https://www.together.ai/pricing):
$5.49 an hour for an H100.

Together says each dedicated deployment runs on [single-tenant, isolated
GPUs](https://www.together.ai/dedicated-inference). Databricks reserves throughput for you, which is
not the same as dedicated hardware.

Databricks lists [FedRAMP authorisations](https://www.databricks.com/trust/compliance/fedramp) on
AWS and Azure. The page doesn't say whether Model Serving is included, so ask. It also publishes a
standard [HIPAA business associate agreement](https://www.databricks.com/legal/baa).

Neither puts a location in its contract terms. Together lets you [choose the regions a deployment
runs in](https://docs.together.ai/docs/dedicated-endpoints/manage). That is a product control, not a
contract term, so we record it as Stated. The regions its documentation names are in the US.
Databricks says it processes customer content in the same
[Geo](https://docs.databricks.com/aws/en/resources/databricks-geos), a group of regions, as your
workspace unless cross-Geo processing is on. It is on by default outside the US and EU. That is
product documentation, so we record it as Stated.

Both are US companies.
