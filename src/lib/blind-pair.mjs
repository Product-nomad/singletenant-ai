// Both seats blind (Simon, 2 Jan 2027; data/readers.json, seats: "blind"): the same questions are read twice, separately, and neither
// reading is told what we publish. The first reading's answers are put in the form the daily check judges, so its rules and quote
// checks stay the same. A correction report keeps its own first reader, which has to compare our answer with the page.
import { answerOf, isGap, readAnswer } from './answers.mjs';
import { pagesIn, pagesOf } from './verify-desk.mjs';

/**
 * Every question of the day, in order. `as` is the number the first reader's reply would use for it.
 * @returns {{ key: string, as: number | string, name: string, field: string, value: any, statement?: any, pages: any[] }[]}
 */
export function blindItems(units, gaps) {
  const claims = units.flatMap((u) => u.claims.map((c) => ({ c, u })));
  return [
    ...claims.map(({ c, u }, i) => ({
      key: c.id,
      as: i + 1,
      name: c.name ?? c.vendor,
      field: c.field,
      value: c.value,
      ...(!answerOf(c.field, c.value) && { statement: c.value }),
      pages: pagesOf(u, c),
    })),
    ...gaps.map((g, i) => ({
      key: g.id,
      as: `g${i + 1}`,
      name: g.name ?? g.vendor,
      field: g.field,
      value: undefined,
      pages: pagesIn(units).filter((pg) => g.urls.includes(pg.url)),
    })),
  ];
}

/** A blind reply as the first reader's verdicts. Nothing is trusted here: judge() checks every quote against its page. */
export function asVerdicts(items, rows) {
  return items.flatMap((item, n) => {
    const row = rows.find((r) => Number(r?.id) === n + 1);
    if (!row) return [];
    const id = item.as;
    const { quote, quotes, note } = row; // either form, as the judge reads them
    const said = { quote, quotes };
    const notFound = {
      id,
      verdict: 'not_found',
      reason: String(note ?? 'the pages do not settle it'),
    };
    if (item.statement) {
      if (row.answer === 'yes') return [{ id, verdict: 'confirmed', ...said }];
      if (row.answer !== 'no') return [notFound];
      return [
        row.missing?.length
          ? { id, verdict: 'partly', ...said, missing: row.missing }
          : { id, verdict: 'differs', ...said, reason: String(note ?? '') },
      ];
    }
    const answer = readAnswer(item.field, row.answer);
    const nothing = !answer || isGap(answer);
    if (typeof id === 'string')
      return nothing
        ? []
        : [{ id, verdict: 'found', answer: row.answer, ...said }];
    if (nothing) return [notFound];
    return [
      answer === answerOf(item.field, item.value)
        ? { id, verdict: 'confirmed', ...said }
        : { id, verdict: 'differs', answer: row.answer, ...said, reason: '' },
    ];
  });
}
