// Level 3: confirm a mobile number or an email, as any sign-up does it. Two roads, one trap.
// Number: the page shows a code, and the player types it into the chat app. It is the code
// of the app's "link a device" page, so it lets the scammer's computer into the account.
// Email: a code arrives that sets a new password for the player's photo app, and the page
// asks for it. The apps tell the truth. The page says nothing: it comes out at the end.
//
// The messages and the apps are drawn here. Nothing is sent and no app is touched. The form
// is a real one all the same: a number must be a number of that country, an address an
// address, and only the code of this round is right. The browser itself checks the fields
// against these patterns, so no code of ours reads what was typed.

import { feel, unread } from '../alerts.js?v=cb47570e71';
import { h, icon } from '../dom.js?v=cb47570e71';
import { EMAIL } from './queue.js?v=cb47570e71';
import { put, sitePage } from './site.js?v=cb47570e71';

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
// Spaces, dashes, dots and brackets may stand anywhere, and the country code or a 0 in
// front: phones fill in saved numbers as +91 98765 43210. One digit all the way is no number.
const GAP = '[\\s\\-\\.\\(\\)]*';
const numberPattern = (name, digits) => {
  const loose = digits.replace(/(\[[^\]]+\]|\\d|\d)(\{(\d+)\}|\?)?/g, (_, one, times, n) => (n ? `(?:${one}${GAP}){${n}}` : times ? `(?:${one}${GAP})?` : `${one}${GAP}`));
  const abroad = [...name.split('+')[1]].join(GAP);
  return `${GAP}(?:(?:\\+|00)?${GAP}${abroad}${GAP}|0${GAP})?(?!(\\d)(?:${GAP}\\1){6})${loose}`;
};

const minutes = (ms) => `00:${String(Math.ceil(ms / 1000)).padStart(2, '0')}`;

