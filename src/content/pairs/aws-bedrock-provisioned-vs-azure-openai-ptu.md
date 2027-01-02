---
pair: aws-bedrock-provisioned-vs-azure-openai-ptu
last_verified: "2026-12-24"
verdict: >-
  Amazon Bedrock suits teams that serve a customised model or want the freedom to stop at
  any time. Azure OpenAI suits teams that need OpenAI's models and want a published price
  per unit.
sources:
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html
    verified: "2027-01-01"
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html
    verified: "2026-12-24"
  - url: https://aws.amazon.com/bedrock/pricing/
    verified: "2027-01-01"
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing
    verified: "2026-12-24"
  - url: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    verified: "2027-01-01"
  - url: https://aws.amazon.com/agreement/
    verified: "2026-12-24"
  - url: https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types
    verified: "2026-12-24"
  - url: https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/all
    verified: "2026-12-30"
prices:
  - as_of: "2027-01-01"
    source: https://aws.amazon.com/bedrock/pricing/
    quote: "Embed 3 English $7.12 $6.76 $6.41"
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
  aws-bedrock-provisioned:
    data_residency: contractual
    parent_jurisdiction: US
    isolation: provisioned-throughput
    prices_public: "true"
    certifications:
      - C5 contractual
      - FEDRAMP contractual
      - GDPR_DPA contractual
      - HIPAA_BAA stated
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
      - SOC3 contractual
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
---

Both sell throughput on models the cloud provider runs, and both parents are US companies. They
differ in the unit, the term and how much of the price you can see.

[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/) gives one model a
higher level of throughput at a fixed cost. It is sold in model units, [billed
hourly](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html) with no
commitment, or for one or six months. A committed term can't be deleted early. Most
customised Bedrock models can only be served this way; some can [run on
demand](https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html) in two US
regions. The [pricing
page](https://aws.amazon.com/bedrock/pricing/) prices only a few models, such as Cohere
Embed 3 English at $6.76 per unit per hour on a one-month term (1 January 2027).

[Azure OpenAI Provisioned Throughput](/vendors/azure-openai-ptu/) does the same for OpenAI's
models. It is sold in provisioned throughput units (PTUs), [billed by the hour or through
one-month or one-year
reservations](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing).
On 1 January 2027, [the price
list](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) had GPT-5.5 at $1 per PTU
per hour on Global, $1.10 in a data zone and $2 in one region, with a 15-PTU minimum.

The [AWS Customer Agreement](https://aws.amazon.com/agreement/) lets you choose the regions where
your content is stored, and AWS says it won't move content from them except as the law requires.
That is a contract term.

Azure's [deployment
types](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types)
set where prompts are processed: anywhere, inside a data zone (US, EU or Asia Pacific), or inside
one Azure geography. Microsoft's [product
terms](https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/all) commit to
keeping stored data in the geography you choose. That is a contract term, but it doesn't cover
where prompts are processed.
