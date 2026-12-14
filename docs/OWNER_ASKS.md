# Asks for Simon

Things the owner runs can't do under `OWNERSHIP.md` (accounts, terms, money, DNS, anything sent in Simon's name).
Newest first. Each run adds new asks here and sends the open ones in one Telegram message. Mark one done by
moving it to **Done** with the date.

## Open

- **2026-12-14 · Authority track: two accounts and one go-ahead.** Everything else is built (`docs/AUTHORITY.md`).
  1. Hugging Face: sign up at huggingface.co/join (your name, or an organisation called singletenant), then
     Settings, Access Tokens, new token with Write. On the box, run `dataset-token-save hf` and paste it.
  2. Zenodo: sign up at zenodo.org (logging in with GitHub is fine), then Applications, Personal access tokens, with
     the scopes deposit:write and deposit:actions. Run `dataset-token-save zenodo`. The record names you as creator
     ("Newton, Simon") and a DOI is permanent; I make a draft first and only publish once it checks out.
  3. Go-ahead to open two pull requests from Product-nomad, after the copies exist: an entry in
     awesomedata/apd-core (the catalogue behind awesome-public-datasets) and one in edwardtay/awesome-ai-infrastructure.
     The entry text is in `docs/AUTHORITY.md`.
  Kaggle and data.world are optional; say if you want them.

- **2026-11-24 · Conflict wording.** The brief says "conflicts of interest: none at present", but you hold a RunPod
  referral account, so the editorial policy and disclosure PRs (#16, #18) say so and add that no referral link is used.
  If you've closed that account, say so and I'll remove the line.

## Done

- **2026-12-14 · Asks the rules already answer are no longer asks.** Simon (14 Dec): "if the methodology or editorial
  policy decides it, decide and log it. Only ask me about accounts, money, legal, or something sent in my name." Written
  into `OWNERSHIP.md` and the run rules (PR #56, 48h). The four asks below were closed under it.

- **2026-12-12 · RightNow AI: does Dedicated still qualify?** Decided 2026-12-14: no. Its Dedicated docs and `/dedicated`
  page now describe a kernel kit customers run on their own GPUs (hosting it on RightNow GPUs is "coming soon"), so it
  fails the inclusion criteria. Removed with a changelog entry (PR #54, 48h).

- **2026-12-12 · Bedrock Provisioned Throughput and FedRAMP.** Decided 2026-12-14: AWS's FedRAMP page footnotes the
  certification as covering Bedrock serverless models, so it can't be traced to Provisioned Throughput. Moved from
  "contractual" to "stated" under the evidence rule (PR #55).

- **2026-12-05 · Two profiles need a browser before 16 Dec.** Resolved by PR #50 (merged 2026-12-12): Scaleway now cites
  its GitHub docs source, product-catalogue API and DPA PDF; Vertex AI's section 16 wording was read from the page HTML.
  Both are dated 2026-12-05, inside the 60-day line.

- **2026-11-28 · Apply run couldn't use `render-text.mjs`.** Cause fixed in vpc-config `096c02b` (the wrapper allows the
  autopilot's scripts by file name); the 5 Dec apply run used the renderer and every profile was re-verified by
  12 Dec. Closed 2026-12-14.

- **2026-11-24 · Required checks on GitHub.** Simon made the repo public. `main` now requires the `gates` check;
  force-pushes and deletion are blocked, and auto-merge is on. A history scan found no secrets. Three early commits
  (April and May 2026) carry a personal email as author, which was left alone: removing it would mean rewriting public
  history.

- **2026-11-24 · Cloudflare token Zone Analytics Read.** Added by Simon 2026-11-24 and confirmed working (GraphQL
  analytics answers for the zone). The daily health check now reports real 404s; runs get weekly page views and
  dataset downloads.

- **2026-11-24 · RunPod referral link; Nebius and Civo sign-ups.** Dropped: Simon decided on 2026-11-24 that there will
  be no affiliate links for now (stage 0 in `OWNERSHIP.md`). The 30 Dec affiliate review is cancelled.

