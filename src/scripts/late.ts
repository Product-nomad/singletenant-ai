// Between two builds a date can pass. Every shown answer carries the day it goes late (data-late-from), so on that day the
// reader sees "Being re-checked" even if the site hasn't been rebuilt, or can't be. A build does the same for good.
import { RECHECKING, RECHECKING_NOTE } from '../lib/late.mjs';

const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/London',
}).format(new Date());
for (const el of document.querySelectorAll<HTMLElement>('[data-late-from]'))
  if ((el.dataset.lateFrom ?? '') <= today) {
    el.textContent = el.tagName === 'DIV' ? RECHECKING_NOTE : RECHECKING;
    delete el.dataset.lateFrom;
  }
const bar = document.querySelector<HTMLElement>('[data-late-bar]');
if (bar && (bar.dataset.lateBar ?? '9') <= today) bar.hidden = false;
