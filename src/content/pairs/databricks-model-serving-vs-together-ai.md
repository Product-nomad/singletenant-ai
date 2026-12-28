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
  - url: https://www.together.ai/dedicated-endpoints
    verified: "2026-12-24"
  - url: https://www.databricks.com/trust/compliance/fedramp
    verified: "2026-12-24"
  - url: https://www.databricks.com/legal/baa
    verified: "2026-12-24"
  - url: https://docs.together.ai/docs/dedicated-endpoints/manage
    verified: "2026-12-24"
  - url: https://docs.databricks.com/aws/en/resources/databricks-geos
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
  together-ai:
    data_residency: unknown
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
GPUs](https://www.together.ai/dedicated-endpoints). Databricks reserves throughput for you, which is
not the same as dedicated hardware.

Databricks lists [FedRAMP authorisations](https://www.databricks.com/trust/compliance/fedramp) on
AWS and Azure. The page doesn't say whether Model Serving is included, so ask. It also publishes a
standard [HIPAA business associate agreement](https://www.databricks.com/legal/baa).

Neither has a location promise we could confirm. Together lets you [restrict a deployment to named
regions](https://docs.together.ai/docs/dedicated-endpoints/manage). We found no promise about where
data is kept, so our data says Not verified. Databricks says customer content stays in the same
[Geo](https://docs.databricks.com/aws/en/resources/databricks-geos) as your workspace unless an
administrator allows processing in another one, with exceptions for some services. We found no
promise that covers Model Serving by name, so our data says Not verified.

Both are US companies.
