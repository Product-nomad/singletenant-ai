---
title: "What AI hosting certifications actually name"
description: "Of 44 certifications and audit reports we track, 3 name the AI hosting product itself. What the other 41 name, and how to check the one you rely on."
pub_date: 2026-12-24
updated: 2026-12-30
last_verified: "2026-12-28"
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

Of the 44 certifications and audit reports [in our data](/data/), 3 name the
product, 9 name the service it is part of, 24 cover the company and 8 are
unclear.

**Unnamed doesn't mean uncovered.** A company-wide audit can include the product
you are buying. It means the public page doesn't say so, and you have to ask.

| What the public page names | Count | Example |
|---|---|---|
| The product | 3 | [Hugging Face security page](https://huggingface.co/docs/inference-endpoints/security): "The Hugging Face Hub, and Inference Endpoints, is SOC2 Type 2 certified" |
| The service it is part of | 9 | [AWS services in scope for SOC](https://aws.amazon.com/compliance/services-in-scope/SOC/) lists Amazon Bedrock, not Provisioned Throughput |
| The company or platform | 24 | [Baseten's trust centre](https://trust.baseten.co) offers a "Baseten Labs, Inc. SOC 2 Type 2 Report" |
| Unclear | 8 | [Microsoft's SOC 2 page](https://learn.microsoft.com/en-us/azure/compliance/offerings/offering-soc-2) sends you to the report for the list of services |

We left out 28 contracts (HIPAA business associate agreements and GDPR data
processing agreements) [in the same data](/data/vendors.json). They are promises
between two parties, not audits.

## The ones that name the product

- [Baseten](/vendors/baseten/) says on its [security
  page](https://www.baseten.co/security-practices/) that the management
  system "supporting Model APIs and Dedicated Inference is certified to ISO/IEC
  27001:2022".
- [CoreWeave](/vendors/coreweave/) lists a "SOC 2 Type II Report (CKS
  and Inference)" and another for bare metal in [its trust
  centre](https://trust.coreweave.com/documentation), on request.
- [Hugging Face Inference Endpoints](/vendors/huggingface-inference-endpoints/)
  is named on [its own security page](https://huggingface.co/docs/inference-endpoints/security),
  quoted above.

All three are the vendor's own statement. None of the pages publishes the report
or certificate, so ask for it.

## Service lists: close, but check the option

The large clouds publish lists of audited services. AWS says that "unless
specifically excluded, generally available features of each of the services are
considered in scope" on its [SOC scope list](https://aws.amazon.com/compliance/services-in-scope/SOC/),
which names Amazon Bedrock and excludes Bedrock Marketplace.

Google's [services in scope](https://cloud.google.com/security/compliance/services-in-scope)
list "Generative AI on Gemini Enterprise Agent Platform (formerly Generative AI
on Vertex AI)". Neither list says whether a provisioned or dedicated option
inside the service is covered.

## Where the public page leaves it unclear

- **[Azure OpenAI Provisioned Throughput](/vendors/azure-openai-ptu/).** For the
  services covered, Microsoft's [ISO 27001 page](https://learn.microsoft.com/en-us/azure/compliance/offerings/offering-iso-27001)
  says to see the certificate, or a separate scope document.
- **[Amazon Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/).**
  The [FedRAMP scope list](https://aws.amazon.com/compliance/services-in-scope/FedRAMP/)
  marks Bedrock with a footnote about "Amazon Bedrock serverless models". It
  doesn't mention provisioned capacity.
- **CoreWeave.** Its [trust
  centre](https://trust.coreweave.com/documentation) lists an "ISO/IEC 27001 and
  27701 Certificate" on request, without saying which services it covers.
- **[Databricks Model Serving](/vendors/databricks-model-serving/).** Its
  [FedRAMP page](https://www.databricks.com/trust/compliance/fedramp) says to
  "refer to the FedRAMP ATO Package for feature availability and scope".
- **[Nscale Dedicated Inference](/vendors/nscale/).** Its
  [security page](https://www.nscale.com/security) says the SOC 2 Type 2 report
  covers "Nscale's Serverless Inference System". That is a different product from
  the dedicated one.

Nscale's wording is the most useful of these to a buyer: it says exactly what the
report covers, so you know what to ask.

## By certification

| Certification or report | Total | Product | Service | Company | Unclear | Data |
|---|---|---|---|---|---|---|
| ISO 27001 | 17 | 1 | 3 | 10 | 3 | [All vendors](/vendors/) |
| SOC 2 Type II | 15 | 2 | 2 | 9 | 2 | [All vendors](/vendors/) |
| SOC 3 | 5 | 0 | 2 | 3 | 0 | [All vendors](/vendors/) |
| BSI C5 | 4 | 0 | 1 | 2 | 1 | [All vendors](/vendors/) |
| FedRAMP | 3 | 0 | 1 | 0 | 2 | [All vendors](/vendors/) |
| All | 44 | 3 | 9 | 24 | 8 | [Dataset](/data/) |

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
