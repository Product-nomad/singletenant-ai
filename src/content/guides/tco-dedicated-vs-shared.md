---
title: "What dedicated LLM hosting costs compared with shared"
description: "When does dedicated LLM capacity cost less than paying per token? Break-even volumes from two vendors' published prices, plus the costs the price list leaves out."
audience: "Engineering leads and finance or procurement partners sizing an LLM workload"
status: published
order: 4
pub_date: "2026-12-24"
last_verified: "2026-12-24"
vendors:
  - azure-openai-ptu
  - baseten
  - fireworks-ai
  - modal
sources:
  - url: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    verified: "2026-12-24"
  - url: https://www.baseten.co/pricing
    verified: "2026-12-24"
  - url: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing
    verified: "2026-12-24"
  - url: https://docs.fireworks.ai/guides/ondemand-deployments
    verified: "2026-12-24"
  - url: https://docs.tokenfactory.nebius.com/ai-models-inference/dedicated-endpoints/billing-policy
    verified: "2026-12-24"
  - url: https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html
    verified: "2026-12-24"
  - url: https://www.coreweave.com/pricing
    verified: "2026-12-24"
  - url: https://fireworks.ai/pricing
    verified: "2026-12-24"
  - url: https://modal.com/docs/guide/region-selection
    verified: "2026-12-24"
  - url: https://www.runpod.io/pricing
    verified: "2026-12-24"
  - url: https://modal.com/pricing
    verified: "2026-12-24"
  - url: https://www.together.ai/pricing
    verified: "2026-12-24"
  - url: https://docs.nvidia.com/ai-enterprise/planning-resource/licensing-guide/latest/pricing.html
    verified: "2026-12-24"
---

Shared endpoints charge for each token. Dedicated capacity charges for time,
whether or not you use it. So dedicated is cheaper only above a certain volume,
and that volume depends far more on the model than on the vendor.

