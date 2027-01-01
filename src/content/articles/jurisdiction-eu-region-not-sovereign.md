---
title: "The jurisdiction problem: why an EU region is not EU sovereign"
description: "Data residency and data sovereignty are different claims. A US-parented vendor with an EU region is still reachable under US law, and the matrix keeps the two apart."
pub_date: 2026-07-12
updated: 2027-01-01
category: "analysis"
target_keyword: "eu data sovereignty"
jurisdiction:
  - EU
tags:
  - sovereignty
  - compliance
  - jurisdiction
featured: false
draft: false
---

"Data residency" and "data sovereignty" get used as if they mean the same
thing. They do not, and the gap between them is where a lot of regulated AI
procurement goes wrong. A companion guide defines
[residency, sovereignty and operational sovereignty](/blog/residency-vs-sovereignty/)
term by term; this piece takes the first two and walks the database through them.

Residency is a question about place: where does the data physically sit and
get processed. Sovereignty is a question about power: whose law governs the
company that holds the data, and which courts and agencies can compel it. A
vendor can give you a firm answer on the first and still leave you exposed on
the second.

## The reach of the controlling law

The clearest example is United States law. The CLOUD Act, the Clarifying
Lawful Overseas Use of Data Act of 2018, added
[18 U.S.C. &sect; 2713](https://www.law.cornell.edu/uscode/text/18/2713). It
requires a provider subject to US jurisdiction to preserve and disclose data
"within such provider's possession, custody, or control, regardless of whether
such communication, record, or other information is located within or outside
of the United States." In plain terms, US legal process can reach a
US-controlled company's
data even when that data lives in a Frankfurt or Paris data centre. Choosing an
EU region does not move the company out of reach. It only moves the bytes.

This is not a US-specific complaint. Any vendor whose controlling entity sits
under a government with extraterritorial disclosure powers carries the same
structure. US law is simply the best documented case, and most of the vendors
in this database are US-parented. (This piece is analysis, not legal advice. A
specific procurement should be checked with counsel.)

## How the matrix encodes it

The vendor database keeps three fields apart on purpose, because collapsing
them is the error:

- **parent_jurisdiction** records the country whose law governs the
  contracting or parent company.
- **regions** records where compute and data can be placed.
- **data_residency_guarantee** records whether the vendor makes a contractual
  commitment to keep data in a chosen region, as opposed to merely offering a
  region selector.

A European entry in the regions field tells you nothing about the parent
jurisdiction. The matrix on the vendors page prints the parent country next to
the data residency column for exactly this reason, so a US parent with an EU
region reads as what it is.

## Walking the sixteen

Three of these sixteen are EU-parented.
[Nebius](/vendors/nebius/) contracts through a Dutch entity
(parent jurisdiction NL). [OVHcloud](/vendors/ovhcloud/) is French.
[Scaleway](/vendors/scaleway/) is also French. OVHcloud and Nebius both
commit in their contract terms to the location the customer selects, which our
[evidence levels](/methodology/#evidence-levels) record as Contractual
(Nebius in section 6.1 of its
[Data Processing Agreement](https://docs.nebius.com/legal/dpa), for dedicated
endpoints). Scaleway's
[agreement](https://www-uploads.scaleway.com/DPA_2024_ENG_b0abb5cc26.pdf) lets
you pick the location, but promises only to tell you before personal data is
stored outside the EU, so we record it as Stated. Jurisdiction and residency
stay separate even here.
OVHcloud and Scaleway also claim sovereignty for their EU services on their own
pages, so the data records them as sovereign for the EU; Nebius makes no such
claim on the pages checked, so it is EU-parented without being recorded as EU
sovereign. EU parentage is a necessary condition for EU sovereignty, not a
sufficient one.

One vendor stands apart from all of these. [Civo](/vendors/civo/) is
UK-parented: on the Companies House register its sole person with significant
control is a UK-resident individual, with no foreign parent. The data records
it as sovereign for the United Kingdom, the only vendor here recorded that way.
([Nscale](/vendors/nscale/) also has a UK parent, but names no region.) Civo states that it keeps
data in the UK under UK law, and there is no foreign parent to pull it into
another jurisdiction. Its
[data processing agreement](https://www.civo.com/legal/data-processing-agreement)
also commits to processing personal data in the jurisdiction you select, so our
data records it as Contractual. For a UK buyer that is a genuinely different position
from an EU-parented vendor, which is still foreign jurisdiction to a UK firm,
and different again from a US-parented vendor offering a UK region, where the
region is UK but the controlling law is not. The
[UK buyer's position](/blog/uk-buyer-position/) works through what that means
under the renewed EU-UK adequacy decision and the FCA's outsourcing rules.

The larger group is US-parented vendors that can place data in a European or UK
region. On our current data that is
[AWS Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/),
[Azure OpenAI Provisioned Throughput](/vendors/azure-openai-ptu/),
[Baseten](/vendors/baseten/),
[CoreWeave](/vendors/coreweave/),
[Databricks Model Serving](/vendors/databricks-model-serving/),
[Fireworks AI](/vendors/fireworks-ai/),
[Hugging Face Inference Endpoints](/vendors/huggingface-inference-endpoints/),
[Modal](/vendors/modal/), [RunPod](/vendors/runpod/) and
[Vertex AI Provisioned Throughput](/vendors/vertex-ai-provisioned/)
(Google now calls Vertex AI the Gemini platform). Every one
has a US parent jurisdiction. Some go further on residency: AWS, Azure, Modal
and Vertex AI commit in their contract terms to keeping data in a
customer-chosen region, while Baseten and Databricks state it only on their own
pages. For the others we found a choice of where a workload runs, but no promise
about the data. A contractual commitment is real and useful,
but it is a residency commitment. It constrains where the data sits. It does not change the
fact that the company holding it answers to US law.

That distinction is the whole point. A US-parented vendor with an EU region and
a residency guarantee has answered the residency question well and the
sovereignty question not at all.

The last two are US-parented as well. [NVIDIA NIM](/vendors/nvidia-nim/) is
run-anywhere software: you deploy the containers on infrastructure you choose,
so there is no vendor-published region at all, and residency is whatever your
own hosting is. [Together AI](/vendors/together-ai/) names US regions in its
docs, and its
[help centre](https://support.together.ai/articles/8079447813-eu-data-centers-and-dedicated-model-deployment)
offers EU data centres, through sales, for customers who need inference and
storage to stay in the EU. Its terms make no residency commitment, so our data
records it as Stated. Get it written into your contract.

## What a regulated buyer should ask

The matrix gives you the starting facts. The questions that turn them into a
decision are:

1. Who is the contracting entity, and under which country's law does it
   operate? A reseller in your own jurisdiction does not help if a foreign
   parent controls the data.
2. Is the residency commitment contractual and in writing, or is it a region
   drop-down that can change without notice?
3. Does the provider, its parent, or its affiliates fall under a foreign
   disclosure regime such as the US CLOUD Act?
4. If served with a foreign production order for your data, what is the
   provider's documented response?
5. For genuine sovereignty, are the operating entity, its personnel, and the
   service's control plane all inside the target jurisdiction, not just the
   storage?

None of these is answered by a region selector.

## Read the two columns separately

You can see the shape of this across the market on the
[vendor matrix](/vendors/): filter by parent jurisdiction or by sovereign for,
and read the parent jurisdiction shown against each vendor's residency column.
The [jurisdictions index](/jurisdictions/) groups the same data by
jurisdiction. Residency and sovereignty are
different columns because they are different questions. Treating an EU region as
EU sovereignty is the most common way to get this wrong.

*Correction, 30 December 2026: an earlier version said Scaleway's location commitment was contractual, Civo's was not, RunPod and Fireworks AI stated one, and Together AI named only US regions. We read each source again. Logged on the [corrections page](/corrections/).*
