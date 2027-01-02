// The director of the film after level 5. No DOM here.
//   direct()   the finished rounds -> the shots, in the order the player lived them
//
// Every shot has two sides at once. On one side the real page runs again, from the events of
// the round: the same button is pressed, the same screen comes. On the other side the scammer
// does something with it, in the same second. film.js draws both.
//
// A shot: { round, from, vault, filled, rig, cues, hold }
//   from    how many events of the round have happened when the shot opens
//   vault   what the scammer holds already, for the row of signs on that side
// A cue: { do, ..., wait }. "wait" is the time until the next cue, in ms.
//
// What the player typed is never used: the film types examples of its own.

import { GIFTS } from './gift.js?v=18ffa5afac';
import { endingOf } from './levels.js?v=18ffa5afac';
import { EVENT } from './recorder.js?v=18ffa5afac';

export const EXAMPLE = Object.freeze({ mail: 'you@mail.example', password: 'sunshine2008', phone: '90000 12345', id: 'AB12 3456 78' });

// What each funny picture would be in a real scam.
const REAL = {
  [GIFTS.surprise.name]: { phone: 'ai-student-pass.apk', laptop: 'ai-student-pass-setup.exe' },
  [GIFTS.appPhone.name]: { phone: 'api-key-generator.apk', laptop: 'api-key-generator.exe' },
  [GIFTS.appLaptop.name]: { phone: 'api-key-generator.apk', laptop: 'api-key-generator-setup.exe' },
  [GIFTS.waited.name]: { phone: 'your-api-key.apk', laptop: 'your-api-key.txt.exe' },
};

const SOURCES = {
  phone: {
    text: 'In March 2026, I4C, the cyber crime centre of India, warned of apps that ask for one permission, called Accessibility, and then approve others by themselves: messages, contacts, camera and calls.',
    href: 'https://i4c.mha.gov.in/theme/resources/advisories/ADVISORY%20TAU-ADV-012-%20Android%20GOD%20Mode%20Advisory.pdf',
  },
  laptop: {
    text: 'In July 2026, Microsoft described fake checks that made people paste a command. It took saved passwords, open logins and documents.',
    href: 'https://www.microsoft.com/en-us/security/blog/2026/07/16/acr-stealer-two-observed-intrusion-chains-amid-increased-threat-activity',
  },
};

export const PERMISSIONS = Object.freeze(['contacts', 'messages', 'photos', 'camera', 'calls', 'location']);
export const TAKEN = Object.freeze(['passwords', 'logins', 'documents', 'screen']);

// --- small words for the cues ---
const cap = (text, wait = 0) => ({ do: 'cap', text, wait });
const aim = (step, choice, wait = 900) => ({ do: 'aim', step, choice, wait });
const tap = (wait = 260) => ({ do: 'tap', wait });
const to = (n, wait = 500) => ({ do: 'to', n, wait });
const send = (sign, wait = 750) => ({ do: 'send', sign, wait });
const log = (text, tone = '', wait = 450) => ({ do: 'log', text, tone, wait });
const rig = (show, data = {}, wait = 500) => ({ do: 'rig', show, data, wait });
const own = (sign) => ({ do: 'own', sign, wait: 0 });
// Letter by letter, on both sides at once.
const type = (field, text, ms = 85) => [...text].map((_, i) => ({ do: 'type', field, text: text.slice(0, i + 1), wait: i === text.length - 1 ? 450 : ms }));
const write = (text, ms = 45) => [...text].map((_, i) => ({ do: 'write', text: text.slice(0, i + 1), wait: i === text.length - 1 ? 700 : ms }));

