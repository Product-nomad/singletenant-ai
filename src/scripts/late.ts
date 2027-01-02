// Between two builds a date can pass. Every shown answer carries the day it goes late (data-late-from), so on that day the
// reader sees "Being re-checked" even if the site hasn't been rebuilt, or can't be. A build does the same for good.
import { LATE_NOTICE, RECHECKING, RECHECKING_NOTE } from '../lib/late.mjs';

const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/London',
}).format(new Date());
for (const el of document.querySelectorAll<HTMLElement>('[data-late-from]'))
  if ((el.dataset.lateFrom ?? '') <= today) {
    el.textContent = el.tagName === 'DIV' ? RECHECKING_NOTE : RECHECKING;
    delete el.dataset.lateFrom;
  }
// The notice is written here, on the day, and is never in the page before: an AI tool or search engine reads hidden words as true.
if ((document.body.dataset.lateBar ?? '9') <= today) {
  const bar = document.createElement('p');
  bar.className = 'late-bar';
  bar.textContent = LATE_NOTICE;
  document.querySelector('main')?.before(bar);
}
