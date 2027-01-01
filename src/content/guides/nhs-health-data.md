---
title: "Hosting LLMs on NHS and health data"
description: "What NHS bodies and suppliers in England need before running an LLM on patient data: DPIA, DSPT, DTAC, clinical safety, and where the data may be hosted."
audience: "NHS trusts, integrated care boards, and suppliers processing health and care data in England"
status: published
order: 3
pub_date: "2026-12-24"
last_verified: "2026-12-24"
jurisdiction:
  - GB
dated_facts:
  - date: "2026-04-06"
    as_of: "2026-12-24"
    source: https://digital.nhs.uk/services/digital-technology-assessment-criteria-dtac
    quote: "The previous version of the DTAC form should not be used from 6 April 2026 onwards."
  - date: "2026-12-31"
    as_of: "2027-01-01"
    source: https://www.dsptoolkit.nhs.uk/
    quote: "an Interim DSPT Assessment publication must be published by 31 December 2026"
  - date: "2027-06-30"
    as_of: "2026-12-24"
    source: https://www.dsptoolkit.nhs.uk/Help/Independent-Assessment-Guides
    quote: "These guides are valid for IT Suppliers until the DSP Toolkit deadline 30 June 2027"
  - date: "2023-02-07"
    as_of: "2026-12-24"
    source: https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services/guidance
    quote: "Last edited: 7 February 2023"
  - date: "2025-05-28"
    as_of: "2026-12-24"
    source: https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services
    quote: "Last edited: 28 May 2025"
  - date: "2026-01-06"
    as_of: "2026-12-24"
    source: https://digital.nhs.uk/services/cloud-centre-of-excellence/strategy/nhs-cloud-policies-and-guidance/cloud-storage-and-data-guidance
    quote: "Last edited: 6 January 2026"
sources:
  - url: https://www.digihealthcare.scot/our-work/information-governance/
    verified: "2026-12-24"
  - url: https://www.legislation.gov.uk/eur/2016/679/article/9
    verified: "2026-12-24"
  - url: https://digital.nhs.uk/data-and-information/information-governance/guidance/artificial-intelligence/guidance-for-ig-professionals
    verified: "2026-12-24"
  - url: https://www.gov.uk/government/publications/the-caldicott-principles
    verified: "2026-12-24"
  - url: https://www.dsptoolkit.nhs.uk/
    verified: "2026-12-24"
  - url: https://www.dsptoolkit.nhs.uk/Help/Independent-Assessment-Guides
    verified: "2026-12-24"
  - url: https://digital.nhs.uk/services/digital-technology-assessment-criteria-dtac
    verified: "2026-12-24"
  - url: https://digital.nhs.uk/services/digital-technology-assessment-criteria-dtac/how-dtac-works
    verified: "2026-12-24"
  - url: https://digital.nhs.uk/data-and-information/information-standards/governance/latest-activity/standards-and-collections/dcb0129-clinical-risk-management-its-application-in-the-manufacture-of-health-it-systems/
    verified: "2026-12-24"
  - url: https://digital.nhs.uk/data-and-information/information-standards/governance/latest-activity/standards-and-collections/dcb0160-clinical-risk-management-its-application-in-the-deployment-and-use-of-health-it-systems/
    verified: "2026-12-24"
  - url: https://www.england.nhs.uk/long-read/national-review-of-clinical-risk-management-standardsdcb0129-and-dcb0160-supporting-information/
    verified: "2026-12-24"
  - url: https://www.england.nhs.uk/long-read/guidance-on-the-use-of-ai-enabled-ambient-scribing-products-in-health-and-care-settings/
    verified: "2026-12-24"
  - url: https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services/guidance
    verified: "2026-12-24"
  - url: https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services
    verified: "2026-12-24"
  - url: https://digital.nhs.uk/services/cloud-centre-of-excellence/strategy/nhs-cloud-policies-and-guidance/cloud-storage-and-data-guidance
    verified: "2026-12-24"
  - url: https://www.hhs.gov/hipaa/for-professionals/covered-entities/index.html
    verified: "2026-12-24"
---

There is no single NHS approval for a large language model host. In England you
need a lawful basis, a data protection impact assessment, the NHS security
toolkit, clinical safety work where the software affects care, and a decision
about where the data sits. A dedicated host helps with some of the security
questions. It replaces none of these.

**This is not legal or clinical safety advice.** Your information governance
lead, Caldicott Guardian and clinical safety officer decide how the rules apply
to you. Everything below was read on 24 December 2026, unless a later date is given.

