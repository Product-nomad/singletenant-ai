---
title: "Data residency vs data sovereignty vs operational sovereignty"
description: "Data residency is where data sits; data sovereignty is whose law governs it; operational sovereignty is who can reach it. How the LLM hosts we track compare on each."
pub_date: 2026-07-19
updated: 2027-01-01
category: "guide"
target_keyword: "data residency vs data sovereignty"
keywords:
  - "data residency vs data sovereignty"
  - "data sovereignty vs operational sovereignty"
  - "what is data sovereignty ai"
  - "data sovereignty vs data residency"
tags:
  - sovereignty
  - compliance
  - jurisdiction
featured: false
draft: false
---

**Data residency** is where your data physically sits and is processed. **Data
sovereignty** is which country's laws govern that data and the company holding
it. **Operational sovereignty** is who can run, administer and reach the system
that processes it. They are three separate questions, and a vendor can give a
strong answer to one while failing another. Most of the confusion in regulated
AI procurement comes from treating them as a single question.

| | Data residency | Data sovereignty | Operational sovereignty |
|---|---|---|---|
| The question | Where is the data stored and processed? | Whose law governs the data and the company holding it? | Who can run, administer and reach the system? |
| Decided by | The region, and any contractual location commitment | The parent company's jurisdiction | Who holds admin access, keys and the control plane |
| Evidence to ask for | A contract or DPA clause naming the location | Corporate ownership and where the parent is incorporated | Staffing, key custody and support arrangements |
| What it doesn't settle | Who can compel access to the data | Who operates the system day to day | Which law the parent company answers to |

## Data residency: a question of place

Residency is the easiest to verify and the easiest to over-read. It asks one
thing: in which region is the data stored and processed. A region selector, or a
contractual commitment to a location, answers it. In this database that is the
regions field on each profile and, where a vendor commits to it in writing, the
data residency guarantee column. Residency matters for latency, for some
contractual terms, and for the narrow legal rules that turn on location. What it
does not tell you is who can compel the data once it is there.

## Data sovereignty: a question of law

Sovereignty asks whose law governs the data and the entity that holds it. It
turns on the parent jurisdiction of the controlling company, not on where the
servers are. A US-parented provider is subject to US law, including
[18 U.S.C. &sect; 2713](https://www.law.cornell.edu/uscode/text/18/2713),
wherever its data centres sit, so a European region does not change the answer.
The database records this separately as parent jurisdiction, and the
[jurisdiction analysis](/blog/jurisdiction-eu-region-not-sovereign/) works
through why an EU region is not EU sovereignty. The EU
[Cloud Sovereignty Framework](https://commission.europa.eu/document/download/09579818-64a6-4dd5-9577-446ab6219113_en)
formalises the same split, scoring legal and jurisdictional sovereignty as its
own objective (SOV-2) on a separate axis.

## Operational sovereignty: a question of control

Operational sovereignty asks who can actually run and reach the system: which
people administer it, whose staff hold the keys and the root access, and whether
the service can be operated without a non-domestic dependency. It is the layer
most sovereign-cloud marketing sells: local engineers, an in-country subsidiary,
an independent trustee holding the encryption keys. Those are genuine
operational-sovereignty measures. The EU framework treats operational
sovereignty as a distinct objective (SOV-4), alongside the legal one, precisely
because the two do not substitute for each other. Strong operational controls
raise the practical difficulty of foreign access; they do not change which law
the controlling company answers to. That gap is what the
[sovereignty washing](/blog/sovereignty-washing/) analysis is about.

## How the LLM hosts in this database answer them

Residency and sovereignty come apart in practice, not just in theory. This is
how every host in the database answers the first two questions, from the
sourced vendor profiles. Operational sovereignty isn't recorded as a field,
because vendors rarely document it well enough to verify.

<ResidencyTable />

## Reading the three together

The three stack rather than compete:

- **Residency without sovereignty**: a US-parented vendor with a guaranteed EU
  or UK region. The bytes stay put; the controlling law is still foreign.
- **Sovereignty without operational depth**: a domestically owned vendor that
  still leans on foreign-run infrastructure or support. Ownership is local;
  day-to-day control may not be.
- **All three aligned**: a domestically parented vendor that keeps data
  in-country and operates it with domestic staff and control plane. In this
  database, [Civo](/vendors/civo/) is the only host recorded as sovereign for the
  UK ([Nscale](/vendors/nscale/) also has a UK parent, but names no region), a different position for a UK buyer
  than any EU- or US-parented option; [OVHcloud](/vendors/ovhcloud/) and
  [Scaleway](/vendors/scaleway/), with [Infercom](/vendors/infercom/), are
  recorded as sovereign for the EU. The
  [UK buyer's position](/blog/uk-buyer-position/) sets out what that does and
  does not settle.

For a procurement decision, name which of the three you actually need. Latency
and some data-handling rules need residency. Exposure to foreign legal process
needs sovereignty. Assurance that no foreign party can operate or reach the
system needs operational sovereignty. The [matrix](/vendors/) keeps residency
and parent jurisdiction in separate columns so you can read them apart;
operational sovereignty is the question you carry into due diligence once the
first two are settled.

## Common questions

**Does a UK or EU region make an LLM host sovereign?** No. A region settles
residency. Sovereignty depends on the parent company's jurisdiction, and a
US-parented provider remains subject to
[18 U.S.C. &sect; 2713](https://www.law.cornell.edu/uscode/text/18/2713)
wherever its data centres are. The table above shows several hosts with a UK
region and a US parent.

**Does UK GDPR require personal data to stay in the UK?** No. Personal data can
leave the UK, but every restricted transfer must be covered by UK adequacy
regulations, an appropriate safeguard (such as the International Data Transfer
Agreement or the Addendum, with a transfer risk assessment) or an exception,
according to the
[ICO's guide to international transfers](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/international-transfers-a-guide/)
(updated 15 January 2026).

**Which matters more for AI procurement?** It depends on the risk you are
managing. Residency answers latency and location-specific contract terms;
sovereignty answers exposure to foreign legal process; operational sovereignty
answers who can reach the system. Most regulated buyers need to know all
three, and to know which one a vendor's claim actually covers.

*Correction, 23 November 2026: an earlier version said Civo was the one host whose parent jurisdiction and residency guarantee point at the same place. OVHcloud and Scaleway are French-parented with contractual EU residency, and Civo's residency is Stated rather than guaranteed. Logged on the [corrections page](/corrections/).*

This piece is analysis, not legal advice. A specific procurement should be
checked against the current rules and with counsel.

*Correction, 30 December 2026: we had the grades for Civo and Scaleway the wrong way round. Civo's data processing agreement ties personal data to the jurisdiction you select, so it is Contractual. Scaleway's promises only notice, so it is Stated.*
