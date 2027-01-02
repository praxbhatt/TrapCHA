// The scammer's side of the film: the screen on the desk, seen over the shoulder.
// It only draws. What happens, and when, is written in js/director.js.

import { h, icon, reducedMotion, s } from '../dom.js?v=18ffa5afac';

const SIGNS = { file: 'arrow', key: 'key', phone: 'eye', chat: 'chat', face: 'face', mail: 'mail' };
const WORDS = {
  contacts: ['crowd', 'Contacts'], messages: ['mail', 'Messages'], photos: ['heart', 'Photos'], camera: ['eye', 'Camera'], calls: ['chat', 'Calls'], location: ['globe', 'Location'],
  passwords: ['key', 'Saved passwords'], logins: ['lock', 'Open logins'], documents: ['card', 'Documents'], screen: ['eye', 'Your screen'],
};

/** Television snow. It runs only while it is on the page. */
export function snow() {
  const el = h('canvas', { class: 'snowy', width: 96, height: 64, 'aria-hidden': 'true' });
  const ctx = el.getContext('2d');
  const image = ctx.createImageData(96, 64);
  let was = 0;
  const paint = (t) => {
    if (t - was > 70) {
      was = t;
      for (let i = 0; i < image.data.length; i += 4) {
        const v = Math.random() * 190;
        image.data.set([v, v * 0.86, v * 0.84, 255], i);
      }
      ctx.putImageData(image, 0, 0);
    }
    if (el.isConnected && !reducedMotion()) requestAnimationFrame(paint);
  };
  requestAnimationFrame(paint);
  return el;
}

const face = () => s('svg', { viewBox: '0 0 100 120', class: 'rface' },
  s('path', { class: 'rface__skin', d: 'M10 120 C12 92 30 88 40 84 V74 C28 66 24 52 24 40 C24 20 36 10 50 10 S76 20 76 40 C76 52 72 66 60 74 V84 C70 88 88 92 90 120 Z' }),
  s('path', { class: 'rface__hair', d: 'M23 44 C18 16 34 4 50 4 S84 14 77 44 C74 30 66 25 50 25 S27 30 23 44 Z' }),
  s('path', { class: 'rface__mesh', d: 'M50 25 L36 40 L50 48 L64 40 Z M36 40 L30 54 L42 60 L50 48 L58 60 L70 54 L64 40 M42 60 L50 72 L58 60 M30 54 L38 68 L50 72 L62 68 L70 54 M42 60 H58' }),
  [[50, 25], [36, 40], [64, 40], [50, 48], [30, 54], [70, 54], [42, 60], [58, 60], [38, 68], [62, 68], [50, 72]].map(([cx, cy]) => s('circle', { cx, cy, r: 1.7 })));

const map = () => s('svg', { viewBox: '0 0 80 50', class: 'rmap' },
  s('path', { d: 'M0 16 H80 M0 37 H80 M19 0 V50 M52 0 V50 M0 50 L44 0 M62 0 L80 22' }), s('circle', { class: 'rmap__ring', cx: 52, cy: 37, r: 9 }), s('circle', { cx: 52, cy: 37, r: 3.4 }));
const photos = () => h('div', { class: 'rphotos' }, [0, 5, 2, 8].map((n) => h('i', { class: `rphotos--${n}` })));

const INSIDE = {
  contacts: () => h('p', {}, 'Mom, Dad, Riya', h('b', {}, '+211')),
  messages: () => h('p', { class: 'rtile__sms' }, 'all new ones', h('b', {}, 'live')),
  photos,
  camera: () => h('div', { class: 'rcam' }, snow(), face()),
  calls: () => h('p', {}, 'sent on to', h('b', {}, 'my number')),
  location: map,
};
const COPIED = { passwords: '37', logins: '12', documents: '112', screen: 'live' };

const line = (...inside) => h('p', { class: 'rbig' }, ...inside);
const caret = () => h('i', { class: 'caret' });

