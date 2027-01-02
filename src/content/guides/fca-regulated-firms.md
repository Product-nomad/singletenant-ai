---
title: "Dedicated LLM hosting for FCA-regulated firms"
description: "How outsourcing, operational resilience and third-party risk rules shape the choice of a single-tenant LLM host for FCA- and PRA-regulated firms."
audience: "Risk, compliance, procurement and platform teams at FCA- and PRA-regulated firms"
status: published
order: 2
pub_date: "2026-12-14"
last_verified: "2026-12-14"
jurisdiction:
  - GB
vendors:
  - baseten
  - nvidia-nim
dated_facts:
  - date: "2024-12-31"
    as_of: "2026-12-20"
    source: https://www.bankofengland.co.uk/prudential-regulation/publication/2021/march/outsourcing-and-third-party-risk-management-ss
    quote: "Published on 15 November 2024. Effective from 31 December 2024."
  - date: "2027-03-18"
    as_of: "2026-12-20"
    source: https://www.bankofengland.co.uk/prudential-regulation/publication/2021/march/outsourcing-and-third-party-risk-management-ss
    quote: "Published on 18 March 2026. Effective from 18 March 2027."
  - date: "2027-03-18"
    as_of: "2026-12-20"
    source: https://www.fca.org.uk/publications/policy-statements/ps26-2-operational-incident-third-party-reporting
    quote: "The new rules will come into force on 18 March 2027."
  - date: "2025-03-31"
    as_of: "2026-12-20"
    source: https://www.fca.org.uk/publications/policy-statements/ps21-3-building-operational-resilience
    quote: "by no later than 31 March 2025, firms must have performed mapping and testing so that they are able to remain within impact tolerances for each important business service"
  - date: "2026-07-13"
    as_of: "2026-12-20"
    source: https://www.fca.org.uk/firms/critical-third-parties-strengthening-uk-financial-services
    quote: "From 13 July 2026, regulators oversee systemic services provided by CTPs to address risks that could affect the wider financial system."
sources:
  - url: https://www.handbook.fca.org.uk/handbook/SYSC/8/1.html
    verified: "2026-12-14"
  - url: https://www.handbook.fca.org.uk/handbook/SUP/15/3.html
    verified: "2026-12-14"
  - url: https://www.handbook.fca.org.uk/handbook/SYSC/15A/2.html
    verified: "2026-12-14"
  - url: https://www.fca.org.uk/publications/finalised-guidance/fg16-5-guidance-firms-outsourcing-cloud-and-other-third-party-it
    verified: "2026-12-14"
  - url: https://www.fca.org.uk/firms/operational-resilience
    verified: "2026-12-14"
  - url: https://www.fca.org.uk/publications/policy-statements/ps21-3-building-operational-resilience
    verified: "2026-12-14"
  - url: https://www.fca.org.uk/publications/policy-statements/ps26-2-operational-incident-third-party-reporting
    verified: "2026-12-14"
  - url: https://www.fca.org.uk/firms/outsourcing-and-operational-resilience/reporting-material-third-party-arrangements
    verified: "2026-12-14"
  - url: https://www.fca.org.uk/firms/critical-third-parties-strengthening-uk-financial-services
    verified: "2026-12-14"
  - url: https://www.bankofengland.co.uk/prudential-regulation/publication/2021/march/outsourcing-and-third-party-risk-management-ss
    verified: "2026-12-14"
  - url: https://www.bankofengland.co.uk/-/media/boe/files/prudential-regulation/supervisory-statement/2024/ss221-november-2024-update.pdf
    verified: "2026-12-14"
  - url: https://www.bankofengland.co.uk/prudential-regulation/publication/2023/may/model-risk-management-principles-for-banks-ss
    verified: "2026-12-14"
  - url: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/controllers-and-processors/controllers-and-processors/what-are-controllers-and-processors/
    verified: "2026-12-14"
---

A firm that runs a large language model on a third party's infrastructure,
as part of a regulated service, should check the arrangement against the
outsourcing and resilience rules below. Our reading is that choosing
a dedicated host rather than a shared API changes some of the risk, but none of
the rules. This
guide sets out what the FCA Handbook, the PRA and the ICO say, read on
14 December 2026, and maps each requirement to what the
[vendor matrix](/vendors/) records and what it cannot.

**This is not legal or regulatory advice.** Your compliance function decides
how the rules apply to your firm, including whether an arrangement is
material.

## Who this guide is for

Firms regulated by the FCA, and dual-regulated firms also supervised by the
PRA: banks, building societies, PRA-designated investment firms and insurers.
Rules differ by firm type; the Handbook says which apply to whom.

