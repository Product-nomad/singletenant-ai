// When reserved Azure units (PTUs) cost less than paying per token, worked out from the prices and capacity figures
// recorded in the Azure guide (Simon, 1 Jan 2027). The three cost guides hold the results between `<!-- ptu:name -->` markers;
// scripts/ptu-figures.mjs writes them, and the build and the substance gate stop if they don't match the prices.
// Pure, so node --test covers it.
import { parse, stringify } from 'yaml';

export const AZURE_GUIDE = 'src/content/guides/azure-openai-ptu-explained.md';
export const PAY_GUIDE =
  'src/content/guides/provisioned-throughput-vs-pay-per-token.md';
export const COST_GUIDE = 'src/content/guides/tco-dedicated-vs-shared.md';
export const PTU_GUIDES = [AZURE_GUIDE, PAY_GUIDE, COST_GUIDE];

const PRICE = 'https://azure.microsoft.com/en-us/pricing/details/azure-openai/';
const SIZING =
  'https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/provisioned-throughput-sizing';
const BASETEN = 'https://www.baseten.co/pricing';
const HOURS = 730; // in an average month
export const CACHED = [0, 0.5, 0.8, 0.9, 0.95];
const INPUT_PER_OUTPUT = [null, 100, 20, 4]; // null: no output at all

// ---------- the sum ----------

/**
 * What one million tokens of PTU capacity would cost on Standard, in dollars.
 * Capacity counts a cached input token as `cachedWeight` of an input token (0 before GPT-6) and an output token as
 * `outputWeight` of one. Microsoft's formula: input x (1 - cache rate) + output-to-input ratio x output.
 */
export function standardValue(m, cached, inputPerOutput = null) {
  const output = inputPerOutput === null ? 0 : 1 / inputPerOutput;
  const capacity =
    1 - cached + m.cachedWeight * cached + m.outputWeight * output;
  const cost = (1 - cached) * m.input + cached * m.cached + output * m.output;
  return cost / capacity;
}

/** The cost of each way of buying `m.units` PTUs, per hour of a 730-hour month. */
export const hourlyCost = (m) => ({
  hourly: m.units * m.hourly,
  monthly: (m.units * m.monthly) / HOURS,
  yearly: (m.units * m.yearly) / 12 / HOURS,
});

/** How full the units must be, on average, before each way of buying them costs less than Standard. Above 1: never. */
export function breakEven(m, cached, inputPerOutput = null) {
  const full =
    ((m.units * m.tpm * 60) / 1e6) * standardValue(m, cached, inputPerOutput);
  const c = hourlyCost(m);
  return {
    full,
    hourly: c.hourly / full,
    monthly: c.monthly / full,
    yearly: c.yearly / full,
  };
}

// ---------- the recorded figures ----------

const num = (s) => Number(String(s).replace(/,/g, ''));
const need = (v, what) => {
  if (v === undefined || v === null || Number.isNaN(v))
    throw new Error(`${AZURE_GUIDE}: no ${what} in prices or figures`);
  return v;
};

/** A name for each Azure price entry, so the same price on three guides is recognised when its figures change. */
export const priceKey = (e) =>
  e.source === PRICE
    ? e.quote.replace(/\s+/g, ' ').match(/^(.*?) (?:\d+ \$|(Input):)/)?.[1] +
      (/Input:/.test(e.quote) ? ' tokens' : ' units')
    : null;

const unitPrices = (quote) => {
  const m = quote.match(
    /^.*? (\d+) \$([\d.,]+) \$([\d.,]+) \$([\d.,]+)(?:\s|$)/,
  );
  return (
    m && {
      units: num(m[1]),
      hourly: num(m[2]),
      monthly: num(m[3]),
      yearly: num(m[4]),
    }
  );
};
const tokenPrices = (quote) => {
  const at = (label) => {
    const m = quote.match(new RegExp(`(?:^|\\s)${label}: \\$([\\d.,]+)`));
    return m && num(m[1]);
  };
  return {
    input: at('Input'),
    cached: at('Cached Input'),
    output: at('Output'),
  };
};

