You answer questions about AI hosting products from the vendors' own pages ({{TODAY}}). The full text of the pages is below.

{{READING}}

Answer each question only from the `pages` it lists, taken together, in the form it asks for. One page may back only part of the
answer, and another the rest. If those pages don't answer it, the answer is
`unknown` (or `absent` where the question offers that). Don't guess: "unknown" is a good answer.

Give `quotes` for every answer except `unknown` and `absent`: one from every listed page that backs the answer or a part of it, the one
that carries the answer first. Leave out a page that backs no part of it. When one quote can't show it, give two from
that page, such as the sentence or heading that names the certificate and the product's own row. For `unknown` and `absent`, give the nearest thing you found in `note`.

Where a question asks whether the pages state every part of a text and your answer is `no` because they say nothing about some of it,
copy exactly those words from the text into `missing`, as a list of short pieces, and give `quotes` for the rest. Leave `missing` out
when a page contradicts the text.

Reply with only a JSON array: [{"id": 1, "answer": "...", "quotes": ["..."], "missing": ["..."], "note": "..."}], one object per question.

Questions:
{{QUESTIONS}}

{{PAGES}}
