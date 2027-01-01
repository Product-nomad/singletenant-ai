---
title: "Azure OpenAI PTU: what a provisioned throughput unit is"
description: "A PTU is Azure OpenAI's unit of reserved model capacity, billed hourly whether used or not, or cheaper on a reservation. Costs and deployment types explained."
audience: "Teams pricing or procuring Azure OpenAI capacity for production workloads"
order: 10
jurisdiction: []
vendors:
  - azure-openai-ptu
status: published
pub_date: "2026-10-22"
updated: "2027-01-01"
last_verified: "2027-01-01"
prices:
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Global 15 $1 $260 $2,652"
    gives: ["$15", "$10,950", "$3,900", "$3,315", "$5.34", "$4.54"]
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Data Zone 15 $1.10 $286 $2,916"
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Regional 15 $2 $286 $2,916"
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Global Input: $5 Cached Input: $0.50 Output: $30"
    gives: ["$5.40"]
sources:
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing
    verified: "2027-01-01"
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput
    verified: "2027-01-01"
  - url: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    verified: "2027-01-01"
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing
    verified: "2027-01-01"
  - url: https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types
    verified: "2027-01-01"
---

**In short:** a PTU (provisioned throughput unit) is what Microsoft calls a
[generic unit of model processing capacity](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing)
for Azure OpenAI. You choose how many PTUs a provisioned deployment gets,
Microsoft reserves that capacity, and you pay for it by the hour whether or not
it handles requests, or at a discount through a monthly or yearly Azure
Reservation.

Azure OpenAI offers two ways to pay for the same models: by the token on a
Standard deployment, or by reserved capacity on a provisioned deployment
measured in provisioned throughput units (PTUs). This guide explains the
difference using Microsoft's own documentation and price list, all checked on
1 January 2027. The vendor profile is at
[Azure OpenAI Provisioned Throughput](/vendors/azure-openai-ptu/).

## What a PTU is

Microsoft describes PTUs as
[generic units of model processing capacity](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing). When you create a
provisioned deployment you choose how many PTUs to allocate; Microsoft reserves
that capacity and charges for it hourly whether or not the deployment is
handling requests. Each model has a
[minimum PTU count](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput) for a deployment.

## Provisioned throughput vs pay-as-you-go

Microsoft's [comparison table](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput) sets the two side by side:

