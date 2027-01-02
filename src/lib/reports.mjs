// Correction reports (/corrections/#form): what a report may contain and how its outcome reads. Everything a sender
// writes is private. The public record is built only from the fixed wording here, our own field name, a quote found on
// the vendor's page and that page's address.
export const STATUSES = {
  received: 'Received',
  checking: 'Checking',
  corrected: 'Corrected',
  'not-upheld': 'Not upheld',
  'needs-source': 'Needs a source',
};
export const OPEN = ['received', 'checking'];

// code: [status it belongs to, wording]
export const FINDINGS = {
  corrected: [
    'corrected',
    'The source confirms the report, and we have corrected the page.',
  ],
  'fix-in-review': [
    'checking',
    'The source supports the report. A correction is going through our checks.',
  ],
  'source-agrees': [
    'not-upheld',
    'We read the source again and it still supports what we publish.',
  ],
  'no-link': ['needs-source', 'The report had no link to a source.'],
  'not-vendor': [
    'needs-source',
    'The link is not to a page we can accept: we need the vendor’s own site, or an official source the page already cites.',
  ],
  unreadable: ['needs-source', 'We could not read the linked page.'],
  'not-stated': [
    'needs-source',
    'The linked page says nothing that settles it.',
  ],
  'not-settled': [
    'needs-source',
    'Our readings of the source do not agree, so this is not settled. We read it again in our daily check, and an answer that still can’t be settled shows as “Not verified”.',
  ],
  'no-match': [
    'needs-source',
    'We could not match the report to a fact on that page.',
  ],
};

export const LIMITS = {
  body: 8192,
  what: 2000,
  whatMin: 15,
  link: 500,
  perSenderDay: 5,
  perDay: 40,
  open: 200,
  rawDays: 90,
};

const REF_CHARS = '23456789CDFGHJKMNPQRTVWX'; // no vowels or look-alikes
export const newRef = () =>
  `C-${[...crypto.getRandomValues(new Uint32Array(6))].map((n) => REF_CHARS[n % REF_CHARS.length]).join('')}`;
export const REF = /^C-[2-9CDFGHJKMNPQRTVWX]{6}$/;
export const TARGET = /^\/(vendors|guides|blog)\/[a-z0-9]+(-[a-z0-9]+)*\/$/;

// Control, zero-width and text-direction characters can hide or reorder text.
const HIDDEN =
  // biome-ignore lint/suspicious/noControlCharactersInRegex: removing them is the point
  /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
export const cleanText = (s) =>
  String(s ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(HIDDEN, '')
    .trim();

/**
 * @param {URLSearchParams} form
 * @returns {{ trap: true } | { error: string } | { report: { target: string, what: string, link: string, vendorSide: string } }}
 */
export function parseReport(form) {
  // Hidden from people; only a bot fills it in.
  if (form.get('company_fax')) return { trap: true };
  const target = String(form.get('page') ?? '');
  const what = cleanText(form.get('what'));
  const link = cleanText(form.get('source'));
  const vendorSide = String(form.get('vendor_side') ?? '');
  if (!TARGET.test(target) || target.length > 120) return { error: 'page' };
  if (what.length < LIMITS.whatMin || what.length > LIMITS.what)
    return { error: 'what' };
  if (link.length > LIMITS.link || (link && !/^https:\/\/\S+$/i.test(link)))
    return { error: 'source' };
  if (!['yes', 'no'].includes(vendorSide)) return { error: 'vendor_side' };
  return { report: { target, what, link, vendorSide } };
}

/** The gate's outcome for one report; null if it isn't one we would publish. */
export function parseOutcome(o) {
  if (!o || !REF.test(o.ref ?? '')) return null;
  if (o.status === 'checking' && !o.code)
    return {
      ref: o.ref,
      status: 'checking',
      code: '',
      field: '',
      quote: '',
      source: '',
    };
  const finding = Object.hasOwn(FINDINGS, o.code) && FINDINGS[o.code];
  if (!finding || finding[0] !== o.status) return null;
  const field = cleanText(o.field);
  const quote = cleanText(o.quote);
  const source = String(o.source ?? '');
  if (field.length > 80 || quote.length > 240) return null;
  if (source && (source.length > 400 || !/^https:\/\/[^\s"'<>]+$/.test(source)))
    return null;
  return { ref: o.ref, status: o.status, code: o.code, field, quote, source };
}

const escapeHtml = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );
const day = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Europe/London',
  });

/** Table rows for /corrections/reports/. rows never hold the sender's text. */
export const reportRows = (rows) =>
  rows.length
    ? rows
        .map((r) => {
          const { ref } = r;
          const found = r.code
            ? [
                FINDINGS[r.code][1],
                r.field && `Fact: ${r.field}.`,
                r.quote && `The source says: “${r.quote}”`,
              ]
                .filter(Boolean)
                .map(escapeHtml)
                .join(' ')
            : '';
          const source = r.source
            ? `<a href="${escapeHtml(r.source)}" target="_blank" rel="noopener noreferrer nofollow">${escapeHtml(new URL(r.source).hostname.replace(/^www\./, ''))}</a>`
            : '';
          return `<tr id="${ref}"><th scope="row">${ref}</th><td><a href="${escapeHtml(r.target)}">${escapeHtml(r.target)}</a></td><td>${day(r.received)}</td><td>${STATUSES[r.status]}</td><td>${found}</td><td>${source}</td></tr>`;
        })
        .join('\n')
    : '<tr><td colspan="6">No reports yet.</td></tr>';
export const LIST_DOWN =
  '<tr><td colspan="6">The list can’t be read right now. Try again later.</td></tr>';

/** The message above the table, from the address's own query: only known values are ever shown. */
export function reportNotice(params) {
  const ref = params.get('new') ?? '';
  const bad = params.get('problem') ?? '';
  /** @type {Record<string, string>} */
  const problems = {
    page: 'Your report was not sent: choose a page from the list.',
    what: `Your report was not sent: describe the error in ${LIMITS.whatMin} to ${LIMITS.what} characters.`,
    source:
      'Your report was not sent: the link must start with https:// and be under 500 characters.',
    vendor_side:
      'Your report was not sent: say whether you work for the vendor.',
    limit:
      'Your report was not sent: we have reached our limit for now. Try again tomorrow, or email us.',
    size: 'Your report was not sent: it was too long.',
    not_recorded: 'Your report was not recorded. Please email us instead.',
  };
  const text = REF.test(ref)
    ? `Thank you. Your report’s reference is ${ref}. Keep it: this page shows its status (allow a minute for it to appear), and we have no other way to reach you.`
    : Object.hasOwn(problems, bad) && problems[bad];
  return text
    ? `<p class="notice" role="status"><strong>${escapeHtml(text)}</strong></p>`
    : '';
}
