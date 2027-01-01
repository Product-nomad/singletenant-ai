---
pair: azure-openai-ptu-vs-baseten
last_verified: "2026-12-24"
verdict: >-
  Azure OpenAI suits teams that need OpenAI's own models on reserved capacity. Baseten
  suits teams running open or custom models, especially if prompts must stay inside their
  own cloud account.
sources:
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing
    verified: "2026-12-24"
  - url: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    verified: "2027-01-01"
  - url: https://www.baseten.co/pricing
    verified: "2027-01-01"
  - url: https://docs.baseten.co/hosting-options/single-tenant
    verified: "2026-12-24"
  - url: https://docs.baseten.co/hosting-options/self-hosted
    verified: "2026-12-24"
  - url: https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types
    verified: "2026-12-24"
  - url: https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/all
    verified: "2026-12-30"
  - url: https://docs.baseten.co/deployment/regional-environments
    verified: "2026-12-30"
prices:
  - as_of: "2027-01-01"
    source: https://www.baseten.co/pricing
    quote: "H100 80 GiB VRAM $0.10833 $6.50"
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
  baseten:
    data_residency: stated
    parent_jurisdiction: US
    isolation: customer-vpc
    prices_public: "true"
    certifications:
      - FEDRAMP contractual
      - GDPR_DPA contractual
      - HIPAA_BAA contractual
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
      - SOC3 contractual
---

[Azure OpenAI Provisioned Throughput](/vendors/azure-openai-ptu/) reserves capacity on OpenAI's
models, run by Microsoft. [Baseten](/vendors/baseten/) runs the model you choose on GPUs dedicated
to you.

The two are priced differently. On Azure you pay per unit of throughput. It is sold in provisioned
throughput units (PTUs), [billed by the hour or through one-month or one-year
reservations](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing).
On 1 January 2027, [the price
list](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) had GPT-5.5 at $1 per PTU
per hour on Global, $1.10 in a data zone and $2 in one region, with a 15-PTU minimum. Baseten
[bills GPUs by the minute](https://www.baseten.co/pricing): an H100 is about $6.50 an hour.

The Azure product reserves throughput, not hardware. Baseten sells hardware isolation. It also
offers [single-tenant](https://docs.baseten.co/hosting-options/single-tenant) hosting on
infrastructure dedicated to you, and a
[self-hosted](https://docs.baseten.co/hosting-options/self-hosted) option that keeps prompts and
outputs inside your own cloud account.

Azure's [deployment
types](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types)
set where prompts are processed: anywhere, inside a data zone (US, EU or Asia Pacific), or inside
one Azure geography. Microsoft's [product
terms](https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/all) commit to
keeping stored data in the geography you choose. That is a contract term, but it doesn't cover
where prompts are processed. Baseten's [regional
environments](https://docs.baseten.co/deployment/regional-environments) keep every copy of a
model, and the requests sent to it, in one region. That is in its documentation, not its contract
terms, so we record it as Stated. So Azure has the stronger evidence for stored data.

Both are US companies.
