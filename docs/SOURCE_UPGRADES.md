# Source upgrades

Claims the verification desk couldn't confirm at their cited source on either pass (Haiku, then Sonnet), or whose
source page wouldn't render. Each needs a better primary source, found on the vendor's own pages. The discovery desk
takes up to 3 rows a run (`ops/prompts/discovery.md`). Simon's decision of 19 Dec 2026: these shouldn't sit until
the day-50 warning.

Rules: the verification desk adds a row once and removes it when the claim is next confirmed. A row is fixed by
re-pointing the field's source to a page that says it (the value unchanged, the date moved), or by correcting or
setting the value `unknown` when no page supports it (a `corrected` entry in `data/changelog.yaml`). Never fill a
field from memory, press or a comparison site.

| Vendor | Field | Cited source | Why not confirmed | Since |
|---|---|---|---|---|
| aws-bedrock-provisioned | category | https://aws.amazon.com/agreement/ | Budget exhausted before this claim was checked. | 2026-12-19 |
| aws-bedrock-provisioned | sovereignty.data_residency_guarantee | https://aws.amazon.com/bedrock/faqs/ | Budget exhausted before this claim was checked. | 2026-12-19 |
| aws-bedrock-provisioned | tagline | https://aws.amazon.com/bedrock/pricing/ | Budget exhausted before this claim was checked. | 2026-12-19 |
| aws-bedrock-provisioned | pricing | https://aws.amazon.com/bedrock/pricing/ | Budget exhausted; page shows 1-month commitment examples only, not confirmed for no-commitment and 6-month terms. | 2026-12-19 |
| aws-bedrock-provisioned | notes | https://aws.amazon.com/bedrock/pricing/ | Budget exhausted before this claim was checked. | 2026-12-19 |
