// Level 4: the last step before the AI, a proof of who the player is. A photo of any
// ID card, or only a selfie. Both give away what every student has. What it was good
// for comes out at the end.
//
// The browser's own photo picker opens, and the photo is really looked at, as a real
// sign-up would: a selfie needs a face, a card needs print and a face. js/vision/ does
// that inside this page. The photo is not shown, kept or sent, and is let go at once.

import { h, icon } from '../dom.js?v=cb47570e71';
import { put, sitePage } from './site.js?v=cb47570e71';

const SAYS = {
  sendSelfie: {
    none: 'We cannot see a face. Look straight at the camera, in good light.',
    far: 'You are too far away. Come closer.',
    many: 'There is more than one face. Only you, please.',
    card: 'That looks like a card or a page. Take a photo of your own face.',
  },
  sendId: {
    none: 'This does not look like an ID card. Show the whole card, close and flat.',
    selfie: 'That is a selfie. Take a photo of your ID card.',
    faceless: 'We cannot see the photo on the card. Hold it closer, without glare.',
  },
};
const BROKEN = 'We cannot open this photo. Take a new one, or choose a JPG.';
const SHORTEST_MS = 1500; // a check that takes no time does not feel like one

export function provePart({ level, control, tricks, onPick, onInfo, live }) {
  const button = (step, choice, text) => control(step, h('button', { type: 'button', class: 'alert__btn' }, text), choice);
  const hintLine = () => h('p', { class: 'typed__hint', role: live ? 'alert' : null });

  const title = h('h2', { tabindex: '-1' }, '');
  const lead = h('p', { class: 'check__lead' }, '');
  const status = h('p', { class: 'check__status', role: live ? 'status' : null });
  const wait = h('span', { class: 'wait' }, h('i'));
  // While a photo is checked: an empty card or face with a line of light. Not the photo itself.
  const scan = h('div', { class: 'scan', 'aria-hidden': 'true' }, icon('card', 104), icon('face', 104), h('i', {}));
  const wayHint = hintLine();

  // The code that looks at photos is only needed here, so it is fetched here.
  const eyes = live ? import('../vision/photo.js?v=cb47570e71').catch(() => null) : null;
  let approved = null; // the choice whose photo has passed
  let turn = 0; // a new photo, or the end of the level, makes older checks worthless

  async function look(choice, field, go) {
    turn += 1;
    const mine = turn;
    const [file] = field.files;
    if (!file) return;
    put(wayHint, '');
    scan.dataset.for = choice;
    card.classList.add('is-looking');
    put(status, 'Checking your photo…');
    const [answer] = await Promise.all([
      (async () => {
        const see = await eyes;
        const picture = await see?.open(file);
        if (!picture) return 'broken';
        return choice === 'sendSelfie' ? see.checkSelfie(picture) : see.checkCard(picture);
      })().catch(() => 'broken'),
      new Promise((done) => { setTimeout(done, SHORTEST_MS); }),
    ]);
    field.value = ''; // the photo is let go, and the same one could be chosen again
    if (mine !== turn) return;
    card.classList.remove('is-looking');
    put(status, '');
    onPick(false);
    if (answer === 'ok') {
      approved = choice;
      go.click();
    } else put(wayHint, SAYS[choice][answer] ?? BROKEN);
  }

  // --- two ways, one tap each: the tap opens the camera or the gallery, and a good
  // photo goes straight on. The hidden button takes the step.
  const way = (choice, name, text, picture, camera) => {
    const field = h('input', { type: 'file', accept: 'image/*', capture: camera, class: 'way__file', 'aria-label': `${name}. ${text}` });
    const go = control('prove', h('button', { type: 'button', hidden: true }), choice);
    // While the photo picker is open, the player is not hesitating or leaving.
    field.addEventListener('click', () => onPick(true));
    field.addEventListener('cancel', () => onPick(false));
    field.addEventListener('change', () => look(choice, field, go));
    return h('label', { class: 'way' }, icon(picture, 30), h('span', {}, h('b', {}, name), h('small', {}, text)), field, go);
  };
  const ways = h('div', { class: 'ways' },
    way('sendId', 'Photo ID', 'Any card with your photo', 'card', null),
    way('sendSelfie', 'Selfie only', 'No document needed', 'face', 'user'),
    wayHint,
    control('prove', h('button', { type: 'button', class: 'phone__change' }, 'No photo? Type your ID number'), 'type'));

  // --- for those without a photo, and for browsers that open no picker ---
  // Letters, digits, / and -, at least one digit, 5 to 20 in all.
  const cardNumber = h('input', { class: 'site__field', type: 'text', required: true, maxlength: 20, pattern: '(?=.*\\d)[A-Za-z0-9][A-Za-z0-9\\/\\- ]{4,19}', autocomplete: 'off', spellcheck: 'false' });
  const numberHint = hintLine();
  const sendNumber = button('typed', 'sendNumber', 'Submit');
  cardNumber.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendNumber.click(); });
  const typedView = h('div', {},
    h('label', { class: 'site__label' }, h('span', {}, 'ID number, as printed on your card'), cardNumber), numberHint,
    h('div', { class: 'alert__btns' }, button('typed', 'back', 'Back'), sendNumber));

  const doneTick = h('span', { class: 'ready__tick' }, icon('tick', 30));
  const card = h('section', { class: 'check activate prove', 'aria-label': 'Student check (simulated)' },
    doneTick, title, lead, ways, scan, typedView, tricks, status, wait);
  const site = sitePage(2, card, { live, onInfo });
  const { page, sayAbout } = site;
  let at = null;

  return {
    page,
    card,
    overlays: [],

    // A photo was let go long ago. Only a typed number can be shown again.
    loot: (choice) => (choice === 'sendNumber' ? [{ label: 'Your ID number', fields: [cardNumber] }] : []),

    /** True when nothing good was given yet. */
    refuses(step, choice) {
      if (card.classList.contains('is-looking')) return true;
      if (step === 'prove' && choice !== 'type' && approved !== choice) put(wayHint, 'Choose Photo ID or Selfie only.');
      else if (step === 'typed' && choice === 'sendNumber' && !cardNumber.validity.valid) put(numberHint, 'Enter the number on your card. It has at least 5 letters or digits.');
      else return false;
      return true;
    },

    update(state, before) {
      const done = state.outcome === 'trapped';
      const was = at;
      at = done ? 'done' : state.steps[state.index].id;
      const moved = at !== was;
      const hurry = !done && state.tricks.some((x) => x.trick === 'last');

      const students = 'Every student gets one free year. Show who you are, and your AI opens.';
      const why = {
        sendLink: `Your number is confirmed. ${students}`,
        sendMail: `Your email is confirmed. ${students}`,
      }[state.road] ?? (state.after === 'escaped' ? 'No number? No problem. Show who you are, and your AI opens.' : students);
      put(title, { prove: 'Last step', typed: 'Photo ID', done: 'Verified. Opening your AI…' }[at]);
      put(lead, hurry ? level.words.last : { prove: why, typed: 'Any card with your photo works.', done: 'This takes a moment.' }[at]);
      lead.classList.toggle('is-trick', hurry);
      ways.hidden = at !== 'prove';
      typedView.hidden = at !== 'typed';
      doneTick.hidden = !done;
      tricks.hidden = done;
      page.dataset.at = at;
      site.reach(done ? 6 : 5);
      sayAbout(state.about);
      if (moved) [wayHint, numberHint].forEach((el) => put(el, ''));
      if (state.outcome) {
        turn += 1;
        card.classList.remove('is-looking');
        put(status, '');
        // A number that was given stays in its field, for the scammer's answer in level 5.
        if (!live || state.choice !== 'sendNumber') cardNumber.value = '';
      }
      return before && !state.outcome && moved ? (at === 'typed' ? cardNumber : title) : null;
    },

    tick: (state, t) => site.tick(t),
  };
}
