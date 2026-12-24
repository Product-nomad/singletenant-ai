---
title: "Buying single-tenant LLM hosting in the UK public sector"
description: "What a UK public sector buyer has to settle before shortlisting a dedicated LLM host: data classification, procurement route, assurance, and jurisdiction."
audience: "Central government, arm's-length bodies and local authorities (NHS bodies are covered by a separate guide in preparation)"
status: published
order: 1
pub_date: "2026-12-14"
last_verified: "2026-12-14"
jurisdiction:
  - GB
vendors:
  - aws-bedrock-provisioned
  - civo
  - coreweave
  - databricks-model-serving
  - modal
sources:
  - url: https://www.gov.uk/government/publications/government-security-classifications/guidance-11-working-at-official-html
    verified: "2026-12-14"
  - url: https://www.gov.uk/government/publications/government-security-classifications
    verified: "2026-12-14"
  - url: https://www.gov.uk/guidance/government-cloud-first-policy
    verified: "2026-12-14"
  - url: https://www.ncsc.gov.uk/collection/cloud/the-cloud-security-principles
    verified: "2026-12-14"
  - url: https://www.ncsc.gov.uk/collection/cloud/the-cloud-security-principles/principle-2-asset-protection-and-resilience
    verified: "2026-12-14"
  - url: https://www.ncsc.gov.uk/collection/cloud/the-cloud-security-principles/principle-3-separation-between-customers
    verified: "2026-12-14"
  - url: https://www.gca.gov.uk/agreements/RM1557.15
    verified: "2026-12-14"
  - url: https://www.legislation.gov.uk/ukpga/2023/54/section/41
    verified: "2026-12-14"
  - url: https://www.legislation.gov.uk/ukpga/2023/54/section/45
    verified: "2026-12-14"
  - url: https://www.legislation.gov.uk/ukpga/2023/54/section/47
    verified: "2026-12-14"
  - url: https://www.gov.uk/government/publications/procurement-policy-note-0914-cyber-essentials-scheme-certification
    verified: "2026-12-14"
  - url: https://www.gov.uk/government/collections/algorithmic-transparency-recording-standard-hub
    verified: "2026-12-14"
  - url: https://www.gov.uk/government/publications/ai-playbook-for-the-uk-government/artificial-intelligence-playbook-for-the-uk-government-html
    verified: "2026-12-14"
  - url: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/a-brief-guide-to-international-transfers/
    verified: "2026-12-19"
---

A UK public body that wants a large language model it does not share with
other customers has four things to settle before it compares vendors: how its
data is classified, which route it will buy through, what assurance it will
accept, and which jurisdictions it can live with. This guide sets out what the
government and NCSC sources say on each, read on 14 December 2026, and maps
each requirement to what the [vendor matrix](/vendors/) records and what it
cannot. It is not legal or commercial advice; your commercial and security
teams own the decision.

## Who this guide is for

Central government departments, arm's-length bodies and local authorities.
NHS bodies have extra rules on health data and are covered by a separate
guide, still in preparation.

## Questions to settle before shortlisting