## Who this guide is for

NHS trusts, integrated care boards and their suppliers in England. The NHS pages
quoted here are NHS England's. Scotland sets its own direction: the Scottish
[information governance team](https://www.digihealthcare.scot/our-work/information-governance/)
says it provides "national direction" for health and social care there. If you
work in Scotland, Wales or Northern Ireland, start with your own national body.

## Data protection comes first

**Health data is special category data.** [Article 9 of the UK GDPR](https://www.legislation.gov.uk/eur/2016/679/article/9)
prohibits processing "data concerning health" unless a condition applies. One
condition covers "the provision of health or social care or treatment", and it
applies only where the data is handled under a duty of secrecy.

**A DPIA is required before you start.** NHS England's
[AI guidance for information governance professionals](https://digital.nhs.uk/data-and-information/information-governance/guidance/artificial-intelligence/guidance-for-ig-professionals)
says a data protection impact assessment "must legally be completed prior to
implementing AI based technologies". For AI that informs a professional's
decision about someone's care, the same guidance says Article 9(2)(h) "will
generally apply", and that consent "may be implied" under the common law duty of
confidentiality.

**Stay the controller.** The same guidance says health and care organisations
"should ensure that they are the controller or joint controller" when they sign
with technology providers. Ask the host to confirm in the contract that it acts
only as your processor, including for logs.

**Send less.** The [Caldicott Principles](https://www.gov.uk/government/publications/the-caldicott-principles)
ask for "the minimum necessary confidential information", with access on "a
strict need-to-know basis". For an LLM, look at what goes into each prompt, and
who can read prompts and outputs afterwards.

## Assurance you will be asked for

**DSPT.** The [Data Security and Protection Toolkit](https://www.dsptoolkit.nhs.uk/)
says "all organisations that have access to NHS patient data and systems must
use the toolkit". Our reading is that a host able to read your prompts falls
within that wording, so ask for its organisation code and latest status. Bodies
on the version aligned to the Cyber Assessment Framework had to publish an
interim assessment by 31 December 2026 (as of 1 January 2027). That date has
passed, so if your host is one of them, ask for the interim result too. The
[assessment guides](https://www.dsptoolkit.nhs.uk/Help/Independent-Assessment-Guides)
for IT suppliers give a toolkit deadline of 30 June 2027 (as of 24 December 2026).

**DTAC.** The [Digital Technology Assessment Criteria](https://digital.nhs.uk/services/digital-technology-assessment-criteria-dtac)
cover clinical safety, data protection, technical security, interoperability,
and usability. The page says the old form should not be used from 6 April 2026
(as of 24 December 2026). [How DTAC works](https://digital.nhs.uk/services/digital-technology-assessment-criteria-dtac/how-dtac-works)
says it isn't meant for "software that is sold for a general purpose that happens
to be used in healthcare settings". So the health product built on the model
needs the form. A bare hosting service may not.

## Clinical safety

Two standards apply to health IT. [DCB0129](https://digital.nhs.uk/data-and-information/information-standards/governance/latest-activity/standards-and-collections/dcb0129-clinical-risk-management-its-application-in-the-manufacture-of-health-it-systems/)
is for the organisation that develops and maintains the system.
[DCB0160](https://digital.nhs.uk/data-and-information/information-standards/governance/latest-activity/standards-and-collections/dcb0160-clinical-risk-management-its-application-in-the-deployment-and-use-of-health-it-systems/)
is for the organisation that deploys and uses it.

NHS England is [reviewing both](https://www.england.nhs.uk/long-read/national-review-of-clinical-risk-management-standardsdcb0129-and-dcb0160-supporting-information/).
That page says bodies with a health and care function "must continue to have
regard to the standards", and that future versions are likely to use newer legal
powers under which they "must comply".

For one common use, the NHS has already written the list. Its guidance on
[AI-enabled ambient scribing](https://www.england.nhs.uk/long-read/guidance-on-the-use-of-ai-enabled-ambient-scribing-products-in-health-and-care-settings/),
which covers products built on LLMs, tells adopters to complete the DCB0160
documents and a DPIA, check the supplier has completed DCB0129, and check whether
the product is a medical device. It also warns that such products "may introduce
new functions unintentionally". Ask the host to pin the model version and to give
notice before changing it.

## Where the data may be hosted

NHS England has more than one live page on this, and they don't say the same
thing. All three below were read on 24 December 2026.

| Page | What it says | Last edited |
|---|---|---|
| [Off-shoring and public cloud guidance](https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services/guidance) | "Data may be hosted within the UK, or the European Economic Area (EEA) or a country deemed adequate by the UK" | 7 February 2023 (as of 24 December 2026) |
| [Off-shoring overview](https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services) | For services NHS England itself considers: "Data must only be hosted within the UK", with exceptions approved by its senior information risk owner and executive team. For providers generally: territories the UK deems adequate | 28 May 2025 (as of 24 December 2026) |
| [Cloud storage and data guidance](https://digital.nhs.uk/services/cloud-centre-of-excellence/strategy/nhs-cloud-policies-and-guidance/cloud-storage-and-data-guidance) | "It is the direction that all NHS data stored at rest remains within the UK". Processing in Europe is acceptable, but UK services should be the default, and sending data abroad for processing needs a DPIA | 6 January 2026 (as of 24 December 2026) |

Our reading is that UK storage and UK processing satisfies all three, and
anything else needs your senior information risk owner's written decision.

Location isn't the only question. The [off-shoring guidance](https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services/guidance)
also says that if you use "a provider based outside the EEA, you should assess
the impact of this data being subject to the legal jurisdiction of that
country". A UK region run by a US company meets the location rule and still
raises this one: see [residency vs sovereignty](/blog/residency-vs-sovereignty/).

## Why a HIPAA agreement isn't enough

Many hosts advertise HIPAA. It is US law, and the US health department says an
organisation that isn't a "covered entity" or "business associate"
[doesn't have to comply with it](https://www.hhs.gov/hipaa/for-professionals/covered-entities/index.html).
A HIPAA agreement shows that a vendor is used to health customers. It isn't a UK
requirement, and it doesn't replace the DSPT, a DPIA or a UK GDPR processing
agreement.

## Requirement map

| Requirement | Source | What our data records | Ask the host |
|---|---|---|---|
| Condition for using health data, and a duty of secrecy | [UK GDPR Article 9](https://www.legislation.gov.uk/eur/2016/679/article/9) | Not recorded | Who can read prompts and outputs, and under what duty |
| DPIA before the AI is used | [NHS England AI guidance](https://digital.nhs.uk/data-and-information/information-governance/guidance/artificial-intelligence/guidance-for-ig-professionals) | Not recorded | Data flows, retention, subprocessors and support access |
| Contract with the processor | [NHS England AI guidance](https://digital.nhs.uk/data-and-information/information-governance/guidance/artificial-intelligence/guidance-for-ig-professionals) | GDPR data processing agreement | A bar on using your data for training |
| Security toolkit | [DSPT](https://www.dsptoolkit.nhs.uk/) | ISO 27001 and SOC 2, with their scope | Organisation code and latest toolkit status |
| Assessment of the health product | [DTAC](https://digital.nhs.uk/services/digital-technology-assessment-criteria-dtac/how-dtac-works) | Not recorded | Evidence your supplier can reuse in its form |
| Clinical safety when building | [DCB0129](https://digital.nhs.uk/data-and-information/information-standards/governance/latest-activity/standards-and-collections/dcb0129-clinical-risk-management-its-application-in-the-manufacture-of-health-it-systems/) | Not recorded | Version pinning and notice of model changes |
| Clinical safety when deploying | [DCB0160](https://digital.nhs.uk/data-and-information/information-standards/governance/latest-activity/standards-and-collections/dcb0160-clinical-risk-management-its-application-in-the-deployment-and-use-of-health-it-systems/) | Not recorded | Incident notice, uptime and what happens when capacity runs out |
| Data at rest in the UK | [Cloud storage guidance](https://digital.nhs.uk/services/cloud-centre-of-excellence/strategy/nhs-cloud-policies-and-guidance/cloud-storage-and-data-guidance) | UK region; data residency evidence | A contract term covering prompts, outputs, logs and backups |
| Risk from foreign law | [Off-shoring guidance](https://digital.nhs.uk/data-and-information/looking-after-information/data-security-and-information-governance/nhs-and-social-care-data-off-shoring-and-the-use-of-public-cloud-services/guidance) | Parent company's country | Which group company signs, and how it handles foreign orders |

## Start a shortlist

Open the [buyer shortlist](/shortlist/) and type "UK data, dedicated hardware,
ISO 27001, GDPR DPA". It lists what each vendor has evidence for, what we
couldn't confirm, and the questions to send. We don't record toolkit status or
clinical safety documents, so ask every vendor for those.
