// Everything a visitor could read on a page, not only what shows when it opens (Simon, 30 Dec 2026: a promise on Together
// AI's product page sat in a closed panel, so our reader never saw it). Used by both browsers in scripts/render-text.mjs
// and by the dedicated-or-shared pilot (scripts/shared-parts-pages.mjs).
// Three passes, each adding only lines not seen yet:
//   1. the text that shows after scrolling to the end, so that late parts load;
//   2. what appears when each closed panel, tab or "show more" is clicked, under the words of what was clicked;
//   3. text that is in the page but still hidden, or inside a web component, marked as such.
export const OPENED = '[Opened by a click: ';
export const HIDDEN =
  '[Hidden text our clicks did not open. Quote it only if a visitor can open it]';

/** Runs in the page, so it can use nothing from this file. */
async function readAll([opened, hidden, clicking = true, skip = []]) {
  const CLICKED = 'clicked: ';
  const MAX_CLICKS = 250;
  const DEADLINE = Date.now() + 30_000;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const here = location.href.split('#')[0];
  const moved = () => location.href.split('#')[0] !== here;
  const lines = (s) =>
    s
      .split('\n')
      .map((l) => l.replace(/[^\S\n]+/g, ' ').trim())
      .filter(Boolean);
  const visible = () => document.body?.innerText ?? '';

  // Every element, those inside open web components too.
  const elements = (root, out = []) => {
    for (const el of root.querySelectorAll('*')) {
      out.push(el);
      if (el.shadowRoot) elements(el.shadowRoot, out);
    }
    return out;
  };
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG']);
  // Cookie settings are about the website, not the service, and differ by the visitor's country (30 Dec 2026).
  const COOKIES =
    '#onetrust-consent-sdk, #CybotCookiebotDialog, #usercentrics-root, #ccc';
  const INLINE = /^(inline|contents|ruby)/;
  // All text by block, whether it shows or not.
  const everything = () => {
    const out = [];
    let line = '';
    const flush = () => {
      if (line.trim()) out.push(line);
      line = '';
    };
    const walk = (node) => {
      for (const n of node.childNodes) {
        if (n.nodeType === 3) line += n.data;
        else if (
          n.nodeType === 1 &&
          !SKIP.has(n.tagName.toUpperCase()) &&
          !n.matches(COOKIES)
        ) {
          const inline =
            n.tagName !== 'BR' && INLINE.test(getComputedStyle(n).display);
          if (!inline) flush();
          if (n.shadowRoot) walk(n.shadowRoot);
          walk(n);
          if (!inline) flush();
        }
      }
    };
    if (document.body) walk(document.body);
    flush();
    return out.flatMap(lines);
  };

  for (let y = 0, n = 0; n < 40 && y < document.body?.scrollHeight; n++) {
    y += 900;
    window.scrollTo(0, y);
    await wait(60);
  }
  window.scrollTo(0, 0);
  await wait(300);
  const first = visible();
  const seen = new Set(lines(first));
  const out = [first];
  const add = (title, found) => {
    const fresh = found.filter((l) => !seen.has(l));
    if (!fresh.length) return;
    for (const l of fresh) seen.add(l);
    out.push('', title, ...fresh);
  };
  const atStart = everything(); // before any click: a tab that opens may take another's text out of the page

  // Things that open something here. Never a link that leaves the page, a form, or a button that says it does more.
  const LEAVES =
    /\b(log ?in|sign ?(in|up|out)|subscribe|submit|send|buy|pay|download|accept|reject|agree|deny|allow|delete|search|contact|get started|book|copy|share|print|play|feedback|helpful|(dis)?like|rat(e|ing)|report)\b|^(yes|no)$/i;
  const canOpen = (el) => {
    const link = el.closest('a[href]');
    if (link && !/^(#|javascript:)/i.test(link.getAttribute('href')))
      return false;
    // A button is of type submit unless it says otherwise, so only one inside a form sends anything. Some sites wrap the
    // whole page in a form, so there a panel or tab still opens if it says it isn't a submit button.
    if (el.disabled || el.tagName === 'INPUT') return false;
    if (el.checkVisibility && !el.checkVisibility()) return false; // nobody can click it yet: tried again next round
    if (el.closest('form') && el.tagName === 'BUTTON' && el.type !== 'button')
      return false;
    if (/^(menu|listbox|dialog)$/.test(el.getAttribute('aria-haspopup') ?? ''))
      return false;
    if (el.closest(COOKIES)) return false;
    if (LEAVES.test(el.getAttribute('aria-label') ?? el.title ?? ''))
      return false;
    const words = (el.textContent ?? '').trim();
    if (words.length < 40 && LEAVES.test(words)) return false;
    if (el.tagName === 'SUMMARY') return !el.parentElement?.open;
    if (el.getAttribute('role') === 'tab')
      return el.getAttribute('aria-selected') !== 'true';
    const state = el.getAttribute('aria-expanded');
    if (state) return state === 'false';
    if (el.tagName === 'BUTTON' && el.hasAttribute('aria-controls'))
      return true;
    if (
      (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button') &&
      /^(show|read|view|see|load|learn) (more|all)\b|^expand( all)?$/i.test(
        words,
      )
    )
      return true;
    // Home-made panels: a heading or box that is styled as something to click, with no state to read.
    return (
      /(^|[-_ ])(accordion|toggle|collaps|expand|faq|tab)/i.test(
        el.getAttribute('class') ?? '',
      ) &&
      words.length < 400 &&
      getComputedStyle(el).cursor === 'pointer' &&
      getComputedStyle(el.parentElement ?? el).cursor !== 'pointer'
    );
  };
  const stay = (e) => {
    const a = e.target?.closest?.('a[href]');
    if (a && !a.getAttribute('href').startsWith('#')) e.preventDefault();
  };
  document.addEventListener('click', stay, true);
  // How the reader names a button to leave alone after reopening the page: by its words, or, in the site's own menu, by the
  // whole menu, because if one entry there goes to another page the rest do too (docs side menus, GitHub's file tree).
  const MENU =
    'nav, aside, [role="navigation"], [role="tree"], [id*="sidebar" i], [class*="sidebar" i]';
  const titleOf = (el) =>
    lines(el.innerText || el.textContent || '')
      .join(' ')
      .slice(0, 120);
  const nameOf = (el) => {
    const menu = el.closest(MENU);
    return menu
      ? `menu:${menu.tagName}#${menu.id}.${menu.getAttribute('class') ?? ''}`.slice(
          0,
          200,
        )
      : titleOf(el);
  };
  const done = new Set();
  let clicks = 0;
  let cut = false;
  let last = '';
  // Again after each round: a panel can hold more panels.
  for (let round = 0; clicking && round < 3 && !moved(); round++) {
    const todo = elements(document).filter(
      (el) => !done.has(el) && canOpen(el),
    );
    if (!todo.length) break;
    for (const el of todo) {
      if (clicks >= MAX_CLICKS || Date.now() > DEADLINE) {
        cut = true;
        break;
      }
      if (!el.isConnected || !canOpen(el)) continue;
      done.add(el);
      const title = titleOf(el);
      const name = nameOf(el);
      if (skip.includes(name)) continue;
      last = name;
      clicks++;
      window.name = CLICKED + name; // outlives the page, so the reader can tell which click left it
      el.click();
      await wait(120);
      if (moved()) return { left: name };
      window.name = '';
      add(
        `${opened}${title || el.getAttribute('aria-label') || '?'}]`,
        lines(visible()),
      );
    }
    if (cut) break;
    await wait(500); // text a panel fetches when it opens
    if (moved()) return { left: last };
    add(`${opened}loaded later]`, lines(visible()));
  }
  // Same text, other line breaks: hidden text counts as new only if its words haven't been read in any order of lines.
  const flat = (s) => s.replace(/\s+/g, '').toLowerCase();
  const read = flat(out.join(''));
  const rest = (found) => found.filter((l) => !read.includes(flat(l)));
  add(hidden, rest([...atStart, ...(moved() ? [] : everything())]));
  if (cut)
    out.push(
      '',
      '[Stopped clicking: too many panels. Hidden text above is still complete]',
    );
  return { visible: first, text: out.join('\n') };
}

/** For Playwright: frame.evaluate(...readAllIn). */
export const readAllIn = [readAll, [OPENED, HIDDEN]];
/** The same, leaving alone what a first try showed takes the visitor to another page. @param {string[]} skip */
export const readAllBut = (skip) => [readAll, [OPENED, HIDDEN, true, skip]];
/** The same without clicking, for a page that hangs when something on it is clicked. */
export const readAllUnclicked = [readAll, [OPENED, HIDDEN, false]];
/** For WebDriver BiDi, which takes source text. @param {string[]} skip */
export const readAllSource = (skip) =>
  `(${readAll})(${JSON.stringify([OPENED, HIDDEN, true, skip])}).then(JSON.stringify)`;
