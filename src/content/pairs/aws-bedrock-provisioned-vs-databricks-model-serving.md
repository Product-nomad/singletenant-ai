---
pair: aws-bedrock-provisioned-vs-databricks-model-serving
last_verified: "2026-12-24"
verdict: >-
  Amazon Bedrock suits teams already on AWS that want a hosted model and a contract term
  on where data is stored. Databricks suits teams whose data already lives there, or that
  want to serve their own models by GPU as well as foundation models.
sources:
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html
    verified: "2026-12-24"
  - url: https://docs.databricks.com/aws/en/machine-learning/foundation-model-apis/deploy-prov-throughput-foundation-model-apis
    verified: "2026-12-24"
  - url: https://www.databricks.com/product/pricing/model-serving
    verified: "2026-12-24"
  - url: https://aws.amazon.com/agreement/
    verified: "2026-12-24"
  - url: https://docs.databricks.com/aws/en/resources/databricks-geos
    verified: "2026-12-24"
facts:
  aws-bedrock-provisioned:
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

[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/) reserves capacity on
models AWS runs. [Databricks Model Serving](/vendors/databricks-model-serving/) does the same for
foundation models, and also serves your own models on GPUs.

The Bedrock product is sold by the unit and the term. It is sold in model units, [billed
hourly](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html) with no
commitment, or for one or six months. A committed term can't be deleted early, and a customised
Bedrock model can only be served this way. Databricks [provisioned
throughput](https://docs.databricks.com/aws/en/machine-learning/foundation-model-apis/deploy-prov-throughput-foundation-model-apis)
can be changed or removed at any time on demand, or reserved. Its GPU serving is [priced in
Databricks units](https://www.databricks.com/product/pricing/model-serving): an H100 uses 100 an
hour, which is $7.00 at the listed $0.070 each.

Location is where the evidence differs. The [AWS Customer
Agreement](https://aws.amazon.com/agreement/) lets you choose the regions where your content is
stored, and AWS says it won't move content from them except as the law requires. That is a contract
term. Databricks says customer content stays in the same
[Geo](https://docs.databricks.com/aws/en/resources/databricks-geos) as your workspace unless an
administrator allows processing in another one, with exceptions for some services. We found no
promise that covers Model Serving by name, so our data says Not verified.

Both list FedRAMP, and in both cases the public page leaves the exact product unclear: see [what
certifications name](/blog/what-ai-hosting-certifications-cover/). Both are US companies.
