---
pair: azure-openai-ptu-vs-modal
last_verified: "2026-12-24"
verdict: >-
  Azure OpenAI suits teams that want OpenAI's models on reserved capacity. Modal suits
  teams that want to run open or custom models and pay for GPU time by the second, with a
  contract term on where data is processed.
sources:
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing
    verified: "2026-12-24"
  - url: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    verified: "2027-01-01"
  - url: https://modal.com/pricing
    verified: "2027-01-01"
  - url: https://modal.com/legal/terms
    verified: "2026-12-24"
  - url: https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types
    verified: "2026-12-24"
  - url: https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/all
    verified: "2026-12-30"
prices:
  - as_of: "2027-01-01"
    source: https://modal.com/pricing
    quote: "Nvidia H100 SXM5 $ 0.001192"
    gives: ["$4.29"]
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
  modal:
    data_residency: contractual
    parent_jurisdiction: US
    isolation: dedicated-gpus
    prices_public: "true"
    certifications:
      - GDPR_DPA contractual
      - SOC2_TYPE2 contractual
---

These answer different questions. [Azure OpenAI Provisioned
Throughput](/vendors/azure-openai-ptu/) reserves capacity on OpenAI's models, run by Microsoft.
[Modal](/vendors/modal/) runs your own models and code on GPUs it manages.

The Azure product is built around commitment. It is sold in provisioned throughput units (PTUs),
[billed by the hour or through one-month or one-year
reservations](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing).
On 1 January 2027, [the price
list](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) had GPT-5.5 at $1 per PTU
per hour on Global, $1.10 in a data zone and $2 in one region, with a 15-PTU minimum. Modal [bills
by the second](https://modal.com/pricing): an H100 is about $4.29 an hour, with processor and
memory on top.

Modal's [terms](https://modal.com/legal/terms) say it won't process customer data outside the
regions you choose without your written consent. That is a contract term. Azure's [deployment
types](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types)
set where prompts are processed: anywhere, inside a data zone (US, EU or Asia Pacific), or inside
one Azure geography. Microsoft's [product
terms](https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/all) commit to
keeping stored data in the geography you choose. That is a contract term, but it doesn't cover
where prompts are processed.

Both parents are US companies, so jurisdiction doesn't separate them. Modal's term covers where
data is processed; Azure's covers where it is stored.
