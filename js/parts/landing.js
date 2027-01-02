// The page of levels 1 and 2: a product site that can be tried out. The human check stands
// in front of the running apps, and below it the page goes on, as a real offer does.
//
// Every demo is written in advance. There is no AI, and nothing here is part of the game:
// no step, no trick, no field. The replay shows only the top of the page.

import { h, icon, reducedMotion } from '../dom.js?v=cb47570e71';
import { clipOf } from './clips.js?v=cb47570e71';
import { AIS, signOf, signRow } from './ais.js?v=cb47570e71';
import { HELP } from './info.js?v=cb47570e71';

const BY_ID = Object.fromEntries(AIS.map((ai) => [ai.id, ai]));
const PRICE = { nightpatch: 450, farside: 350, askwell: 300, baleen: 249, twinlight: 400, galewise: 250 }; // a month
const WORD_MS = 42;
const SHOT_S = 9;

const CHAT = [
  ['Recursion', 'Explain recursion like I am ten', 'You are in a queue and want to know your place. You ask the person in front, who asks the person in front of them. The first one says “one”, and the answers come back, plus one each time.'],
  ['Exam plan', 'I have 5 days and 4 subjects', 'Give the hardest subject days one and two. One day each for the next two. On the last day, read only your own notes for the fourth, and sleep early.'],
  ['In Hindi', 'Photosynthesis, simple Hindi', 'पौधे धूप, पानी और हवा की कार्बन डाइऑक्साइड से अपना खाना बनाते हैं। बदले में वे हमें ऑक्सीजन देते हैं।'],
];
// [look, line]. The bug, and the same code after the fix.
const BUG = [['', 'def average(marks):'], ['del', '    return sum(marks) / len(marks)'], ['', ' '], ['', 'print(average([]))']];
const FIX = [['', 'def average(marks):'], ['add', '    if not marks:'], ['add', '        return 0'], ['', '    return sum(marks) / len(marks)'], ['', ' '], ['', 'print(average([]))']];
// [place in img/tiles.jpg, what was asked for]
const FILM = [[8, 'Red boat on green water, slow push in'], [0, 'Orange bike in the park, morning light'], [3, 'Motorbike in the hills, wide shot'], [6, 'Yellow bus under a big sky']];

const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
const photo = (cell) => h('span', { class: `ph tile--${cell}` });
const code = (rows) => rows.map(([look, text]) => h('span', { class: look || null }, text));
const bar = (ai, ...more) => h('p', { class: 'bar' }, signOf(ai, 26), ai.name, ...more);
const button = (look, text, onclick) => h('button', { type: 'button', class: look, onclick }, text);
const press = (all, one) => all.forEach((x) => x.setAttribute('aria-pressed', String(x === one)));

/** A chat that answers word by word. */
function chatApp(still) {
  const ask = h('p', { class: 'app__me' }, CHAT[0][1]);
  const answer = h('p', { class: 'app__it' }, CHAT[0][2]);
  let turn = 0;
  const talk = (i) => {
    turn += 1;
    const mine = turn;
    const words = CHAT[i][2].split(' ');
    press(chips, chips[i]);
    ask.textContent = CHAT[i][1];
    if (still) {
      answer.textContent = CHAT[i][2];
      return;
    }
    answer.textContent = '';
    answer.classList.add('is-typing');
    const next = (n) => setTimeout(() => {
      if (mine !== turn || !answer.isConnected) return;
      answer.textContent = words.slice(0, n).join(' ');
      if (n < words.length) next(n + 1);
      else answer.classList.remove('is-typing');
    }, n === 1 ? 450 : WORD_MS);
    next(1);
  };
  const chips = CHAT.map(([name], i) => button('chip', name, () => talk(i)));
  press(chips, chips[0]);
  return { el: h('div', { class: 'app app--chat', 'data-depth': '7' }, bar(BY_ID.askwell), ask, answer, h('div', { class: 'chips' }, chips)), talk };
}

function codeDemo() {
  const src = h('pre', {}, code(BUG));
  const out = h('p', { class: 'term__out' }, 'ZeroDivisionError: division by zero');
  let fixed = false;
  const fix = button('term__fix', 'Fix it', () => {
    fixed = !fixed;
    src.replaceChildren(...code(fixed ? FIX : BUG));
    out.textContent = fixed ? '0    Fixed: an empty list has no average.' : 'ZeroDivisionError: division by zero';
    out.classList.toggle('is-ok', fixed);
    fix.textContent = fixed ? 'Undo' : 'Fix it';
  });
  return h('div', { class: 'demo term' }, h('p', { class: 'bar' }, 'average.py', fix), src, out);
}

