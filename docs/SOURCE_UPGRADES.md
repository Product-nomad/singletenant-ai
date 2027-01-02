# Source upgrades

What the daily check left open after two readers read the cited pages in full: answers neither could confirm, answers they
disagree on ("Kept our answer"), a part of an answer that no source backs ("No source for this part"), answers a page seems to
contradict ("A page differs"), and gaps a page may now fill ("May now be published"). Each answer is judged on all its cited pages together. A page we couldn't read in full isn't
here: that is our gap, not the vendor's, and it is tried again a week later. The discovery desk takes 1 or 2 rows a run
(`ops/prompts/discovery.md`).

Rules: a row is added once and removed when the answer is next confirmed. It is fixed by re-pointing the field's source to a page
that says it, or by correcting the value, or, only when every cited page was read in full and none supports it, by setting it
`unknown` (each with a `corrected` entry in `data/changelog.yaml`). A changed answer stays only if a second reader who sees neither
answer agrees (`scripts/second-reader.mjs`). Never fill a field from memory, press or a comparison site.

| Vendor | Field | Cited source | Why not confirmed | Since |
|---|---|---|---|---|
| fireworks-ai | sovereignty.parent_jurisdiction | https://fireworks.ai/terms-of-service | The page names Fireworks.ai, Inc. and Delaware law, not where the company is incorporated; nor do its privacy and data processing pages. No record in the GLEIF company register. | 2027-01-01 |
| runpod | sovereignty.parent_jurisdiction | https://www.runpod.io/legal/terms-of-service | The page names Runpod, Inc. and Delaware law, not where the company is incorporated; nor do its privacy and data processing pages. No record in the GLEIF company register. | 2027-01-01 |
| nvidia-nim | category | https://docs.api.nvidia.com/nim/docs/product, https://docs.api.nvidia.com/nim/docs/run-anywhere | The pages describe NIM as containers a customer self-hosts on its own infrastructure. No page says the vendor runs models for the customer on dedicated infrastructure, so managed-selfhost is not shown. | 2027-01-02 |
| azure-openai-ptu | sovereignty.parent_jurisdiction | https://search.gleif.org/#/record/INR2EJN1ERAN0W5ZP974 | Page 15 is the LEI record for Microsoft Corporation (jurisdiction US-WA). It never names Azure OpenAI or Provisioned Throughput, so it does not tie this product to that parent company. | 2027-01-02 |
| aws-bedrock-provisioned | tagline | https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html, https://aws.amazon.com/bedrock/pricing/ | No source for this part: "Dedicated model capacity" | 2027-01-02 |
| vertex-ai-provisioned | deployment_models | https://docs.cloud.google.com/gemini/platform/models/consumption-options/provisioned-throughput | No source for this part: "single-zone-provisioned-throughput" | 2027-01-02 |
| nvidia-nim | deployment_models | https://docs.api.nvidia.com/nim/docs/run-anywhere, https://docs.api.nvidia.com/nim/docs/product | No source for this part: "dedicated-endpoints" | 2027-01-02 |
| aws-bedrock-provisioned | notes | https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html, https://aws.amazon.com/bedrock/faqs/, https://aws.amazon.com/bedrock/pricing/, https://docs.aws.amazon.com/bedrock/latest/userguide/deploy-custom-model-on-demand.html | the pages don't state all of it | 2027-01-02 |
| vertex-ai-provisioned | renamed | https://docs.cloud.google.com/gemini/platform/name-changes | the pages don't state all of it | 2027-01-02 |
| nvidia-nim | isolation | https://docs.api.nvidia.com/nim/docs/run-anywhere | two readers differ: "on-premises" and "customer-vpc" | 2027-01-02 |