**Classification.** The
[Working at OFFICIAL guidance](https://www.gov.uk/government/publications/government-security-classifications/guidance-11-working-at-official-html)
describes the OFFICIAL tier as "a huge volume of information at many different
levels of sensitivity", whose compromise could cause harm "albeit not
significant or long-term harm". Start by agreeing where in that range the
prompts, documents and outputs will sit. The same guidance says a
contractor may release OFFICIAL-SENSITIVE information to parts of its
organisation based overseas only in line with any approvals process the
contracting authority mandates. That clause matters for hosted
inference: if a vendor's support staff sit outside the UK, the approval has to
cover them. The [classification policy page](https://www.gov.uk/government/publications/government-security-classifications)
was last updated on 5 August 2024.

**Whether you need single tenancy at all.** The
[Cloud First policy](https://www.gov.uk/guidance/government-cloud-first-policy)
says public bodies "should default to Public Cloud first". It is mandatory for
central government and strongly recommended for the wider public sector, and a
body that does not deploy in public cloud should be able to evidence the
decision, business case and value for money. A dedicated endpoint inside a
public cloud keeps you within that default; running a model on your own
hardware is the case you would have to justify. Reserved capacity costs more
than per-token pricing at low volumes (see
[provisioned throughput vs pay per token](/guides/provisioned-throughput-vs-pay-per-token/)),
so the requirement should drive tenancy, not habit.

**Where data goes, and who can reach it.** NCSC's
[Principle 2.1](https://www.ncsc.gov.uk/collection/cloud/the-cloud-security-principles/principle-2-asset-protection-and-resilience)
asks for "a complete list of countries where your data is stored and
processed, and where the service is managed and supported from", and extends
this to derivatives such as "verbose logs and machine learning models". For an
LLM, that includes prompt logs, cached outputs and any fine-tuned weights.

## Procurement routes

**G-Cloud 15.** Crown Commercial Service became the Government Commercial
Agency on 1 April 2026, and [G-Cloud 15](https://www.gca.gov.uk/agreements/RM1557.15)
is now listed there. It started on 6 August 2026, shows an end date of
5 February 2028, and is "an open framework, let under the Procurement Act
2023" that runs for four years, reopening after 18 and 36 months. Lot 1a
covers infrastructure and platform services "for processing and storing
data, running software"; Lot 1b is the same for workloads "above OFFICIAL";
Lot 2b covers software as a service and Lot 3 cloud support. Check which lot
a vendor's dedicated inference product is listed under before assuming it is
on the framework at all.

**What the Procurement Act 2023 says about call-offs.** Under
[section 45](https://www.legislation.gov.uk/ukpga/2023/54/section/45), a
contract awarded under a framework normally follows "a competitive selection
process". The exceptions are a framework with a single supplier, or one that
sets out the core contract terms and "an objective mechanism for supplier
selection". [Section 47](https://www.legislation.gov.uk/ukpga/2023/54/section/47)
caps a framework's term at four years (eight for defence and security or
utilities frameworks). Outside frameworks,
[section 41](https://www.legislation.gov.uk/ukpga/2023/54/section/41)
allows a direct award only where a justification in Schedule 5 applies. All
three sections came into force on 24 February 2025.

**Evidence to keep.** Whatever the route, record why the chosen tenancy model
meets the requirement, which is what the Cloud First policy asks of any
non-default choice, and keep the vendor's answers to the questions in the
table below.

## Assurance

The NCSC's [14 Cloud Security Principles](https://www.ncsc.gov.uk/collection/cloud/the-cloud-security-principles)
are the standard checklist, and they apply to platforms and to software as a
service alike. Two of them bear directly on single tenancy.

[Principle 3, separation between customers](https://www.ncsc.gov.uk/collection/cloud/the-cloud-security-principles/principle-3-separation-between-customers),
asks for hardware-backed separation where customers run their own code, and
says separation enforced only by the kernel or by some containerisation is
"functional separation". It also warns that even "dedicated or bare-metal
hosting options" still rely on the provider's shared management plane, so a
dedicated GPU does not remove the need to assess the provider's operational
security.

On certificates, [Procurement Policy Note 09/14](https://www.gov.uk/government/publications/procurement-policy-note-0914-cyber-essentials-scheme-certification)
made Cyber Essentials mandatory for central government contracts advertised
after 1 October 2014 that involve personal information and certain ICT
products and services. The matrix does not record Cyber Essentials, so ask for
the certificate. It does record ISO 27001 and SOC 2 Type II, each marked
Contractual or Stated (see [methodology](/methodology/)).

For AI specifically, the government's
[AI Playbook](https://www.gov.uk/government/publications/ai-playbook-for-the-uk-government/artificial-intelligence-playbook-for-the-uk-government-html),
published on 10 February 2025, sets ten principles. Three apply to the hosting
decision: using AI securely (principle 3), using the right tool for the job
(principle 6) and working with commercial colleagues from the start
(principle 8). Separately, the
[Algorithmic Transparency Recording Standard](https://www.gov.uk/government/collections/algorithmic-transparency-recording-standard-hub)
is mandatory for all government departments and for arm's-length bodies that
deliver public or frontline services or deal directly with the public. A
record describes the tool, so know your hosting arrangement before you write
it.

## Sovereignty and jurisdiction

A UK region keeps data in the UK; it does not change which country's law the
provider answers to. The difference is set out in
[residency vs sovereignty](/blog/residency-vs-sovereignty/) and, for UK
buyers, in [the UK buyer's position](/blog/uk-buyer-position/). Where personal
data leaves the UK, including by remote support access, the
[ICO's transfer guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/a-brief-guide-to-international-transfers/)
says every restricted transfer must be covered by UK adequacy regulations,
appropriate safeguards or an exception.

In the [matrix](/vendors/) on 14 December 2026, five vendors record a UK
region: [Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/),
[Civo](/vendors/civo/), [CoreWeave](/vendors/coreweave/),
[Databricks Model Serving](/vendors/databricks-model-serving/) and
[Modal](/vendors/modal/). Only [Civo](/vendors/civo/) has a UK parent
jurisdiction and is recorded as sovereign for the United Kingdom; the other
four have a US parent. The list is short because most providers of
dedicated inference in the matrix have a US or EU parent (see
[jurisdictions](/jurisdictions/)), and a UK data centre does not change that.

## Requirement map

Each row links the clause that sets the requirement, what the matrix records
for it, and what you will still need to ask the vendor.

| Requirement | Source clause | What the matrix records | Ask the vendor |
|---|---|---|---|
| Know where data is stored, processed and supported from | [NCSC Principle 2.1](https://www.ncsc.gov.uk/collection/cloud/the-cloud-security-principles/principle-2-asset-protection-and-resilience) | Regions; data residency, marked Contractual or Stated | Countries for support access, logs and fine-tuned weights |
| Know which legal jurisdictions apply | [NCSC Principle 2.1](https://www.ncsc.gov.uk/collection/cloud/the-cloud-security-principles/principle-2-asset-protection-and-resilience) | Parent jurisdiction; sovereign for | Which laws can compel access, and the vendor's process |
| Separation from other customers | [NCSC Principle 3](https://www.ncsc.gov.uk/collection/cloud/the-cloud-security-principles/principle-3-separation-between-customers) | Deployment models (dedicated endpoint, bare metal, self-hosted) | Hardware-backed or kernel-level separation; shared management plane |
| Overseas access to OFFICIAL-SENSITIVE data approved | [Working at OFFICIAL](https://www.gov.uk/government/publications/government-security-classifications/guidance-11-working-at-official-html) | Not recorded | Where support and operations staff are based |
| Public cloud by default, with evidence for exceptions | [Cloud First policy](https://www.gov.uk/guidance/government-cloud-first-policy) | Category and deployment models | Nothing: record your own decision and business case |
| Cyber Essentials for in-scope central government contracts | [PPN 09/14](https://www.gov.uk/government/publications/procurement-policy-note-0914-cyber-essentials-scheme-certification) | Not recorded | Current certificate and its scope |
| Competitive call-off unless the framework allows direct award | [Procurement Act 2023, s45](https://www.legislation.gov.uk/ukpga/2023/54/section/45) | Not recorded | Which framework and lot the product is listed under |
| Framework term of four years at most | [Procurement Act 2023, s47](https://www.legislation.gov.uk/ukpga/2023/54/section/47) | Not recorded | Contract end date and exit terms |
| Lawful basis for transfers outside the UK | [ICO: international transfers](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/a-brief-guide-to-international-transfers/) | Parent jurisdiction; regions | The transfer mechanism the vendor relies on |
| Publish an algorithmic transparency record | [ATRS hub](https://www.gov.uk/government/collections/algorithmic-transparency-recording-standard-hub) | Not recorded | Model, version and hosting details for the record |

## Using the matrix

On the [vendor matrix](/vendors/), set "Parent jurisdiction" to United Kingdom
or "Sovereign for" to United Kingdom, then open each profile to check its
regions and the evidence behind them. A field marked "Not verified" means
the vendor has not published evidence that we could find; treat it as a
question to put to the vendor, not as a no (see
[why this site says Not verified so often](/blog/why-not-verified/)). The full data is
also available as an [open dataset](/data/).