function notesDemo() {
  const answers = [['Nothing', false], ['Memory', true], ['Registers', false]].map(([text, right]) => {
    const el = button('quiz__btn', text, () => {
      if (right) answers.forEach((x) => x.classList.remove('is-wrong'));
      el.classList.add(right ? 'is-right' : 'is-wrong');
    });
    return el;
  });
  return h('div', { class: 'demo reader' },
    h('div', { class: 'reader__page' }, h('p', {}, h('b', {}, 'Unit 3, Operating systems')),
      h('p', {}, 'A process is a program in execution. ', h('mark', {}, 'A thread is the smallest unit that the CPU can schedule.'), ' Threads of one process share its memory.')),
    h('div', { class: 'quiz' }, h('p', {}, 'What do threads of one process share?'), h('div', { class: 'quiz__row' }, answers)));
}

function filmDemo(still) {
  const shot = h('div', { class: 'shot' }, photo(FILM[0][0]));
  const time = h('span', { class: 'shot__time' }, '00:02');
  const text = h('p', { class: 'film__line' }, FILM[0][1]);
  let second = 2;
  const strip = FILM.map(([cell, line], i) => {
    const el = h('button', { type: 'button', 'aria-label': line, onclick: () => {
      shot.firstChild.replaceWith(photo(FILM[i][0]));
      text.textContent = line;
      second = 0;
      press(strip, el);
    } }, photo(cell));
    return el;
  });
  press(strip, strip[0]);
  shot.append(time);
  const el = h('div', { class: 'demo film' }, shot, text, h('div', { class: 'film__strip' }, strip));
  if (!still) {
    const id = setInterval(() => {
      if (!el.isConnected) {
        clearInterval(id);
        return;
      }
      second = (second + 1) % SHOT_S;
      time.textContent = `00:0${second}`;
    }, 1000);
  }
  return el;
}

