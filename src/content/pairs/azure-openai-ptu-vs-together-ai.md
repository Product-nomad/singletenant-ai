---
pair: azure-openai-ptu-vs-together-ai
last_verified: "2026-12-24"
verdict: >-
  Azure OpenAI suits teams that need OpenAI's models and documented control over which
  geography processes prompts. Together AI suits teams running open or custom models that
  want a single-tenant GPU at a public hourly price.
sources:
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing
    verified: "2026-12-24"
  - url: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    verified: "2026-12-24"
  - url: https://www.together.ai/pricing
    verified: "2026-12-24"
  - url: https://www.together.ai/dedicated-inference
    verified: "2026-12-30"
  - url: https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types
    verified: "2026-12-24"
  - url: https://docs.together.ai/docs/dedicated-endpoints/manage
    verified: "2026-12-30"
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

Both vendors sell something called a PTU, and the units aren't the same. [Azure OpenAI Provisioned
Throughput](/vendors/azure-openai-ptu/) reserves capacity on OpenAI's models. [Together
AI](/vendors/together-ai/) uses the name for reserved throughput on the open models it hosts, and
also rents dedicated GPUs by the hour.

The Azure product has a price per unit. It is sold in provisioned throughput units (PTUs), [billed
by the hour or through one-month or one-year
reservations](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing).
On 24 December 2026, [the price
list](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) had GPT-5.5 at $1 per PTU per
hour on Global, $1.10 in a data zone and $2 in one region, with a 15-PTU minimum. Together
[publishes GPU prices](https://www.together.ai/pricing): $5.49 an hour for an H100.

Together says each dedicated deployment runs on [single-tenant, isolated
GPUs](https://www.together.ai/dedicated-inference). Azure reserves throughput for you, which is not
the same as dedicated hardware.

Azure's [deployment
types](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types) set
where prompts are processed: anywhere, inside a data zone (US, EU or Asia Pacific), or inside one
Azure geography. That is product documentation, so we record it as Stated. Together lets you [choose
the regions a deployment runs in](https://docs.together.ai/docs/dedicated-endpoints/manage). That is
a product control too, so we record it as Stated. The regions its documentation names are in the US.

Both are US companies.
