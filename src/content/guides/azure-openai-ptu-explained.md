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
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Data Zone 15 $1.10 $286 $2,916"
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Regional 15 $2 $286 $2,916"
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Global Input: $5 Cached Input: $0.50 Output: $30"
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-6 Sol (short context) Global Input: $2 Cached Input: $0.20 Cache writes: $2.50 Cache writes (12hr): $5 Output: $10"
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-6 Sol (short context) Global 15 $1 $260 $2,652"
figures:
  - name: GPT-5.5 input tokens a minute per PTU
    value: 1200
    as_of: "2027-01-01"
    source: https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing
    quote: "1,200 1,200 1,200 1,200 2,400 7,900 3,400"
  - name: GPT-5.5 output weight
    value: 6
    as_of: "2027-01-01"
    source: https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing
    quote: "6 6 See GPT-image-2.5-flare sizing guidance"
  - name: GPT-5.5 cached weight
    value: 0
    as_of: "2027-01-01"
    source: https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing
    quote: "For models before GPT-6 Astra, cached input tokens don't consume PTU capacity"
  - name: GPT-5.5 Regional minimum PTUs
    value: 50
    as_of: "2027-01-01"
    source: https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing
    quote: "25 15 15 15 50 100 100"
  - name: GPT-6 Sol input tokens a minute per PTU
    value: 3000
    as_of: "2027-01-01"
    source: https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing
    quote: "gpt-6-sol 2026-09-22 3,000 3,000"
sources:
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing
    verified: "2027-01-01"
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput
    verified: "2027-01-01"
  - url: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    verified: "2027-01-01"
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/prompt-caching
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

<!-- ptu:short -->

**When it saves money:** it depends on caching. By our sums from
[Microsoft's prices](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), checked on 1 January 2027, a monthly reservation for GPT-5.5
costs less than paying per token once its units are 99% busy with nothing cached,
or 52% busy with 90% of input cached and very little output.

<!-- /ptu -->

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

<!-- ptu:rates -->

| GPT-5.5 deployment | Minimum PTUs | Per PTU per hour | Monthly reservation per PTU | Yearly reservation per PTU | Source, date checked |
| --- | --- | --- | --- | --- | --- |
| Global | 15 | $1 | $260 | $2,652 | [Price page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), checked 1 January 2027 |
| Data Zone | 15 | $1.10 | $286 | $2,916 | [Price page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), checked 1 January 2027 |
| Regional | 15 or 50, see below | $2 | $286 | $2,916 | [Price page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), checked 1 January 2027 |

<!-- /ptu -->

**The rate doesn't depend on the model.** The same page gives these three sets of
rates to every model in its provisioned table, up to GPT-6.2. What changes is how
much work a PTU does. Regional isn't listed for GPT-6 or later.

**Microsoft's pages disagree on the Regional minimum.** The price page above says 15 PTUs, but
Microsoft's [sizing guide](https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing) says 50 for
GPT-5.5, in steps of 50. Plan for the larger number, and ask Microsoft before you
budget for less.

## When a PTU is cheaper than paying per token

<!-- ptu:break-even -->

Standard charges for cached input. On a PTU, cached input is free for models before
GPT-6. So the more of your input is cached, the more Standard work the same units
replace. Chatbots and agents often resend the same long prompt, so this matters most
for them.

Microsoft's [sizing guide](https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing) gives GPT-5.5 1,200 input tokens a minute per PTU,
and counts an output token as 6 input tokens.
The same page says cached input uses no PTU capacity before GPT-6. So by the same
page's figures, the smallest Global deployment, 15 PTUs, carries at most
1.08 million uncached input tokens an hour.

On the [pricing page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), checked on
1 January 2027, GPT-5.5 on Standard Global costs $5 per million input tokens,
$0.50 cached and $30 per million output. At the rates on the same page, a full
hour's input on 15 PTUs would cost $5.40 on Standard with nothing cached, and
$10.26 with 90% cached.

Over a 730-hour month, the same page's prices make 15 Global PTUs cost:

| How you buy | A month | An hour | Prices from |
| --- | --- | --- | --- |
| By the hour | $10,950 | $15 | [Price page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), checked 1 January 2027 |
| Monthly reservation | $3,900 | $5.34 | [Price page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), checked 1 January 2027 |
| Yearly reservation | $3,315 | $4.54 | [Price page](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), checked 1 January 2027 |

This is how busy those units must be, averaged over the whole month, before they cost
less than Standard:

| Input that is cached | By the hour | Reserved monthly | Reserved yearly | Prices |
| --- | --- | --- | --- | --- |
| 0% | Never | 99% | 84% | [Microsoft](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) |
| 50% | Never | 90% | 76% | [Microsoft](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) |
| 80% | Never | 71% | 60% | [Microsoft](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) |
| 90% | Never | 52% | 44% | [Microsoft](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) |
| 95% | 96% | 34% | 29% | [Microsoft](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) |

**This table assumes input-heavy traffic: it counts no output tokens.** Output
costs about as much either way, so it dilutes the gain from caching. With output counted, the break-even for a monthly and a yearly reservation is:

| Input per output token | 0% cached | 50% cached | 80% cached | 90% cached | 95% cached | Prices from |
| --- | --- | --- | --- | --- | --- | --- |
| No output | 99% / 84% | 90% / 76% | 71% / 60% | 52% / 44% | 34% / 29% | [Microsoft](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) |
| 100 to 1 | 99% / 84% | 91% / 77% | 76% / 64% | 63% / 54% | 53% / 45% | [Microsoft](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) |
| 20 to 1 | 99% / 84% | 93% / 79% | 85% / 72% | 81% / 69% | 78% / 66% | [Microsoft](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) |
| 4 to 1 | 99% / 84% | 97% / 82% | 94% / 80% | 94% / 80% | 93% / 79% | [Microsoft](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) |

<!-- /ptu -->

What these tables assume:

- **The same caching on both sides.** Microsoft's [caching guide](https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/prompt-caching) says only prompts of
  at least 1,024 tokens can be cached. The same page says caches are usually cleared
  after 5 to 10 idle minutes. Measure your own cached share first.
- **Steady work.** "Busy" is the average over nights and weekends too, and
  office hours are only about a quarter of a month.
- **List prices, for Global deployments.** A discount on either side moves the result.

<!-- ptu:later -->

- **GPT-6 and later work differently.** Cached input uses PTU capacity there, at a
  weight Microsoft sets from its price. So caching doesn't move the break-even. For
  GPT-6 Sol, the same page's prices give 99% busy for a monthly reservation
  with nothing cached, and 99% with 90% cached. Writing to the cache is weighted the same way.

<!-- /ptu -->

So a PTU cuts the bill when traffic is steady, mostly input and heavily cached.
Otherwise the saving is small or nothing, and what you get is a latency target and held
capacity.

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