/** Prices are crossed out one by one, and the sum falls to nothing. */
function costSection(still) {
  const total = h('b', {}, '₹0');
  const prices = AIS.map((ai) => h('span', { class: 'bill__price' }, rupees(PRICE[ai.id])));
  const bill = h('ul', { class: 'bill' }, AIS.map((ai, i) => h('li', {}, signOf(ai, 40), h('span', {}, ai.name), prices[i])));
  let months = 1;
  let run = 0;
  const fall = () => {
    run += 1;
    if (still) return;
    const mine = run;
    const from = AIS.reduce((sum, ai) => sum + PRICE[ai.id], 0) * months;
    bill.classList.remove('is-struck');
    void bill.offsetWidth;
    bill.classList.add('is-struck');
    const t0 = performance.now();
    const step = (t) => {
      if (mine !== run || !total.isConnected) return;
      const k = Math.min(1, Math.max(0, (t - t0 - 500) / 1100));
      total.textContent = rupees(Math.round(from * (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const spans = [['A month', 1], ['12 months', 12]].map(([name, n]) => {
    const el = button('', name, () => {
      months = n;
      press(spans, el);
      prices.forEach((x, i) => { x.textContent = rupees(PRICE[AIS[i].id] * n); });
      fall();
    });
    return el;
  });
  press(spans, spans[0]);
  if (still) bill.classList.add('is-struck');
  const sum = h('p', { class: 'cost__sum' }, h('span', {}, 'With the pass'), total);
  const el = h('section', { class: 'cost' }, h('div', { class: 'lead' }, h('h2', {}, 'What the six cost alone'), h('div', { class: 'switch', role: 'group', 'aria-label': 'Show prices for' }, spans)), bill, sum);
  return { el, sum, fall };
}

/**
 * card: the human check or the key, the only part that belongs to the game.
 * onInfo(id) opens a sheet of info.js.
 */
export function landing({ card, live, onInfo }) {
  const still = !live || reducedMotion();
  const chat = chatApp(still);
  const field = h('div', { class: 'field' },
    h('div', { class: 'app app--code', 'aria-hidden': 'true', 'data-depth': '15' }, bar(BY_ID.nightpatch),
      h('pre', {}, h('span', {}, '  def average(marks):'), h('span', { class: 'del' }, '-   return sum(marks) / len(marks)'), h('span', { class: 'add' }, '+   if not marks:'), h('span', { class: 'add' }, '+       return 0'), h('span', { class: 'add' }, '+   return sum(marks) / len(marks)'))),
    h('div', { class: 'app app--film', 'aria-hidden': 'true', 'data-depth': '26' }, h('div', { class: 'shot' }, photo(8)), bar(BY_ID.twinlight)),
    chat.el, card);
  const hero = h('div', { class: 'hero' },
    h('div', { class: 'pitch' },
      h('h2', {}, 'Premium AI, free for 12 months'),
      h('p', {}, 'Six AIs that students pay for, in one pass. Pass a quick human check and start today.'),
      signRow(44),
      h('p', { class: 'pitch__price' }, h('s', {}, '₹1,999 a month'), h('b', {}, '₹0'))),
    field);
  if (!live) return { el: [hero], go: () => false };

  // Every button of the page leads back to the one thing to do.
  const claim = () => {
    hero.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    card.classList.remove('is-called');
    void card.offsetWidth;
    card.classList.add('is-called');
  };
  const tools = h('ul', { class: 'tools', 'aria-label': 'The six AIs' }, AIS.map((ai) => h('li', { class: `tool tool--${ai.id}` }, clipOf(ai.id), h('div', { class: 'tool__name' }, signOf(ai, 34), h('b', {}, ai.name)), h('span', {}, ai.does))));
  const pack = (look, name, text, ids, demo) => h('article', { class: `pack pack--${look}` },
    h('div', { class: 'pack__text' }, h('h3', {}, name), h('p', {}, text),
      h('ul', {}, ids.map((id) => h('li', {}, signOf(BY_ID[id], 44), h('span', {}, h('b', {}, BY_ID[id].name), BY_ID[id].does)))),
      h('div', { class: 'pack__pay' }, h('span', {}, h('s', {}, rupees(ids.reduce((sum, id) => sum + PRICE[id], 0))), h('b', {}, '₹0')), button('go', `Get the ${name}`, claim))), demo);
  const packs = h('section', { class: 'packs' },
    h('div', { class: 'lead' }, h('h2', {}, 'Pick the pack that fits your week'), h('p', {}, 'Every pack opens two AIs at once. You can change it later.')),
    pack('code', 'Code pack', 'For assignments, projects and the night before a deadline.', ['nightpatch', 'farside'], codeDemo()),
    pack('day', 'Everyday pack', 'For questions, notes and everything you have to read by Monday.', ['askwell', 'baleen'], notesDemo()),
    pack('film', 'Video pack', 'For reels, club events and plans that people stick to.', ['twinlight', 'galewise'], filmDemo(still)));
  const cost = costSection(still);
  const questions = h('section', { class: 'questions' }, h('h2', {}, 'Questions'), h('div', {}, HELP.map(([ask, answer], i) => h('details', { open: i === 0 }, h('summary', {}, ask), h('p', {}, answer)))));
  const end = h('section', { class: 'end' }, h('h2', {}, 'Your first year is on us'), button('go', 'Claim my pass', claim));
  const foot = h('p', { class: 'foot' }, button('', 'Terms', () => onInfo('terms')), button('', 'Privacy', () => onInfo('privacy')), h('span', {}, '© 2027 AI Student Pass'));

  // --- movement: the apps drift with the mouse and the scroll, and the packs pile up ---
  const apps = field.querySelectorAll('.app');
  let px = 0;
  let py = 0;
  const drift = () => {
    const gone = Math.min(1, (hero.parentElement?.scrollTop ?? 0) / 700);
    apps.forEach((app) => {
      const depth = Number(app.dataset.depth);
      app.style.translate = `${(px * depth).toFixed(1)}px ${(py * depth - gone * depth * 3).toFixed(1)}px`;
    });
  };
  if (!still) {
    field.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const box = field.getBoundingClientRect();
      px = ((e.clientX - box.left) / box.width) * 2 - 1;
      py = ((e.clientY - box.top) / box.height) * 2 - 1;
      drift();
    });
    setTimeout(() => answerOnce(), 900);
  }
  let answered = false;
  function answerOnce() {
    if (!answered && chat.el.isConnected) chat.talk(0);
    answered = true;
  }
  chat.el.addEventListener('click', () => { answered = true; }, true);
  // A pack that is higher than the screen sticks by its lower edge, so that all of it can be read.
  const piles = [...packs.querySelectorAll('.pack')];
  const pile = () => {
    const page = hero.parentElement;
    if (page) piles.forEach((x, i) => { x.style.top = `${Math.min(70 + i * 10, page.clientHeight - 20 - x.offsetHeight)}px`; });
  };
  const sizes = new ResizeObserver(pile);
  piles.forEach((x) => sizes.observe(x));
  const seen = new IntersectionObserver((all) => {
    for (const x of all) {
      x.target.classList.toggle('is-seen', x.isIntersecting);
      if (x.target === cost.sum && x.isIntersecting) cost.fall();
    }
  }, { threshold: 0.4 });
  [cost.sum, packs.querySelector('.reader__page'), ...tools.children].forEach((x) => seen.observe(x));

  const places = { get: packs, help: questions, offer: cost.el };
  return {
    el: [hero, tools, packs, cost.el, questions, end, foot],
    claim,
    onScroll: still ? () => {} : drift,
    /** The links of the header lead to a place on this page. False when it has none. */
    go(id) {
      if (id === 'home') claim();
      else places[id]?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
      return id === 'home' || id in places;
    },
  };
}
