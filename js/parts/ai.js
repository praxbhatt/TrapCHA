// Level 5: the AI, open at last. The last trap is that the player gets it.
//
// There is no AI and no connection to one. Every answer is written below. The
// question can be typed, but no code reads it: the bubble in the chat is the same
// field, locked. It is emptied when the story goes on.

import { feel } from '../alerts.js?v=4f5816a65a';
import { h, icon, reducedMotion } from '../dom.js?v=4f5816a65a';
import { answerLines, QUESTIONS } from '../levels.js?v=4f5816a65a';
import { AIS, signOf } from './ais.js?v=4f5816a65a';
import { createPal, snowfall } from './winter.js?v=4f5816a65a';
import { put } from './site.js?v=4f5816a65a';

const ORDER = ['homework', 'resume', 'safe'];

export function aiPart({ device, level, timings, control, tricks, loot, door, live }) {
  const until = new Date();
  until.setFullYear(until.getFullYear() + 1);
  const valid = until.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const says = (text, look = '') => h('li', { class: `say ${look}` }, text);
  const hello = says('');
  // Choosing another AI changes the sign and the name, and nothing else: there is none.
  const who = h('li', { class: 'ai__who' });
  const picks = AIS.map((ai) => h('button', { type: 'button', class: 'ai__pick', 'aria-pressed': 'false', onclick: () => choose(ai) }, signOf(ai, 28), ai.name));
  const moves = live && !reducedMotion();
  const pal = moves ? createPal() : null;
  const choose = (ai) => {
    who.replaceChildren(signOf(ai, 30), h('b', {}, ai.name), h('span', {}, ai.does));
    pal?.wear(ai);
    picks.forEach((el, i) => el.setAttribute('aria-pressed', String(AIS[i] === ai)));
  };
  choose(AIS[0]);
  const chat = h('ol', { class: 'ai__chat', role: live ? 'log' : null, 'aria-label': 'Chat with the AI (simulated)' }, who, hello);

  const field = h('textarea', { class: 'ai__field', rows: 1, required: true, autocomplete: 'off', placeholder: 'Ask me anything', 'aria-label': 'Your question' });
  const send = control('ask', h('button', { type: 'button', class: 'ai__send', 'aria-label': 'Send' }, icon('send', 24)), 'send');
  field.addEventListener('keydown', (e) => { 
    if (e.key === ' ' && field.textLength === 0) e.preventDefault();
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    send.click();
  });
  const hint = h('p', { class: 'typed__hint', role: live ? 'alert' : null });
  const warn = h('p', { class: 'check__lead is-trick', hidden: true }, level.words.last);
  const ideas = h('div', { class: 'ai__ideas' }, ORDER.map((id) => control('ask', h('button', { type: 'button', class: 'ai__idea' }, QUESTIONS[id]), id)));
  const box = h('div', { class: 'ai__ask' }, field, send);
  const foot = h('div', { class: 'ai__foot' }, pal?.el, warn, ideas, tricks, hint, box);

  const page = h('div', { class: 'ai' },
    device === 'laptop' ? h('div', { class: 'ai__side', 'aria-hidden': 'true' },
      h('b', {}, 'New chat'), h('p', {}, 'No chats yet'), h('div', { class: 'pass' }, h('i', { class: 'pass__chip' }), h('p', {}, h('b', {}, 'AI Student Pass'), h('span', {}, `Free until ${valid}`)))) : null,
    h('div', { class: 'ai__main' },
      moves ? snowfall() : null,
      h('p', { class: 'ai__bar' }, icon('tick', 18), h('b', {}, 'Your AI is open'), h('span', {}, device === 'phone' ? `Free until ${valid}` : 'Premium')),
      h('div', { class: 'ai__picks', role: 'group', 'aria-label': 'Choose your AI' }, picks),
      chat, foot));

  // What the player gave, back on the screen. It is the same field, moved here and locked:
  // no code has read it, and a password still shows only its dots.
  const lootRow = (label, what) => h('li', { class: 'loot' }, h('span', {}, label), h('div', {}, what));
  const lootRows = (k) => (loot[k] ?? []).map(({ label, fields }) => {
    for (const el of fields) {
      el.hidden = false;
      el.inert = true;
    }
    return lootRow(label, fields);
  });

  const question = (choice) => {
    const own = h('li', { class: 'say say--me' });
    if (QUESTIONS[choice]) own.append(QUESTIONS[choice]);
    else if (live) {
      field.readOnly = true;
      field.classList.add('is-sent');
      own.append(field);
    } else own.append('Your question');
    return own;
  };
  let at = null;

  return {
    page,
    card: null,
    overlays: [],

    refuses(step, choice) {
      // Only the length is looked at, never the words.
      if (choice !== 'send' || field.textLength >= 2) return false;
      put(hint, 'Write a question, or tap one above.');
      return true;
    },

    update(state) {
      const was = at;
      at = state.outcome === 'trapped' ? 'done' : 'ask';
      put(hello, {
        sendId: 'Hi! Your ID is accepted, and your free year has started. What can I do for you?',
        sendNumber: 'Hi! Your ID is accepted, and your free year has started. What can I do for you?',
        sendSelfie: 'Hi! Nice to see you. Your free year has started. What can I do for you?',
      }[state.road] ?? {
        escaped: 'Hi! No more checks. I am your premium AI, and I am free for you. What can I do for you?',
      }[state.after] ?? 'Hi! I am your premium AI. What can I do for you?');
      warn.hidden = at === 'done' || !state.tricks.some((x) => x.trick === 'last');
      ideas.hidden = at === 'done';
      tricks.hidden = at === 'done';
      if (at === was) return null;
      if (at === 'done') {
        put(hint, '');
        chat.append(question(state.choice));
        // In the replay the whole answer is there at once.
        if (!live) {
          page.classList.add('is-dark');
          chat.append(...answerLines(state).map((l) => says(l.text, l.item ? 'say--item' : '')));
        }
        box.hidden = true;
        chat.scrollTop = chat.scrollHeight;
      }
      if (state.outcome === 'escaped') field.value = '';
      return null;
    },

    /** Live only: the answer, line by line. Then a button, so that everybody can read in peace. */
    playEnding(choice, { timers, onDone, state }) {
      const beat = timings.answer;
      const ids = new Set();
      const dots = h('li', { class: 'say say--dots', 'aria-label': 'typing' }, h('i', {}), h('i', {}), h('i', {}));
      const toEnd = () => { chat.scrollTop = chat.scrollHeight; };
      const stop = () => {
        ids.forEach((id) => timers.clear(id));
        ids.clear();
        field.value = '';
      };
      chat.append(dots);
      toEnd();
      let t = beat.firstMs;
      const lines = answerLines(state);
      let given = 0;
      lines.forEach((line, i) => {
        ids.add(timers.set(() => {
          if (line.dark) {
            page.classList.add('is-dark');
            feel('reveal');
          } else if (line.item) feel('item');
          dots.before(says(line.text, line.item ? 'say--item' : ''));
          if (line.item) {
            dots.before(...lootRows(given));
            given += 1;
          } else if (line.device && state.about) dots.before(lootRow('What I see of you', state.about));
          if (i === lines.length - 1) dots.remove();
          toEnd();
        }, t));
        // A line that shows something of the player's needs a moment more.
        t += lines[i + 1]?.item && !line.item ? beat.lineMs : line.item ? beat.listMs : beat.lineMs;
      });
      ids.add(timers.set(() => {
        const through = h('button', { type: 'button', class: 'ai__door', onclick: () => {
          through.disabled = true; // a second tap must not open the other side twice
          stop();
          onDone();
        } }, door);
        foot.append(through);
        toEnd();
        through.focus({ preventScroll: true });
      }, t - beat.lineMs + beat.doorMs));
      return stop;
    },
  };
}
