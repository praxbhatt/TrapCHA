// The links in the header and the footer. They open a sheet on the same page, as a small
// site does it. The texts are what such sites really say: friendly, and never an answer.
// ✕ closes the sheet first, and only then the page.

import { h, icon } from '../dom.js?v=18ffa5afac';
import { aiCards, signRow } from './ais.js?v=18ffa5afac';

const STEPS = [
  ['tick', 'Show that you are human', 'A tick and nine photos.'],
  ['key', 'Get your key', 'One key for each student.'],
  ['chat', 'Confirm who you are', 'By number or by email.'],
  ['card', 'Show that you study', 'One photo is enough.'],
  ['lock', 'Your AI opens', 'All six, for 12 months.'],
];
export const HELP = [
  ['Why is it free?', 'Our partners pay for it, so that students do not have to.'],
  ['Is my data safe?', 'Of course. We take your security very seriously.'],
  ['Why do you need my number or my email?', 'So that every student gets only one free year.'],
  ['Who is behind AI Student Pass?', 'A team of students, for students.'],
  ['Can I talk to somebody?', 'Yes. Our chat opens together with your AI.'],
];
export const LINKS = [['get', 'What you get'], ['how', 'How it works'], ['help', 'Help']];

const PAGES = {
  menu: { title: 'Menu', body: ({ open }) => h('div', { class: 'info__links' }, [...LINKS, ['offer', 'Student offer']].map(([id, name]) => h('button', { type: 'button', onclick: () => open(id) }, name, icon('send', 20)))) },
  home: {
    title: 'Premium AI, free for 12 months',
    body: ({ number }) => [signRow(44), h('ol', { class: 'info__way' }, STEPS.map(([, name], i) => h('li', { class: i + 1 < number ? 'is-done' : i + 1 === number ? 'is-now' : null }, h('i', {}, i + 1 < number ? icon('tick', 16) : String(i + 1)), name)))],
  },
  get: { title: 'Six premium AIs in one pass', body: () => aiCards('info__cards', () => 'Free for 12 months').el },
  how: { title: 'How it works', body: () => h('ol', { class: 'info__how' }, STEPS.map(([sign, name, text]) => h('li', {}, h('i', {}, icon(sign, 24)), h('b', {}, name), h('p', {}, text)))) },
  help: { title: 'Help', body: () => h('div', { class: 'info__help' }, HELP.map(([ask, answer]) => h('details', {}, h('summary', {}, ask), h('p', {}, answer)))) },
  offer: {
    title: 'Student offer',
    body: () => h('div', { class: 'info__offer' },
      h('p', {}, 'Six AIs, 12 months'), h('s', {}, '₹23,988'), h('strong', {}, '₹0'), h('p', {}, 'No card needed. Nothing to pay later.')),
  },
  terms: { title: 'Terms', body: () => h('div', { class: 'info__text' }, h('p', {}, 'One free year for each student.'), h('p', {}, 'We may change the offer at any time.'), h('p', {}, 'By going on, you agree to everything we write here later.')) },
  privacy: { title: 'Privacy', body: () => h('div', { class: 'info__text' }, h('p', {}, 'We collect what we need to run the pass.'), h('p', {}, 'We share it with partners we trust.'), h('p', {}, 'We keep it for as long as we find it useful.')) },
};

/** onOpen(true | false): while somebody reads here, waiting on the page means nothing. */
export function createInfo({ number, onOpen }) {
  const title = h('h2', { tabindex: '-1' }, '');
  const body = h('div', { class: 'info__body' });
  const el = h('section', { class: 'info', hidden: true, role: 'dialog', 'aria-label': 'About this offer' },
    h('div', { class: 'info__sheet' }, title, body,
      h('button', { type: 'button', class: 'info__back', onclick: () => close() }, number === 5 ? 'Back to your AI' : 'Continue')));
  let from = null;

  function open(id) {
    if (el.hidden) from = document.activeElement;
    title.textContent = PAGES[id].title;
    body.replaceChildren(...[PAGES[id].body({ number, open })].flat());
    el.dataset.page = id;
    el.hidden = false;
    el.scrollTop = 0;
    onOpen(true);
    title.focus({ preventScroll: true });
  }
  /** Returns false when nothing was open. */
  function close() {
    if (el.hidden) return false;
    el.hidden = true;
    body.replaceChildren();
    onOpen(false);
    from?.focus?.({ preventScroll: true });
    return true;
  }
  el.addEventListener('click', (e) => {
    if (e.target === el) close();
    else if (!el.hidden) onOpen(true);
  });
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  return { el, open, close };
}
