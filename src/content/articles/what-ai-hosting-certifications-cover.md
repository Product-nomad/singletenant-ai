---
title: "What AI hosting certifications actually name"
description: "Of 50 certifications and audit reports we track, 11 name the AI hosting product itself. What the other 39 name, and how to check the one you rely on."
pub_date: 2026-12-24
updated: 2026-12-30
last_verified: "2026-12-30"
category: analysis
target_keyword: "soc 2 llm hosting"
keywords:
  - soc 2 scope llm hosting
  - iso 27001 llm hosting
  - ai vendor certification scope
tags:
  - compliance
  - certifications
---

A certification badge tells you that an auditor looked at something. It doesn't
always tell you what. We read the public page behind every certification and
audit report in our data and noted the narrowest thing it names.

Of the 50 certifications and audit reports [in our data](/data/), 11 name the
product, 17 name the service it is part of, 19 cover the company and 3 are
unclear.

**Unnamed doesn't mean uncovered.** A company-wide audit can include the product
you are buying. It means the public page doesn't say so, and you have to ask.

| What the public page names | Count | Example |
|---|---|---|
| The product | 11 | [Hugging Face security page](https://huggingface.co/docs/inference-endpoints/security): "The Hugging Face Hub, and Inference Endpoints, is SOC2 Type 2 certified" |
| The service it is part of | 17 | [AWS services in scope for SOC](https://aws.amazon.com/compliance/services-in-scope/SOC/) lists Amazon Bedrock, not Provisioned Throughput |
| The company or platform | 19 | [Baseten's trust centre](https://trust.baseten.co) offers a "Baseten Labs, Inc. SOC 2 Type 2 Report" |
| Unclear | 3 | [Nscale's security page](https://www.nscale.com/security) sends you to the certificate for the list of activities and sites |

We left out 30 contracts (HIPAA business associate agreements and GDPR data
processing agreements) [in the same data](/data/vendors.json). They are promises
between two parties, not audits.

## The ones that name the product

- [Baseten](/vendors/baseten/) says on its [security
  page](https://www.baseten.co/security-practices/) that the management
  system "supporting Model APIs and Dedicated Inference is certified to ISO/IEC
  27001:2022". The [FedRAMP
  marketplace](https://www.fedramp.gov/marketplace/products/FR2632558748/) also
  lists Dedicated Inference, at Class A, the lowest class.
- [CoreWeave](/vendors/coreweave/) lists a "SOC 2 Type II Report (CKS
  and Inference)" and another for bare metal in [its trust
  centre](https://trust.coreweave.com/documentation), on request.
- [Databricks Model Serving](/vendors/databricks-model-serving/) is marked as
  covered in the docs for [FedRAMP](https://docs.databricks.com/aws/en/security/privacy/fedramp)
  and [C5](https://docs.databricks.com/aws/en/security/privacy/c5). Both need a
  setting called the compliance security profile.
- [Hugging Face Inference Endpoints](/vendors/huggingface-inference-endpoints/)
  is named on [its own security page](https://huggingface.co/docs/inference-endpoints/security),
  quoted above.
- [Nebius](/vendors/nebius/) names Token Factory as in scope for
  [ISO 27001](https://nebius.com/trust-center/iso-27001) and
  [SOC 2](https://nebius.com/trust-center/soc-2). Its SOC 3 report is a free
  download.
- [OVHcloud](/vendors/ovhcloud/) lists SOC 2 Type II on its [AI Deploy
  page](https://www.ovhcloud.com/en/public-cloud/ai-deploy/), for EU regions.
- [RunPod](/vendors/runpod/) publishes a SOC 3 report in [its trust
  centre](https://trust.runpod.io) that names the services it covers, and says no
  others are in scope.

Most of these are the vendor's own statement. Only Nebius and RunPod publish a
report that names the product, so ask the others for theirs.

## Service lists: close, but check the option

The large clouds publish lists of audited services. AWS says that "unless
specifically excluded, generally available features of each of the services are
considered in scope" on its [SOC scope list](https://aws.amazon.com/compliance/services-in-scope/SOC/),
which names Amazon Bedrock and excludes Bedrock Marketplace.

Google's [services in scope](https://cloud.google.com/security/compliance/services-in-scope)
list "Generative AI on Gemini Enterprise Agent Platform (formerly Generative AI
on Vertex AI)", though Google has since [renamed it the Gemini
platform](https://docs.cloud.google.com/gemini/platform/name-changes). Microsoft publishes a
[list of audited services](https://servicetrust.microsoft.com/DocumentPage/7adf2d9e-d7b5-4e71-bad8-713e6a183cf3)
that ticks Foundry Models, which include OpenAI's. None of the three lists says whether a provisioned or dedicated option
inside the service is covered.

## Where the public page leaves it unclear

- **[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/).**
  The [FedRAMP scope list](https://aws.amazon.com/compliance/services-in-scope/FedRAMP/)
  marks Bedrock with a footnote about "Amazon Bedrock serverless models". It
  doesn't mention provisioned capacity.
- **CoreWeave.** Its [trust
  centre](https://trust.coreweave.com/documentation) lists an "ISO/IEC 27001 and
  27701 Certificate" on request, without saying which services it covers.
- **[Nscale Dedicated Inference](/vendors/nscale/).** Its
  [security page](https://www.nscale.com/security) says the ISO 27001 certificate
  covers the "activities and locations listed in the certificate", which it sends
  on request.

That page also says Nscale's SOC 2 Type 2 report covers its "Serverless Inference
System". That is a different product from the dedicated one, so we don't count it.
Wording like that helps a buyer: it says exactly what the report covers.

## By certification

| Certification or report | Total | Product | Service | Company | Unclear | Data |
|---|---|---|---|---|---|---|
| ISO 27001 | 16 | 2 | 5 | 7 | 2 | [All vendors](/vendors/) |
| SOC 2 Type II | 15 | 4 | 3 | 8 | 0 | [All vendors](/vendors/) |
| SOC 3 | 8 | 2 | 4 | 2 | 0 | [All vendors](/vendors/) |
| BSI C5 | 6 | 1 | 3 | 2 | 0 | [All vendors](/vendors/) |
| FedRAMP | 5 | 2 | 2 | 0 | 1 | [All vendors](/vendors/) |
| All | 50 | 11 | 17 | 19 | 3 | [Dataset](/data/) |

## What to ask for

Germany's Federal Office for Information Security, which publishes the C5 criteria,
says the customer "should order the C5 report from the respective cloud service
provider and analyse it", and that "this procedure should be repeated yearly", on
its [C5 page](https://www.bsi.bund.de/EN/Themen/Unternehmen-und-Organisationen/Informationen-und-Empfehlungen/Empfehlungen-nach-Angriffszielen/Cloud-Computing/Kriterienkatalog-C5/kriterienkatalog-c5_node.html).
That is good advice for any of these. Ask the vendor:

1. Is the exact product and deployment type we are buying inside the scope? Which page of the report says so?
2. Which regions and data centres does it cover?
3. What period does the report cover, and what exceptions did the auditor record?
4. Which controls are left to us, or to a cloud provider underneath you?

The [buyer shortlist](/shortlist/) adds the scope question for every
certification you choose, vendor by vendor.

## How we counted

Each vendor profile shows the scope next to the certification, with the page we
read and the date. The [methodology](/methodology/#cert-scope) defines the four
levels. These figures are recomputed from the published data every time the site
is built, and the site won't publish if this page and the data disagree.

*Correction, 30 December 2026: the figures on this page were wrong. We read each source in full and found lists and reports we had missed. Logged on the [corrections page](/corrections/).*
