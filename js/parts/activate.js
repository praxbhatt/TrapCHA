// Level 3: confirm a mobile number or an email, as any sign-up does it. Two roads, one
// trap: the code that arrives is not for this page. It opens the player's chat app, or
// their mailbox. Nothing tells the player what they gave away. It comes out at the end.
//
// The messages are drawn here. Nothing is sent. The form is a real one all the same: a
// number must be a number of that country, an address an address, and only the code of
// this round is right. The browser itself checks the fields against these patterns, so
// no code of ours reads what was typed.

import { buzz, unread } from '../alerts.js?v=01ac5fd2a7';
import { h, icon } from '../dom.js?v=01ac5fd2a7';
import { EMAIL } from './queue.js?v=01ac5fd2a7';
import { put, sitePage } from './site.js?v=01ac5fd2a7';

// Mobile numbers: what they look like without spaces, and how to ask for one.
const COUNTRIES = [
  ['India +91', '[6-9]\\d{9}', '10-digit Indian mobile number'],
  ['Nepal +977', '9[678]\\d{8}', '10-digit Nepali mobile number'],
  ['Bangladesh +880', '0?1[3-9]\\d{8}', 'mobile number from Bangladesh'],
  ['Sri Lanka +94', '0?7\\d{8}', 'mobile number from Sri Lanka'],
  ['UAE +971', '0?5\\d{8}', 'mobile number from the UAE'],
  ['Singapore +65', '[89]\\d{7}', '8-digit mobile number from Singapore'],
  ['United Kingdom +44', '0?7\\d{9}', 'UK mobile number'],
  ['United States +1', '[2-9]\\d{2}[2-9]\\d{6}', '10-digit US number'],
];
// Spaces and dashes may stand anywhere. The same digit all the way is no number.
const numberPattern = (digits) => {
  const loose = digits.replace(/(\[[^\]]+\]|\\d|\d)(\{(\d+)\}|\?)?/g, (_, one, times, n) => (n ? `(?:${one}[\\s\\-]*){${n}}` : times ? `(?:${one}[\\s\\-]*)?` : `${one}[\\s\\-]*`));
  return `(?!\\s*(\\d)(?:[\\s\\-]*\\1){6})\\s*${loose}`;
};

const WAYS = {
  sms: { app: 'message', from: 'CHATAPP', head: 'Messages · now', text: (code) => `${code} is your chat app login code. Do not share it with anyone.`, where: 'the message' },
  mail: { app: 'mail', from: 'Mailbox', head: 'Mail · now', text: (code) => `${code} is your code to reset your mail password. Do not share it with anyone.`, where: 'the mail' },
};
const minutes = (ms) => `00:${String(Math.ceil(ms / 1000)).padStart(2, '0')}`;