// Each screen gives back what it is made of, and the spots that change while it is open.
const SCREENS = {
  watch: ({ about }) => ({
    title: 'visitors',
    body: [h('div', { class: 'radar' }, h('i'), h('b')), h('p', { class: 'rwatch' }, h('b', {}, '1 online'), h('span', {}, about || 'on my page'))],
  }),
  file: ({ name, real }) => ({
    title: 'sent to them',
    body: [h('div', { class: 'rfile' }, icon('arrow', 30), h('b', {}, real)), h('p', { class: 'rnote' }, `In this game: only a picture, ${name}`)],
  }),
  views: ({ up }) => ({
    title: 'my post',
    body: [h('div', { class: `rviews ${up ? 'is-up' : ''}` }, h('b', {}, h('span', {}, '48.2K'), h('span', {}, '55.9K'), h('span', {}, '61.4K')), h('small', {}, 'views')),
      s('svg', { viewBox: '0 0 200 50', class: `rchart ${up ? 'is-up' : ''}`, preserveAspectRatio: 'none' }, s('path', { d: 'M0 44 L40 42 L70 43 L100 40 L122 36 L150 20 L172 12 L200 3' }))],
  }),
  mirror: ({ on }) => ({
    title: 'their phone',
    body: [h('div', { class: 'rmirror' }, ['contacts', 'messages', 'photos', 'camera', 'calls', 'location'].map((id) => tileOf(id, on.includes(id))))],
  }),
  taken: () => ({
    title: 'their computer',
    body: [h('ul', { class: 'rtaken' }, ['passwords', 'logins', 'documents', 'screen'].map((id) => h('li', { 'data-id': id }, icon(WORDS[id][0], 18), h('span', {}, WORDS[id][1]), h('i', {}, h('b')), h('em', {}, COPIED[id]))))],
  }),
  keys: ({ label }) => {
    const text = h('span');
    return { title: 'live: their keyboard', spots: { text }, body: [h('p', { class: 'rlabel' }, label), line(text, caret())] };
  },
  tries: () => ({
    title: 'same email, same password',
    body: [h('ul', { class: 'rtries' }, [['mail', 1], ['shop', 1], ['games', 0], ['college', 1]].map(([name, ok]) => h('li', { class: ok ? 'is-open' : '' }, h('span', {}, name), h('b', {}, ok ? 'OPEN' : 'wrong'))))],
  }),
  link: ({ number, code }) => {
    const text = h('span', {}, number);
    return {
      title: 'link a new device', spots: { text },
      body: [h('p', { class: 'rlabel' }, 'phone number'), line('+91 ', text, code ? null : caret()), code ? h('div', { class: 'rcode' }, h('small', {}, 'the app gives me a code'), h('b', {}, `${code.slice(0, 4)} ${code.slice(4)}`)) : null],
    };
  },
  // My computer waits at the door, and the player types the key in.
  door: ({ code }) => {
    const cells = [...code].map(() => h('i'));
    return { title: 'link a new device', spots: { cells }, body: [h('p', { class: 'rlabel' }, 'my code'), line(`${code.slice(0, 4)} ${code.slice(4)}`), h('div', { class: 'rcells' }, h('small', {}, 'they type it in, right now'), h('div', {}, cells))] };
  },
  chats: () => {
    const text = h('span');
    const mine = h('p', { class: 'rchat rchat--me' }, h('small', {}, 'me, as you'), text, caret());
    const answer = h('p', { class: 'rchat', hidden: true }, h('small', {}, 'Mom'), 'Ok. Sending it now.');
    return { title: 'their chat app', spots: { text, mine, answer }, body: [h('p', { class: 'rchat' }, h('small', {}, 'Mom'), 'Did you eat?'), mine, answer] };
  },
  reset: ({ mail }) => {
    const text = h('span', {}, mail);
    const cells = Array.from({ length: 6 }, () => h('i'));
    return {
      title: 'forgot password?', spots: mail ? { cells } : { text },
      body: [h('p', { class: 'rlabel' }, 'photo app, their email'), line(text, mail ? null : caret()), mail ? h('div', { class: 'rcells' }, h('small', {}, 'waiting for their code'), h('div', {}, cells)) : null],
    };
  },
  locked: () => ({ title: 'their photo app', body: [photos(), h('ul', { class: 'rtries' }, h('li', { class: 'is-open' }, h('span', {}, 'new password'), h('b', {}, 'SET BY ME')), h('li', { class: 'is-open' }, h('span', {}, 'their phone'), h('b', {}, 'LOGGED OUT')))] }),
  forge: () => ({
    title: 'new identity',
    body: [h('div', { class: 'rforge' }, h('div', { class: 'rforge__photo' }, face(), h('i')), h('div', {}, h('b', {}, 'IDENTITY CARD'), h('p', {}, 'Name ', h('em', {}, 'yours')), h('p', {}, 'Address ', h('em', { class: 'is-mine' }, 'mine'))), h('strong', {}, 'FORGED'))],
  }),
  desk: () => {
    const text = h('span');
    return { title: 'the “AI”', spots: { text }, body: [h('p', { class: 'rlabel' }, 'I answer them'), line(text, caret())] };
  },
  lost: () => ({ title: 'visitors', body: [h('div', { class: 'rlost' }, snow(), h('b', {}, 'NO SIGNAL'))] }),
};

