---
pair: azure-openai-ptu-vs-databricks-model-serving
last_verified: "2026-12-24"
verdict: >-
  Azure OpenAI suits teams that need OpenAI's models and documented control over which
  geography processes prompts. Databricks suits teams whose data already lives there, or
  that want to serve their own models by GPU.
sources:
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing
    verified: "2026-12-24"
  - url: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    verified: "2026-12-24"
  - url: https://docs.databricks.com/aws/en/machine-learning/foundation-model-apis/deploy-prov-throughput-foundation-model-apis
    verified: "2026-12-24"
  - url: https://www.databricks.com/product/pricing/model-serving
    verified: "2026-12-24"
  - url: https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types
    verified: "2026-12-24"
  - url: https://docs.databricks.com/aws/en/resources/databricks-geos
    verified: "2026-12-24"
facts:
  azure-openai-ptu:
    data_residency: stated
    parent_jurisdiction: US
    isolation: reserved-throughput
    prices_public: "true"
    certifications:
      - C5 contractual
      - FEDRAMP contractual
      - GDPR_DPA contractual
      - HIPAA_BAA contractual
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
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
---

[Azure OpenAI Provisioned Throughput](/vendors/azure-openai-ptu/) reserves capacity on OpenAI's
models. [Databricks Model Serving](/vendors/databricks-model-serving/) serves foundation models and
your own, inside a data platform. Databricks also runs on Azure, so some teams use both.

The Azure product has a published price per unit. It is sold in provisioned throughput units (PTUs),
[billed by the hour or through one-month or one-year
reservations](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing).
On 24 December 2026, [the price
list](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) had GPT-5.5 at $1 per PTU per
hour on Global, $1.10 in a data zone and $2 in one region, with a 15-PTU minimum. Databricks sells
its own [provisioned
throughput](https://docs.databricks.com/aws/en/machine-learning/foundation-model-apis/deploy-prov-throughput-foundation-model-apis),
on demand or reserved. Its GPU serving is [priced in Databricks
units](https://www.databricks.com/product/pricing/model-serving): an H100 uses 100 an hour, which is
$7.00 at the listed $0.070 each.

Azure's [deployment
types](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types) set
where prompts are processed: anywhere, inside a data zone (US, EU or Asia Pacific), or inside one
Azure geography. That is product documentation, so we record it as Stated. Databricks says customer
content stays in the same [Geo](https://docs.databricks.com/aws/en/resources/databricks-geos) as
your workspace unless an administrator allows processing in another one, with exceptions for some
services. We found no promise that covers Model Serving by name, so our data says Not verified.

Both are US companies.
