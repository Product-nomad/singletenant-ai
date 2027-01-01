## Retrofit desk (Simon, 20 Dec 2026)

When the writing rules or the substance gate change, existing pages are brought up to the new rules, one page per run,
highest search traffic first. This run's page: **{{TARGET}}**

Read the current rules first: the "What makes it worth publishing" and "substance gate" sections of
`ops/prompts/article.md`. Then bring {{TARGET}} up to them.

What the checks found on this page today:
- Substance gate (`--retrofit`): {{GATE}}
- Second reader (Haiku, read twice; only flags both reads agreed on): {{FLAGS}}

How to retrofit:
- Keep the page's argument, structure, headings (unless a heading breaks a rule) and facts. Change only what the rules
  need. This is not a rewrite and not a re-verification of every source.
- Existing pages need at least 2 distinct primary sources (the homepage promises every fact links to one), not the 5
  a new piece needs, and no mapping table. Every other rule applies: one link per source per section with refer-backs, one link per vendor profile, identifiers as names, bodies
  named exactly as the source names them, at most 2 "our reading", and no unsourced claims or unlabelled judgements.
  Turn an unlabelled judgement into a sourced statement, a labelled reading or a question for the vendor, or cut it.
- Dated facts: re-read each source with `node scripts/render-text.mjs --save <url>` and copy the quote verbatim into
  `dated_facts` with `as_of: "{{TODAY}}"`; add "(as of <today in words>)" to the sentence. If the source no longer
  says what the page says, don't silently change the fact: correct it only if the page you read today plainly states
  the new value, and say so in `.autopilot-summary.md`.
- Prices: the same, with `prices` (see `ops/prompts/article.md`). When a price has changed, correct it, every figure worked
  out from it and any conclusion that rested on it, and list old and new in `.autopilot-summary.md`. A comparison's
  page prints the day its prices were read, so its text needs no date. `figures` entries (what one unit carries, for
  example) work the same way: new quote, new `value`, new `as_of`.
- Text between `<!-- ptu:... -->` markers is worked out by code; never edit it by hand. After correcting an Azure price
  or figure in the frontmatter, run `npm run ptu-figures`. It may update all three cost guides: list
  every file it changed in the one commit (the only exception to "edit only {{TARGET}}"). If it says a conclusion no
  longer holds, put its message in `.autopilot-summary.md` and undo your change.
- Don't change `pub_date` or `last_verified`. Set `updated: "{{TODAY}}"` if the frontmatter has an `updated` field or
  the schema allows one.
- A comparison (`src/content/pairs/*.md`) is written from the vendor data. When the gate says it is "out of date with our
  data", read both `src/content/vendors/<slug>.yaml` files and correct every sentence, and the `verdict`, that no longer
  matches. Cite only pages you read today, and set each source's `verified` and `last_verified` accordingly. Don't edit
  the `facts` block: the job records it after your run. Never delete, merge or retire a comparison.
- Edit only {{TARGET}}. Run `node scripts/substance-gate.mjs --retrofit {{TARGET}}` until it passes.

{{PROTECTED}}

**If the page can't be sourced** (pages that aren't protected only). If you can't find 2 primary sources that support what the page says, don't pad it
with weak links and don't keep claims you can't source. Take one of these routes instead (both go to a 48h PR, so Simon
can stop it):
- **Merge:** move the parts you can source into the published page that already covers the same ground, following the
  rules there, then delete {{TARGET}}.
- **Retire:** delete {{TARGET}} when nothing in it is worth keeping.
Either way, add the old URL to `data/redirects.yaml` (create it if missing) as
`- {from: "/blog/<slug>/", to: "/<the page that replaces it>/", date: "{{TODAY}}", reason: merged|retired}`, point every
internal link to the old URL at the new page (`Grep` src/ for it; you may edit those files in this case), run
`npm run build` and `node scripts/linkcheck.mjs`, and run the gate with `--retrofit` on any page you merged into.
Start `.autopilot-summary.md` with `MERGE:` or `RETIRE:` and say which sources you tried and why none would do. List
every changed path in the one commit.

Commits (`.autopilot-commits.json`): exactly one, `content(guides|articles): bring <slug> up to the current writing
rules` (or `content(articles): merge <slug> into <page>` / `content(articles): retire <slug>`), with every changed path. In `.autopilot-summary.md`, list what changed and why, one line each, and
any fact you found changed at its source. Write `48h` in `.autopilot-risk`. Put the page URL in `.autopilot-urls.txt`.
