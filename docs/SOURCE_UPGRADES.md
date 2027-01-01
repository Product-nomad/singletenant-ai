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
| vertex-ai-provisioned | renamed | https://docs.cloud.google.com/gemini/platform/models/consumption-options/provisioned-throughput, https://cloud.google.com/security/compliance/services-in-scope | Google has renamed the platform again: https://cloud.google.com/terms/data-residency says "Gemini platform (formerly Gemini Enterprise Agent Platform)", and the product page now says "Gemini platform". The same old name is in `notes`. | 2027-01-01 |
| fireworks-ai | sovereignty.parent_jurisdiction | https://fireworks.ai/terms-of-service | The page names Fireworks.ai, Inc. and Delaware law, not where the company is incorporated; nor do its privacy and data processing pages. No record in the GLEIF company register. | 2027-01-01 |
| runpod | sovereignty.parent_jurisdiction | https://www.runpod.io/legal/terms-of-service | The page names Runpod, Inc. and Delaware law, not where the company is incorporated; nor do its privacy and data processing pages. No record in the GLEIF company register. | 2027-01-01 |