export function readFigures(front) {
  const price = (key) =>
    need(
      front.prices?.find((p) => priceKey(p) === key),
      key,
    );
  const figure = (name) =>
    need(front.figures?.find((f) => f.name === name)?.value, name);
  const model = (name, tokens, units) => {
    const t = tokenPrices(price(tokens).quote);
    for (const k of ['input', 'cached', 'output'])
      need(t[k], `${tokens} ${k} price`);
    return {
      ...need(unitPrices(price(units).quote), units),
      ...t,
      tpm: figure(`${name} input tokens a minute per PTU`),
    };
  };
  const gpt55 = {
    ...model('GPT-5.5', 'GPT-5.5 Global tokens', 'GPT-5.5 Global units'),
    outputWeight: figure('GPT-5.5 output weight'),
    cachedWeight: figure('GPT-5.5 cached weight'),
  };
  const g6 = model(
    'GPT-6 Sol',
    'GPT-6 Sol (short context) Global tokens',
    'GPT-6 Sol (short context) Global units',
  );
  // From GPT-6 on, Microsoft weighs each kind of token by its price.
  const gpt6 = {
    ...g6,
    outputWeight: g6.output / g6.input,
    cachedWeight: g6.cached / g6.input,
  };
  const rows = ['Global', 'Data Zone', 'Regional'].map((type) => ({
    type,
    ...unitPrices(price(`GPT-5.5 ${type} units`).quote),
  }));
  const asOf = price('GPT-5.5 Global units').as_of;
  return {
    gpt55,
    gpt6,
    rows,
    regionalMin: figure('GPT-5.5 Regional minimum PTUs'),
    asOf,
  };
}

// ---------- the words ----------

const MONTHS =
  'January February March April May June July August September October November December'.split(
    ' ',
  );
const day = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const grouped = (n, dp) =>
  n.toLocaleString('en-GB', {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  });
const usd = (n) => `$${grouped(n, Math.abs(n - Math.round(n)) < 1e-9 ? 0 : 2)}`;
const whole = (n) => `$${grouped(Math.round(n), 0)}`;
const pct = (x) => `${Math.round(x * 100)}%`;
/** A saving has to be reachable: 100% or more, rounded, means it never pays. */
const busy = (x) => (Math.round(x * 100) >= 100 ? 'Never' : pct(x));
const table = (head, rows) =>
  [head, head.map(() => '---'), ...rows]
    .map((r) => `| ${r.join(' | ')} |`)
    .join('\n');
const tokens = (n) =>
  n >= 1e9
    ? `${n >= 1e10 ? grouped(Math.round(n / 1e9), 0) : grouped(n / 1e9, 1)} billion`
    : `${grouped(Math.round(n / 1e6), 0)} million`;

/** The wording around the tables relies on these. If a new price breaks one, the text needs a person or a desk, not a new number. */
export function checkConclusions({ gpt55, gpt6 }) {
  const none = breakEven(gpt55, 0);
  const high = breakEven(gpt55, 0.9);
  const mixed = breakEven(gpt55, 0.9, 20);
  const holds = {
    'with nothing cached, hourly billing never pays and a monthly reservation pays only when almost full':
      none.hourly >= 1 && none.monthly >= 0.9,
    'heavy caching makes a reservation pay at much lower use':
      high.monthly < 0.75 * none.monthly,
    'output tokens move the result back towards the uncached one':
      mixed.monthly > high.monthly && mixed.monthly < none.monthly,
    'from GPT-6, caching does not change the result':
      Math.abs(breakEven(gpt6, 0.9).monthly - breakEven(gpt6, 0).monthly) <
      0.02,
  };
  return Object.entries(holds)
    .filter(([, ok]) => !ok)
    .map(([what]) => what);
}

