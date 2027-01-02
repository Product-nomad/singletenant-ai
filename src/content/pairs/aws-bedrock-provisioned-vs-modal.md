---
pair: aws-bedrock-provisioned-vs-modal
last_verified: "2026-12-24"
verdict: >-
  Amazon Bedrock suits teams that want a managed model inside their AWS account, with more
  certifications behind it. Modal suits teams that want to choose their own model and pay
  for GPU time by the second.
sources:
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html
    verified: "2027-01-01"
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html
    verified: "2026-12-24"
  - url: https://modal.com/pricing
    verified: "2027-01-01"
  - url: https://modal.com/docs/guide/endpoints
    verified: "2026-12-24"
  - url: https://aws.amazon.com/bedrock/pricing/
    verified: "2027-01-01"
  - url: https://aws.amazon.com/agreement/
    verified: "2026-12-24"
  - url: https://modal.com/legal/terms
    verified: "2026-12-24"
prices:
  - as_of: "2027-01-01"
    source: https://modal.com/pricing
    quote: "Nvidia H100 SXM5 $ 0.001192"
    gives: ["$4.29"]
  - as_of: "2027-01-01"
    source: https://aws.amazon.com/bedrock/pricing/
    quote: "Embed 3 English $7.12 $6.76 $6.41"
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
  modal:
    data_residency: contractual
    parent_jurisdiction: US
    isolation: dedicated-gpus
    prices_public: "true"
    certifications:
      - GDPR_DPA contractual
      - SOC2_TYPE2 contractual
---

[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/) sells a level of
throughput on a model AWS runs. [Modal](/vendors/modal/) runs your own model and code on GPUs it
manages.

The Bedrock product is bought ahead. It is sold in model units, [billed
hourly](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html) with no
commitment, or for one or six months. A committed term can't be deleted early. Most
customised Bedrock models can only be served this way; some can [run on
demand](https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html) in two US
regions. Modal [bills by the second](https://modal.com/pricing):
an H100 is about $4.29 an hour, with processor and memory on top, and its
[Endpoints](https://modal.com/docs/guide/endpoints) scale to zero when idle.

You can't compare prices without knowing your volume. AWS's [pricing
page](https://aws.amazon.com/bedrock/pricing/) prices only a few models, such as Cohere Embed 3
English at $6.76 per unit per hour on a one-month term (1 January 2027). See [how to work out the
break-even](/guides/tco-dedicated-vs-shared/).

Both put location in the contract. The [AWS Customer Agreement](https://aws.amazon.com/agreement/)
lets you choose the regions where your content is stored, and AWS says it won't move content from
them except as the law requires. Modal's [terms](https://modal.com/legal/terms) say it won't
process customer data outside the regions you choose without your written consent.

Both are US companies.
