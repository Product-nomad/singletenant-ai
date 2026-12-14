# Replies to vendors

Simon's decision, 14 Dec 2026: replies to listing requests are sent by the owner runs, from a site address, signed
**singletenant.ai editorial**, never in Simon's name. Only these templates are sent, filled in; nothing is added.

**Sending (Simon, 14 Dec 2026): Resend's free tier** (3,000 emails a month; about 1 to 2 replies a month are
expected). Workers Paid was declined as not worth $5 a month, and simon@singletenant.ai can't send: it is a Cloudflare
Email Routing forward to Gmail with no mailbox or SMTP behind it. The sender, queue and setup live in vpc-config
(`scripts/singletenant/vendor_reply.py`, `mail-key-save`), not here, because the queue holds vendor addresses.
Until Resend is set up and the domain verified, drafts wait in that queue and appear in full in the Friday digest;
the daily health run sends them once it can.

## Rules

- **From:** `singletenant.ai editorial <editorial@singletenant.ai>`, with Reply-To simon@singletenant.ai, so a
  vendor's answer reaches Simon's inbox. Signed "singletenant.ai editorial".
- **Only templates.** No promises about timing, placement, ranking or outcome, and nothing that commits Simon.
- **Escalate instead of replying** (Telegram, with the message) when a message disputes a fact, mentions legal terms
  (contracts, terms, lawyers, takedown, defamation, trademark), offers or asks about money (payment, sponsorship,
  advertising, affiliate or referral terms), or is anything other than a listing request. Fact disputes then go
  through the corrections process; the rest is Simon's.
- **One reply per request.** No follow-ups or reminders.
- Every reply sent is logged in `docs/owner-log.md` (date, vendor, template, no message bodies).

## A. Listing request, vendor already listed or now listed

> Subject: Re: {their subject}
>
> Hello,
>
> Thank you for getting in touch. {Vendor} is listed at https://singletenant.ai/vendors/{slug}/.
>
> Listings are free and independent. Every fact comes from public documentation, with its source and the date it
> was checked, and payments, links or private statements have no effect on the data. If something on the profile is
> wrong or out of date, reply with the public page that shows the correct information and it will be reviewed under
> https://singletenant.ai/corrections/.
>
> **Listed on singletenant.ai.** If it is useful to your customers, you are welcome to link to the profile:
> `<a href="https://singletenant.ai/vendors/{slug}/">Listed on singletenant.ai</a>`
> Linking is optional. It is not a condition of the listing and has no effect on it.
>
> singletenant.ai editorial

## B. Listing request, vendor not yet assessed

> Subject: Re: {their subject}
>
> Hello,
>
> Thank you for getting in touch. Vendors are assessed against the inclusion test at
> https://singletenant.ai/methodology/ (a publicly documented dedicated or single-tenant deployment option for LLM
> inference), using public documentation only. {Vendor} has been added to the queue of vendors to assess. If there
> is a public page we should read, reply with the link.
>
> Listings are free and independent; payments, links or private statements have no effect on inclusion or the data.
>
> singletenant.ai editorial

No timing is given. If the vendor is later listed, template A is sent once, when the profile goes live.

## C. Listing request, vendor assessed and does not qualify

> Subject: Re: {their subject}
>
> Hello,
>
> Thank you for getting in touch. Vendors are listed when they publicly document a dedicated or single-tenant
> deployment option for LLM inference (https://singletenant.ai/methodology/). We could not find that for {Vendor}
> in its public documentation ({the page checked}). If it is documented somewhere we missed, reply with the link.
>
> singletenant.ai editorial

No "Listed on" note on B or C. Never reciprocal-link wording: a link asked for in exchange for anything is a link
scheme under search engines' spam policies and would break the independence rules.
