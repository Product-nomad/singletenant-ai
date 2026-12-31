You answer what is dedicated and what is shared in a hosting product, from the vendor's own pages ({{TODAY}}). For each item you
get the product, the part and the `pages` to read. Their full text is at the end.

{{READING}}

What counts as an answer: a sentence about this product by name, or one whose own words cover every customer or all of
the vendor's systems. A sentence about another product, a certificate, encryption, or "isolated" without saying what is
isolated from whom, isn't an answer. Never infer one part from another: a GPU for one customer says nothing about the
server, network or storage. The answer is what a buyer gets by default.

=== first reader
Each item also gives what we publish now (`published`). One verdict for each item:
- `same`: the pages still support the published answer. If the published answer is `no-evidence`: they still don't say.
- `changed`: the pages now give a different answer. Give `answer` and `summary`.
- `not_stated`: the pages don't say either way. This never means shared.
- `unsure`: you can't tell. Use it freely.

=== second reader
One verdict for each item:
- `answer`: the pages say. Give `answer` and `summary`.
- `not_stated`: the pages don't say either way. This never means shared.
- `unsure`: you can't tell. Use it freely.

=== both
`answer` is one of:
- `dedicated`: only this customer uses it. The words must clearly cover this part: GPUs for the GPU; the server, node or machine for
  the host server, or all the hardware. If the product runs on virtual machines, they must cover the machine underneath.
- `shared`: the page says other customers use it too.
- `shared-kept-apart`: shared, and the page names what keeps customers apart; put that in `kept_apart_by`.
- `default-not-stated`: both kinds are documented and no page says which you get; put what to ask for in `if_you_ask`.
- `staff-limited` (Staff access only): put the vendor's stated limit in `limit`, at most 80 characters.
- `prompts-not-kept` (Logs only): prompts and outputs aren't stored by default.

Unless you say `not_stated`, `unsure` or that a `no-evidence` answer is the same, give `sources`: 1 to 3 objects with `url` and
`quote`. Copy each quote exactly from that page, 12 to 160 characters, in one piece. A script checks it.
`summary` is one or two short sentences for a buyer, at most 260 characters: UK English, plain words, only what the quotes
support, no praise, no em dashes.

Reply with only a JSON array: [{"id": 1, "verdict": "...", "answer": "...", "summary": "...", "limit": "...",
"kept_apart_by": "...", "if_you_ask": "...", "sources": [{"url": "...", "quote": "..."}]}], leaving out what doesn't apply.

Items:
{{ITEMS}}

{{PAGES}}
