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
    verified: "2027-01-01"
  - url: https://www.together.ai/pricing
    verified: "2027-01-01"
  - url: https://www.together.ai/dedicated-inference
    verified: "2026-12-30"
  - url: https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types
    verified: "2026-12-24"
  - url: https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/all
    verified: "2026-12-30"
  - url: https://support.together.ai/articles/8079447813-eu-data-centers-and-dedicated-model-deployment
    verified: "2026-12-30"
prices:
  - as_of: "2027-01-01"
    source: https://www.together.ai/pricing
    quote: "NVIDIA HGX H100 $5.49"
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Global 15 $1 $260 $2,652"
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Data Zone 15 $1.10 $286 $2,916"
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Regional 15 $2 $286 $2,916"
facts:
  azure-openai-ptu:
    data_residency: contractual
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
      - SOC3 contractual
  together-ai:
    data_residency: stated
    parent_jurisdiction: US
    isolation: dedicated-nodes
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
On 1 January 2027, [the price
list](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) had GPT-5.5 at $1 per PTU
per hour on Global, $1.10 in a data zone and $2 in one region, with a 15-PTU minimum. Together
[publishes GPU prices](https://www.together.ai/pricing): $5.49 an hour for an H100.

Together says each dedicated deployment runs on [single-tenant, isolated
GPUs](https://www.together.ai/dedicated-inference). Azure reserves throughput for you, which is
not the same as dedicated hardware.

Azure's [deployment
types](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types)
set where prompts are processed: anywhere, inside a data zone (US, EU or Asia Pacific), or inside
one Azure geography. Microsoft's [product
terms](https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/all) commit to
keeping stored data in the geography you choose. That is a contract term, but it doesn't cover
where prompts are processed. Together's [help
centre](https://support.together.ai/articles/8079447813-eu-data-centers-and-dedicated-model-deployment)
says inference and storage can stay in the EU, on its larger plans and arranged through sales.
That isn't in its contract terms, so we record it as Stated.

Both are US companies.
