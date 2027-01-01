// Level 4: "prove that you are a student", with a photo of the ID card or only a
// selfie. Both give away what every student has, also with an empty bank account.
//
// The browser's own photo picker opens, so it feels real. No code opens, reads,
// keeps or sends the photo. The page learns only whether a field is empty. The
// loan form at the end shows the very same field, so the player sees the file
// name there, drawn by the browser. The fields are emptied when the story goes on.

import { unread } from '../alerts.js?v=c3e7152d2b';
import { h, icon } from '../dom.js?v=c3e7152d2b';
import { playAfter, put, sitePage } from './site.js?v=c3e7152d2b';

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

  // --- choose how ---
  const way = (choice, name, text, picture) => control('prove', h('button', { type: 'button', class: 'way' },
    icon(picture, 28), h('span', {}, h('b', {}, name), h('small', {}, text))), choice);
  const ways = h('div', { class: 'ways' },
    way('id', 'College ID', 'Photo of the card. Takes 10 seconds.', 'card'),
    way('selfie', 'Selfie only', 'No document needed.', 'face'));

  // --- a photo of the card, or its number ---
  const cardPhoto = h('input', { type: 'file', accept: 'image/*', required: true, class: 'drop__file', 'aria-label': 'Photo of your college ID' });
  const cardNumber = h('input', { class: 'site__field', type: 'text', required: true, autocomplete: 'off', spellcheck: 'false' });
  const idHint = hintLine();
  const drop = (field, picture, ask, look = '') => h('label', { class: `drop ${look}` },
    h('span', { class: 'drop__icon' }, icon(picture, 34)), h('b', { class: 'drop__ask' }, ask), h('b', { class: 'drop__ok' }, icon('tick', 20), 'Photo added'), field);
  const idView = h('div', {},
    drop(cardPhoto, 'card', 'Add a photo of your college ID'),
    h('label', { class: 'site__label' }, h('span', {}, 'No photo now? Type the ID number'), cardNumber), idHint,
    h('div', { class: 'alert__btns' }, button('id', 'back', 'Back'), button('id', 'sendId', 'Submit')));

  // --- only the face. On a phone this opens the front camera. ---
  const selfie = h('input', { type: 'file', accept: 'image/*', capture: 'user', required: true, class: 'drop__file', 'aria-label': 'Your selfie' });
  const selfieHint = hintLine();
  const selfieView = h('div', {},
    drop(selfie, 'face', device === 'phone' ? 'Take a selfie' : 'Add a selfie', 'drop--face'), selfieHint,
    h('div', { class: 'alert__btns' }, button('selfie', 'back', 'Back'), button('selfie', 'sendSelfie', 'Submit')));

  const doneTick = h('span', { class: 'ready__tick' }, icon('tick', 30));
  const wait = h('span', { class: 'wait' }, h('i'));
  const card = h('section', { class: 'check activate prove', 'aria-label': 'Student check (simulated)' },
    doneTick, wait, title, lead, ways, idView, selfieView, tricks, status);
  const { page, sayAbout } = sitePage([{ name: 'Get key', done: true }, { name: 'Activate', done: true }, { name: 'Student check' }], card);

  // While the photo picker or the camera is open, the player is not hesitating or leaving.
  [cardPhoto, selfie].forEach((field) => {
    field.addEventListener('click', () => onPick(true));
    field.addEventListener('change', () => {
      onPick(false);
      [idHint, selfieHint].forEach((el) => put(el, ''));
    });
    field.addEventListener('cancel', () => onPick(false));
  });

  // --- what comes after: a loan nobody asked for ---
  const ping = h('button', { type: 'button', class: 'notice', hidden: true });
  const last = h('div', { class: 'notice', hidden: true });
  const tray = h('div', { class: 'tray', role: live ? 'log' : null, 'aria-label': 'Notifications (simulated)' }, ping, last);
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
        h('div', {}, h('dt', {}, 'Money sent to'), h('dd', {}, 'New account ending 4471')),
        h('div', {}, h('dt', {}, 'First payment'), emi)),
      answer, notMine));
  const fillLoan = (scene) => {
    put(amount, `${scene.amount} loan approved`);
    put(emi, `${scene.emi} on ${dueDate()}`);
    put(answer, 'You never asked for it. The money is already gone.');
  };

  const fields = [cardPhoto, cardNumber, selfie];
  const empty = () => fields.forEach((field) => { field.value = ''; });
  let at = null;

  return {
    page,
    card,
    overlays: [loan, tray],

    /** True when nothing was given yet. */
    refuses(step, choice) {
      const missing = (field) => !field.validity.valid;
      if (choice === 'sendId' && missing(cardPhoto) && missing(cardNumber)) put(idHint, 'Add a photo of your ID, or type its number.');
      else if (choice === 'sendSelfie' && missing(selfie)) put(selfieHint, 'Add a selfie first.');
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
      put(title, { prove: 'Your pass is on hold', id: 'College ID', selfie: 'Selfie', done: live ? 'Checking your photo…' : 'You are verified' }[at]);
      put(lead, hurry ? level.words.last : {
        prove: why, id: 'Any college or school card works.', selfie: 'Look straight at the camera.', done: live ? 'This takes a moment.' : 'Your pass is active again.',
      }[at]);
      lead.classList.toggle('is-trick', hurry);
      ways.hidden = at !== 'prove';
      idView.hidden = at !== 'id';
      selfieView.hidden = at !== 'selfie';
      doneTick.hidden = !done || live;
      wait.hidden = !done || !live;
      tricks.hidden = done;
      page.dataset.at = at;
      sayAbout(state.about);
      if (moved) [idHint, selfieHint].forEach((el) => put(el, ''));
      if (state.outcome === 'escaped') empty();

      // In the replay the end is a still picture, without the player's file.
      if (done && !live && moved) {
        fillLoan(scenes[state.choice].scene);
        put(proof, state.choice === 'sendSelfie' ? 'Your selfie' : 'Your college ID');
        loan.hidden = false;
      }
      return before && !state.outcome && moved ? title : null;
    },

    /** Live only: what the player sees after the trap has closed. */
    playEnding(choice, { timers, onDone }) {
      const { scene } = scenes[choice];
      const beat = timings.ending;
      // The same field the player filled in, now on the loan form.
      const used = choice === 'sendSelfie' ? selfie : cardPhoto.validity.valid ? cardPhoto : cardNumber;
      const checked = timers.set(() => {
        put(title, 'You are verified');
        put(lead, 'Your pass is active again.');
        doneTick.hidden = false;
        wait.hidden = true;
      }, beat.checkMs);
      const stop = playAfter({
        scene, ping, last, beat, timers, startMs: beat.checkMs,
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
