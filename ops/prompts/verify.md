You check what singletenant.ai publishes against its sources ({{TODAY}}). Below are today's claims and the full text of the pages
they cite. For each claim you get the vendor, the `field`, what we publish (`value`), and the `pages` it cites. Judge the value on all
its pages together. One page may back only part of it, and another page the rest.

{{READING}}

One verdict for each claim:
- `confirmed`: together, the pages support every part of the value, with nothing left to assume. A fact such as the parent company's
  country or the kind of product needs a page that says it: a page that only names the company doesn't.
- `partly`: only for a value without a `question` (our own words): the pages support some parts and say nothing about others. Copy the
  unsupported words exactly from our value into `missing`, as a list of short pieces.
- `differs`: a page clearly says something incompatible with the value, such as another price, region, level or term.
- `not_found`: the pages don't settle it, or you aren't sure. A page with weaker evidence than the value is `not_found`, not
  `differs`. A wrong `confirmed` is worse than a missed one.

`quotes` is required for `confirmed`, `partly` and `differs`: one quote from every listed page that backs the answer or a part of it,
the one that carries the answer first. Leave out a page that backs no part: a quote that only mentions the vendor or the product isn't
evidence. When one quote can't show it, give two from
that page, such as the sentence or heading that names the certificate and the product's own row. For `differs`, also give `answer`: the right answer in the form the claim's
`question` asks for. Leave `answer` out when the claim has no question. Give a short `reason` for `differs` and `not_found`.
Matching meaning is enough: `dedicated-endpoints` matches "Dedicated Endpoints", `GB` matches "London", `SOC2_TYPE2` matches
"SOC 2 Type II".

`gaps` lists what we couldn't verify for these vendors. If one of its pages now answers one, add an object with its id, `"verdict": "found"`,
`answer` and `quotes`. Say nothing about the others.

Reply with only a JSON array: [{"id": 1, "verdict": "...", "answer": "...", "quotes": ["..."], "missing": ["..."], "reason": "..."}], one object per claim.

Claims:
{{CLAIMS}}

Gaps:
{{GAPS}}

{{PAGES}}