/** rounds as they come from the game: [{device, level, events, gift, early}]. Empty when nothing was given. */
export function direct(rounds) {
  const shots = [];
  const sum = [];
  const vault = [];
  const files = [];
  let source = null;

  const add = (round, from, show, cues, { filled = [], hold = 1100 } = {}) => {
    shots.push({ round, from, rig: show, vault: [...vault], filled, cues: cues.flat(), hold });
    cues.flat().forEach((cue) => { if (cue.do === 'own') vault.push(cue.sign); });
  };
  const gave = (what, did, undo) => sum.push({ gave: what, did, undo });

  // Which file would be opened: the app the player asked for, or else the last one that came.
  // Who pressed OK in the Run box has opened the door already.
  const ends = rounds.map(({ events, level, device }) => {
    const end = events.at(-1);
    return end && end.type !== EVENT.SCAM ? { choice: end.choice, ending: endingOf(level.versions[device], end.choice) } : null;
  });
  // A file that came along, but every page closed: nothing was given, and the film would lie.
  if (ends.every((x) => x === null)) return [];
  const came = rounds.map(({ early, gift, level, device }, i) => [early && level.versions[device].onImages, gift && ends[i]?.ending?.gift].filter(Boolean));
  const ran = rounds.findIndex(({ level, device }, i) => ends[i] && level.number === 1 && device === 'laptop');
  const asked = ends.findIndex((x) => x?.choice === 'now');
  const opened = ran !== -1 ? ran : asked !== -1 ? asked : came.findLastIndex((x) => x.length > 0);

  const file = (gift, on) => {
    if (files.some((f) => f.name === gift.name)) return [];
    const one = { name: gift.name, real: REAL[gift.name][on] };
    files.push(one);
    return [{ do: 'arrive', file: one, wait: 900 }, send('file'), rig('file', one, 300), log(`delivered: ${one.real}`, 'hot', 900), own('file')];
  };

  rounds.forEach(({ device, level, events }, i) => {
    const phone = device === 'phone';
    const last = (step, choice) => events.findLastIndex((e) => e.type === EVENT.STEP && e.step === step && (choice === undefined || e.choice === choice));
    const ready = (k) => { // the page has finished "working" after event k
      const r = events.findIndex((e, n) => n > k && e.type === EVENT.READY);
      return r === -1 ? k + 1 : r + 1;
    };
    const end = ends[i];
    const choice = end?.choice;
    const { code = '', about = '' } = events[0] ?? {};

    if (level.number === 1) {
      const k = last('images');
      if (k !== -1) {
        const [gift] = came[i];
        add(i, k, ['watch', { about }], [
          cap('This is you, at my human check.'), log('visitor online', '', 700),
          aim('images', undefined, 800), { do: 'tiles', ids: events[k].picked ?? [], wait: 500 },
          cap('You press Verify.'), tap(), to(k + 1, 300),
          ...(gift ? [cap('And with that one tap, a file comes along.'), ...file(gift, device)] : []),
        ]);
      }
      if (end && phone) {
        const c = last('copylink', 'copy');
        add(i, c, ['views', { up: false }], [
          cap('You copy the link of my post.'), aim('copylink', 'copy'), tap(), to(c + 1, 200), send('link'),
          rig('views', { up: true }, 300), cap('I never needed the link. Every copy lifts my post.'), log('views: 48.2K, now 61.4K', 'hot', 1900),
        ]);
        gave('A copied link', 'I showed my trap to more students.', 'A human check never needs a link or a post.');
      }
      if (end && !phone) {
        const r = last('run');
        if (r !== -1) add(i, r, ['watch', { about }], [
          cap('You press OK, and my text runs.'), aim('run'), tap(), to(r + 1, 100), { do: 'flash', wait: 1000 },
          send('key'), log('program started', 'hot', 300), log('connection open', 'hot', 900), own('key'),
        ]);
      }
    }

    if (level.number === 2 && end) {
      const k = last(choice === 'now' ? 'queue' : 'login', choice);
      if (choice === 'now') {
        add(i, k, ['watch', { about }], [
          cap('You do not want to wait.'), aim('queue', 'now'), tap(), to(k + 1, 300),
          cap('So you take my app yourself.'), ...came[i].flatMap((g) => file(g, device)),
        ]);
      } else {
        add(i, k, ['keys', { label: 'their email' }], [
          cap('You sign in. I see every key you press.'), { do: 'look', field: 'mail', wait: 800 }, ...type('mail', EXAMPLE.mail, 70),
          rig('keys', { label: 'their password' }, 200), cap('You see dots. I see letters.'), { do: 'look', field: 'password', wait: 500 }, ...type('password', EXAMPLE.password, 130),
          aim('login', 'signin', 700), tap(), to(k + 1, 200), send('key'),
          rig('tries', {}, 400), cap('One password, and I try it everywhere.'), log('same password: 3 of 4 open', 'hot', 2600), own('key'),
        ]);
        const gifts = came[i].flatMap((g) => file(g, device));
        if (gifts.length) add(i, events.length, ['file', files.at(-1)], [cap('With it came one more file.'), ...gifts]);
        gave('Your email and password', 'I tried them on your other accounts.', 'Change that password everywhere you use it. Use a different one for each site.');
      }
    }

    if (i === opened) {
      source = SOURCES[device];
      const app = files.at(-1)?.real;
      if (phone) {
        add(i, events.length, ['mirror', { on: [] }], [
          cap('You open it. It wants one Allow.'), { do: 'install', app, wait: 2300 }, { do: 'allow', wait: 700 }, send('lock', 600),
          log('accessibility: allowed', 'hot', 300), { do: 'permissions', wait: 500 },
          cap('Now look: nobody is touching your phone.'),
          ...PERMISSIONS.map((id) => ({ do: 'permit', id, wait: 620 })),
          cap('Your bank sends you a code. We both read it.'), { do: 'bank', code: '482 107', wait: 2600 }, own('phone'),
        ]);
        gave('One file and one Allow', 'I took your contacts, messages, photos and your location.', 'Switch off Wi-Fi and mobile data. Restart the phone in safe mode and remove the app. If it comes back, reset the phone. Call your bank.');
      } else {
        add(i, events.length, ['taken', {}], [
          ...(ran === i ? [] : [cap('You open it. It says “Preparing your key”.'), { do: 'setup', app, wait: 2200 }, send('key'), log('program started', 'hot', 300)]),
          cap('Your screen looks normal. Mine does not.'),
          ...TAKEN.map((id) => ({ do: 'take', id, wait: 900 })), log('copied, without a word', 'hot', 1200), own('phone'),
        ]);
        gave(ran === i ? 'One paste and one OK' : 'One file, opened', 'I took your saved passwords, your open logins and your documents.', 'Take the computer off the internet. From another device, change your passwords and log out everywhere.');
      }
    }

    if (level.number === 3 && end) {
      if (choice === 'sendLink') {
        const k = last('contact', 'phone');
        add(i, k, ['link', { number: '' }], [
          cap('You type your number. I type it too.'), { do: 'look', field: 'phone', wait: 700 }, ...type('phone', EXAMPLE.phone, 95),
          aim('contact', 'phone', 600), tap(), to(k + 1, 100), send('link'),
          cap('I ask your chat app to link MY computer.'), rig('link', { number: EXAMPLE.phone, code }, 1700),
          { do: 'back', sign: 'key', wait: 800 }, to(ready(k), 300), cap('The code on your screen is mine.'), log('code passed on to them', '', 1500),
        ]);
        const l = last('link', 'sendLink');
        add(i, l, ['door', { code }], [
          cap('You type my code into your own app.'), { do: 'look', field: 'code', wait: 600 }, ...type('code', code, 110),
          aim('link', 'sendLink', 600), tap(), to(l + 1, 100), send('chat'),
          rig('chats', {}, 900), cap('Now I am you. I write to your mother.'), log('linked. reading as them', 'hot', 300),
          ...write('Mom, my phone broke. Please send ₹5,000 to this number.'), { do: 'sent', wait: 2000 }, own('chat'),
        ]);
        gave('Your number and a code', 'I read your chats and asked your mother for money.', 'Open “Linked devices” in your chat app and log out what you do not know. Warn your family.');
      } else {
        const k = last('contact', 'mail');
        add(i, k, ['reset', { mail: '' }], [
          cap('You give your email. I type it too.'), { do: 'road', wait: 300 }, { do: 'look', field: 'mail', wait: 600 }, ...type('mail', EXAMPLE.mail, 75),
          aim('contact', 'mail', 600), tap(), to(k + 1, 100), send('mail'),
          cap('I tap “Forgot password?” on your photo app.'), rig('reset', { mail: EXAMPLE.mail }, 1500), to(ready(k), 1000), log('code is on its way to them', '', 1200),
        ]);
        const c = last('code', 'sendMail');
        add(i, c, ['reset', { mail: EXAMPLE.mail }], [
          cap('You type the code. I get it at the same moment.'), { do: 'look', field: 'code', wait: 600 }, ...type('code', code.slice(0, 6), 190),
          aim('code', 'sendMail', 500), tap(), to(c + 1, 100), send('key'),
          rig('locked', {}, 500), cap('New password. Your photos are mine now.'), log('they are logged out', 'hot', 2400), own('chat'),
        ], { filled: [['mail', EXAMPLE.mail]] });
        gave('Your email and a code', 'I changed your password and locked you out.', 'Use “Forgot password?” yourself at once, then switch on two-step verification.');
      }
    }

    if (level.number === 4 && end) {
      const typed = choice === 'sendNumber';
      const k = last(typed ? 'typed' : 'prove', choice);
      const what = { sendId: 'Your photo ID', sendSelfie: 'Your face', sendNumber: 'Your ID number' }[choice];
      add(i, k, typed ? ['keys', { label: 'their ID number' }] : ['watch', { about }], [
        cap(typed ? 'You type the number of your ID.' : choice === 'sendId' ? 'You show your ID.' : 'You show only your face.'),
        ...(typed ? [{ do: 'look', field: 'id', wait: 600 }, ...type('id', EXAMPLE.id, 90), aim('typed', choice, 600), tap()]
          : [aim('prove', choice), tap(), { do: 'photo', choice, wait: 900 }]),
        send(typed ? 'card' : 'face'), rig('forge', { face: !typed }, 700), to(k + 1, 100),
        cap('I make a second ID, with my address on it.'), log('forged ID: ready', 'hot', 1700),
        cap('Not a loan yet. But the first paper for one.'), log('still missing: selfie video', '', 1700), own('face'),
      ]);
      gave(what, 'I made a forged ID with it.', 'Check your credit report now and then. Report every loan that is not yours.');
    }

    if (level.number === 5 && end) {
      const k = last('ask');
      add(i, k, ['desk', { text: '' }], [
        cap('At last, your AI. You ask it something.'), aim('ask', choice), tap(), send('chat', 600), log('they talk to me', '', 500),
        cap('There was never an AI. There was me.'), ...write('I am not an AI.', 110), to(k + 1, 2200), own('mail'),
      ]);
      gave('Your question', 'I read every word, and I answered.', 'Open an AI only from its official site.');
    }

    if (!end) add(i, Math.max(0, events.length - 1), ['watch', { about }], [
      cap('Here you closed the page.'), { do: 'close', wait: 900 }, rig('lost', {}, 200), cap('I got nothing.'), log('connection lost', '', 1300),
    ], { hold: 300 });
  });

  shots.push({ round: null, vault: [...vault], rig: null, cues: [], sum, source });
  return shots;
}
