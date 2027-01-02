---
pair: aws-bedrock-provisioned-vs-coreweave
last_verified: "2026-12-24"
verdict: >-
  Amazon Bedrock suits teams that want a hosted model without running servers, and a
  contract term on where data is stored. CoreWeave suits teams that want isolated servers
  and will run the serving software themselves.
sources:
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html
    verified: "2027-01-01"
  - url: https://docs.coreweave.com/products/cks
    verified: "2026-12-24"
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html
    verified: "2026-12-24"
  - url: https://www.coreweave.com/pricing
    verified: "2027-01-01"
  - url: https://www.coreweave.com/security
    verified: "2026-12-24"
  - url: https://aws.amazon.com/agreement/
    verified: "2026-12-24"
prices:
  - as_of: "2027-01-01"
    source: https://www.coreweave.com/pricing
    quote: "NVIDIA HGX H100 8 80 128 2,048 61.44 $64.56 $22.24 $8.07"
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
  coreweave:
    data_residency: unknown
    parent_jurisdiction: US
    isolation: isolated-network
    prices_public: "true"
    certifications:
      - GDPR_DPA contractual
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
---

[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/) is a hosted model with
a level of throughput you buy. [CoreWeave](/vendors/coreweave/) is GPU servers: its Kubernetes service runs on
[bare metal](https://docs.coreweave.com/products/cks), and you bring the model and the serving
software.

The Bedrock product is sold by the unit and the term. It is sold in model units, [billed
hourly](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html) with no
commitment, or for one or six months. A committed term can't be deleted early. Most
customised Bedrock models can only be served this way; some can [run on
demand](https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html) in two US
regions. [CoreWeave's price
list](https://www.coreweave.com/pricing) has a single H100 for inference at $8.07 an hour and an
eight-GPU server at $64.56, with up to 60% off for committed use.

CoreWeave has the stronger isolation: it says [every node](https://www.coreweave.com/security) in
its Kubernetes service is single-tenant. With Bedrock you buy throughput, and AWS doesn't say
which hardware serves it.

The [AWS Customer Agreement](https://aws.amazon.com/agreement/) lets you choose the regions where
your content is stored, and AWS says it won't move content from them except as the law requires.
That is a contract term. We found no promise from CoreWeave about where data is kept, so our data
says Not verified.

Both are US companies.
