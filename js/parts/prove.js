// Level 4: "prove that you are a student", with a photo of the ID card or only a
// selfie. Both give away what every student has, also with an empty bank account.
//
// The browser's own photo picker opens, so it feels real. No code opens, reads,
// keeps or sends the photo. The page learns only whether a field is empty. The
// loan form at the end shows the very same field, so the player sees the file
// name there, drawn by the browser. The fields are emptied when the story goes on.

import { unread } from '../alerts.js?v=7af6aa9cae';
import { h, icon } from '../dom.js?v=7af6aa9cae';
import { playAfter, put, sitePage } from './site.js?v=7af6aa9cae';

// The first instalment: the 5th of next month.
const dueDate = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export function provePart({ device, level, timings, control, tricks, onPick, live }) {
  const scenes = level.versions[device].endings;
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
  const { page, sayAbout } = sitePage([{ name: 'Get key', done: true }, { name: 'Activate', done: true }, { name: 'Student check' }], card);

  // --- what comes after: a loan nobody asked for ---
  const last = h('div', { class: 'notice', hidden: true });
  const tray = h('div', { class: 'tray', role: live ? 'log' : null, 'aria-label': 'Notifications (simulated)' }, last);
  const proof = h('dd', { class: 'loan__proof' });
  const amount = h('h2', {}, '');
  const emi = h('dd', {}, '');
  const answer = h('p', { class: 'loan__answer', role: live ? 'status' : null }, '');
  const notMine = h('button', { type: 'button', class: 'alert__btn is-next' }, 'I did not take this loan');
  const loan = h('section', { class: 'app loan', hidden: true, tabindex: '-1', 'aria-label': 'A loan in your name (simulated)' },
    h('div', { class: 'chat__head' }, icon('card', 22), h('h2', {}, 'Loan app')),
    h('div', { class: 'loan__body' },
      amount,
      h('dl', {},
        h('div', {}, h('dt', {}, 'Who must pay it back'), h('dd', {}, 'You')),
        h('div', {}, h('dt', {}, 'Proof used'), proof),
        h('div', {}, h('dt', {}, 'Money sent to'), h('dd', {}, 'Account ending 4471')),
        h('div', {}, h('dt', {}, 'First payment'), emi)),
      answer, notMine));
  const fillLoan = (scene) => {
    put(amount, `${scene.amount} loan approved`);
    put(emi, `${scene.emi} on ${dueDate()}`);
    put(answer, 'You never asked for it. The money is already gone.');
  };

  const fields = [cardPhoto.field, selfie.field, cardNumber];
  const empty = () => fields.forEach((field) => { field.value = ''; });
  let at = null;

  return {
    page,
    card,
    overlays: [loan, tray],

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
        trapped: 'We saw unusual activity on your account. Prove that you are a student to unlock it.',
        escaped: 'No number? No problem. Prove that you are a student, and keep your free year.',
      }[state.after] ?? 'This offer is for students only. Prove that you are one.';
      put(title, { prove: 'Your pass is on hold', typed: 'College ID', done: live ? 'Checking…' : 'You are verified' }[at]);
      put(lead, hurry ? level.words.last : {
        prove: why, typed: 'Any college or school card works.', done: live ? 'This takes a moment.' : 'Your pass is active again.',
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

      // In the replay the end is a still picture, without the player's file.
      if (done && !live && moved) {
        fillLoan(scenes[state.choice].scene);
        put(proof, state.choice === 'sendSelfie' ? 'Your selfie' : 'Your college ID');
        loan.hidden = false;
      }
      return before && !state.outcome && moved ? (at === 'typed' ? cardNumber : title) : null;
    },

    /** Live only: what the player sees after the trap has closed. */
    playEnding(choice, { timers, onDone }) {
      const { scene } = scenes[choice];
      const beat = timings.loan;
      // The same field the player filled in, now on the loan form.
      const used = [selfie.field, cardPhoto.field].find((field) => field.validity.valid) ?? cardNumber;
      const checked = timers.set(() => {
        put(title, 'You are verified');
        put(lead, 'Your pass is active again.');
        doneTick.hidden = false;
        wait.hidden = true;
      }, beat.checkMs);
      const stop = playAfter({
        scene, last, beat, timers, startMs: beat.checkMs,
        onDone: () => {
          empty();
          onDone();
        },
        open(later) {
          fillLoan(scene);
          used.inert = true;
          proof.replaceChildren(used);
          loan.hidden = false;
          notMine.focus({ preventScroll: true });
          notMine.addEventListener('click', () => {
            notMine.setAttribute('aria-disabled', 'true');
            notMine.classList.remove('is-next');
            put(answer, 'Checking…');
            later(() => put(answer, scene.refusal), beat.checkMs);
          }, { once: true });
        },
      });
      return () => {
        timers.clear(checked);
        stop();
        empty();
        unread(0);
      };
    },
  };
}
