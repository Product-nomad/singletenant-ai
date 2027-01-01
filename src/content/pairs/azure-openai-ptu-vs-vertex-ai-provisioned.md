---
pair: azure-openai-ptu-vs-vertex-ai-provisioned
last_verified: "2026-12-24"
verdict: >-
  Azure OpenAI suits teams that need OpenAI's models and want a published price for each
  unit. Vertex AI (now the Gemini platform) suits teams that need Gemini models, a one-week term, or a location
  commitment written into the service terms.
sources:
  - url: https://cloud.google.com/model-garden/pricing
    verified: "2027-01-01"
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing
    verified: "2026-12-24"
  - url: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    verified: "2027-01-01"
  - url: https://cloud.google.com/blog/products/ai-machine-learning/provisioned-throughput-on-vertex-ai
    verified: "2026-12-24"
  - url: https://cloud.google.com/terms/service-terms
    verified: "2026-12-24"
  - url: https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types
    verified: "2026-12-24"
  - url: https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/all
    verified: "2026-12-30"
prices:
  - as_of: "2027-01-01"
    source: https://cloud.google.com/model-garden/pricing
    quote: "1 week commit $7.14 $7.854"
  - as_of: "2027-01-01"
    source: https://cloud.google.com/model-garden/pricing
    quote: "1 year commit $2.739726027 $3.01369863"
    gives: ["$2.74"]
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
  vertex-ai-provisioned:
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
---

Both reserve capacity on models the cloud provider runs, and both parents are US companies. The
first question is which models you need: OpenAI's, or Google's Gemini.

[Azure OpenAI Provisioned Throughput](/vendors/azure-openai-ptu/) publishes its rates. It is sold
in provisioned throughput units (PTUs), [billed by the hour or through one-month or one-year
reservations](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing).
On 1 January 2027, [the price
list](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) had GPT-5.5 at $1 per PTU
per hour on Global, $1.10 in a data zone and $2 in one region, with a 15-PTU minimum.

[Vertex AI Provisioned Throughput](/vendors/vertex-ai-provisioned/) is sold in generative AI scale
units on fixed-cost terms, including [one-week
terms](https://cloud.google.com/blog/products/ai-machine-learning/provisioned-throughput-on-vertex-ai)
for some models. On 1 January 2027 [the pricing
page](https://cloud.google.com/model-garden/pricing) had one unit at $7.14 per hour on a one-week
term and about $2.74 on a one-year term, on the global endpoint. A PTU and a scale unit hold
different amounts of work, so compare them on your own traffic.

On location, Google's [service terms](https://cloud.google.com/terms/service-terms) commit to
storing data and running machine learning processing only in the multi-region you choose, for the
services they list. Azure's [deployment
types](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types)
set where prompts are processed: anywhere, inside a data zone (US, EU or Asia Pacific), or inside
one Azure geography. Microsoft's [product
terms](https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/all) commit to
keeping stored data in the geography you choose. That is a contract term, but it doesn't cover
where prompts are processed.
