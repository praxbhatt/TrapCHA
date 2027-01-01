// Level 4: the last step before the AI, a proof that the player is a student. A
// photo of the ID card, or only a selfie. Both give away what every student has.
// The page says thank you and goes on. What it was good for comes out at the end.
//
// The browser's own photo picker opens, so it feels real. No code opens, reads,
// keeps or sends the photo. The page learns only whether a field is empty, and
// empties it when the story goes on.

import { h, icon } from '../dom.js?v=1afd4879d4';
import { put, sitePage } from './site.js?v=1afd4879d4';

export function provePart({ level, timings, control, tricks, onPick, live }) {
  const button = (step, choice, text) => control(step, h('button', { type: 'button', class: 'alert__btn' }, text), choice);
  const hintLine = () => h('p', { class: 'typed__hint', role: live ? 'alert' : null });

  const title = h('h2', { tabindex: '-1' }, '');
  const lead = h('p', { class: 'check__lead' }, '');
  const status = h('p', { class: 'check__status', role: live ? 'status' : null });

  // --- two ways, one tap each: the tap opens the camera or the gallery, and the
  // chosen photo goes straight on. The hidden button takes the step.
  const way = (choice, name, text, picture, look) => {
    const field = h('input', { type: 'file', accept: 'image/*', capture: look, required: true, class: 'way__file', 'aria-label': `${name}. ${text}` });
    const go = control('prove', h('button', { type: 'button', hidden: true }), choice);
    // While the photo picker is open, the player is not hesitating or leaving.
    field.addEventListener('click', () => onPick(true));
    field.addEventListener('cancel', () => onPick(false));
    field.addEventListener('change', () => {
      onPick(false);
      if (field.validity.valid) go.click();
    });
    return { field, el: h('label', { class: 'way' }, icon(picture, 30), h('span', {}, h('b', {}, name), h('small', {}, text)), field, go) };
  };
  const cardPhoto = way('sendId', 'College ID', 'Take a photo of the card', 'card', null);
  const selfie = way('sendSelfie', 'Selfie only', 'No document needed', 'face', 'user');
  const wayHint = hintLine();
  const ways = h('div', { class: 'ways' }, cardPhoto.el, selfie.el, wayHint,
    control('prove', h('button', { type: 'button', class: 'phone__change' }, 'No photo? Type your ID number'), 'type'));

  // --- for those without a photo, and for browsers that open no picker ---
  const cardNumber = h('input', { class: 'site__field', type: 'text', required: true, autocomplete: 'off', spellcheck: 'false' });
  const numberHint = hintLine();
  const sendNumber = button('typed', 'sendId', 'Submit');
  cardNumber.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendNumber.click(); });
  const typedView = h('div', {},
    h('label', { class: 'site__label' }, h('span', {}, 'ID number'), cardNumber), numberHint,
    h('div', { class: 'alert__btns' }, button('typed', 'back', 'Back'), sendNumber));

  const doneTick = h('span', { class: 'ready__tick' }, icon('tick', 30));
  const wait = h('span', { class: 'wait' }, h('i'));
  const card = h('section', { class: 'check activate prove', 'aria-label': 'Student check (simulated)' },
    doneTick, wait, title, lead, ways, typedView, tricks, status);
  const { page, sayAbout } = sitePage(2, card);

  const fields = [cardPhoto.field, selfie.field, cardNumber];
  const empty = () => fields.forEach((field) => { field.value = ''; });
  let at = null;

  return {
    page,
    card,
    overlays: [],

    /** True when nothing was given yet. */
    refuses(step, choice) {
      const missing = (field) => !field.validity.valid;
      if (step === 'prove' && choice === 'sendId' && missing(cardPhoto.field)) put(wayHint, 'Choose College ID or Selfie only.');
      else if (step === 'typed' && choice === 'sendId' && missing(cardNumber)) put(numberHint, 'Type your ID number first.');
      else return false;
      return true;
    },

    update(state, before) {
      const done = state.outcome === 'trapped';
      const was = at;
      at = done ? 'done' : state.steps[state.index].id;
      const moved = at !== was;
      const hurry = !done && state.tricks.some((x) => x.trick === 'last');

      const why = {
        trapped: 'This AI is for students only. Show that you are one, and it opens.',
        escaped: 'No number? No problem. Show that you are a student, and your AI opens.',
      }[state.after] ?? 'This AI is for students only. Show that you are one.';
      put(title, { prove: 'Last step', typed: 'College ID', done: live ? 'Checking…' : 'Verified. Opening your AI…' }[at]);
      put(lead, hurry ? level.words.last : {
        prove: why, typed: 'Any college or school card works.', done: live ? 'This takes a moment.' : 'This takes a moment.',
      }[at]);
      lead.classList.toggle('is-trick', hurry);
      ways.hidden = at !== 'prove';
      typedView.hidden = at !== 'typed';
      doneTick.hidden = !done || live;
      wait.hidden = !done || !live;
      tricks.hidden = done;
      page.dataset.at = at;
      sayAbout(state.about);
      if (moved) [wayHint, numberHint].forEach((el) => put(el, ''));
      if (state.outcome === 'escaped') empty();

      return before && !state.outcome && moved ? (at === 'typed' ? cardNumber : title) : null;
    },

    /** Live only: a short check, and the AI opens. */
    playEnding(choice, { timers, onDone }) {
      const checked = timers.set(() => {
        put(title, 'Verified. Opening your AI…');
        doneTick.hidden = false;
        wait.hidden = true;
      }, timings.checkMs);
      const end = timers.set(() => {
        empty();
        onDone();
      }, timings.checkMs + timings.endHoldMs);
      return () => {
        timers.clear(checked);
        timers.clear(end);
        empty();
      };
    },
  };
}
