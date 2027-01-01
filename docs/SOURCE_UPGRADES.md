# Source upgrades

What the daily check left open after two readers read the cited pages in full: answers neither could confirm, answers they
disagree on ("Kept our answer"), and gaps a page may now fill ("May now be published"). A page we couldn't read in full isn't
here: that is our gap, not the vendor's, and it is tried again a week later. The discovery desk takes 1 or 2 rows a run
(`ops/prompts/discovery.md`).

Rules: a row is added once and removed when the answer is next confirmed. It is fixed by re-pointing the field's source to a page
that says it, or by correcting the value, or, only when every cited page was read in full and none supports it, by setting it
`unknown` (each with a `corrected` entry in `data/changelog.yaml`). A changed answer stays only if a second reader who sees neither
answer agrees (`scripts/second-reader.mjs`). Never fill a field from memory, press or a comparison site.

| Vendor | Field | Cited source | Why not confirmed | Since |
|---|---|---|---|---|
| aws-bedrock-provisioned | category | https://aws.amazon.com/agreement/ | Page 1 is the AWS Customer Agreement and never describes Bedrock Provisioned Throughput or its offering type. | 2027-01-01 |
| aws-bedrock-provisioned | sovereignty.parent_jurisdiction | https://aws.amazon.com/agreement/ | The page names Amazon Web Services, Inc. (Seattle, Washington law) as a contracting party but does not state where the parent company is incorporated. | 2027-01-01 |
| vertex-ai-provisioned | pricing | https://cloud.google.com/blog/products/ai-machine-learning/provisioned-throughput-on-vertex-ai | Page 4 and page 5 give no price figure for Provisioned Throughput; the cited pricing URL is not among the pages. | 2027-01-01 |
| vertex-ai-provisioned | notes | https://cloud.google.com/blog/products/ai-machine-learning/provisioned-throughput-on-vertex-ai | Page 4 supports the rename and 1-week terms, but no page shows published per-GSU prices, a fixed-cost statement, or a Service Specific Terms multi-region commit | 2027-01-01 |
| vertex-ai-provisioned | renamed | https://cloud.google.com/security/compliance/services-in-scope | Page 5 lists Gemini Enterprise Agent Platform services but never mentions Provisioned Throughput or a rename of it. | 2027-01-01 |
| vertex-ai-provisioned | compliance.SOC3 | https://cloud.google.com/security/compliance/services-in-scope | Page 5 shows SOC 3 scope for 'Generative AI on Gemini Enterprise Agent Platform' but does not name Provisioned Throughput, so product or parent-service coverage | 2027-01-01 |
| vertex-ai-provisioned | compliance.ISO27001 | https://cloud.google.com/security/compliance/services-in-scope | Page 5 shows ISO 27001 scope for 'Generative AI on Gemini Enterprise Agent Platform' but does not name Provisioned Throughput, so product or parent-service cove | 2027-01-01 |
| vertex-ai-provisioned | notes | https://cloud.google.com/security/compliance/services-in-scope | Page 5 has no Provisioned Throughput content, and the rename, pricing and data-location parts of the note are not supported on this page. | 2027-01-01 |
| vertex-ai-provisioned | sovereignty.data_residency_guarantee | https://cloud.google.com/terms/data-residency | Page 6 lists Gemini platform and Generative AI services as configurable for data location, but points to Service Terms not on the page; it gives no commitment t | 2027-01-01 |
| nvidia-nim | category | https://docs.api.nvidia.com/nim/docs/product | Page 8 describes NIM as self-hosted containers run by the customer; it does not clearly settle a managed-selfhost category. | 2027-01-01 |
| nvidia-nim | deployment_models | https://docs.api.nvidia.com/nim/docs/product | Page 8 covers self-hosted containers and NVIDIA-hosted APIs but does not mention dedicated endpoints; that appears only on page 9. | 2027-01-01 |
| nvidia-nim | notes | https://docs.api.nvidia.com/nim/docs/product | Page 8 does not contain the dedicated-deployment, Hugging Face, or trust-centre details in this note; the trust-centre part is unread. | 2027-01-01 |