function tileOf(id, on) {
  const [sign, name] = WORDS[id];
  return h('section', { class: `rtile ${on ? 'is-on' : ''}`, 'data-id': id }, h('h3', {}, icon(sign, 15), name), INSIDE[id]());
}

// Head and shoulders in front of the screen, out of focus. It makes the flat screen a room.
const shoulder = () => s('svg', { viewBox: '0 0 300 160', class: 'rig__me', 'aria-hidden': 'true', preserveAspectRatio: 'xMaxYMax meet' },
  s('path', { d: 'M40 170 C48 122 92 112 118 102 C108 84 104 62 112 42 C120 20 140 10 160 12 C184 13 200 30 203 52 C206 72 200 90 190 102 C220 112 262 122 272 170 Z' }));

export function createRig() {
  const title = h('span', {}, '');
  const stage = h('div', { class: 'rig__body' });
  const lines = h('ol', { class: 'rig__log' });
  const vault = h('p', { class: 'rig__vault', 'aria-hidden': 'true' });
  const screen = h('div', { class: 'rig__screen' },
    h('div', { class: 'rig__win' }, h('p', { class: 'rig__bar' }, h('i'), title), stage), lines);
  const el = h('section', { class: 'rig', 'aria-label': 'The scammer’s screen (simulated)' },
    h('p', { class: 'pane__tag pane__tag--me' }, h('span', {}, 'Scammer'), vault), screen, shoulder());
  let spots = {};

  const restart = (node, name) => {
    node.classList.remove(name);
    void node.offsetWidth;
    node.classList.add(name);
  };
  return {
    el,
    show(name, data = {}) {
      const { title: text, body, spots: found = {} } = SCREENS[name](data);
      spots = found;
      title.textContent = text;
      stage.dataset.show = name;
      stage.replaceChildren(...body.filter(Boolean));
      restart(stage, 'is-new');
    },
    log(text, tone) {
      lines.append(h('li', { class: tone }, h('span', {}, text)));
      while (lines.children.length > 3) lines.firstChild.remove();
    },
    clearLog: () => lines.replaceChildren(),
    /** The same letters as on the other side, at the same moment. */
    type(text) {
      if (spots.text) spots.text.textContent = text;
      spots.cells?.forEach((cell, i) => { cell.textContent = text[i] ?? ''; });
    },
    sent() {
      spots.mine?.classList.add('is-sent');
      if (spots.answer) spots.answer.hidden = false;
    },
    light: (id) => stage.querySelector(`[data-id="${id}"]`)?.classList.add('is-on'),
    bank(code) {
      stage.querySelector('[data-id="messages"]')?.replaceChildren(h('h3', {}, icon('mail', 15), 'Messages'), h('p', { class: 'rtile__code' }, 'BANK code', h('b', {}, code)));
    },
    /** What is mine by now. isNew: the last one has just come in. */
    vault(signs, isNew = false) {
      vault.classList.toggle('is-new', isNew);
      vault.replaceChildren(...signs.slice(-6).map((x) => h('span', {}, icon(SIGNS[x], 15))));
    },
    hit: () => restart(screen, 'is-hit'),
    /** Where things that fly over should land. */
    spot: () => stage.getBoundingClientRect(),
  };
}