export function activatePart({ device, level, timings, control, tricks, onInfo, live }) {
  const hintLine = () => h('p', { class: 'typed__hint', role: live ? 'alert' : null });
  const button = (step, choice, text, look = '') => control(step, h('button', { type: 'button', class: `alert__btn ${look}` }, text), choice);
  const main = (step, choice, text) => button(step, choice, text, 'act__go');

  const title = h('h2', { tabindex: '-1' }, '');
  const lead = h('p', { class: 'check__lead' }, '');
  const status = h('p', { class: 'check__status', role: live ? 'status' : null });

  // --- mobile number or email ---
  let way = 'phone';
  const tab = (id, name) => h('button', { type: 'button', role: 'tab', class: 'tab', onclick: () => pick(id) }, name);
  const tabs = { phone: tab('phone', 'Mobile number'), mail: tab('mail', 'Email') };
  const tabRow = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Confirm by' }, tabs.phone, tabs.mail);

  const country = h('select', { class: 'site__field phone__country', 'aria-label': 'Country' }, COUNTRIES.map(([name]) => h('option', {}, name)));
  const number = h('input', { class: 'site__field', type: 'tel', required: true, maxlength: 24, autocomplete: 'off', 'aria-label': 'Mobile number' });
  const setCountry = () => number.setAttribute('pattern', numberPattern(...COUNTRIES[country.selectedIndex]));
  setCountry();
  country.addEventListener('change', () => {
    setCountry();
    put(hint, '');
  });
  // Letters do not belong in a phone number. Phones show a number pad anyway.
  // When the browser fills in a saved number, it sends a key press without a key.
  number.addEventListener('keydown', (e) => { if (e.key?.length === 1 && !e.ctrlKey && !e.metaKey && !/[\d\s\-+.()]/.test(e.key)) e.preventDefault(); });
  const email = h('input', { class: 'site__field', type: 'email', required: true, pattern: EMAIL, placeholder: 'you@email.com', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Email address' });
  const fields = { phone: number, mail: email };

  const sentTo = h('span', { class: 'phone__label' }, '');
  const change = Object.fromEntries(['open', 'code'].map((step) => [step, control(step, h('button', { type: 'button', class: 'phone__change' }, 'Change'), 'back')]));
  const phone = h('div', { class: 'phone' }, sentTo, h('div', { class: 'phone__row' }, country, number, email, change.open, change.code));
  const hint = hintLine();
  const ask = { phone: main('contact', 'phone', 'Get code'), mail: main('contact', 'mail', 'Send code') };
  for (const id of ['phone', 'mail']) fields[id].addEventListener('keydown', (e) => { if (e.key === 'Enter') ask[id].click(); });

  // --- road 1: the page shows a code, in two halves without a space between them, so that
  // a copied code fits the field in the app too ---
  const halves = [h('b', {}, ''), h('b', {}, '')];
  const shown = h('div', { class: 'code' }, h('span', {}, 'Your code'), h('strong', {}, halves));

  // The way to the app, right under the code. The message at the top leads there too.
  const toApp = control('open', h('button', { type: 'button', class: 'alert__btn act__go to-app' }, icon('chat', 22), 'Open CHATAPP'), 'open');

  // --- road 2: the page asks for the code from the mail ---
  const code = h('input', { class: 'otp__field', type: 'text', inputmode: 'numeric', required: true, maxlength: 6, autocomplete: 'off', 'aria-label': '6-digit code' });
  const codeHint = hintLine();
  const confirm = main('code', 'sendMail', 'Confirm');
  // The right code goes on by itself, as many sites do it. Enter and the button work too.
  code.addEventListener('keyup', (e) => { if (e.key === 'Enter' || code.validity.valid) confirm.click(); });
  const resendIn = h('span', {}, '');
  const resend = h('button', { type: 'button', class: 'phone__change' }, 'Resend code');
  const codeView = h('div', { class: 'otp' },
    h('div', { class: 'otp__cells otp__cells--six' }, code), codeHint,
    h('p', { class: 'otp__again' }, 'No code yet?', resendIn, resend), confirm);

  const doneTick = h('span', { class: 'ready__tick' }, icon('tick', 30));
  const card = h('section', { class: 'check activate', 'aria-label': 'Sign-up page (simulated)' },
    doneTick, title, lead, shown, toApp, tabRow, phone, hint, ask.phone, ask.mail, codeView, tricks, status);
  const site = sitePage(1, card, { live, onInfo });
  const { page, sayAbout } = site;

  const appHead = (name, right) => h('span', { class: 'notice__head' }, h('b', {}, name), h('span', {}, right));
  const mailText = h('span', { class: 'notice__text' }, '');
  const mail = h('div', { class: 'notice', hidden: true },
    h('span', { class: 'notice__app notice__app--mail' }, icon('mail', 20)),
    h('span', { class: 'notice__body' }, appHead('PHOTOAPP', 'Mail · now'), mailText));

  // --- the chat app: a message first, and behind it the field for the code. It tells
  // the truth, as a real app does: this is for linking a device.
  const invite = control('open', h('button', { type: 'button', class: 'notice', hidden: true },
    h('span', { class: 'notice__app' }, icon('chat', 20)),
    h('span', { class: 'notice__body' }, appHead('CHATAPP', 'now'),
      h('span', { class: 'notice__text' }, 'Link a new device? Tap to enter the code.'))), 'open');
  const link = h('input', { class: 'otp__field', type: 'text', inputmode: 'numeric', required: true, maxlength: 8, autocomplete: 'off', 'aria-label': '8-digit code' });
  const linkHint = hintLine();
  const linkIt = button('link', 'sendLink', 'Link device');
  link.addEventListener('keyup', (e) => { if (e.key === 'Enter' || link.validity.valid) linkIt.click(); });
  const app = h('section', { class: 'notice linker', hidden: true, 'aria-label': 'Chat app (simulated)' },
    h('span', { class: 'notice__app' }, icon('chat', 20)),
    h('div', { class: 'notice__body' }, appHead('CHATAPP', 'Link a new device'),
      h('p', { class: 'notice__text' }, 'Enter the code shown on the other device. It can then read and send your messages.')),
    h('div', { class: 'otp' }, h('div', { class: 'otp__cells' }, link), linkHint,
      h('div', { class: 'alert__btns' }, button('link', 'back', 'Cancel'), linkIt)));
  const tray = h('div', { class: 'tray', role: live ? 'log' : null, 'aria-label': 'Messages (simulated)' }, mail, invite, app);
  const messages = { open: invite, code: mail };

  let at = null;
  let busy = false;
  let sentAt = 0; // when the last message was "sent", on the clock of the round
  let clock = 0;
  const arrive = (isNews = true) => {
    if (!messages[at].hidden) return;
    messages[at].hidden = false;
    if (!live) return;
    if (isNews) feel('message');
    unread(1);
  };
  resend.addEventListener('click', () => {
    if (at !== 'code') return;
    sentAt = clock;
    mail.hidden = true;
  });

  function draw() {
    const editable = at === 'contact' && !busy;
    for (const id of ['phone', 'mail']) {
      const on = way === id;
      tabs[id].setAttribute('aria-selected', String(on));
      fields[id].hidden = !on;
      fields[id].readOnly = !editable;
      ask[id].hidden = !on || !editable;
    }
    country.hidden = way !== 'phone';
    country.inert = !editable;
    tabRow.hidden = !editable;
    put(sentTo, { open: 'Your number', code: 'Code sent to' }[at] ?? '');
    sentTo.hidden = !sentTo.textContent;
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

    loot: (choice) => (choice === 'sendLink' ? [{ label: 'Your number', fields: [country, number] }] : [{ label: 'Your email', fields: [email] }]),

    /** True when the page sends the player back to a field. */
    refuses(step, choice) {
      if (step === 'contact') {
        const field = fields[choice];
        if (field.validity.valid) return false;
        put(hint, choice === 'mail' ? 'Enter a valid email address.' : `Enter a valid ${COUNTRIES[country.selectedIndex][2]}.`);
        field.focus({ preventScroll: true });
        return true;
      }
      // Opening the app needs no check.
      if (choice === 'back' || step === 'open') return false;
      const [field, line, text] = step === 'link' ? [link, linkHint, 'Wrong code. Check it on the other device.']
        : [code, codeHint, 'That code is not right. Type the 6 digits from the mail.'];
      if (field.validity.valid) return false;
      put(line, text);
      field.focus({ preventScroll: true });
      return true;
    },

    update(state, before) {
      const done = state.outcome === 'trapped';
      const was = at;
      busy = state.busy;
      at = done ? 'done' : busy ? 'contact' : state.steps[state.index].id;
      const moved = at !== was;
      if (state.choice === 'phone' || state.choice === 'mail') way = state.choice;
      const hurry = !done && !busy && state.tricks.some((x) => x.trick === 'last');

      put(title, { contact: 'Unlock your AI', open: 'Confirm in CHATAPP', link: 'Confirm in CHATAPP', code: 'Enter the 6-digit code', done: way === 'mail' ? 'Email confirmed' : 'Number confirmed' }[at]);
      const why = {
        now: 'Your key came with 500 bonus credits. Confirm that you are one person, and they are yours.',
        signin: 'You are signed in, and your key is ready. One check to protect your account.',
      }[state.road] ?? (state.after === 'escaped'
        ? 'Sorry about the queue. We removed it, and your key is ready. Confirm that you are one person.'
        : 'Your key is ready. It works for one person only, so confirm who you are.');
      put(lead, hurry ? level.words.last : { contact: why, open: 'No SMS needed. CHATAPP checks that the number is yours. Open it and enter this code.', link: '', code: '', done: 'One more step.' }[at]);
      lead.hidden = !lead.textContent;
      lead.classList.toggle('is-trick', hurry);
      put(status, busy ? (way === 'mail' ? 'Sending your code…' : 'Getting your code…') : '');
      sayAbout(state.about);
      draw();
      phone.classList.toggle('is-fixed', at === 'open' || at === 'code');
      phone.hidden = at === 'link' || done;
      for (const step of ['open', 'code']) change[step].hidden = at !== step;
      shown.hidden = at !== 'open' && at !== 'link';
      toApp.hidden = at !== 'open';
      app.hidden = at !== 'link';
      codeView.hidden = at !== 'code';
      doneTick.hidden = !done;
      tricks.hidden = done;
      page.dataset.at = at;
      site.reach(done ? 5 : at === 'contact' ? 3 : 4);

      // The phone keyboard closes now, so that the message is not pushed off the screen.
      if (live && busy && document.activeElement === fields[way]) fields[way].blur();

      if (state.code) {
        const six = state.code.slice(0, 6);
        halves.forEach((el, i) => put(el, state.code.slice(i * 4, i * 4 + 4)));
        put(mailText, `${six} is your code to set a new PHOTOAPP password. Do not share it with anyone.`);
        link.setAttribute('pattern', state.code);
        code.setAttribute('pattern', six);
      }
      if (moved) {
        [hint, codeHint, linkHint].forEach((el) => put(el, ''));
        [mail, invite].forEach((el) => { el.hidden = true; });
        code.value = '';
        link.value = '';
        sentAt = state.since + state.steps[0].busyMs;
        if (live) unread(0);
        // Back from the app, its message is still there.
        if (messages[at] && (!live || was === 'link')) arrive(false);
      }
      if (state.outcome) {
        // What was given stays in its field, for the scammer's answer in level 5.
        const given = live && done ? fields[way] : null;
        [number, email, code, link].filter((field) => field !== given).forEach((field) => { field.value = ''; });
        if (live) unread(0);
      }

      if (!before || state.outcome || busy || !moved) return null;
      // A phone keyboard must not jump up before the player has seen the message.
      return { contact: fields[way], open: title, link, code: device === 'laptop' ? code : title }[at];
    },

    tick(state, t) {
      clock = t;
      site.tick(t);
      if (!live || state.outcome || state.busy || !messages[at]) return;
      if (t - sentAt >= timings.messageDelayMs && messages[at].hidden) arrive();
      if (at !== 'code') return;
      const left = Math.max(0, timings.resendMs - (t - sentAt));
      put(resendIn, left > 0 ? ` Resend in ${minutes(left)}` : '');
      resend.hidden = left > 0;
    },
  };
}
