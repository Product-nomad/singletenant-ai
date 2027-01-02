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
async function readAll([
  opened,
  hidden,
  clicking = true,
  skip = [],
  suspects = [],
]) {
  const TELL = '__pageReaderClicked'; // the same name as in scripts/chromium.mjs
  const MAX_CLICKS = 250;
  const DEADLINE = Date.now() + 60_000;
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
    '#onetrust-consent-sdk, #CybotCookiebotDialog, #usercentrics-root, #ccc, .cky-modal, .cky-consent-container';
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
  // A panel can be slow (Simon, 2 Jan 2027): wait until it has opened and its text has stopped coming. One that never opens, and
  // whose text isn't in the page either, makes the page "not read in full", so nothing can be called missing from it.
  const LATE = 8000;
  const isOpen = (el) =>
    !el.isConnected ||
    el.getAttribute('aria-expanded') === 'true' ||
    el.getAttribute('aria-selected') === 'true' ||
    (el.tagName === 'SUMMARY' && !!el.parentElement?.open);
  const byId = (el, id) => el.getRootNode().getElementById?.(id);
  const panelsOf = (el) => {
    const ids = (el.getAttribute('aria-controls') ?? '').split(/\s+/);
    const named = ids.map((id) => id && byId(el, id)).filter(Boolean);
    const labelled = el.id
      ? [
          ...el
            .getRootNode()
            .querySelectorAll(
              `[role="tabpanel"][aria-labelledby~="${CSS.escape(el.id)}"]`,
            ),
        ]
      : [];
    return [...new Set([...named, ...labelled])];
  };
  const words = (el) => (el?.textContent ?? '').trim();
  // Requests the page makes after a click. One that never ends (a live feed, a tracker) is ignored from then on.
  const pending = new Map();
  const endless = new Set();
  let asked = 0;
  const begin = (address) => {
    const url = String(address?.url ?? address).split('?')[0];
    const id = ++asked;
    if (!endless.has(url)) pending.set(id, url);
    return () => pending.delete(id);
  };
  const realFetch = window.fetch;
  const realSend = XMLHttpRequest.prototype.send;
  if (clicking && realFetch) {
    window.fetch = function (...a) {
      const end = a[1]?.keepalive ? () => {} : begin(a[0]);
      const answer = realFetch.apply(this, a);
      answer.then(() => setTimeout(end, 60), end);
      return answer;
    };
    XMLHttpRequest.prototype.send = function (...a) {
      this.addEventListener('loadend', begin(this.responseURL || 'xhr'));
      return realSend.apply(this, a);
    };
  }
  const showing = (el) => !el.checkVisibility || el.checkVisibility();
  const loading = (el) =>
    pending.size > 0 ||
    panelsOf(el).some(
      (p) =>
        p.getAttribute('aria-busy') === 'true' ||
        !!p.querySelector('[aria-busy="true"]') ||
        (isOpen(el) &&
          showing(p) &&
          !words(p) &&
          !p.querySelector('img, svg, video, iframe, canvas, input')),
    );
  // The click that takes the visitor away is known at once, before the next page answers: on a slow site the address changes
  // seconds later, when other buttons have been pressed and would be blamed.
  let leaving = false;
  const recent = [];
  const during = { click: false, leave: false };
  // Told to the reader as it happens, because what a page remembers can be lost when it goes (1 in 30 visits).
  const tell = () => {
    const clicked = JSON.stringify(recent.slice(-8));
    window[TELL]?.(JSON.stringify({ clicked, sure: during.leave }));
  };
  const onLeave = () => {
    leaving = true;
    during.leave ||= during.click;
    tell();
  };
  window.addEventListener('beforeunload', onLeave);
  window.navigation?.addEventListener('navigate', (e) => {
    if (!e.downloadRequest && e.destination.url.split('#')[0] !== here)
      onLeave();
  });
  const gone = () => leaving || moved();
  let changedAt = 0;
  new MutationObserver(() => {
    changedAt = Date.now();
  }).observe(document, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
  });
  let text = first;
  const left = () => ({
    left: recent.at(-1) ?? '',
    sure: during.leave,
    suspects: recent.slice(-8),
  });
  // What shows now that didn't, under the words of what was clicked. True when something did.
  const note = (title) => {
    const now = visible();
    const more = now !== text;
    text = now;
    add(title, lines(now));
    return more;
  };
  const press = async (el) => {
    const name = nameOf(el);
    recent.push(name);
    during.leave = false;
    tell();
    pending.clear();
    const start = Date.now();
    during.click = true;
    el.click();
    during.click = false;
    const least = suspects.includes(name) ? 1500 : 120;
    for (;;) {
      await wait(40);
      if (gone()) return;
      const t = Date.now() - start;
      const busy = loading(el);
      if (t >= least && !busy && Date.now() - changedAt >= 100) break;
      if (t >= Math.max(least, busy ? LATE : 400)) break;
    }
  };
  const titled = (el) =>
    `${opened}${titleOf(el) || el.getAttribute('aria-label') || '?'}]`;
  // Part of the page itself, not of the site's menu.
  const ofPage = (el) =>
    !el.hasAttribute('aria-haspopup') &&
    !el.closest(`${MENU}, header, footer, [role="banner"]`);
  // A panel with no name of its own: in the page, but folded away, in the box that holds only this button.
  const folded = (el) => {
    const TOGGLES = '[aria-expanded], [role="tab"], summary';
    const box = (n) =>
      [...n.querySelectorAll(TOGGLES)].every((x) => x === el) ? n : null;
    for (let n = el.parentElement, i = 0; n && i < 4 && box(n); i++) {
      for (const x of n.querySelectorAll('*'))
        if (
          !x.contains(el) &&
          !el.contains(x) &&
          words(x) &&
          !SKIP.has(x.tagName.toUpperCase()) &&
          (!showing(x) || (x.scrollHeight > 0 && x.clientHeight === 0))
        )
          return true;
      n = n.parentElement;
    }
    return false;
  };
  // Says it is closed, and what it holds isn't anywhere in the page.
  const unread = (el) =>
    el.isConnected &&
    canOpen(el) &&
    ofPage(el) &&
    (el.hasAttribute('aria-expanded') ||
      el.hasAttribute('aria-controls') ||
      el.getAttribute('role') === 'tab' ||
      /^(show|load|view|see) (more|all)\b/i.test(words(el))) &&
    !panelsOf(el).some(words) &&
    !folded(el);
  const done = new Set();
  const unopened = new Set();
  let clicks = 0;
  let cut = false;
  // Again after each round: a panel can hold more panels.
  for (let round = 0; clicking && round < 3 && !gone(); round++) {
    const todo = elements(document).filter(
      (el) => !done.has(el) && canOpen(el),
    );
    if (!todo.length) break;
    const unsure = [];
    for (const el of todo) {
      if (clicks >= MAX_CLICKS || Date.now() > DEADLINE) {
        cut = true;
        for (const x of todo) if (!done.has(x) && unread(x)) unopened.add(x);
        break;
      }
      if (!el.isConnected || !canOpen(el)) continue;
      done.add(el);
      const title = titled(el);
      if (skip.includes(nameOf(el))) continue;
      clicks++;
      await press(el);
      if (gone()) return left();
      const before = out.length;
      const more = note(title);
      if (loading(el)) {
        for (const url of pending.values()) endless.add(url);
        // Something came: a tracker may still be busy. Nothing, or a notice to wait, means the text never did.
        const came = out.slice(before + 2).join(' ');
        if (ofPage(el) && (!came || /^(loading|please wait)\b/i.test(came)))
          unopened.add(el);
      } else if (!more && !isOpen(el)) unsure.push([el, title]);
    }
    await wait(500); // text a panel fetches when it opens
    if (gone()) return left();
    note(`${opened}loaded later]`);
    // Nothing happened yet: some answer late, some weren't listening when we clicked. Look again, then press once more.
    const shut = () =>
      unsure.filter(([el]) => !isOpen(el) && unread(el) && !unopened.has(el));
    for (const again of [false, true]) {
      if (again)
        for (const [el, title] of shut().slice(0, 12)) {
          if (Date.now() > DEADLINE) break;
          await press(el);
          if (gone()) return left();
          note(title);
        }
      const until = Math.min(Date.now() + 3000, DEADLINE + 3000);
      while (shut().length && Date.now() < until) {
        await wait(100);
        if (gone()) return left();
        note(`${opened}loaded later]`);
      }
    }
    for (const [el] of shut()) unopened.add(el);
    if (cut) break;
  }
  if (clicking && realFetch) {
    window.fetch = realFetch;
    XMLHttpRequest.prototype.send = realSend;
  }
  // Same text, other line breaks: hidden text counts as new only if its words haven't been read in any order of lines.
  const flat = (s) => s.replace(/\s+/g, '').toLowerCase();
  const read = flat(out.join(''));
  const rest = (found) => found.filter((l) => !read.includes(flat(l)));
  add(hidden, rest([...atStart, ...(gone() ? [] : everything())]));
  if (cut)
    out.push(
      '',
      '[Stopped clicking: too many panels. Hidden text above is still complete]',
    );
  return {
    visible: first,
    text: out.join('\n'),
    unopened: [...unopened]
      .map((el) => titleOf(el) || el.getAttribute('aria-label') || '?')
      .slice(0, 10),
  };
}

