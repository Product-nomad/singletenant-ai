# Asks for Simon

Things the owner runs can't do under `OWNERSHIP.md` (accounts, terms, money, DNS, anything sent in Simon's name).
Newest first. Each run adds new asks here and sends the open ones in one Telegram message. Mark one done by
moving it to **Done** with the date.

## Open

- **2026-12-12 · RightNow AI: does Dedicated still qualify?** Its `/dedicated` page now redirects to Optimizations
  (kernel kits you serve on your own GPUs), its pricing page lists no GPU-hour rates, and its docs say Dedicated is for
  "a request already made". I removed the unverifiable rates and kept the profile. Decide whether RightNow stays
  listed, moves to unknown pricing only, or is removed (removal would be a 48-hour change).

- **2026-12-12 · Bedrock Provisioned Throughput and FedRAMP.** AWS's FedRAMP page lists Amazon Bedrock but footnotes the
  certification as covering "serverless models". Provisioned Throughput isn't named. The profile says FedRAMP at
  "contractual". Either confirm PT is in scope (an AWS FedRAMP marketplace listing or auditor statement would do) or
  tell me to remove the entry; I haven't, because the service is listed.

- **2026-12-05 · Two profiles need a browser before 16 Dec.** Scaleway's product pages return a bot check to the
  renderer, and the residency wording in Google's Service Specific Terms can't be extracted. Please either run an
  interactive session before 16 Dec, or open these and save them as PDFs for it: scaleway.com/en/inference/,
  /en/generative-apis/, /en/legal-notice/, /en/contracts/, /en/security-and-compliance/;
  cloud.google.com/terms/service-terms. Otherwise both profiles pass the 60-day line.

- **2026-11-28 · Apply run couldn't use `render-text.mjs`.** Every `node scripts/render-text.mjs ...` call in the
  28 Nov apply run was refused as "requires approval", though `.claude/settings.json` allows `node scripts/:*`, and
  WebFetch wasn't available directly. The rotation re-verify (Azure PTU, Bedrock PT, Databricks, most of CoreWeave) and
  the vendor sweep were skipped. Please check the wrapper's `--allowedTools` and re-run, or ask me to do it
  interactively before the 16 Dec line.

- **2026-11-24 · Conflict wording.** The brief says "conflicts of interest: none at present", but you hold a RunPod
  referral account, so the editorial policy and disclosure PRs (#16, #18) say so and add that no referral link is used.
  If you've closed that account, say so and I'll remove the line.

## Done

- **2026-11-24 · Required checks on GitHub.** Simon made the repo public. `main` now requires the `gates` check;
  force-pushes and deletion are blocked, and auto-merge is on. A history scan found no secrets. Three early commits
  (April and May 2026) carry a personal email as author, which was left alone: removing it would mean rewriting public
  history.

- **2026-11-24 · Cloudflare token Zone Analytics Read.** Added by Simon 2026-11-24 and confirmed working (GraphQL
  analytics answers for the zone). The daily health check now reports real 404s; runs get weekly page views and
  dataset downloads.

- **2026-11-24 · RunPod referral link; Nebius and Civo sign-ups.** Dropped: Simon decided on 2026-11-24 that there will
  be no affiliate links for now (stage 0 in `OWNERSHIP.md`). The 30 Dec affiliate review is cancelled.

