---
pair: aws-bedrock-provisioned-vs-vertex-ai-provisioned
last_verified: "2026-12-24"
verdict: >-
  Amazon Bedrock suits teams that serve a customised model, or that want to buy by the
  hour with no commitment. Vertex AI (now the Gemini platform) suits teams that need Gemini models, or guaranteed
  capacity for a short event.
sources:
  - url: https://cloud.google.com/model-garden/pricing
    verified: "2027-01-01"
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html
    verified: "2027-01-01"
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html
    verified: "2026-12-24"
  - url: https://cloud.google.com/blog/products/ai-machine-learning/provisioned-throughput-on-vertex-ai
    verified: "2026-12-24"
  - url: https://aws.amazon.com/bedrock/pricing/
    verified: "2027-01-01"
  - url: https://aws.amazon.com/agreement/
    verified: "2026-12-24"
  - url: https://cloud.google.com/terms/service-terms
    verified: "2026-12-24"
prices:
  - as_of: "2027-01-01"
    source: https://aws.amazon.com/bedrock/pricing/
    quote: "Embed 3 English $7.12 $6.76 $6.41"
  - as_of: "2027-01-01"
    source: https://cloud.google.com/model-garden/pricing
    quote: "1 week commit $7.14 $7.854"
  - as_of: "2027-01-01"
    source: https://cloud.google.com/model-garden/pricing
    quote: "1 year commit $2.739726027 $3.01369863"
    gives: ["$2.74"]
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

Both sell throughput on models the cloud provider runs, both parents are US companies, and both
put a location commitment in their terms. So the choice comes down to models, term and price.

[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/) gives one model a
higher level of throughput at a fixed cost. It is sold in model units, [billed
hourly](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html) with no
commitment, or for one or six months. A committed term can't be deleted early. Most
customised Bedrock models can only be served this way; some can [run on
demand](https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html) in two US
regions.

[Vertex AI Provisioned Throughput](/vendors/vertex-ai-provisioned/) reserves capacity in
generative AI scale units on fixed-cost terms. Google offers [one-week
terms](https://cloud.google.com/blog/products/ai-machine-learning/provisioned-throughput-on-vertex-ai)
for some models, meant for events such as a product launch.

AWS's [pricing page](https://aws.amazon.com/bedrock/pricing/) prices only a few models, such as
Cohere Embed 3 English at $6.76 per unit per hour on a one-month term (1 January 2027). On the same day Google's
[pricing page](https://cloud.google.com/model-garden/pricing) had one scale unit at $7.14 per hour
on a one-week term and about $2.74 on a one-year term, on the global endpoint. The two units hold
different amounts of work, so compare them on your own traffic.

The [AWS Customer Agreement](https://aws.amazon.com/agreement/) lets you choose the regions where
your content is stored, and AWS says it won't move content from them except as the law requires.
That is a contract term. Google's [service terms](https://cloud.google.com/terms/service-terms)
commit to storing data and running machine learning processing only in the multi-region you
choose, for the services they list.