/**
 * After a visit that ended on another page: what to leave alone next time, or only to watch when it isn't certain which click
 * did it. Changes skip and returns the new suspects, or null when trying again can't help.
 * @param {{ left: string, sure?: boolean, suspects?: string[] }} got @param {string[]} skip @param {string[]} suspects
 */
export function afterLeaving(got, skip, suspects) {
  if (!got.left || skip.includes(got.left)) return null;
  if (!got.sure && !suspects.includes(got.left)) return got.suspects ?? [];
  skip.push(got.left);
  return suspects;
}

/** For Playwright: frame.evaluate(...readAllIn). */
export const readAllIn = [readAll, [OPENED, HIDDEN]];
/**
 * The same, leaving alone what a first try showed takes the visitor to another page, and giving a click that may have done it
 * time to show whether it did. @param {string[]} skip @param {string[]} [suspects]
 */
export const readAllBut = (skip, suspects = []) => [
  readAll,
  [OPENED, HIDDEN, true, skip, suspects],
];
/** The same without clicking, for a page that hangs when something on it is clicked. */
export const readAllUnclicked = [readAll, [OPENED, HIDDEN, false]];
/** For WebDriver BiDi, which takes source text. @param {string[]} skip @param {string[]} [suspects] */
export const readAllSource = (skip, suspects = []) =>
  `(${readAll})(${JSON.stringify([OPENED, HIDDEN, true, skip, suspects])}).then(JSON.stringify)`;