On prices published on 24 December 2026, one proprietary model
([Azure OpenAI](/vendors/azure-openai-ptu/), reserved monthly) broke even at
about 390 million tokens a month, and one open model ([Baseten](/vendors/baseten/))
at about 26 billion. The [working](#break-even-on-published-prices) is below. If you need dedicated
hosting for isolation or compliance, treat the difference as the price of that,
not as a saving.

## Three ways of charging

| Unit | You pay for | Example, 24 December 2026 |
|---|---|---|
| Tokens | What you send and receive | [Azure OpenAI](https://azure.microsoft.com/en-us/pricing/details/azure-openai/): GPT-5.5 Global, $5 per million input tokens and $30 per million output |
| GPU time | Every minute the GPU is up | [Baseten](https://www.baseten.co/pricing): an H100 at $0.10833 a minute, about $6.50 an hour |
| Reserved throughput | Capacity units, by the hour or for a term | [Azure OpenAI](https://azure.microsoft.com/en-us/pricing/details/azure-openai/): GPT-5.5 Global, $1 per unit per hour, 15 units minimum |

You can't compare these directly. Turn each into a monthly cost at your own
volume, then compare.

## Break-even on published prices

Break-even is the monthly cost of the dedicated option divided by the shared
price per token. **This example is hypothetical**: four input tokens for every
output token, no cached input, a month of 730 hours, and prices from the
[Azure OpenAI](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) and
[Baseten](https://www.baseten.co/pricing) lists. Both prices in each row come from
the same vendor, for the same model.

| Dedicated option | Cost a month | Shared price per million tokens, 4 to 1 mix | Break-even a month |
|---|---|---|---|
| [GPT-5.5 Global](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), 15 units by the hour | $10,950 | $10.00 | 1.1 billion tokens |
| [GPT-5.5 Global](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), 15 units reserved monthly at $260 each | $3,900 | $10.00 | 390 million tokens |
| [GPT-5.5 Global](https://azure.microsoft.com/en-us/pricing/details/azure-openai/), 15 units reserved yearly at $2,652 each | $3,315 | $10.00 | 332 million tokens |
| [GPT OSS 120B on Baseten](https://www.baseten.co/pricing), one H100 all month | $4,745 | $0.18 | 26 billion tokens |

**Then check the capacity can carry it.** Break-even says what the volume costs,
not whether the hardware can serve it. At the prices on the same list,
26 billion tokens a month is about 10,000 tokens every second, day and night. Ask
the vendor what one GPU sustains for your model and prompt length. For Azure,
Microsoft's [billing guide](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing)
links a way to size the units your workload needs, and 15 may not be enough.

What the example shows: when the shared price is high, reserved capacity can pay
for itself at moderate volume. When an open model is cheap per token, a dedicated
GPU rarely wins on price alone.

## Idle time decides most of it

The figures above assume capacity in use all month. Office hours are only about a
quarter of that. What you save depends on whether you can switch the capacity off.

| Vendor | What happens when idle |
|---|---|
| [Fireworks AI](/vendors/fireworks-ai/) ([docs](https://docs.fireworks.ai/guides/ondemand-deployments)) | Deployments scale to zero after an hour unused by default; the next request gets a 503 error while they start |
| [Nebius](https://docs.tokenfactory.nebius.com/ai-models-inference/dedicated-endpoints/billing-policy) | Billed while at least one replica is running; no charge at zero |
| [Azure OpenAI](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing) | Billed by the hour for the units deployed; a reservation continues at its original size if you scale down |
| [Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html) | With a one-month or six-month commitment, you can't delete the capacity until the term ends |

On [Baseten's H100 rate](https://www.baseten.co/pricing), 176 hours (22 days of
eight hours) is about $1,144 a month instead of $4,745. Bursty work with long quiet periods suits a
shared endpoint, unless isolation is a requirement.

## Commitments

Longer terms cost less and are harder to leave.
[CoreWeave](https://www.coreweave.com/pricing) offers "up to 60% discounts" over
on-demand prices for committed use. [Fireworks AI](https://fireworks.ai/pricing)
reserves GPUs "typically for one year". On Azure, a reservation is a discount
only: Microsoft's [billing guide](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/provisioned-throughput-billing)
tells you to create the deployment first, then buy the reservation, because
capacity isn't guaranteed. Commit to your quiet-month volume, and pay the higher
rate for the rest.

## Keeping data in a region can cost more

| Vendor | Extra cost of a fixed location, 24 December 2026 |
|---|---|
| [Azure OpenAI](https://azure.microsoft.com/en-us/pricing/details/azure-openai/) | GPT-5.5 by the hour: $1 per unit Global, $1.10 in a data zone, $2 in one region |
| [Fireworks AI](https://fireworks.ai/pricing) | Region-restricted deployments cost 1.5 times the standard rate |
| [Modal](/vendors/modal/) ([docs](https://modal.com/docs/guide/region-selection)) | 1.15 times the base rate for a broad region such as the US, 1.75 times for a narrow one |

If you need data kept in one country, use these rates in your comparison.

## H100 prices side by side

Published on-demand prices for a single GPU of the same type. They cover different things:
some include the serving software and support, and some are a bare machine.

| Vendor | Per hour, 24 December 2026 |
|---|---|
| [RunPod](https://www.runpod.io/pricing) | $2.89 (PCIe) or $4.39 (SXM), Secure Cloud |
| [Modal](https://modal.com/pricing) | About $4.29, from $0.001192 a second; processor and memory are extra |
| [Together AI](https://www.together.ai/pricing) | $5.49 |
| [Baseten](https://www.baseten.co/pricing) | About $6.50, from $0.10833 a minute |
| [Fireworks AI](https://fireworks.ai/pricing) | $8.00 |
| [CoreWeave](https://www.coreweave.com/pricing) | $8.07 as a single GPU for inference; $64.56 for a server with eight |

## What the price list leaves out

- **Spare capacity.** You size for the busiest hour and a failed machine, not the average.
- **People.** Someone has to choose, deploy, watch and upgrade the model. On rented GPUs, that is you.
- **Software.** Running it yourself can add licences: [NVIDIA's list](https://docs.nvidia.com/ai-enterprise/planning-resource/licensing-guide/latest/pricing.html) puts AI Enterprise at $4,500 per GPU a year, or $1 per GPU an hour through a cloud marketplace plus the machine.
- **Network and storage.** [CoreWeave](https://www.coreweave.com/pricing) says it charges no egress fees. Ask every other vendor.
- **Assurance.** A dedicated host can shorten the shared-tenancy part of a risk review. It adds a supplier to review.
- **Leaving.** Ask what it takes to move the model, the data and the endpoint elsewhere.

## Work it out for your own workload

1. Count a normal month's input and output tokens, and the busiest hour.
2. Price that volume on a shared endpoint, with cached input if you reuse prompts.
3. Get the vendor's sustained throughput for your model, and work out how many units or GPUs the busiest hour needs.
4. Multiply by the hours you can't switch off, and add the regional rate if you need one.
5. Add the costs above. If dedicated still costs more, that gap is what isolation costs you.

For what isolation buys, see [what single-tenant means](/blog/what-is-single-tenant-llm-hosting/).
For the technical trade-offs, see
[provisioned throughput vs pay-per-token](/guides/provisioned-throughput-vs-pay-per-token/).
Prices change often: the [vendor table](/vendors/) links each current page.
