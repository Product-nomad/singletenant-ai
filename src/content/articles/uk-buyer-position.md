---
title: "The UK buyer's position: adequacy, the CLOUD Act, and what UK-sovereign actually exists"
description: "EU-UK adequacy was renewed to 2031, but adequacy settles transfers, not sovereignty. What a UK regulated buyer should weigh, and the two UK-parented hosts in the matrix."
pub_date: 2026-07-19
updated: 2027-01-01
category: "analysis"
target_keyword: "uk sovereign ai hosting"
keywords:
  - "uk sovereign ai hosting"
  - "uk sovereign llm inference"
  - "uk gdpr llm hosting"
  - "fca cloud outsourcing ai"
  - "does uk adequacy cover ai hosting"
jurisdiction:
  - GB
tags:
  - sovereignty
  - compliance
  - jurisdiction
featured: false
draft: false
dated_facts:
  - date: "2025-12-19"
    as_of: "2027-01-01"
    source: https://ec.europa.eu/commission/presscorner/detail/en/ip_25_3059
    quote: "Today, the Commission renewed the two 2021 adequacy decisions for the free flow of personal data with the United Kingdom."
  - date: "2031-12-27"
    as_of: "2027-01-01"
    source: https://ec.europa.eu/commission/presscorner/detail/en/ip_25_3059
    quote: "The new decisions are subject to a sunset clause of six years, running until 27 December 2031"
  - date: "2025-08-20"
    as_of: "2027-01-01"
    source: https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement
    quote: "These regulations bring into force specified provisions of the Data (Use and Access) Act 2025 on 20 August 2025."
  - date: "2026-02-05"
    as_of: "2027-01-01"
    source: https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement
    quote: "bring into force the majority of the data protection and privacy provisions in Part 5 of DUAA on 5 February 2026."
  - date: "2026-05-15"
    as_of: "2027-01-01"
    source: https://www.fca.org.uk/news/statements/fca-boe-treasury-joint-statement-frontier-ai-models-cyber-resilience
    quote: "Statements First published: 15/05/2026"
  - date: "2026-07-13"
    as_of: "2027-01-01"
    source: https://www.fca.org.uk/firms/critical-third-parties-strengthening-uk-financial-services
    quote: "Amazon Web Services EMEA SARL - Designated on 13 July 2026"
---

A UK firm choosing where to run its models sits under a different set of rules
from an EU one, and the differences are easy to misread. The most common
misreading is that the recent renewal of EU-UK data adequacy settles the
sovereignty question. It does not. It settles a different question, and the gap
between the two is exactly where UK procurement goes wrong.

## What adequacy renewal settles, and what it does not