const capacity = ({ gpt55: m }) => (m.units * m.tpm * 60) / 1e6;
const sentence = (f) =>
  `gives GPT-5.5 ${grouped(f.gpt55.tpm, 0)} input tokens a minute per PTU,
and counts an output token as ${f.gpt55.outputWeight}`;

const breakEvenTable = (f) =>
  table(
    [
      'Input that is cached',
      'By the hour',
      'Reserved monthly',
      'Reserved yearly',
      'Prices',
    ],
    CACHED.map((c) => {
      const b = breakEven(f.gpt55, c);
      return [
        pct(c),
        busy(b.hourly),
        busy(b.monthly),
        busy(b.yearly),
        `[Microsoft](${PRICE})`,
      ];
    }),
  );

const blocks = {
  [AZURE_GUIDE]: {
    rates: (f) =>
      table(
        [
          'GPT-5.5 deployment',
          'Minimum PTUs',
          'Per PTU per hour',
          'Monthly reservation per PTU',
          'Yearly reservation per PTU',
          'Source, date checked',
        ],
        f.rows.map((r) => [
          r.type,
          r.type === 'Regional' && r.units !== f.regionalMin
            ? `${r.units} or ${f.regionalMin}, see below`
            : r.units,
          usd(r.hourly),
          usd(r.monthly),
          usd(r.yearly),
          `[Price page](${PRICE}), checked ${day(f.asOf)}`,
        ]),
      ),
    short: (f) => {
      const b = breakEven(f.gpt55, 0.9);
      const n = breakEven(f.gpt55, 0);
      return `**When it saves money:** it depends on caching. By our sums from
[Microsoft's prices](${PRICE}), checked on ${day(f.asOf)}, a monthly reservation for GPT-5.5
costs less than paying per token once its units are ${pct(n.monthly)} busy with nothing cached,
or ${pct(b.monthly)} busy with 90% of input cached and very little output.`;
    },
    'break-even': (f) => {
      const m = f.gpt55;
      const c = hourlyCost(m);
      const v = (x) => usd(breakEven(m, x).full);
      const full = capacity(f);
      return `Standard charges for cached input. On a PTU, cached input is free for models before
GPT-6. So the more of your input is cached, the more Standard work the same units
replace. Chatbots and agents often resend the same long prompt, so this matters most
for them.

Microsoft's [sizing guide](${SIZING}) ${sentence(f)} input tokens.
The same page says cached input uses no PTU capacity before GPT-6. So by the same
page's figures, the smallest Global deployment, ${m.units} PTUs, carries at most
${grouped(full, 2)} million uncached input tokens an hour.

On the [pricing page](${PRICE}), checked on
${day(f.asOf)}, GPT-5.5 on Standard Global costs ${usd(m.input)} per million input tokens,
${usd(m.cached)} cached and ${usd(m.output)} per million output. At the rates on the same page, a full
hour's input on ${m.units} PTUs would cost ${v(0)} on Standard with nothing cached, and
${v(0.9)} with 90% cached.

Over a ${HOURS}-hour month, the same page's prices make ${m.units} Global PTUs cost:

${table(
  ['How you buy', 'A month', 'An hour', 'Prices from'],
  [
    ['By the hour', c.hourly],
    ['Monthly reservation', c.monthly],
    ['Yearly reservation', c.yearly],
  ].map(([n, x]) => [
    n,
    whole(x * HOURS),
    usd(x),
    `[Price page](${PRICE}), checked ${day(f.asOf)}`,
  ]),
)}

This is how busy those units must be, averaged over the whole month, before they cost
less than Standard:

${breakEvenTable(f)}

**This table assumes input-heavy traffic: it counts no output tokens.** Output
costs about as much either way, so it dilutes the gain from caching. With output counted, the break-even for a monthly and a yearly reservation is:

${table(
  [
    'Input per output token',
    ...CACHED.map((x) => `${pct(x)} cached`),
    'Prices from',
  ],
  INPUT_PER_OUTPUT.map((r) => [
    r === null ? 'No output' : `${r} to 1`,
    ...CACHED.map((x) => {
      const b = breakEven(m, x, r);
      return `${busy(b.monthly)} / ${busy(b.yearly)}`;
    }),
    `[Microsoft](${PRICE})`,
  ]),
)}`;
    },
    later: (f) => {
      const a = breakEven(f.gpt6, 0);
      const b = breakEven(f.gpt6, 0.9);
      return `- **GPT-6 and later work differently.** Cached input uses PTU capacity there, at a
  weight Microsoft sets from its price. So caching doesn't move the break-even. For
  GPT-6 Sol, the same page's prices give ${pct(a.monthly)} busy for a monthly reservation
  with nothing cached, and ${pct(b.monthly)} with 90% cached. Writing to the cache is weighted the same way.`;
    },
  },
  [PAY_GUIDE]: {
    'break-even': (f) => {
      const m = f.gpt55;
      const mix = breakEven(m, 0.9, 20);
      const g = breakEven(f.gpt6, 0.9);
      return `Microsoft's [published GPT-5.5 rates](${PRICE}) on ${day(f.asOf)}
(estimates, in US dollars) show how this works. On the same list, the smallest Global deployment is ${m.units}
PTUs at ${usd(m.hourly)} each, so ${usd(m.units * m.hourly)} an hour. The same list has Standard Global at ${usd(m.input)} per
million input tokens, ${usd(m.cached)} cached and ${usd(m.output)} per million output.

Step 3 decides it, and **caching changes the answer**. Microsoft's
[sizing guide](${SIZING})
${sentence(f)}
input tokens. The same page says cached input uses no PTU capacity on models before GPT-6,
while Standard still charges for it. By the same page's figures, this is how busy the
${m.units} PTUs must be to cost less than Standard, for traffic that is nearly all input:

${breakEvenTable(f)}

Output tokens reduce the gain. With 90% cached and 20 input tokens for every output
token, the same list gives ${pct(mix.monthly)} for a monthly reservation and ${pct(mix.yearly)} for a yearly one.
From GPT-6 on, cached input uses capacity too. For GPT-6 Sol the same list gives about
${pct(g.monthly)} for a monthly reservation, however much is cached.`;
    },
  },
  [COST_GUIDE]: {
    summary: (f, own) => {
      const m = f.gpt55;
      const b = breakEven(m, 0.9);
      const o = baseten(own);
      return `On [prices published](${PRICE}) on ${day(f.asOf)}, one proprietary model
([Azure OpenAI](/vendors/azure-openai-ptu/), reserved monthly) broke even at
about ${tokens(volume(m).monthly)} tokens a month with nothing cached, about as much as the smallest
reservation can carry. One open model ([Baseten](/vendors/baseten/))
broke even at about ${tokens(o.volume)}. **Caching changes the Azure result:** on the same
list, with 90% of input cached and very little output, the monthly reservation costs less
once it is ${pct(b.monthly)} busy.`;
    },
    'three-ways': (f, own) => {
      const m = f.gpt55;
      const o = baseten(own);
      return table(
        ['Unit', 'You pay for', `Example, ${day(f.asOf)}`],
        [
          [
            'Tokens',
            'What you send and receive',
            `[Azure OpenAI](${PRICE}): GPT-5.5 Global, ${usd(m.input)} per million input tokens, ${usd(m.cached)} cached and ${usd(m.output)} per million output`,
          ],
          [
            'GPU time',
            'Every minute the GPU is up',
            `[Baseten](${BASETEN}): an H100 at $${o.minute} a minute, about ${usd(o.hour)} an hour`,
          ],
          [
            'Reserved throughput',
            'Capacity units, by the hour or for a term',
            `[Azure OpenAI](${PRICE}): GPT-5.5 Global, ${usd(m.hourly)} per unit per hour, ${m.units} units minimum`,
          ],
        ],
      );
    },
    'break-even': (f, own) => {
      const m = f.gpt55;
      const c = hourlyCost(m);
      const v = volume(m);
      const b = breakEven(m, 0, 4);
      const o = baseten(own);
      const fits = (x) =>
        busy(x) === 'Never'
          ? `No: ${m.units} units carry about ${tokens(v.carries)}`
          : `Only if ${pct(x)} full, day and night`;
      const row = (what, x, need, carry) => [
        `[GPT-5.5 Global](${PRICE}), ${m.units} units ${what}`,
        whole(x * HOURS),
        `$${grouped(v.blended, 2)}`,
        `${tokens(need)} tokens`,
        carry,
      ];
      return `${table(
        [
          'Dedicated option',
          'Cost a month',
          'Shared price per million tokens, 4 to 1 mix',
          'Break-even a month',
          'Can it carry that?',
        ],
        [
          row('by the hour', c.hourly, v.hourly, fits(b.hourly)),
          row(
            `reserved monthly at ${usd(m.monthly)} each`,
            c.monthly,
            v.monthly,
            fits(b.monthly),
          ),
          row(
            `reserved yearly at ${usd(m.yearly)} each`,
            c.yearly,
            v.yearly,
            fits(b.yearly),
          ),
          [
            `[GPT OSS 120B on Baseten](${BASETEN}), one H100 all month`,
            whole(o.month),
            `$${grouped(o.blended, 2)}`,
            `${tokens(o.volume)} tokens`,
            'Ask the vendor',
          ],
        ],
      )}

**Then check the capacity can carry it.** Break-even says what the volume costs,
not whether the hardware can serve it. At the prices on the same list,
${tokens(o.volume)} tokens a month is about ${grouped(Math.round(o.volume / HOURS / 3600 / 1000) * 1000, 0)} tokens every second, day and night. Ask
the vendor what one GPU sustains for your model and prompt length. For Azure,
Microsoft's [sizing guide](${SIZING})
${sentence(f)}
input tokens. On the same page's figures, ${m.units} PTUs carry about ${tokens(v.carries)} tokens a month at
this mix with nothing cached.`;
    },
    cached: (f) => {
      const a = breakEven(f.gpt55, 0.9, 4);
      const g = breakEven(f.gpt6, 0.9);
      return `The [sizing guide](${SIZING}) says cached input uses no PTU capacity on models before
GPT-6, and Standard still [charges for it](${PRICE}). So heavily cached traffic, such as
a chatbot or agent that resends a long prompt, can break even far sooner. By the same
page's figures, and prices checked on ${day(f.asOf)}, this is how busy the ${f.gpt55.units} units
must be to cost less than Standard:

${breakEvenTable(f)}

**This table assumes input-heavy traffic: it counts no output.** At the 4 to 1 mix above,
the same list gives ${pct(a.monthly)} for a monthly reservation and ${pct(a.yearly)} for a yearly one, even
with 90% cached. From GPT-6 on, cached input uses capacity too. For GPT-6 Sol the same
list gives about ${pct(g.monthly)} for a monthly reservation, however much is cached. The
[Azure guide](/guides/azure-openai-ptu-explained/#when-a-ptu-is-cheaper-than-paying-per-token)
has the full working.`;
    },
  },
};

