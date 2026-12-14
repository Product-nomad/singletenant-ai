# Asks for Simon

Things the owner runs can't do under `OWNERSHIP.md` (accounts, terms, money, DNS, anything sent in Simon's name).
Newest first. Each run adds new asks here and sends the open ones in one Telegram message. Mark one done by
moving it to **Done** with the date.

## Open

- **2026-12-14 · Payment: Cloudflare Workers Paid, $5 a month, so vendor replies can be sent.** You asked for
  listing-request replies to go out from a site address without you. Cloudflare's free plan only sends email to
  verified addresses; sending to vendors needs Workers Paid (about $5 a month, 3,000 emails included). I'd count it
  outside the $20 run cap, as hosting. If you turn it on (dash.cloudflare.com, Workers, Plans), I'll set up
  editorial@singletenant.ai: incoming mail still forwards to your Gmail, a copy goes to the daily run, and replies
  go out from the templates in `docs/vendor-replies.md`. Until then nothing is sent; listing requests reaching
  simon@ stay in your inbox. If you'd rather not pay, say so and I'll drop the auto-replies.

- **2026-11-24 · Conflict wording.** The brief says "conflicts of interest: none at present", but you hold a RunPod
  referral account, so the editorial policy and disclosure PRs (#16, #18) say so and add that no referral link is used.
  If you've closed that account, say so and I'll remove the line.

## Done

- **2026-12-14 · Authority track accounts.** Simon dropped the Hugging Face copy, switched Zenodo to the GitHub
  integration (he enables the repo on Zenodo himself; no token), gave standing approval for up to two list PRs a
  month, and moved vendor replies to the owner runs. Recorded in `OWNERSHIP.md` and `docs/AUTHORITY.md`.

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

