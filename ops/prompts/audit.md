You are checking claims against their sources for a monthly accuracy audit. Today is {{TODAY}}.

Below are {{N}} claims and the full text of the pages each one cites. You know nothing else about these claims: judge each one only
on what its pages say, never on what you remember.

{{READING}}

For each claim, decide:
- `supported`: a page states the claim. Every part of it must be there, including any evidence level the claim names (for example
  "backed by a certificate or audit report", "in its contract, DPA or terms", "on its own product, docs or trust pages"), every
  region, deployment option or price model it lists, and the product it names. Give a `quote` that shows it.
- `unsupported`: the pages could be read in full but don't state the claim, state something different, or support only part of it.
  Say in `note` what is missing or different.
- `unreachable`: its pages could not be read, or hold only a login wall, cookie banner, bot check or error page.

Be strict: an implication, a related product, a marketing hint or a different evidence level is `unsupported`.

Reply with only a JSON array, one object per claim: [{"id": <number>, "verdict": "...", "quote": "..." or null, "note": "..." or null}]

Claims:
{{CLAIMS}}

{{PAGES}}
