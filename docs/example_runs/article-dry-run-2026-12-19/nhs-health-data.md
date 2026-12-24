---
title: "Hosting LLMs on NHS and health data"
description: "What NHS organisations and their suppliers must check before running LLM inference on patient data: assurance, clinical safety, residency and contracts."
audience: "NHS trusts, integrated care boards, and suppliers processing health and care data in England"
status: published
order: 3
pub_date: "2026-12-19"
last_verified: "2026-12-19"
jurisdiction:
  - GB
vendors:
  - aws-bedrock-provisioned
  - civo
  - coreweave
  - databricks-model-serving
  - modal
sources:
  - url: https://www.legislation.gov.uk/eur/2016/679/article/9
    verified: "2026-12-19"
  - url: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/special-category-data/what-is-special-category-data/
    verified: "2026-12-19"
  - url: https://www.gov.uk/government/publications/the-caldicott-principles
    verified: "2026-12-19"
  - url: https://www.dsptoolkit.nhs.uk/
    verified: "2026-12-19"
  - url: https://digital.nhs.uk/services/digital-technology-assessment-criteria-dtac
    verified: "2026-12-19"
  - url: https://digital.nhs.uk/services/clinical-safety/clinical-risk-management-standards
    verified: "2026-12-19"
  - url: https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services
    verified: "2026-12-19"
  - url: https://www.hhs.gov/hipaa/for-professionals/covered-entities/sample-business-associate-agreement-provisions/index.html
    verified: "2026-12-19"
---

An NHS organisation that wants a large language model to read patient records
has to answer four questions before it compares hosts: is the data lawfully
processed, what assurance will the supplier be asked for, where may the data be
hosted, and which clinical safety duties does the new feature trigger. This
guide sets out what the official sources say on each, as read on 19 December
2026, and maps each requirement to what the [vendor matrix](/vendors/) records
and what it cannot. It is not legal advice, and it does not rank vendors.

## Who this guide is for