| | Standard | Provisioned |
|---|---|---|
| Billing | Pay per token | [Per PTU per hour](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing), or Azure Reservations |
| Latency SLA | None | Defined latency target per model |
| Fit (Microsoft's wording) | Variable or unpredictable traffic | Guaranteed throughput and consistent latency |

Microsoft recommends provisioned throughput for predictable traffic,
latency-sensitive applications, production-scale volume where per-token billing
becomes expensive, and interactive scenarios such as chat and agents. Standard
remains the better fit for development, testing, low volume and highly variable
traffic.

## What it costs at published rates

Microsoft's [pricing page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) lists per-PTU rates by model and
deployment type. It labels them estimates in US dollars. For GPT-5.5 the same page
gives:

| GPT-5.5 deployment | Minimum PTUs | Per PTU per hour | Monthly reservation per PTU | Yearly reservation per PTU | Source, date checked |
|---|---|---|---|---|---|
| Global | 15 | $1 | $260 | $2,652 | [Price page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), 1 January 2027 |
| Data Zone | 15 | $1.10 | $286 | $2,916 | [Price page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), 1 January 2027 |
| Regional | 15 or 50, see below | $2 | $286 | $2,916 | [Price page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), 1 January 2027 |

**The rate doesn't depend on the model.** The same page gives these three sets of
rates to every model in its provisioned table, up to GPT-6.2. What changes is how
much work a PTU does. Regional isn't listed for GPT-6 or later.

**Microsoft's pages disagree on the Regional minimum.** The price page above says 15 PTUs, but
Microsoft's [sizing guide](https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing) says 50 for
GPT-5.5, in steps of 50. Plan for the larger number, and ask Microsoft before you
budget for less.

## When a PTU is cheaper than paying per token

Microsoft's [sizing guide](https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing) says how much
one PTU carries. The same page gives GPT-5.5 1,200 input tokens a minute per PTU,
and counts an output token as six input tokens. On the same page's figures, the
smallest Global deployment, 15 PTUs, carries at most 1.08 million input tokens an
hour.

On the [pricing page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), checked on
1 January 2027, GPT-5.5 on Standard Global costs $5 per million input tokens,
$0.50 cached and $30 per million output. At the rates on the same page, a full
hour's work on 15 PTUs is worth $5.40 on Standard. Against that:

| 15 Global PTUs | Cost a month | Cost an hour | How busy before it beats Standard |
|---|---|---|---|
| [By the hour](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) | $10,950 | $15 | Never: full is 36% of the cost |
| [Monthly reservation](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) | $3,900 | $5.34 | 99% busy, day and night |
| [Yearly reservation](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) | $3,315 | $4.54 | 84% busy, day and night |

We worked these out from the same page, for a 730-hour month with no cached input.
Caching helps the PTU side: the sizing guide says cached tokens use no PTU
capacity on models before GPT-6. On these prices, what you buy is a latency target and
held capacity, not a lower bill.

## Hourly billing or a reservation

[Provisioned deployments](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing) bill hourly, prorated (a deployment that
exists for 15 minutes is charged a quarter of the hourly rate). The same page says
Azure Reservations give a discounted effective rate in exchange for a 1-month or
1-year term. Two details matter in procurement. A reservation is a financial
discount applied to PTU billing meters, not a capacity guarantee, and deployed
PTUs beyond the reservation quantity are billed at the hourly rate. Microsoft
also warns that unused quota does not guarantee capacity will be available
when you scale back up.

## Global, Data Zone or Regional

The [deployment type](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types) decides where prompts are processed:

- **Global**: may be processed in any Azure region.
- **Data Zone**: processed only within a Microsoft-specified data zone: US, EU
  or Asia Pacific.
- **Regional**: processed within the Azure geography you specify, possibly
  across regions inside it.

The price table above shows the trade: Regional processing costs twice the Global
rate by the hour, and a tenth more on a reservation. Where data is processed is a residency
question; it does not change the jurisdiction of the parent company. See the
[methodology](/methodology/#jurisdiction).

## Spillover

Microsoft documents [spillover](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput), an optional setting that routes
overflow requests from a fully used provisioned deployment to a Standard
deployment in the same resource, so peaks are billed per token rather than
rejected. It is available for Azure OpenAI models that support provisioned
throughput, not for other providers' models in Foundry.

## How PTUs compare elsewhere

Other providers reserve capacity in different units and terms; see
[provisioned throughput vs pay-per-token](/guides/provisioned-throughput-vs-pay-per-token/).
Side by side:
[Bedrock vs Azure](/compare/aws-bedrock-provisioned-vs-azure-openai-ptu/),
[Azure vs Vertex AI](/compare/azure-openai-ptu-vs-vertex-ai-provisioned/) (now the
Gemini platform),
[Azure vs Together AI](/compare/azure-openai-ptu-vs-together-ai/) (which also
sells a unit it calls a PTU) and
[Azure vs Modal](/compare/azure-openai-ptu-vs-modal/).

AWS's nearest equivalent is the model unit: see
[Amazon Bedrock provisioned throughput](/guides/bedrock-provisioned-throughput/).
GPU inference platforms bill by time instead of by capacity unit:
[Fireworks AI](/vendors/fireworks-ai/) per GPU-second,
[Baseten](/vendors/baseten/) per minute and [Modal](/vendors/modal/) per
second, compared side by side in
[Databricks vs Fireworks AI](/compare/databricks-model-serving-vs-fireworks-ai/).