## Outsourcing and third-party risk

**The core rule.** [SYSC 8.1.1R](https://www.handbook.fca.org.uk/handbook/SYSC/8/1.html)
says a common platform firm must not outsource important operational
functions in a way that materially impairs "the quality of its internal
control" or the FCA's ability to monitor its compliance. Other firms take the
rule into account as guidance. SYSC 8.1.6-AR, on the same page,
adds that outsourcing "must not result in the delegation by senior management
of their responsibility".

**What the contract has to give you.** For critical or important functions,
SYSC 8.1.8R, on the same page, requires
a common platform firm to ensure it can terminate "with immediate effect" where clients' interests
need it, without detriment to continuity, and that the firm, its auditors and
the FCA have "effective access to data related to the outsourced activities"
and to the provider's premises where needed.
SYSC 8.1.9R, on that page too, requires
a written agreement that keeps the firm's instruction, termination,
information and inspection rights, and allows sub-outsourcing "only ... with
the firm's consent in writing". Ask an inference provider whether the cloud or
data centre its GPUs sit in counts as sub-outsourcing.

The FCA's [cloud outsourcing guidance, FG16/5](https://www.fca.org.uk/publications/finalised-guidance/fg16-5-guidance-firms-outsourcing-cloud-and-other-third-party-it),
first published in July 2016 and last updated on 18 March 2026, is its
guidance for firms outsourcing to the cloud and other third-party IT services.

**PRA firms.** [SS2/21](https://www.bankofengland.co.uk/prudential-regulation/publication/2021/march/outsourcing-and-third-party-risk-management-ss)
sets the PRA's expectations on outsourcing and third-party risk. The version in
force is the November 2024 update, effective from 31 December 2024, and a March
2026 update takes effect on 18 March 2027 (as of 20 December 2026). The
[November 2024 text](https://www.bankofengland.co.uk/-/media/boe/files/prudential-regulation/supervisory-statement/2024/ss221-november-2024-update.pdf)
expects "a documented exit plan for material outsourcing arrangements where
such an exit is considered possible", covering "a stressed or unplanned
exit", and says firms remain responsible for "adopting a risk based approach
to the location of data" in the cloud.

## Telling the FCA

Today, [SUP 15.3.8G](https://www.handbook.fca.org.uk/handbook/SUP/15/3.html)
lists "entering into, or significantly changing, a material outsourcing
arrangement" among the matters a firm should notify the FCA of.

That changes on 18 March 2027 (as of 20 December 2026). Under
[PS26/2](https://www.fca.org.uk/publications/policy-statements/ps26-2-operational-incident-third-party-reporting),
the FCA, PRA and Bank of England created a single regime for operational
incident and third-party reporting. The FCA's
[guidance page](https://www.fca.org.uk/firms/outsourcing-and-operational-resilience/reporting-material-third-party-arrangements)
says in-scope firms must then tell the FCA when they enter into or
significantly change a material third-party arrangement, and submit an
annual register of those arrangements. The same page says the new rules cover
"material non-outsourcing arrangements" as well as material outsourcing.

## Operational resilience

[SYSC 15A.2.1R](https://www.handbook.fca.org.uk/handbook/SYSC/15A/2.html)
says "a firm must identify its important business services". Under
[PS21/3](https://www.fca.org.uk/publications/policy-statements/ps21-3-building-operational-resilience),
firms had to be able to stay within impact tolerances for each of them by
31 March 2025 (as of 20 December 2026). Our reading is that if an LLM sits in the path of an
important business service, its host is part of that service's mapping and
testing. The FCA's
[operational resilience page](https://www.fca.org.uk/firms/operational-resilience)
links the rules, the critical third parties regime and the new reporting
requirements in one place.

Under the site's [inclusion rule](/methodology/), inference capacity on a
single-tenant host is reserved for one customer, so other customers' traffic does not compete for it, and some
vendors let you run the same deployment on your own infrastructure. In the matrix, [Baseten](/vendors/baseten/) and
[NVIDIA NIM](/vendors/nvidia-nim/) record a self-hosted option. Ask either
vendor what moving to it would involve, as part of the exit plan SS2/21
expects.

## The critical third parties regime

The FCA's [critical third parties page](https://www.fca.org.uk/firms/critical-third-parties-strengthening-uk-financial-services)
says regulators have overseen systemic services from designated providers
since 13 July 2026 (as of 20 December 2026). The regime is meant to "complement, not replace, firms'
own responsibilities for managing third-party risks".

## Data protection

Where prompts or outputs contain personal data, roles matter. Under the ICO's
[definitions](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/controllers-and-processors/controllers-and-processors/what-are-controllers-and-processors/),
the controller "determines the purposes and means of the processing" and a
processor "processes personal data on behalf of the controller". Confirm in
the contract which role the host takes, including for any logs it keeps. In the
[matrix](/vendors/), ten vendors record a GDPR data processing agreement at
Contractual level and seven a contractual data residency commitment. Where
data leaves the UK, see [the UK buyer's position](/blog/uk-buyer-position/)
and [residency vs sovereignty](/blog/residency-vs-sovereignty/).

## Model risk

The PRA's [SS1/23](https://www.bankofengland.co.uk/prudential-regulation/publication/2023/may/model-risk-management-principles-for-banks-ss)
sets five model risk principles for banks, building societies and
PRA-designated investment firms with internal model approval for regulatory
capital, and covers AI "to the extent that it applies to the use of models
more generally". It was updated on 23 April 2026. Ask the host whether it pins
the model version you deploy, and how much notice it gives before any change.

## Requirement map

Each row links the clause that sets the requirement, what the matrix records
for it, and what you will still need to ask the vendor.

| Requirement | Source clause | What the matrix records | Ask the vendor |
|---|---|---|---|
| Outsourcing must not impair internal control or FCA oversight | [SYSC 8.1.1R](https://www.handbook.fca.org.uk/handbook/SYSC/8/1.html) | Not recorded | How you will monitor the service and its changes |
| Access to data and premises for the firm, its auditors and the FCA | [SYSC 8.1.8R](https://www.handbook.fca.org.uk/handbook/SYSC/8/1.html) | SOC 2 Type II and ISO 27001, each marked Contractual, report on request, or stated by the vendor | An audit and access clause that names the FCA, and the PRA for dual-regulated firms |
| Termination with immediate effect, without loss of continuity | [SYSC 8.1.8R](https://www.handbook.fca.org.uk/handbook/SYSC/8/1.html) | Deployment models, including self-hosted options | Notice periods, data return and model portability |
| Written agreement; sub-outsourcing only with written consent | [SYSC 8.1.9R](https://www.handbook.fca.org.uk/handbook/SYSC/8/1.html) | Not recorded | Subprocessor list, including the GPU or data centre provider |
| Notify a material outsourcing arrangement | [SUP 15.3.8G](https://www.handbook.fca.org.uk/handbook/SUP/15/3.html) | Not recorded | Information you will need for the notification |
| From 18 March 2027 (as of 20 December 2026), notify material third-party arrangements and file an annual register | [PS26/2](https://www.fca.org.uk/publications/policy-statements/ps26-2-operational-incident-third-party-reporting) | Not recorded | Register details: entity, services, locations |
| Identify important business services and stay within impact tolerances | [SYSC 15A.2.1R](https://www.handbook.fca.org.uk/handbook/SYSC/15A/2.html) | Not recorded | Service levels, capacity guarantees and incident reporting |
| Documented exit plan covering a stressed exit (PRA firms) | [SS2/21](https://www.bankofengland.co.uk/-/media/boe/files/prudential-regulation/supervisory-statement/2024/ss221-november-2024-update.pdf) | Deployment models | Exit assistance and a tested migration path |
| Risk-based approach to data location (PRA firms) | [SS2/21](https://www.bankofengland.co.uk/-/media/boe/files/prudential-regulation/supervisory-statement/2024/ss221-november-2024-update.pdf) | Regions; data residency; parent jurisdiction | Where logs, backups and support access sit |
| Controller and processor roles settled | [ICO](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/controllers-and-processors/controllers-and-processors/what-are-controllers-and-processors/) | GDPR data processing agreement, Contractual or Stated | Whether prompts and outputs are retained or used for training |
| Model risk management for in-scope banks | [SS1/23](https://www.bankofengland.co.uk/prudential-regulation/publication/2023/may/model-risk-management-principles-for-banks-ss) | Not recorded | Version pinning and advance notice of model changes |

## Using the matrix

On the [vendor matrix](/vendors/), tick the certificates you need and
select "Contractual evidence only" to drop claims that rest on the vendor's own
pages, and reports it offers on request that we haven't seen. Then use the "Parent jurisdiction" and "Data residency evidence"
filters, and check the regions on each profile. The
matrix records no contract terms on audit rights, exit or subprocessors:
ask the vendor, and treat a field marked "Not verified" as one more question
(see the [methodology](/methodology/)). The full
data is in the [open dataset](/data/).
