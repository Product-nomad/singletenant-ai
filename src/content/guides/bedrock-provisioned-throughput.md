---
title: "Amazon Bedrock provisioned throughput: model units, pricing"
description: "How Amazon Bedrock Provisioned Throughput works: what a model unit buys, the three commitment terms, how it is billed and what AWS publishes about price."
audience: "Teams sizing or procuring Bedrock Provisioned Throughput, including for customised models"
order: 11
jurisdiction: []
vendors:
  - aws-bedrock-provisioned
status: published
pub_date: "2026-10-22"
updated: "2027-01-01"
last_verified: "2027-01-01"
prices:
  - as_of: "2027-01-01"
    source: https://aws.amazon.com/bedrock/pricing/
    quote: "Embed 3 English $7.12 $6.76 $6.41"
  - as_of: "2027-01-01"
    source: https://aws.amazon.com/bedrock/pricing/
    quote: "2 model units * $18.40/hour * 24 hours * 31 days = $27,379.20"
dated_facts:
  - date: "2025-07-16"
    as_of: "2027-01-01"
    source: https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html
    quote: "You must customize the model on or after 7/16/2025"
sources:
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html
    verified: "2027-01-01"
  - url: https://aws.amazon.com/bedrock/pricing/
    verified: "2027-01-01"
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/prov-thru-supported.html
    verified: "2027-01-01"
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html
    verified: "2027-01-01"
  - url: https://aws.amazon.com/agreement/
    verified: "2027-01-01"
---

Amazon Bedrock serves most models on demand, priced per token. Provisioned
Throughput gives a specific model a higher level of throughput at a fixed cost
instead, sold in model units (MUs) and billed by the hour. This guide sets out the mechanics from AWS's own
documentation and pricing page, checked on 1 January 2027. The vendor profile
is at [Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/).

## What a model unit buys

AWS [defines an MU](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html) by throughput for one specified model: the number
of input tokens it can process, and the number of output tokens it can
generate, across all requests in one minute. What one MU delivers differs by
model, and AWS directs buyers to their account manager for what an MU
specifies, per-MU pricing and limit increases.

## Commitment terms

You [choose a term](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html) when you buy:

| Term | What it means |
|---|---|
| No commitment | Delete the Provisioned Throughput at any time |
| 1 month | Cannot be deleted until the month is over ([AWS](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html)) |
| 6 months | Cannot be deleted until the six months are over ([AWS](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html)) |

The longer the commitment, the lower the hourly price. Billing continues until
you delete the Provisioned Throughput, so a no-commitment purchase still costs
money for every hour it exists.

## Customised models usually need it

AWS's [Provisioned Throughput page](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html) says
that if you customise a model, you must purchase Provisioned Throughput to use it. A
custom model is priced the same as the base model it was customised from.

There is now an exception. Another AWS page, on
[on-demand custom models](https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html),
lets you pay only for what you use. As of 1 January 2027, the same page covers models
customised on or after 16 July 2025, from five base models (four Amazon Nova models
and Llama 3.3 70B), in two US regions: N. Virginia and Oregon. For any other model, or any
region outside the US, Provisioned Throughput is still the route AWS documents.

## What AWS publishes about price

The Bedrock [pricing page](https://aws.amazon.com/bedrock/pricing/) lists hourly prices per model
unit for only a few models. For the rest, including Anthropic's, it tells you to ask your
account team. One that it prices and you can still buy, checked on 1 January 2027:

| Cohere Embed 3 English, per model unit per hour | Price | Source, date checked |
|---|---|---|
| No commitment | $7.12 | [Price page](https://aws.amazon.com/bedrock/pricing/), 1 January 2027 |
| 1 month | $6.76 | [Price page](https://aws.amazon.com/bedrock/pricing/), 1 January 2027 |
| 6 months | $6.41 | [Price page](https://aws.amazon.com/bedrock/pricing/), 1 January 2027 |

Don't budget from AWS's worked example. The same page still shows two Titan Text
Express units on a 1-month commitment at $18.40 per hour each, $27,379.20 for a 31-day
month, but that model isn't in AWS's [list of models](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-thru-supported.html)
you can buy Provisioned Throughput for. It also prices Cohere Command, which isn't in
that list either.

## Where you can buy it

AWS lists Provisioned Throughput availability
[by model and region](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-thru-supported.html). On 1 January 2027 the same table named ten
regions: us-east-1, us-west-2, ca-central-1, sa-east-1, eu-central-1,
eu-west-1, eu-west-2, eu-west-3, ap-south-1 and ap-southeast-2. Most models are sold
in one or two of them. For customised models it adds AWS GovCloud (US-West). Only Titan Multimodal Embeddings is listed in all ten. In
London (eu-west-2), the same table lists embedding models only: that one and two from Cohere.

Under section 1.4 of the [AWS Customer Agreement](https://aws.amazon.com/agreement/) you may specify the
regions where your content is stored. That is a residency commitment; the parent
company remains US-based, which is a separate
[jurisdiction](/methodology/#jurisdiction) question.

## Provisioned or on-demand?

The trade is the same as on other platforms: throughput billed by the hour
against per-token prices on shared serving. See
[provisioned throughput vs pay-per-token](/guides/provisioned-throughput-vs-pay-per-token/)
for how to work out which is cheaper for your traffic, and the comparisons with
[Azure OpenAI PTU](/compare/aws-bedrock-provisioned-vs-azure-openai-ptu/),
[Vertex AI Provisioned Throughput](/compare/aws-bedrock-provisioned-vs-vertex-ai-provisioned/)
(now on the Gemini platform)
and [Fireworks AI](/compare/aws-bedrock-provisioned-vs-fireworks-ai/).
Azure's equivalent unit is the PTU:
[Azure OpenAI PTU explained](/guides/azure-openai-ptu-explained/).
