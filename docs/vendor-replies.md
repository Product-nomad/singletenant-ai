# Replies to vendors

Simon's decision, 14 Dec 2026: replies to listing requests are sent by the owner runs, from a site address, signed
**singletenant.ai editorial**, never in Simon's name. Only these templates are sent, filled in; nothing is added.

**Sending is not live yet.** The account's Cloudflare plan sends only to verified addresses; sending to vendors needs
Workers Paid ($5 a month), which is a payment and so Simon's call (`docs/OWNER_ASKS.md`). Until then a listing
request is handled exactly as below except that nothing is sent.

## Rules

- **From:** `singletenant.ai editorial <editorial@singletenant.ai>` once that address exists, with replies routed to the
  same inbox as simon@singletenant.ai; until then, simon@singletenant.ai. Signed "singletenant.ai editorial".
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
