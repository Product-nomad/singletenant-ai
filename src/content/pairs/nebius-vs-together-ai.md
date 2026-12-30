---
pair: nebius-vs-together-ai
last_verified: "2026-12-24"
verdict: >-
  Nebius suits European teams that want a Dutch contracting company and a contract term on
  where data is processed. Together AI suits teams that want a single-tenant GPU at a
  public hourly price.
sources:
  - url: https://docs.nebius.com/legal/agreement
    verified: "2026-12-24"
  - url: https://www.together.ai/terms-of-service
    verified: "2026-12-24"
  - url: https://nebius.com/services/token-factory/enterprise-grade-inference
    verified: "2026-12-24"
  - url: https://www.together.ai/dedicated-inference
    verified: "2026-12-30"
  - url: https://docs.nebius.com/legal/dpa
    verified: "2026-12-24"
  - url: https://docs.together.ai/docs/dedicated-endpoints/manage
    verified: "2026-12-30"
  - url: https://www.together.ai/pricing
    verified: "2026-12-24"
  - url: https://docs.tokenfactory.nebius.com/ai-models-inference/dedicated-endpoints/billing-policy
    verified: "2026-12-24"
facts:
  nebius:
    data_residency: contractual
    parent_jurisdiction: NL
    isolation: dedicated-gpus
    prices_public: unknown
    certifications:
      - GDPR_DPA contractual
      - HIPAA_BAA contractual
      - ISO27001 stated
      - SOC2_TYPE2 stated
      - SOC3 stated
  together-ai:
    data_residency: stated
    parent_jurisdiction: US
    isolation: dedicated-gpus
    prices_public: "true"
    certifications:
      - GDPR_DPA stated
      - HIPAA_BAA stated
      - ISO27001 contractual
      - SOC2_TYPE2 contractual
---

[Nebius](/vendors/nebius/) is the one with a European parent. Under its [services
agreement](https://docs.nebius.com/legal/agreement), customers outside the United States and Israel
contract with Nebius B.V. under Dutch law. Newer US customers of its inference service contract with
Nebius Inc. instead. [Together AI](/vendors/together-ai/) is run by Together Computer, Inc., a
Delaware corporation, and its [terms](https://www.together.ai/terms-of-service) are governed by
California law.

Nebius doesn't claim to be sovereign for the EU, and we don't record it as such.

Both sell single-tenant inference. Nebius offers [shared or single-tenant
endpoints](https://nebius.com/services/token-factory/enterprise-grade-inference). Together says each
dedicated deployment runs on [single-tenant, isolated
GPUs](https://www.together.ai/dedicated-inference).

The Nebius [data processing agreement](https://docs.nebius.com/legal/dpa) says dedicated endpoints
process your content in the region you select, apart from limited processing needed to run and
support the service. That is a contract term. Together lets you [choose the regions a deployment
runs in](https://docs.together.ai/docs/dedicated-endpoints/manage). That is a product control, not a
contract term, so we record it as Stated. The regions its documentation names are in the US.

Together [publishes GPU prices](https://www.together.ai/pricing): $5.49 an hour for an H100. Nebius
bills a dedicated endpoint [while at least one replica is
running](https://docs.tokenfactory.nebius.com/ai-models-inference/dedicated-endpoints/billing-policy),
and we found no public dedicated rate.
