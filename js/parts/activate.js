// Level 3: activate the key with a phone number, and two roads out of it.
// "Chat app": the page shows a code, and the player types it into the chat app.
// "SMS": the chat app sends its login code, and the player types it into the page.
// Both are drawn here. No message is sent and no chat app is opened.
//
// The fields can be typed in, but no code reads them. The browser itself says
// only "empty" or "does not match our made-up code". They are emptied at the end.

import { h, icon } from '../dom.js?v=08c54f675d';

const SITE_CODE = 'K7MQ-2XWD';
const SMS_CODE = '482 913';

export function activatePart({ device, level, control, tricks, live }) {
  const button = (step, choice, text) => control(step, h('button', { type: 'button', class: 'alert__btn' }, text), choice);
  const fieldRow = (label, field, before = null) => h('label', { class: 'site__label' }, h('span', {}, label), h('span', { class: 'typed' }, before, field));
  const hintLine = () => h('p', { class: 'typed__hint', role: live ? 'alert' : null });
  // Enter goes the way the page wants, like a real form.
  const enter = (field, go) => field.addEventListener('keydown', (e) => { if (e.key === 'Enter') go.click(); });

  // --- the page: number, code, or the field for the SMS code ---
  const title = h('h2', {}, '');
  const lead = h('p', { class: 'check__lead' }, '');
  const status = h('p', { class: 'check__status', role: live ? 'status' : null });

  const number = h('input', { class: 'site__field', type: 'tel', required: true, autocomplete: 'off' });
  const numberHint = hintLine();
  const useApp = button('number', 'app', 'Use chat app');
  enter(number, useApp);
  const numberBtns = h('div', { class: 'alert__btns alert__btns--even' }, button('number', 'sms', 'Code by SMS'), useApp);
  const numberView = h('div', {}, fieldRow('Mobile number', number, h('b', {}, '+91')), numberHint, numberBtns);

  const codeBack = button('app', 'back', 'Try another way');
  const codeView = h('div', {}, h('p', { class: 'bigcode' }, h('span', {}, 'Your code'), h('strong', {}, SITE_CODE)), codeBack);

  const sms = h('input', { class: 'site__field', type: 'text', inputmode: 'numeric', required: true, pattern: '\\s*482[\\s\\-]?913\\s*', autocomplete: 'off' });
  const smsHint = hintLine();
  const send = button('sms', 'send', 'Activate');
  enter(sms, send);
  const smsView = h('div', {}, fieldRow('6-digit code', sms), smsHint,
    h('div', { class: 'alert__btns alert__btns--even' }, button('sms', 'back', 'Try another way'), send));

  const doneTick = h('span', { class: 'ready__tick' }, icon('tick', 30));
  const card = h('section', { class: 'check activate', 'aria-label': 'Activation page (simulated)' },
    doneTick, title, lead, numberView, codeView, smsView, tricks, status);

  // --- the player's phone: a message, the chat app, and what comes after ---
  const notice = (from, text, name = 'chat') => [
    h('span', { class: 'notice__head' }, icon(name, 18), h('b', {}, from), h('span', {}, 'now')), h('span', { class: 'notice__text' }, text)];
  const ask = control('app', h('button', { type: 'button', class: 'notice' },
    notice('Chat app', 'Enter code to link a new device. Tap to continue.')), 'open');
  const message = h('div', { class: 'notice' },
    notice('Messages', `${SMS_CODE} is your chat app login code. Do not share it with anyone.`));

  const code = h('input', { class: 'site__field typed__code', type: 'text', required: true, pattern: '\\s*[Kk]7[Mm][Qq][\\s\\-]?2[Xx][Ww][Dd]\\s*', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
  const codeHint = hintLine();
  const confirm = button('code', 'confirm', 'Confirm');
  enter(code, confirm);
  const chat = h('section', { class: 'chat', 'aria-label': 'Chat app (simulated)' },
    h('div', { class: 'chat__head' }, icon('chat', 22), h('h2', {}, 'Chat app'), device === 'phone' ? h('span', { class: 'sim' }, 'simulated') : null),
    h('div', { class: 'chat__body' }, fieldRow('Enter the code to link a new device', code), codeHint,
      h('div', { class: 'alert__btns alert__btns--even' }, button('code', 'back', 'Cancel'), confirm)));

  const pings = h('ol', { class: 'pings', role: live ? 'log' : null, 'aria-label': 'New messages' });
  const pocket = h('section', { class: 'pocket', hidden: true, tabindex: '-1', 'aria-label': 'Your phone (simulated)' },
    h('p', { class: 'pocket__label' }, device === 'laptop' ? h('span', {}, 'Your phone') : null, h('span', { class: 'sim' }, 'simulated')),
    ask, message, pings);
  // On a phone the chat app opens right under the code, so that both stay above the keyboard.
  (device === 'laptop' ? pocket : card).append(chat);

  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const fields = [number, sms, code];
  const hints = [numberHint, smsHint, codeHint];
  // Which field each button needs, and what the page says when it is not right.
  const needs = {
    'number:app': [number, numberHint, 'Enter your mobile number first.'],
    'number:sms': [number, numberHint, 'Enter your mobile number first.'],
    'code:confirm': [code, codeHint, 'That code is not right. Type the code from the page.'],
    'sms:send': [sms, smsHint, 'That code is not right. Type the 6 digits from the message.'],
  };

  return {
    card,
    overlays: [pocket],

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
      const at = done ? 'done' : state.busy ? 'number' : state.steps[state.index].id;
      const was = !before ? null : before.busy ? 'busy' : before.steps[before.index]?.id;
      const bySms = state.choice === 'sms';

      const ready = {
        trapped: 'One last thing: switch your key on. It works for one student only, so confirm your number.',
        escaped: 'We removed the queue. No sign-in needed. Your key works for one student only, so confirm your number.',
      }[state.after] ?? 'Your key works for one student only, so confirm your number.';
      const hurry = !done && !state.busy && state.tricks.some((x) => x.trick === 'last');
      put(title, {
        number: state.after === 'escaped' ? 'Sorry about the wait' : 'Activate your key',
        app: 'Confirm in your chat app', code: 'Confirm in your chat app', sms: 'Enter your code', done: 'Key activated',
      }[at]);
      // The tricks belong to the page. The chat app knows nothing about them.
      put(lead, hurry ? level.words.last : {
        number: ready,
        app: 'Your chat app asks for this code. Enter it there.', code: 'Your chat app asks for this code. Enter it there.',
        sms: 'We sent a code to your phone.',
        done: 'Your free year starts now. Enjoy.',
      }[at]);
      lead.classList.toggle('is-trick', hurry);
      put(status, state.busy ? (bySms ? 'Sending your code…' : 'Creating your code…') : '');

      numberView.hidden = at !== 'number';
      numberBtns.hidden = state.busy;
      codeView.hidden = at !== 'app' && at !== 'code';
      codeBack.hidden = at !== 'app';
      smsView.hidden = at !== 'sms';
      doneTick.hidden = !done;
      card.dataset.at = at;

      pocket.hidden = at === 'number' || (at === 'code' && device === 'phone');
      pocket.dataset.at = at;
      ask.hidden = at !== 'app';
      message.hidden = at !== 'sms';
      chat.hidden = at !== 'code';
      pings.hidden = !done;
      if (done && !pings.childElementCount) {
        pings.append(...level.versions[device].endings[state.choice].messages
          .map(({ from, text }, i) => h('li', { class: `notice ping ping--${i}` }, notice(from, text))));
      }

      tricks.hidden = done;

      if (at !== was) hints.forEach((el) => put(el, ''));
      if (state.outcome) fields.forEach((field) => { field.value = ''; });
      if (!before || state.outcome || state.busy || at === was) return null;
      // A phone keyboard must not jump up before the player has seen the message.
      return { number, app: ask, code, sms: device === 'laptop' ? sms : pocket }[at];
    },
  };
}