On 19 December 2025 the European Commission
[renewed](https://ec.europa.eu/commission/presscorner/detail/en/ip_25_3059) its
two adequacy decisions for the United Kingdom, covering the GDPR and the Law
Enforcement Directive, valid until 27 December 2031 (as of 1 January 2027). The
Commission first assessed UK law as amended by the
[Data (Use and Access) Act](https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement).
As of 1 January 2027, the same page says the Act's first regulations took effect on
20 August 2025, and most of its data protection changes on 5 February 2026. For a UK business the practical effect is continuity:
personal data keeps flowing from the EEA to the UK without additional
safeguards.

That is worth having, and it is narrower than it is usually read to be.
Adequacy is a finding about transfers. It says the UK's data protection regime
offers protection essentially equivalent to the EU's, so data may move to the
UK freely. It says nothing about whether data held by a UK firm is reachable by
a foreign government, and nothing about who controls the company processing it.
Adequacy answers where data may go. Sovereignty answers whose law governs the
holder once it arrives. Those are different questions, the same split the
[jurisdiction analysis](/blog/jurisdiction-eu-region-not-sovereign/) draws for
EU regions.

## The UK buyer's actual concerns

For a regulated UK firm, the binding constraints are supervisory, not only data
protection. The FCA, Bank of England and PRA run a joint
[oversight regime for critical third parties](https://www.fca.org.uk/firms/operational-resilience).
That regime, in the FCA's words, "does not change the accountability of firms,
their boards and senior management" for complying with "existing outsourcing and
operational resilience rules, including when they rely on services provided by
third parties". Outsourcing an AI workload does not outsource the obligation.
Concentration is the sharper worry: when much of a sector depends on a handful
of providers, disruption in one part of the sector "can spread to another, and
to the wider economic system".

Three of the vendors in our matrix are now inside that regime. As of 1 January 2027,
the FCA's [list of designated critical third parties](https://www.fca.org.uk/firms/critical-third-parties-strengthening-uk-financial-services)
names Amazon Web Services EMEA SARL, Google Cloud EMEA Limited and Microsoft Ireland
Operations Limited, each designated on 13 July 2026. Regulators oversee the services
that matter to the whole financial system. The duty to manage your own supplier
stays with you.

Frontier AI has now been folded into that frame. On 15 May 2026 (as of 1 January
2027) the FCA, Bank of England and HM Treasury issued a
[joint statement](https://www.fca.org.uk/news/statements/fca-boe-treasury-joint-statement-frontier-ai-models-cyber-resilience)
on frontier AI models and cyber resilience, telling firms to manage frontier AI
cyber risks "from third parties and supply chains" and to keep boards able to
oversee them. The statement says it "is not intended to introduce new expectations":
it reinforces existing ones. So a buyer choosing an AI host is held to the
third-party rules that already apply.

## The jurisdiction lens, UK-side

None of that decides jurisdiction, and this is where a UK buyer's map differs
from an EU buyer's. Since Brexit the EU is a foreign jurisdiction to a UK firm.
An EU-parented vendor, [Nebius](/vendors/nebius/), [OVHcloud](/vendors/ovhcloud/)
or [Scaleway](/vendors/scaleway/) in this database, answers to EU law and EU
courts. That is a different jurisdiction from the UK's, not the same one. It can
be a good answer to a residency question and still be foreign for sovereignty.

A US-parented vendor is foreign in the way the
[sovereignty washing analysis](/blog/sovereignty-washing/) and the jurisdiction
piece describe. [18 U.S.C. &sect; 2713](https://www.law.cornell.edu/uscode/text/18/2713)
reaches a US-controlled company's data regardless of where it sits, so a UK
region from [AWS Bedrock Provisioned Throughput](/vendors/aws-bedrock-provisioned/),
[Azure OpenAI Provisioned Throughput](/vendors/azure-openai-ptu/) or
[Vertex AI Provisioned Throughput](/vendors/vertex-ai-provisioned/) (now on the Gemini
platform) places the bytes in Britain while the controlling law stays American. A UK region is a
residency fact. It is not a UK-jurisdiction fact.

## The honest inventory: what exists at UK-parented level

So what exists at UK-parented level? On our inclusion bar, two vendors, and only
one of them commits to the UK in public.

[Civo](/vendors/civo/) is UK-registered (Companies House 09568551); its sole
person with significant control is a UK-resident individual, with no foreign
parent on the register. It offers bare-metal GPU servers, and its UK Sovereign Cloud page
states that data stays in the UK under UK law. Its
[data processing agreement](https://www.civo.com/legal/data-processing-agreement)
commits to processing personal data in the jurisdiction you select, so we record its
residency as Contractual (see the
[evidence levels](/methodology/#evidence-levels)). It is the only vendor we record as
sovereign for the United Kingdom.

[Nscale](/vendors/nscale/) is the second. Its
[privacy policy](https://www.nscale.com/policies/privacy-policy) names Nscale Limited,
registered in England and Wales. The pages we read don't set out how the group is
owned, and they name no regions: its
[security page](https://www.nscale.com/security) says it agrees the location with
you. It makes no UK sovereignty claim on those pages, so we don't record one. Ask it
for the UK location in the contract, and for the group structure.

That is a narrow finding, and stated narrowly on purpose. Two vendors are not a
market. The bar was the existing [methodology](/methodology/) inclusion
criteria, applied without loosening to fill the list. The marketing listicles that
prompted the search did not count as evidence and were not cited. A UK buyer who
needs UK jurisdiction and a UK location in writing has one verified option here and one
to question, and should read that as the current state of a thin market rather than a
recommendation.

## Buyer questions, UK edition

The questions that turn the matrix into a procurement decision, UK-side:

1. Is the contracting entity UK-registered, and does any foreign parent or
   person with significant control sit above it? Check the register, not the
   brochure.
2. Does adequacy cover what you think it covers? It keeps EEA data flowing to
   you; it does not shield your data from a foreign production order served on
   your provider.
3. If the provider is US-parented, does the CLOUD Act reach your data through
   it, whatever region you pick?
4. Can you meet FCA outsourcing and operational-resilience expectations for this
   provider, including exit and substitutability where it is a concentrated
   dependency?
5. For genuine UK sovereignty, are the operating entity, its people and the
   control plane all under UK law, not only the storage region?

Adequacy renewal is good news for data flows and no news at all for
sovereignty. Read the [matrix](/vendors/) with the two kept apart: filter to UK
sovereign for the one vendor recorded that way, and read the parent jurisdiction
against the region for everyone else.

This piece is analysis, not legal advice. A specific procurement should be
checked against the current rules and with counsel.