export function activatePart({ device, level, timings, control, tricks, live }) {
  const hintLine = () => h('p', { class: 'typed__hint', role: live ? 'alert' : null });
  const main = (step, choice, text) => control(step, h('button', { type: 'button', class: 'alert__btn act__go' }, text), choice);

  const title = h('h2', { tabindex: '-1' }, '');
  const lead = h('p', { class: 'check__lead' }, '');
  const status = h('p', { class: 'check__status', role: live ? 'status' : null });

  // --- mobile number or email ---
  let way = 'sms';
  const tab = (id, name) => h('button', { type: 'button', role: 'tab', class: 'tab', onclick: () => pick(id) }, name);
  const tabs = { sms: tab('sms', 'Mobile number'), mail: tab('mail', 'Email') };
  const tabRow = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Confirm by' }, tabs.sms, tabs.mail);

  const country = h('select', { class: 'site__field phone__country', 'aria-label': 'Country' }, COUNTRIES.map(([name]) => h('option', {}, name)));
  const number = h('input', { class: 'site__field', type: 'tel', required: true, maxlength: 16, autocomplete: 'off', 'aria-label': 'Mobile number' });
  const setCountry = () => number.setAttribute('pattern', numberPattern(COUNTRIES[country.selectedIndex][1]));
  setCountry();
  country.addEventListener('change', () => {
    setCountry();
    put(hint, '');
  });
  // Letters do not belong in a phone number. Phones show a number pad anyway.
  number.addEventListener('keydown', (e) => { if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !/[\d\s-]/.test(e.key)) e.preventDefault(); });
  const email = h('input', { class: 'site__field', type: 'email', required: true, pattern: EMAIL, placeholder: 'you@email.com', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Email address' });
  const fields = { sms: number, mail: email };

  const sentTo = h('span', { class: 'phone__label' }, 'Code sent to');
  const change = control('code', h('button', { type: 'button', class: 'phone__change' }, 'Change'), 'back');
  const phone = h('div', { class: 'phone' }, sentTo, h('div', { class: 'phone__row' }, country, number, email, change));
  const hint = hintLine();
  const ask = { sms: main('contact', 'sms', 'Send code'), mail: main('contact', 'mail', 'Send code') };
  for (const id of ['sms', 'mail']) fields[id].addEventListener('keydown', (e) => { if (e.key === 'Enter') ask[id].click(); });

  // --- the code ---
  const code = h('input', { class: 'otp__field', type: 'text', inputmode: 'numeric', required: true, maxlength: 6, autocomplete: 'off', 'aria-label': '6-digit code' });
  const codeHint = hintLine();
  const send = { sms: main('code', 'sendSms', 'Confirm'), mail: main('code', 'sendMail', 'Confirm') };
  // The right code goes on by itself, as many sites do it. Enter and the button work too.
  code.addEventListener('keyup', (e) => { if (e.key === 'Enter' || code.validity.valid) send[way].click(); });
  const resendIn = h('span', {}, '');
  const resend = h('button', { type: 'button', class: 'phone__change' }, 'Resend code');
  const codeView = h('div', { class: 'otp' },
    h('div', { class: 'otp__cells' }, code), codeHint,
    h('p', { class: 'otp__again' }, 'No code yet?', resendIn, resend), send.sms, send.mail);

  const doneTick = h('span', { class: 'ready__tick' }, icon('tick', 30));
  const card = h('section', { class: 'check activate', 'aria-label': 'Sign-up page (simulated)' },
    doneTick, title, lead, tabRow, phone, hint, ask.sms, ask.mail, codeView, tricks, status);
  const { page, sayAbout } = sitePage(1, card);

  const message = h('div', { class: 'notice', hidden: true });
  const tray = h('div', { class: 'tray', role: live ? 'log' : null, 'aria-label': 'Messages (simulated)' }, message);
  const write = (theCode) => {
    const { app, from, head, text } = WAYS[way];
    message.replaceChildren(
      h('span', { class: `notice__app notice__app--${app}` }, icon(app, 20)),
      h('span', { class: 'notice__body' },
        h('span', { class: 'notice__head' }, h('b', {}, from), h('span', {}, head)),
        h('span', { class: 'notice__text' }, text(theCode))));
  };

  let at = null;
  let busy = false;
  let sentAt = 0; // when the last message was "sent", on the clock of the round
  let clock = 0;
  const arrive = () => {
    if (!message.hidden) return;
    message.hidden = false;
    if (!live) return;
    buzz();
    unread(1);
  };
  resend.addEventListener('click', () => {
    if (at !== 'code') return;
    sentAt = clock;
    message.hidden = true;
  });

  function draw() {
    const editable = at === 'contact' && !busy;
    for (const id of ['sms', 'mail']) {
      const on = way === id;
      tabs[id].setAttribute('aria-selected', String(on));
      fields[id].hidden = !on;
      fields[id].readOnly = !editable;
      ask[id].hidden = !on || !editable;
      send[id].hidden = !on;
    }
    country.hidden = way !== 'sms';
    country.inert = !editable;
    tabRow.hidden = !editable;
    sentTo.hidden = at !== 'code';
  }
  function pick(id) {
    if (at !== 'contact' || busy) return;
    way = id;
    put(hint, '');
    draw();
    fields[id].focus({ preventScroll: true });
  }

  return {
    page,
    card,
    overlays: [tray],

    /** True when the page sends the player back to a field. */
    refuses(step, choice) {
      // "Looks fine, continue" means the road that is open now.
      if (step === 'contact') {
        const field = fields[choice];
        if (way !== choice) {
          ask[way].click();
          return true;
        }
        if (field.validity.valid) return false;
        put(hint, choice === 'mail' ? 'Enter a valid email address.' : `Enter a valid ${COUNTRIES[country.selectedIndex][2]}.`);
        field.focus({ preventScroll: true });
        return true;
      }
      if (choice === 'back') return false;
      if (choice !== { sms: 'sendSms', mail: 'sendMail' }[way]) {
        send[way].click();
        return true;
      }
      if (code.validity.valid) return false;
      put(codeHint, `That code is not right. Type the 6 digits from ${WAYS[way].where}.`);
      code.focus({ preventScroll: true });
      return true;
    },

    update(state, before) {
      const done = state.outcome === 'trapped';
      const was = at;
      busy = state.busy;
      at = done ? 'done' : busy ? 'contact' : state.steps[state.index].id;
      const moved = at !== was;
      if (state.choice === 'sms' || state.choice === 'mail') way = state.choice;
      const hurry = !done && !busy && state.tricks.some((x) => x.trick === 'last');

      put(title, { contact: 'Unlock your AI', code: 'Enter the 6-digit code', done: way === 'mail' ? 'Email confirmed' : 'Number confirmed' }[at]);
      const why = {
        now: 'Your key came with 500 bonus credits. Confirm that you are one person, and they are yours.',
        signin: 'You are signed in, and your key is ready. One check to protect your account.',
      }[state.road] ?? (state.after === 'escaped'
        ? 'Sorry about the queue. We removed it, and your key is ready. Confirm that you are one person.'
        : 'Your key is ready. It works for one person only, so confirm who you are.');
      put(lead, hurry ? level.words.last : { contact: why, code: '', done: 'One more step.' }[at]);
      lead.hidden = !lead.textContent;
      lead.classList.toggle('is-trick', hurry);
      put(status, busy ? 'Sending your code…' : '');
      sayAbout(state.about);
      draw();
      phone.classList.toggle('is-fixed', at === 'code');
      phone.hidden = done;
      change.hidden = at !== 'code';
      codeView.hidden = at !== 'code';
      doneTick.hidden = !done;
      tricks.hidden = done;
      page.dataset.at = at;

      // The phone keyboard closes now, so that the message is not pushed off the screen.
      if (live && busy && document.activeElement === fields[way]) fields[way].blur();

      if (state.code) code.setAttribute('pattern', state.code);
      if (moved) {
        [hint, codeHint].forEach((el) => put(el, ''));
        message.hidden = true;
        code.value = '';
        sentAt = state.since + state.steps[0].busyMs;
        if (at === 'code') write(state.code || '000000');
        if (live) unread(0);
        else if (at === 'code') arrive();
      }
      if (state.outcome) {
        [number, email, code].forEach((field) => { field.value = ''; });
        if (live) unread(0);
      }

      if (!before || state.outcome || busy || !moved) return null;
      // A phone keyboard must not jump up before the player has seen the message.
      return at === 'contact' ? fields[way] : device === 'laptop' ? code : title;
    },

    tick(state, t) {
      clock = t;
      if (!live || state.outcome || state.busy || at !== 'code') return;
      if (t - sentAt >= timings.messageDelayMs) arrive();
      const left = Math.max(0, timings.resendMs - (t - sentAt));
      put(resendIn, left > 0 ? ` Resend in ${minutes(left)}` : '');
      resend.hidden = left > 0;
    },
  };
}
