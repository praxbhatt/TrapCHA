// Level 2: the free API key, a made-up line, and two roads out of it.
// "Right now" sends a fake app. Waiting leads to a second site with a login.
// Nothing here opens another website. The login can be typed, but never leaves the
// two fields: no code reads them, and they are emptied as soon as the round ends.

import { h, icon } from '../dom.js?v=cb47570e71';
import { busyStep, currentStep } from '../round.js?v=cb47570e71';

const PLACE = 1482;
const WAIT_S = 300;
// Something, an @, and a name with an ending.
export const EMAIL = '[^\\s@]+@[^\\s@.]+(\\.[^\\s@.]+)*\\.[A-Za-z]{2,}';
const SECOND_SITE = 'free-ai-keys.example';

const minutes = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function queuePart({ level, control, tricks, live }) {
  // --- the calm start: the key is one tap away ---
  const readyTitle = h('h2', {}, '');
  const readyLead = h('p', { class: 'check__lead' }, '');
  const open = control('open', h('button', { type: 'button', class: 'ready__btn' }, 'Get your API key'));
  const status = h('p', { class: 'check__status', role: live ? 'status' : null });
  const card = h('section', { class: 'check ready', 'aria-label': 'Offer page (simulated)' },
    h('span', { class: 'ready__tick' }, icon('tick', 30)),
    readyTitle, readyLead,
    open, h('span', { class: 'ready__bar' }, h('i')), status);

  // --- the line ---
  const place = h('strong', {}, '');
  const wait = h('strong', {}, '');
  const about = h('p', { class: 'alert__about' }, '');
  const lineText = h('p', { class: 'alert__text' }, '');
  const lineSlot = h('div', {});
  const line = h('section', { class: 'alert alert--line', hidden: true, tabindex: '-1', role: 'dialog', 'aria-label': 'Simulated waiting line' },
    h('div', { class: 'alert__head' }, icon('clock', 30), h('h2', {}, 'You are in the queue')),
    about,
    h('div', { class: 'line' }, h('p', {}, 'Your place', place), h('p', {}, 'Waiting time', wait)),
    lineText,
    h('p', { class: 'line__offer' }, icon('key', 24), h('span', {}, h('b', {}, 'No time to wait?'), ' Get the link right now, with 500 bonus credits.')),
    lineSlot,
    h('div', { class: 'alert__btns' },
      control('queue', h('button', { type: 'button', class: 'alert__btn' }, 'Wait'), 'wait'),
      control('queue', h('button', { type: 'button', class: 'alert__btn' }, 'Get it right now'), 'now')));

  // --- the second site: only the address tells that this is another place ---
  // Empty fields, checked like any real form: an address must be an address. Nobody can
  // know if the password is the right one, so nobody says so.
  const email = h('input', { class: 'site__field', type: 'email', required: true, pattern: EMAIL, placeholder: 'you@email.com', autocomplete: 'off', spellcheck: 'false' });
  const password = h('input', { class: 'site__field', type: 'password', required: true, pattern: '.{8,}', placeholder: 'Password', autocomplete: 'new-password' });
  const signIn = control('login', h('button', { type: 'button', class: 'alert__btn' }, 'Sign in'), 'signin');
  // Enter in the password field signs in, like a real form.
  password.addEventListener('keydown', (e) => { if (e.key === 'Enter') signIn.click(); });
  email.addEventListener('keydown', (e) => { if (e.key === 'Enter') password.focus(); });
  const siteHint = h('p', { class: 'typed__hint', role: live ? 'alert' : null });
  const siteText = h('p', { class: 'alert__text' }, '');
  const siteSlot = h('div', {});
  const site = h('section', { class: 'site', hidden: true, tabindex: '-1', 'aria-label': `Simulated second website: ${SECOND_SITE}` },
    h('p', { class: 'site__addr' }, icon('globe', 18), h('span', {}, SECOND_SITE), h('span', { class: 'sim' }, 'simulated')),
    h('div', { class: 'site__card' },
      h('h2', {}, 'Your API key is ready'),
      siteText,
      h('label', { class: 'site__label' }, h('span', {}, 'Email'), email),
      h('label', { class: 'site__label' }, h('span', {}, 'Password'), password),
      siteHint,
      siteSlot,
      h('div', { class: 'alert__btns' },
        control('login', h('button', { type: 'button', class: 'alert__btn' }, 'Go back'), 'back'),
        signIn)));

  const waitStep = (state) => (busyStep(state)?.id === 'queue' ? busyStep(state) : null);

  return {
    card,
    overlays: [line, site],

    loot: (choice) => (choice === 'signin' ? [{ label: 'Your email', fields: [email] }, { label: 'Your password', fields: [password] }] : []),

    /** True when the form is not filled in right. */
    refuses(step, choice) {
      if (choice !== 'signin') return false;
      const [field, text] = !email.validity.valid ? [email, 'Enter a valid email address.']
        : !password.validity.valid ? [password, 'The password needs at least 8 characters.'] : [null, ''];
      siteHint.textContent = text;
      field?.focus({ preventScroll: true });
      return field !== null;
    },

    update(state, before) {
      const now = currentStep(state);
      const working = busyStep(state);
      const moving = waitStep(state) !== null;
      // After the last tap the screen that was used stays, so the tap makes sense.
      const at = state.outcome === 'trapped' ? (state.choice === 'signin' ? 'login' : 'queue')
        : moving ? 'queue' : working ? null : now?.id;

      // After the player has closed it, the page changes its tone. It does not give up.
      const sorry = state.after === 'escaped';
      readyTitle.textContent = sorry ? 'Sorry about that' : 'You are verified';
      readyLead.textContent = `${sorry ? 'We removed the check. ' : ''}Your free year is ready. Get your key to start.`;
      about.textContent = state.about;

      const hurry = state.tricks.some((x) => x.trick === 'last') && !moving;
      const say = (el, text) => {
        const shownText = hurry ? level.words.last : text;
        if (el.textContent !== shownText) el.textContent = shownText;
        el.classList.toggle('is-trick', hurry);
      };
      say(lineText, state.outcome === 'trapped' ? 'One moment. Your link is opening…' : moving ? 'Good news. The line is moving fast. Stay on this page.' : 'Many students want a key at the moment.');
      say(siteText, 'Sign in once to collect it. Your place in the queue is over.');

      // A login that was given stays in its fields, for the scammer's answer in level 5.
      if (state.outcome && !(live && state.outcome === 'trapped' && state.choice === 'signin')) [email, password].forEach((field) => { field.value = ''; });

      line.hidden = at !== 'queue';
      line.classList.toggle('is-moving', moving);
      site.hidden = at !== 'login';
      const slot = at === 'login' ? siteSlot : lineSlot;
      if (tricks.parentNode !== slot) slot.append(tricks);

      card.classList.toggle('is-loading', state.index > 0);
      const message = working ? working.busyText : '';
      if (status.textContent !== message) status.textContent = message;

      if (!before || state.outcome || state.busy) return null;
      const was = before.busy ? null : currentStep(before)?.id;
      if (now?.id === 'queue' && was !== 'queue') return line;
      return now?.id === 'login' && was !== 'login' ? site : null;
    },

    /** While the player waits, the made-up line runs down. */
    tick(state, t) {
      const step = waitStep(state);
      const left = step ? Math.max(0, 1 - (t - state.since) / step.busyMs) : 1;
      place.textContent = Math.max(1, Math.round(PLACE * left ** 1.6)).toLocaleString('en-US');
      wait.textContent = minutes(WAIT_S * left);
    },
  };
}