/** Monthly tokens at four input tokens per output token, nothing cached: needed to break even, and the most the units carry. */
function volume(m) {
  const blended = (4 * m.input + m.output) / 5;
  const c = hourlyCost(m);
  const at = (x) => ((x * HOURS) / blended) * 1e6;
  return {
    blended,
    hourly: at(c.hourly),
    monthly: at(c.monthly),
    yearly: at(c.yearly),
    carries: (m.units * m.tpm * 60 * HOURS * 5) / (4 + m.outputWeight),
  };
}

function baseten(front) {
  const find = (re) =>
    front.prices?.find((p) => p.source === BASETEN && re.test(p.quote))?.quote;
  const gpu = find(/^H100 /)?.match(/\$([\d.]+) \$([\d.]+)$/);
  const model = find(/^GPT OSS 120B /)?.match(/\$([\d.]+) \S+ \$([\d.]+)$/);
  if (!gpu || !model)
    throw new Error(`${COST_GUIDE}: no Baseten H100 or GPT OSS 120B price`);
  const hour = Number(gpu[2]);
  const blended = (4 * Number(model[1]) + Number(model[2])) / 5;
  return {
    minute: gpu[1],
    hour,
    month: hour * HOURS,
    blended,
    volume: ((hour * HOURS) / blended) * 1e6,
  };
}

