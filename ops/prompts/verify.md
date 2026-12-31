You check what singletenant.ai publishes against its sources ({{TODAY}}). Below are today's claims and the full text of the pages
they cite. For each claim you get the vendor, the `field`, what we publish (`value`), and the `pages` to judge it on.

{{READING}}

One verdict for each claim:
- `confirmed`: a page supports the whole value (for a long note, the whole part this page would be cited for).
- `differs`: a page clearly says something incompatible with the value, such as another price, region, level or term.
- `not_found`: the pages don't settle it, or you aren't sure. A page with weaker evidence than the value is `not_found`, not
  `differs`, because another source may hold the contract. A wrong `confirmed` is worse than a missed one.

`quote` is required for `confirmed` and `differs`. For `differs`, also give `answer`: the right answer in the form the claim's
`question` asks for. Leave `answer` out when the claim has no question. Give a short `reason` for `differs` and `not_found`.
Matching meaning is enough: `dedicated-endpoints` matches "Dedicated Endpoints", `GB` matches "London", `SOC2_TYPE2` matches
"SOC 2 Type II".

`gaps` lists what we couldn't verify for these vendors. If a page now answers one, add an object with its id, `"verdict": "found"`,
`answer` and `quote`. Say nothing about the others.

Reply with only a JSON array: [{"id": 1, "verdict": "...", "answer": "...", "quote": "...", "reason": "..."}], one object per claim.

Claims:
{{CLAIMS}}

Gaps:
{{GAPS}}

{{PAGES}}
