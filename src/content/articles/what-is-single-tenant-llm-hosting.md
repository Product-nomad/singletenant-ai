---
title: "What is Single-Tenant LLM Hosting?"
description: "A definitional guide to single-tenant LLM hosting: what it is, why it matters now, and which deployment models actually qualify."
pub_date: 2026-04-29
updated: 2026-12-24
category: "guide"
target_keyword: "single tenant LLM hosting"
tags:
  - fundamentals
  - compliance
  - architecture
featured: true
draft: false
---

The default for most cloud AI is multi-tenant. Your prompts go through OpenAI's
or Anthropic's shared infrastructure alongside everyone else's traffic, and the
provider's job is to keep the workloads isolated logically while sharing the
underlying hardware. The US standards body NIST calls this [resource
pooling](https://csrc.nist.gov/glossary/term/resource_pooling): computing
resources "pooled to serve multiple consumers using a multi-tenant model". It
suits most use cases.

Single-tenant hosting flips this. One customer gets a dedicated, isolated
deployment with its own model instance, its own GPUs, and sometimes its own
network boundary, so no other tenant's traffic touches that environment. The
nearest standard term is NIST's [private
cloud](https://csrc.nist.gov/glossary/term/private_cloud), infrastructure
"provisioned for exclusive use by a single organization". Cloud providers sell
the same idea below the model layer: AWS describes [Dedicated
Instances](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/dedicated-instance.html)
as running "on hardware that's dedicated to a single AWS account".

## Why this category exists

The first reason is control. Some buyers in finance, healthcare, defence, law
and government have contracts, internal policies or risk assessments that rule
out sending sensitive prompts to shared infrastructure. Those buyers need
deployment isolation before they need model quality. What the rules themselves
ask for differs by regulator, and our [guides](/guides/) take them one at a time.

The second is cost at steady volume. A dedicated deployment is usually billed
for the time it runs, not for the tokens it handles, so the busier it is, the
less each token costs. Where it beats a shared API depends on the model and the
workload: [provisioned throughput vs pay per
token](/guides/provisioned-throughput-vs-pay-per-token/) shows how to work it out.

## What actually counts as single-tenant?

Vendors use the term loosely, so it's worth being precise. This site sorts
deployments into five models:

**Shared API**: pay-per-token on a multi-tenant endpoint. OpenAI, Anthropic,
Google, and the standard tier of every open-model host. Lowest cost, lowest
isolation. Not single-tenant.

**Dedicated endpoint**: reserved capacity on the vendor's infrastructure with
predictable performance, but the underlying physical hardware is still shared.
Better isolation than shared, not full single-tenant.

**Single-tenant**: dedicated GPUs, dedicated network, dedicated container, but
still inside the vendor's data centre. Full workload isolation.

**VPC deployment**: the vendor's software runs inside your own cloud account and
network, so the data can stay within your network boundary. Check what the
vendor's control plane can still reach.

**Self-hosted / on-prem**: you operate the infrastructure entirely. Maximum
control and compliance, maximum operational burden.

A vendor offering only shared API and dedicated endpoints is not a single-tenant
provider, even if their marketing says otherwise. When you're evaluating, ask
to see the deployment architecture diagram and verify which network boundaries
the data crosses.

## Who is it for?

Three kinds of buyer have a clear reason to look at it:

The **regulated enterprise**: a bank, hospital system, insurer, or law firm
that needs to deploy LLMs against sensitive data without it leaving their
compliance perimeter. VPC and self-hosted deployments fit this best.

The **government or defence buyer**: needs to know which country the data sits in
and whose law reaches it, and may need an air-gapped or on-prem deployment. See
[residency vs sovereignty](/blog/residency-vs-sovereignty/).

The **product with steady, heavy traffic**: keeps dedicated capacity busy enough
that paying for time costs less than paying per token.

If none of these is you, you probably don't need single-tenant yet: you would pay
for capacity you don't use and take on more to operate.

## What to evaluate when shopping

When comparing vendors offering single-tenant deployments, the dimensions
that actually matter:

1. **Network architecture**: where exactly does your data go? Get a
   deployment diagram before you read pricing.
2. **Compliance certifications**: which ones are *current* and audited
   (not "in progress"), and which apply to your use case.
3. **Data residency**: can you pin compute and storage to specific regions?
4. **Hardware availability**: which GPUs can you actually reserve, in what
   regions, and with what lead time?
5. **Operational tooling**: observability, autoscaling, model rollback,
   request tracing. Production-grade or hobbyist?
6. **Pricing predictability**: flat dedicated rate vs token vs hybrid.
   What would a full year cost?
7. **Contractual flexibility**: minimum commitment, cancellation, SLA terms.

The [vendor matrix](/vendors/) records what each vendor documents on these
points, with a source for every fact.