// ---------- the files ----------

const BLOCK = /<!-- ptu:([a-z-]+) -->\n\n?([\s\S]*?)\n\n?<!-- \/ptu -->/g;
const splitFront = (text) => {
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  return { raw: m[1], front: parse(m[1]), body: m[2] };
};

/** The text without its computed blocks: every other amount still has to be listed in `prices`. */
export const withoutComputed = (body) => body.replace(BLOCK, '');

/** The newest reading of each Azure price across the three guides, so a correction to one reaches all of them. */
function newest(fronts) {
  const best = new Map();
  for (const f of fronts)
    for (const e of f.prices ?? []) {
      const k = priceKey(e);
      if (k && (!best.has(k) || e.as_of > best.get(k).as_of)) best.set(k, e);
    }
  return best;
}

const setList = (raw, name, rows) => {
  const block = stringify({ [name]: rows }, { lineWidth: 0 }).trimEnd();
  return raw.replace(
    new RegExp(`^${name}:\\n(?:[ -].*(?:\\n|$))*`, 'm'),
    () => `${block}\n`,
  );
};

/** What the three guides should say. `files` maps each path to its text; returns the same map, updated, or throws. */
export function computeGuides(files) {
  const parts = Object.fromEntries(
    PTU_GUIDES.map((p) => [p, splitFront(files[p])]),
  );
  const best = newest(PTU_GUIDES.map((p) => parts[p].front));
  for (const p of PTU_GUIDES) {
    const part = parts[p];
    const prices = part.front.prices.map((e) => {
      const b = best.get(priceKey(e));
      return b && (b.quote !== e.quote || b.as_of !== e.as_of)
        ? { ...e, as_of: b.as_of, quote: b.quote }
        : e;
    });
    if (prices.some((e, i) => e !== part.front.prices[i])) {
      part.raw = setList(part.raw, 'prices', prices).trimEnd();
      part.front = { ...part.front, prices };
    }
  }
  const figures = readFigures(parts[AZURE_GUIDE].front);
  const broken = checkConclusions(figures);
  if (broken.length)
    throw new Error(
      `the new prices change a conclusion, so the wording in src/lib/ptu.mjs must be rewritten: it no longer holds that ${broken.join('; ')}`,
    );
  return Object.fromEntries(
    PTU_GUIDES.map((p) => {
      const { raw, front, body } = parts[p];
      const seen = new Set();
      const out = body.replace(BLOCK, (_, name) => {
        const make = blocks[p][name];
        if (!make) throw new Error(`${p}: unknown block ptu:${name}`);
        seen.add(name);
        return `<!-- ptu:${name} -->\n\n${make(figures, front)}\n\n<!-- /ptu -->`;
      });
      for (const name of Object.keys(blocks[p]))
        if (!seen.has(name)) throw new Error(`${p}: block ptu:${name} is gone`);
      return [p, `---\n${raw}\n---\n${out}`];
    }),
  );
}

/** Why the guides don't match the recorded prices; empty when they do. */
export function ptuIssues(files) {
  try {
    const want = computeGuides(files);
    return PTU_GUIDES.filter((p) => want[p] !== files[p]).map(
      (p) =>
        `${p}: its worked-out figures don't match the recorded prices. Run: node scripts/ptu-figures.mjs --write, and commit every file it changes`,
    );
  } catch (e) {
    return [e.message];
  }
}
