// Level 3: unlock the AI with a phone number, as any sign-up does it. One field,
// one code, and on. But the code belongs to the "link a device" page of the player's
// chat app: who types it in there, lets the scammer's computer into the account.
// Nothing on the page says so. A real scammer would not either. It comes out at the end.
//
// The message and the chat app are drawn here. Nothing is sent and no app is touched.
// The fields can be typed in, but no code reads them. The number the player sees again
// is the same field, locked. The browser says only "empty" or "does not match our
// made-up code".

import { buzz, unread } from '../alerts.js?v=962a46407f';
import { h, icon } from '../dom.js?v=962a46407f';
import { put, sitePage } from './site.js?v=962a46407f';

const LINK_CODE = '48291375';
const COUNTRIES = ['India +91', 'Nepal +977', 'Bangladesh +880', 'Sri Lanka +94', 'UAE +971', 'Singapore +65', 'United Kingdom +44', 'United States +1'];

export function activatePart({ level, timings, control, tricks, live }) {
  const hintLine = () => h('p', { class: 'typed__hint', role: live ? 'alert' : null });
  const button = (step, choice, text, look = '') => control(step, h('button', { type: 'button', class: `alert__btn ${look}` }, text), choice);

  const title = h('h2', { tabindex: '-1' }, '');
  const lead = h('p', { class: 'check__lead' }, '');
  const status = h('p', { class: 'check__status', role: live ? 'status' : null });

  // --- on the page: the number, and then the code ---
  const country = h('select', { class: 'site__field phone__country', 'aria-label': 'Country' }, COUNTRIES.map((c) => h('option', {}, c)));
  const number = h('input', { class: 'site__field', type: 'tel', required: true, autocomplete: 'off', 'aria-label': 'Mobile number' });
  const numberLabel = h('span', { class: 'phone__label' }, '');
  const change = control('open', h('button', { type: 'button', class: 'phone__change' }, 'Change'), 'back');
  const phone = h('div', { class: 'phone' }, numberLabel, h('div', { class: 'phone__row' }, country, number, change));
  const pageHint = hintLine();
  const ask = button('number', null, 'Get code', 'act__go');
  number.addEventListener('keydown', (e) => { if (e.key === 'Enter') ask.click(); });
  // Two halves without a space between them, so that a copied code fits the field too.
  const code = h('div', { class: 'code' }, h('span', {}, 'Your code'), h('strong', {}, h('b', {}, LINK_CODE.slice(0, 4)), h('b', {}, LINK_CODE.slice(4))));

  const doneTick = h('span', { class: 'ready__tick' }, icon('tick', 30));
  const card = h('section', { class: 'check activate', 'aria-label': 'Sign-up page (simulated)' },
    doneTick, title, lead, code, phone, pageHint, ask, tricks, status);
  const { page, sayAbout } = sitePage(1, card);

  // --- the chat app: a message first, and behind it the field for the code. It tells
  // the truth, as a real app does: this is for linking a device.
  const appHead = (right) => h('span', { class: 'notice__head' }, h('b', {}, 'CHATAPP'), h('span', {}, right));
  const message = control('open', h('button', { type: 'button', class: 'notice', hidden: true },
    h('span', { class: 'notice__app' }, icon('chat', 20)),
    h('span', { class: 'notice__body' }, appHead('now'),
      h('span', { class: 'notice__text' }, 'Link a new device? Tap to enter the code.'))), 'open');
  const field = h('input', { class: 'otp__field', type: 'text', inputmode: 'numeric', required: true, maxlength: 8, pattern: LINK_CODE, autocomplete: 'off', 'aria-label': '8-digit code' });
  const appHint = hintLine();
  const send = button('link', 'send', 'Link device');
  // The right code goes on by itself, as the real apps do it. Enter and the button work too.
  field.addEventListener('keyup', (e) => { if (e.key === 'Enter' || field.validity.valid) send.click(); });
  const app = h('section', { class: 'notice linker', hidden: true, 'aria-label': 'Chat app (simulated)' },
    h('span', { class: 'notice__app' }, icon('chat', 20)),
    h('div', { class: 'notice__body' }, appHead('Link a new device'),
      h('p', { class: 'notice__text' }, 'Enter the code shown on the other device. It can then read and send your messages.')),
    h('div', { class: 'otp' }, h('div', { class: 'otp__cells' }, field), appHint,
      h('div', { class: 'alert__btns' }, button('link', 'back', 'Cancel'), send)));
  const tray = h('div', { class: 'tray', role: live ? 'log' : null, 'aria-label': 'Messages (simulated)' }, message, app);

  let at = null;
  let sentAt = 0; // when the message was "sent", on the clock of the round
  const arrive = (isNews) => {
    if (!message.hidden) return;
    message.hidden = false;
    if (!live) return;
    if (isNews) buzz();
    unread(1);
  };

  return {
    page,
    card,
    overlays: [tray],

    /** True when the page sends the player back to a field. */
    refuses(step, choice) {
      if (step === 'open' && choice === 'open' && message.hidden) {
        put(pageHint, 'Wait for the message from your chat app.');
        return true;
      }
      const need = step === 'number' ? [number, pageHint, 'Enter your mobile number first.']
        : step === 'link' && choice === 'send' ? [field, appHint, 'Wrong code. Check it on the other device.'] : null;
      if (!need || need[0].validity.valid) return false;
      put(need[1], need[2]);
      need[0].focus({ preventScroll: true });
      return true;
    },

    update(state, before) {
      const done = state.outcome === 'trapped';
      const was = at;
      at = done ? 'done' : state.busy ? 'number' : state.steps[state.index].id;
      const moved = at !== was;
      const hurry = !done && !state.busy && state.tricks.some((x) => x.trick === 'last');

      put(title, { number: 'Unlock your AI', open: 'Confirm in your chat app', link: 'Confirm in your chat app', done: 'Number confirmed' }[at]);
      const why = {
        trapped: 'You have your key. It works for one student only, so confirm your mobile number.',
        escaped: 'Sorry about the queue. We removed it, and your key is ready. Confirm your mobile number.',
      }[state.after] ?? 'Your key works for one student only, so confirm your mobile number.';
      put(lead, hurry ? level.words.last : { number: why, open: 'We sent a message to your chat app. Open it and enter this code.', link: '', done: 'One more step.' }[at]);
      lead.hidden = !lead.textContent;
      lead.classList.toggle('is-trick', hurry);
      put(numberLabel, at === 'open' ? 'Message sent to' : 'Mobile number');
      put(status, state.busy ? 'Getting your code…' : '');
      sayAbout(state.about);

      const editable = at === 'number' && !state.busy;
      number.readOnly = !editable;
      country.inert = !editable;
      phone.classList.toggle('is-fixed', at === 'open');
      phone.hidden = at === 'link' || done;
      change.hidden = at !== 'open';
      ask.hidden = !editable;
      code.hidden = at !== 'open' && at !== 'link';
      app.hidden = at !== 'link';
      doneTick.hidden = !done;
      tricks.hidden = done;
      page.dataset.at = at;

      // The phone keyboard closes now, so that the message is not pushed off the screen.
      if (live && state.busy && document.activeElement === number) number.blur();

      if (moved) {
        [pageHint, appHint].forEach((el) => put(el, ''));
        message.hidden = true;
        if (live) unread(0);
        if (at === 'open') {
          // Back from the app, the message is still there.
          if (!live || was === 'link') arrive(false);
          else sentAt = state.since + state.steps[0].busyMs;
        }
        if (at !== 'link') field.value = '';
      }
      if (state.outcome) {
        [number, field].forEach((el) => { el.value = ''; });
        message.hidden = true;
        app.hidden = true;
        if (live) unread(0);
      }

      if (!before || state.outcome || state.busy || !moved) return null;
      // A phone keyboard must not jump up before the player has seen the message.
      return { number, open: title, link: field }[at];
    },

    tick(state, t) {
      if (!live || state.outcome || state.busy || at !== 'open') return;
      if (t - sentAt < timings.messageDelayMs || !message.hidden) return;
      arrive(true);
      put(pageHint, '');
    },
  };
}