NHS trusts, integrated care boards and suppliers handling health and care data
in England. The sources used here are NHS England and UK-wide legislation. We
have not read the equivalent guidance of the Welsh, Scottish or Northern Irish
health bodies, so do not assume England's toolkit, hosting guidance or
assessment form applies there; check with your own national body. UK GDPR
itself is UK-wide: the
[ICO's health data guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/special-category-data/what-is-special-category-data/)
names the NHS number, the Community Health Index number in Scotland and the
Health and Care Number in Northern Ireland as identifiers that count as health
data when combined with information about someone's health.

## Health data is special category data

[Article 9 of the UK GDPR](https://www.legislation.gov.uk/eur/2016/679/article/9)
prohibits processing "data concerning health" unless a condition in the
Article applies. Two conditions are the usual route for care: processing
"necessary for ... medical diagnosis, the provision of health or social care or
treatment or the management of health or social care systems and services", and
processing necessary for public interest in public health. Which condition you
rely on is for your data protection officer, not the host.

The ICO's
[definition](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/special-category-data/what-is-special-category-data/)
is wide: health data covers "medical examination data and test results" and
information collected when a person registers for health services. The same
page says that inferring health status, for example by profiling, produces
special category data. For an LLM this matters twice: a prompt that contains
clinical notes is health data, and so may be model output that infers a
condition.

Separately from UK GDPR, the
[Caldicott Principles](https://www.gov.uk/government/publications/the-caldicott-principles)
set eight principles for confidential information in health and social care.
They include using "the minimum necessary confidential information" and giving
access on "a strict need-to-know basis". Both bear on what you put in a prompt
and who at the host can see it.

## Assurance a buyer will be asked for

**Data Security and Protection Toolkit.** The
[DSPT site](https://www.dsptoolkit.nhs.uk/) says that "all organisations that
have access to NHS patient data and systems must use the toolkit" to give
assurance that data is handled securely. Its news banner, read on 19 December
2026, reminds organisations completing the CAF-aligned toolkit of a publication
deadline of 31 December 2026. A supplier that hosts or processes patient data
should expect to be asked for its DSPT status. The matrix does not record it.

**Digital Technology Assessment Criteria.** NHS England says
[DTAC](https://digital.nhs.uk/services/digital-technology-assessment-criteria-dtac)
covers "the core standards, policies and best practice required for use in the
NHS and adult social care", including clinical safety and data protection. The
page says the previous form should not be used from 6 April 2026 onwards. DTAC
is applied to a digital health product, so our reading is that it falls on the
supplier of an LLM-based clinical or administrative product, rather than on the
infrastructure host beneath it; confirm that with your commissioner.

**Clinical safety standards.** NHS England's
[clinical risk management page](https://digital.nhs.uk/services/clinical-safety/clinical-risk-management-standards)
says compliance with [DCB0129 and DCB0160](https://digital.nhs.uk/services/clinical-safety/clinical-risk-management-standards)
is "mandatory under the Health and Social care Act 2012". The same page says
[DCB0129](https://digital.nhs.uk/services/clinical-safety/clinical-risk-management-standards)
sets requirements for manufacturers of health IT systems and
[DCB0160](https://digital.nhs.uk/services/clinical-safety/clinical-risk-management-standards)
requires a health organisation to manage the clinical risks of deploying or
modifying a health IT system. The DTAC page notes that
[reviews of both standards are still ongoing](https://digital.nhs.uk/services/digital-technology-assessment-criteria-dtac).
Whether a particular LLM feature counts as a health IT system is a judgement
for your clinical safety officer. Neither page answers it, and neither does the
matrix.

## Where data may be hosted

NHS England's page on
[off-shoring and public cloud](https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services)
says health and care organisations should use cloud computing for hosting NHS
data and that data "must only be hosted within territories deemed to be GDPR
adequate by the UK Government". It also records that the national executive
mandated repatriation of cloud services and data to UK regions in 2017, and that
hosting outside the UK needs approval from the senior information risk owner
and that executive. Use of the EEA, or of the US under an International Data
Transfer Agreement, "can only be relied upon if the risks of the transfer are
sufficiently low", supported by a UK GDPR Article 46 risk assessment.

The page, as we read it, states both a UK-only position and a wider
adequacy-based one, and does not make plain which applies to which class of
data. Read the page itself and ask your information governance lead which
applies to your use case. Contracts should also say where support staff may
access data from, since remote support access is a location in practice.

Residency and sovereignty are different things: a UK region keeps data in the UK
but does not change which country's law the provider answers to (see
[residency vs sovereignty](/blog/residency-vs-sovereignty/) and the
[UK public sector guide](/guides/uk-public-sector/)).

In the [matrix](/vendors/) on 19 December 2026, five vendors record a UK region:
[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/),
[Civo](/vendors/civo/), [CoreWeave](/vendors/coreweave/),
[Databricks Model Serving](/vendors/databricks-model-serving/) and
[Modal](/vendors/modal/). Only [Civo](/vendors/civo/) has a UK parent
jurisdiction; the other four have a US parent, as the profiles of
[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/),
[CoreWeave](/vendors/coreweave/),
[Databricks Model Serving](/vendors/databricks-model-serving/) and
[Modal](/vendors/modal/) show. The matrix records the residency guarantee of
[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/) and
[Modal](/vendors/modal/) as contractual, those of
[Civo](/vendors/civo/) and [Databricks Model Serving](/vendors/databricks-model-serving/)
as stated, and that of [CoreWeave](/vendors/coreweave/) as not verified. A region
on a profile is not a promise about support access, logs or fine-tuned weights;
open each profile and read its evidence.

## Why HIPAA appears in the matrix

HIPAA is a United States law. The US Department of Health and Human Services
[describes](https://www.hhs.gov/hipaa/for-professionals/covered-entities/sample-business-associate-agreement-provisions/index.html)
a business associate agreement as the written contract a covered entity must
have with a service provider that handles protected health information. The
matrix records whether a vendor says it signs one, for example
[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/) and
[Databricks Model Serving](/vendors/databricks-model-serving/). That is useful
evidence that a vendor has thought about health-data controls. It is not a UK
requirement, and it is not equivalent to a DSPT submission, a UK GDPR Article 28
contract or any NHS approval.

## Requirement map

Each row links the official page that sets the requirement, what the matrix
records for it, and what you still need to ask.

| Requirement | Source | What the matrix records | Ask the supplier |
|---|---|---|---|
| Lawful condition for processing health data | [UK GDPR Article 9](https://www.legislation.gov.uk/eur/2016/679/article/9) | Not recorded | Nothing: your DPO decides the condition |
| Identify inferred health data in outputs | [ICO special category guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/special-category-data/what-is-special-category-data/) | Not recorded | Whether outputs, logs or embeddings are retained |
| Minimum necessary data, need-to-know access | [Caldicott Principles](https://www.gov.uk/government/publications/the-caldicott-principles) | Not recorded | Who at the host can read prompts |
| DSPT for organisations with access to NHS patient data | [DSPT](https://www.dsptoolkit.nhs.uk/) | Not recorded | Current DSPT status and standard met |
| DTAC form for digital health technology | [NHS England DTAC](https://digital.nhs.uk/services/digital-technology-assessment-criteria-dtac) | Not recorded | Current form, and which product version it covers |
| Clinical risk management for health IT | [DCB0129 and DCB0160](https://digital.nhs.uk/services/clinical-safety/clinical-risk-management-standards) | Not recorded | Clinical safety case and hazard log |
| Host in UK or adequate territories, with approvals | [NHS England off-shoring guidance](https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services) | Regions; residency guarantee; parent jurisdiction | Support access locations and sub-processors |
| US business associate agreement (not a UK requirement) | [HHS business associate contracts](https://www.hhs.gov/hipaa/for-professionals/covered-entities/sample-business-associate-agreement-provisions/index.html) | HIPAA BAA, marked Contractual or Stated | Whether a UK data processing contract is offered too |

## Using the matrix

On the [vendor matrix](/vendors/), read first the UK region, residency
guarantee, parent jurisdiction and ISO 27001 columns, then open the profile for
the evidence behind each. A field marked "Not verified" means the vendor has not
published evidence that we could find; treat it as a question to put to the
vendor, not as a no (see
[why this site says Not verified so often](/blog/why-not-verified/)). The full
data is also available as an [open dataset](/data/).

The matrix cannot tell you a supplier's DSPT status, whether its clinical
safety documentation exists, what its contract says about support access, or
whether your organisation's SIRO would approve a given location. Those answers
come from the supplier and your own information governance team.
