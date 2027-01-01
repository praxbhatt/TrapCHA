// Level 3: activate the key with a phone number, and two roads out of it.
// "Chat app": the page shows a code, and the player types it into the chat app.
// "SMS": the chat app sends its login code, and the player types it into the page.
// Both are drawn here. No message is sent and no chat app is opened.
//
// The fields can be typed in, but no code reads them. The number the player sees
// again on the next screen is the same field, still on the page. The browser says
// only "empty" or "does not match our made-up code". All fields are emptied at the end.

import { buzz, unread } from '../alerts.js?v=7af6aa9cae';
import { h, icon } from '../dom.js?v=7af6aa9cae';
import { arrive, noticeParts, playAfter, put, sitePage } from './site.js?v=7af6aa9cae';

const SITE_CODE = 'K7MQ-2XWD';
const SMS_CODE = '482913';
const COUNTRIES = ['India +91', 'Nepal +977', 'Bangladesh +880', 'Sri Lanka +94', 'UAE +971', 'Singapore +65', 'United Kingdom +44', 'United States +1'];

const minutes = (ms) => `00:${String(Math.ceil(ms / 1000)).padStart(2, '0')}`;

export function activatePart({ device, level, timings, control, tricks, live }) {
  const scenes = level.versions[device].endings;
  const button = (step, choice, text, look = 'alert__btn') => control(step, h('button', { type: 'button', class: look }, text), choice);
  const hintLine = () => h('p', { class: 'typed__hint', role: live ? 'alert' : null });
  // Enter goes the way the page wants, like a real form.
  const enter = (field, go) => field.addEventListener('keydown', (e) => { if (e.key === 'Enter') go.click(); });

  // ----- the page: a whole activation page, as a real site has one -----
  const title = h('h2', { tabindex: '-1' }, '');
  const lead = h('p', { class: 'check__lead' }, '');
  const status = h('p', { class: 'check__status', role: live ? 'status' : null });

  // The number stays on the page for the whole way, so the player meets it again.
  const country = h('select', { class: 'site__field phone__country', 'aria-label': 'Country' }, COUNTRIES.map((c) => h('option', {}, c)));
  const number = h('input', { class: 'site__field', type: 'tel', required: true, autocomplete: 'off', 'aria-label': 'Mobile number' });
  const numberLabel = h('span', { class: 'phone__label' }, '');
  const change = { app: button('app', 'back', 'Change', 'phone__change'), sms: button('sms', 'back', 'Change', 'phone__change') };
  const phone = h('div', { class: 'phone' }, numberLabel, h('div', { class: 'phone__row' }, country, number, change.app, change.sms));
  const numberHint = hintLine();
  const useApp = button('number', 'app', 'Use chat app');
  enter(number, useApp);
  const numberBtns = h('div', { class: 'alert__btns alert__btns--even' }, button('number', 'sms', 'Code by SMS'), useApp);

  const codeView = h('p', { class: 'bigcode' }, h('span', {}, 'Your code'), h('strong', {}, SITE_CODE));

  const sms = h('input', { class: 'otp__field', type: 'text', inputmode: 'numeric', required: true, maxlength: 6, pattern: '482913', autocomplete: 'off', 'aria-label': '6-digit code' });
  const smsHint = hintLine();
  const send = button('sms', 'send', 'Verify and activate');
  enter(sms, send);
  const resendIn = h('span', {}, '');
  const resend = h('button', { type: 'button', class: 'phone__change' }, 'Resend code');
  const smsView = h('div', { class: 'otp' },
    h('div', { class: 'otp__cells' }, sms), smsHint,
    h('p', { class: 'otp__again' }, 'No code yet?', resendIn, resend), send);

  const doneTick = h('span', { class: 'ready__tick' }, icon('tick', 30));
  const card = h('section', { class: 'check activate', 'aria-label': 'Activation page (simulated)' },
    doneTick, title, lead, codeView, phone, numberHint, numberBtns, smsView, tricks, status);
  const { page, sayAbout } = sitePage([{ name: 'Verify', done: true }, { name: 'Get key', done: true }, { name: 'Activate' }], card);

  // ----- what comes from outside the page: messages and the chat app -----
  const ask = control('app', h('button', { type: 'button', class: 'notice' }, noticeParts('chat', 'Link a new device?', 'Tap to enter the code.')), 'open');
  const message = h('div', { class: 'notice' }, noticeParts('sms', 'CHATAPP', `${SMS_CODE} is your chat app login code. Do not share it with anyone.`));
  const ping = h('button', { type: 'button', class: 'notice' });
  const last = h('div', { class: 'notice' });
  const tray = h('div', { class: 'tray', role: live ? 'log' : null, 'aria-label': 'Notifications (simulated)' }, ask, message, ping, last);

  const code = h('input', { class: 'site__field typed__code', type: 'text', required: true, pattern: '\\s*[Kk]7[Mm][Qq][\\s\\-]?2[Xx][Ww][Dd]\\s*', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
  const codeHint = hintLine();
  const confirm = button('code', 'confirm', 'Confirm');
  enter(code, confirm);
  const chat = h('section', { class: 'chat', 'aria-label': 'Chat app (simulated)' },
    h('div', { class: 'chat__head' }, icon('chat', 22), h('h2', {}, 'Chat app')),
    h('div', { class: 'chat__body' },
      h('label', { class: 'site__label' }, h('span', {}, 'Enter the code to link a new device'), code), codeHint,
      h('div', { class: 'alert__btns alert__btns--even' }, button('code', 'back', 'Cancel'), confirm)));
  // On a phone the chat app opens right under the code, so that both stay above the keyboard.
  if (device === 'phone') card.append(chat);

  // ----- the end: the account does things by itself -----
  const thread = h('ol', { class: 'thread' });
  const typing = h('p', { class: 'talk__state' }, 'online');
  const talk = h('section', { class: 'app', hidden: true, tabindex: '-1', 'aria-label': 'Your chat with Mom (simulated)' },
    h('div', { class: 'chat__head' }, h('span', { class: 'talk__face' }, 'M'), h('div', {}, h('h2', {}, 'Mom'), typing)),
    thread, h('p', { class: 'talk__write', 'aria-hidden': 'true' }, 'Message'));
  // A message from the other device says so, as some chat apps do. It is the one clear sign.
  const bubble = ({ me, other, text }) => h('li', { class: me ? 'is-me' : null }, other ? h('small', { class: 'thread__from' }, 'Sent from another computer') : null, text, me ? h('span', { class: 'thread__ticks' }, icon('tick', 13), icon('tick', 13)) : null);

  const again = h('button', { type: 'button', class: 'alert__btn is-next' }, 'Log in again');
  const lockText = h('p', { role: live ? 'status' : null }, '');
  const lock = h('section', { class: 'app', hidden: true, tabindex: '-1', 'aria-label': 'Chat app, logged out (simulated)' },
    h('div', { class: 'chat__head' }, icon('chat', 22), h('h2', {}, 'Chat app')),
    h('div', { class: 'lock' }, h('h2', {}, 'You are logged out'), lockText, again));

  const fields = [number, sms, code];
  const hints = [numberHint, smsHint, codeHint];
  // Which field each button needs, and what the page says when it is not right.
  const needs = {
    'number:app': [number, numberHint, 'Enter your mobile number first.'],
    'number:sms': [number, numberHint, 'Enter your mobile number first.'],
    'code:confirm': [code, codeHint, 'That code is not right. Type the code from the page.'],
    'sms:send': [sms, smsHint, 'That code is not right. Type the 6 digits from the message.'],
  };

  // A message takes a moment to arrive, and then the phone really buzzes.
  let at = null;
  let shownAt = 0; // when this screen opened, on the clock of the round
  let sentAt = 0; // when the last SMS was "sent"
  let clock = 0;
  const show = (el) => {
    if (arrive(el, live) && live && el === ask && title === document.activeElement) ask.focus({ preventScroll: true });
  };
  resend.addEventListener('click', () => {
    if (at !== 'sms') return;
    sentAt = clock;
    message.hidden = true;
  });

  return {
    page,
    card,
    overlays: [device === 'laptop' ? chat : null, talk, lock, tray].filter(Boolean),

    /** True when the page sends the player back to a field. */
    refuses(step, choice) {
      const need = needs[`${step}:${choice}`];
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
      const bySms = state.choice === 'sms';
      const hurry = !done && !state.busy && state.tricks.some((x) => x.trick === 'last');

      put(title, {
        number: state.after === 'escaped' ? 'Sorry about the wait' : 'Activate your key',
        app: 'Confirm in your chat app', code: 'Confirm in your chat app', sms: 'Enter the 6-digit code', done: 'Key activated',
      }[at]);
      const confirmIt = 'Your key works for one student only, so confirm your mobile number.';
      const number1 = { trapped: `One last thing: switch your key on. ${confirmIt}`, escaped: `We removed the queue. No sign-in needed. ${confirmIt}` }[state.after] ?? confirmIt;
      put(lead, hurry ? level.words.last : {
        number: number1, app: 'Your chat app asks for this code. Enter it there.', code: 'Your chat app asks for this code. Enter it there.', sms: '', done: 'Your free year starts now. Enjoy.',
      }[at]);
      lead.hidden = !lead.textContent;
      lead.classList.toggle('is-trick', hurry);
      put(numberLabel, { sms: 'Code sent to', app: 'Confirming' }[at] ?? 'Mobile number');
      put(status, state.busy ? (bySms ? 'Sending your code…' : 'Creating your code…') : '');
      sayAbout(state.about);

      const editable = at === 'number' && !state.busy;
      number.readOnly = !editable;
      country.inert = !editable;
      phone.classList.toggle('is-fixed', at === 'app' || at === 'sms');
      phone.hidden = at === 'done' || at === 'code';
      change.app.hidden = at !== 'app';
      change.sms.hidden = at !== 'sms';
      numberBtns.hidden = !editable;
      codeView.hidden = at !== 'app' && at !== 'code';
      smsView.hidden = at !== 'sms';
      chat.hidden = at !== 'code';
      doneTick.hidden = !done;
      tricks.hidden = done;
      page.dataset.at = at;

      // The phone keyboard closes now, so that the message is not pushed off the screen.
      if (live && state.busy && document.activeElement === number) number.blur();

      if (moved) {
        hints.forEach((el) => put(el, ''));
        [ask, message, ping, last].forEach((el) => { el.hidden = true; });
        shownAt = state.busy ? 0 : state.since + (at === 'sms' || at === 'app' ? state.steps[0].busyMs : 0);
        sentAt = shownAt;
        if (live) unread(0);
        else if (at === 'app') show(ask);
        else if (at === 'sms') show(message);
      }
      if (state.outcome) fields.forEach((field) => { field.value = ''; });

      // In the replay the end is a still picture.
      const scene = done ? scenes[state.choice].scene : null;
      if (scene && !live && moved) {
        if (scene.messages) thread.replaceChildren(...scene.messages.map(bubble));
        put(lockText, 'Your account is now used on another phone.');
        talk.hidden = !scene.messages;
        lock.hidden = Boolean(scene.messages);
      }

      if (!before || state.outcome || state.busy || !moved) return null;
      // A phone keyboard must not jump up before the player has seen the message.
      return { number, app: title, code, sms: device === 'laptop' ? sms : title }[at];
    },

    tick(state, t) {
      clock = t;
      if (!live || state.outcome || state.busy) return;
      if (at === 'app' && t - shownAt >= timings.messageDelayMs) show(ask);
      if (at !== 'sms') return;
      if (t - sentAt >= timings.messageDelayMs) show(message);
      const left = Math.max(0, timings.resendMs - (t - sentAt));
      put(resendIn, left > 0 ? ` Resend in ${minutes(left)}` : '');
      resend.hidden = left > 0;
    },

    /** Live only: what the player sees after the trap has closed. */
    playEnding(choice, { timers, onDone }) {
      const { scene } = scenes[choice];
      const beat = timings.ending;
      const openChat = (later) => {
        const add = (m) => {
          thread.append(bubble(m));
          thread.scrollTop = thread.scrollHeight;
        };
        talk.hidden = false;
        scene.messages.filter((m) => !m.at).forEach(add);
        scene.messages.filter((m) => m.at).forEach((m) => {
          if (!m.me) later(() => put(typing, 'typing…'), m.at - 1200);
          later(() => {
            put(typing, 'online');
            add(m);
            buzz(m.me ? 30 : undefined);
          }, m.at);
        });
        talk.focus({ preventScroll: true });
      };
      const openLock = (later) => {
        put(lockText, 'Your account is now used on another phone.');
        lock.hidden = false;
        again.focus({ preventScroll: true });
        again.addEventListener('click', () => {
          again.setAttribute('aria-disabled', 'true');
          again.classList.remove('is-next');
          put(lockText, 'Checking…');
          later(() => put(lockText, 'Login blocked. Someone is using this account on another phone. Try again in 12 hours.'), beat.checkMs);
        }, { once: true });
      };
      return playAfter({ scene, ping, last, beat, timers, onDone, open: scene.messages ? openChat : openLock });
    },
  };
}
