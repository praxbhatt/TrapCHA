// Level 3: unlock the AI with a phone number, as any sign-up does it. One field,
// one code by SMS, and on. Nothing tells the player what they gave away: a real
// scammer would not either. It comes out at the end.
//
// The message is drawn here. No SMS is sent. The fields can be typed in, but no code
// reads them. The number the player sees again is the same field, locked. The browser
// says only "empty" or "does not match our made-up code".

import { buzz, unread } from '../alerts.js?v=1afd4879d4';
import { h, icon } from '../dom.js?v=1afd4879d4';
import { put, sitePage } from './site.js?v=1afd4879d4';

const SMS_CODE = '482913';
const COUNTRIES = ['India +91', 'Nepal +977', 'Bangladesh +880', 'Sri Lanka +94', 'UAE +971', 'Singapore +65', 'United Kingdom +44', 'United States +1'];

const minutes = (ms) => `00:${String(Math.ceil(ms / 1000)).padStart(2, '0')}`;

export function activatePart({ device, level, timings, control, tricks, live }) {
  const hintLine = () => h('p', { class: 'typed__hint', role: live ? 'alert' : null });
  const main = (step, choice, text) => control(step, h('button', { type: 'button', class: 'alert__btn act__go' }, text), choice);

  const title = h('h2', { tabindex: '-1' }, '');
  const lead = h('p', { class: 'check__lead' }, '');
  const status = h('p', { class: 'check__status', role: live ? 'status' : null });

  const country = h('select', { class: 'site__field phone__country', 'aria-label': 'Country' }, COUNTRIES.map((c) => h('option', {}, c)));
  const number = h('input', { class: 'site__field', type: 'tel', required: true, autocomplete: 'off', 'aria-label': 'Mobile number' });
  const numberLabel = h('span', { class: 'phone__label' }, '');
  const change = control('sms', h('button', { type: 'button', class: 'phone__change' }, 'Change'), 'back');
  const phone = h('div', { class: 'phone' }, numberLabel, h('div', { class: 'phone__row' }, country, number, change));
  const numberHint = hintLine();
  const ask = main('number', null, 'Send code');
  number.addEventListener('keydown', (e) => { if (e.key === 'Enter') ask.click(); });

  const sms = h('input', { class: 'otp__field', type: 'text', inputmode: 'numeric', required: true, maxlength: 6, pattern: '482913', autocomplete: 'off', 'aria-label': '6-digit code' });
  const smsHint = hintLine();
  const send = main('sms', 'send', 'Confirm');
  // The right code goes on by itself, as many sites do it. Enter and the button work too.
  sms.addEventListener('keyup', (e) => { if (e.key === 'Enter' || sms.validity.valid) send.click(); });
  const resendIn = h('span', {}, '');
  const resend = h('button', { type: 'button', class: 'phone__change' }, 'Resend code');
  const smsView = h('div', { class: 'otp' },
    h('div', { class: 'otp__cells' }, sms), smsHint,
    h('p', { class: 'otp__again' }, 'No code yet?', resendIn, resend), send);

  const doneTick = h('span', { class: 'ready__tick' }, icon('tick', 30));
  const card = h('section', { class: 'check activate', 'aria-label': 'Sign-up page (simulated)' },
    doneTick, title, lead, phone, numberHint, ask, smsView, tricks, status);
  const { page, sayAbout } = sitePage(1, card);

  const message = h('div', { class: 'notice', hidden: true },
    h('span', { class: 'notice__app' }, icon('message', 20)),
    h('span', { class: 'notice__body' },
      h('span', { class: 'notice__head' }, h('b', {}, 'CHATAPP'), h('span', {}, 'Messages · now')),
      h('span', { class: 'notice__text' }, `${SMS_CODE} is your chat app login code. Do not share it with anyone.`)));
  const tray = h('div', { class: 'tray', role: live ? 'log' : null, 'aria-label': 'Messages (simulated)' }, message);

  let at = null;
  let sentAt = 0; // when the last SMS was "sent", on the clock of the round
  let clock = 0;
  const arrive = () => {
    if (!message.hidden) return;
    message.hidden = false;
    if (!live) return;
    buzz();
    unread(1);
  };
  resend.addEventListener('click', () => {
    if (at !== 'sms') return;
    sentAt = clock;
    message.hidden = true;
  });

  return {
    page,
    card,
    overlays: [tray],

    /** True when the page sends the player back to a field. */
    refuses(step, choice) {
      const need = step === 'number' ? [number, numberHint, 'Enter your mobile number first.']
        : choice === 'send' ? [sms, smsHint, 'That code is not right. Type the 6 digits from the message.'] : null;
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

      put(title, { number: 'Unlock your AI', sms: 'Enter the 6-digit code', done: 'Number confirmed' }[at]);
      const why = {
        trapped: 'You have your key. It works for one student only, so confirm your mobile number.',
        escaped: 'Sorry about the queue. We removed it, and your key is ready. Confirm your mobile number.',
      }[state.after] ?? 'Your key works for one student only, so confirm your mobile number.';
      put(lead, hurry ? level.words.last : { number: why, sms: '', done: 'One more step.' }[at]);
      lead.hidden = !lead.textContent;
      lead.classList.toggle('is-trick', hurry);
      put(numberLabel, at === 'sms' ? 'Code sent to' : 'Mobile number');
      put(status, state.busy ? 'Sending your code…' : '');
      sayAbout(state.about);

      const editable = at === 'number' && !state.busy;
      number.readOnly = !editable;
      country.inert = !editable;
      phone.classList.toggle('is-fixed', at === 'sms');
      phone.hidden = done;
      change.hidden = at !== 'sms';
      ask.hidden = !editable;
      smsView.hidden = at !== 'sms';
      doneTick.hidden = !done;
      tricks.hidden = done;
      page.dataset.at = at;

      // The phone keyboard closes now, so that the message is not pushed off the screen.
      if (live && state.busy && document.activeElement === number) number.blur();

      if (moved) {
        [numberHint, smsHint].forEach((el) => put(el, ''));
        message.hidden = true;
        sentAt = state.since + state.steps[0].busyMs;
        if (live) unread(0);
        else if (at === 'sms') arrive();
      }
      if (state.outcome) {
        [number, sms].forEach((field) => { field.value = ''; });
        if (live) unread(0);
      }

      if (!before || state.outcome || state.busy || !moved) return null;
      // A phone keyboard must not jump up before the player has seen the message.
      return at === 'number' ? number : device === 'laptop' ? sms : title;
    },

    tick(state, t) {
      clock = t;
      if (!live || state.outcome || state.busy || at !== 'sms') return;
      if (t - sentAt >= timings.messageDelayMs) arrive();
      const left = Math.max(0, timings.resendMs - (t - sentAt));
      put(resendIn, left > 0 ? ` Resend in ${minutes(left)}` : '');
      resend.hidden = left > 0;
    },
  };
}
