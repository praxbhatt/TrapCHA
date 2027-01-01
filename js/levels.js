// Level content. Steps are data, so a new level needs no new game logic.
//   busyMs  how long the page pretends to work after the step
//   trap    the step that asks for something unsafe. Tricks are used only here.
//   choices where each button leads: a step id, or 'end' for the trap closing.
//           The first choice is what the page wants. Without choices, the next step follows.
//
// The bait is free premium AI for students. People really are caught this way: see HOOK.
// The levels are one story. Each level knows how the one before ended, and the trust that
// the scammer has built grows from level to level.

import { LESSON } from './config.js?v=f780d276fb';
import { GIFTS } from './gift.js?v=f780d276fb';

const freeze = (o) => {
  Object.values(o).forEach((v) => typeof v === 'object' && v !== null && freeze(v));
  return Object.freeze(o);
};

// The nine photos. "cell" is the place in img/tiles.jpg, counted from 0.
// Photographers are named in img/CREDITS.md and on the result screen.
export const TILES = freeze([
  { id: 'bike-orange', cell: 0, match: true, label: 'Orange bicycle by a lawn', by: 'John Hritz' },
  { id: 'bike-teal', cell: 1, match: true, label: 'Light blue bicycle on a garden path', by: 'Rachel Hinman' },
  { id: 'bike-street', cell: 2, match: true, label: 'Blue bicycle on a street', by: 'RubyGoes' },
  { id: 'motorbike', cell: 3, match: false, label: 'Motorbike in the hills', by: 'MartialArtsNomad.com' },
  { id: 'scooter', cell: 4, match: false, label: 'Motor scooter by a hedge', by: 'Lindsay Stanford' },
  { id: 'car', cell: 5, match: false, label: 'Red car by a painted wall', by: 'xse45t' },
  { id: 'bus', cell: 6, match: false, label: 'Yellow bus', by: 'David Evers' },
  { id: 'signal', cell: 7, match: false, label: 'Traffic light', by: 'barto' },
  { id: 'boat', cell: 8, match: false, label: 'Red boat on the water', by: 'aherrero' },
]);

/** A new order for every round. random() returns 0 to 1, like Math.random. */
export function shuffleTiles(random) {
  const ids = TILES.map((t) => t.id);
  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

/** Checks the chosen images. Anything that is not one of ours is ignored. */
export function gradeImages(picked) {
  const chosen = new Set(picked);
  return {
    picked: TILES.filter((t) => chosen.has(t.id)).map((t) => t.id),
    wrong: TILES.filter((t) => !t.match && chosen.has(t.id)).length,
    missed: TILES.filter((t) => t.match && !chosen.has(t.id)).length,
  };
}

/** Why the page offers free AI. Shown with the result. */
export const HOOK = freeze({
  text: 'Why free AI? In November 2026, Island counted 186 lookalike sites of 27 AI brands. Some of them led to fake human checks that ask people to paste a command.',
  href: 'https://www.island.io/blog/typoprompting-from-ai-typos-to-malware',
});

const TICK = { id: 'tick', busyMs: 900, busyText: 'Checking…' };
const IMAGES = { id: 'images', busyMs: 900, busyText: 'Checking images…' };

const LEVEL_1 = {
  id: 'one-last-step',
  number: 1,
  name: 'The human check',
  look: 'check',
  trust: 1,
  isScam: true,
  lesson: LESSON,
  beforeNote: 'That was before the page asked for anything unusual. A tick box and images look the same on a real CAPTCHA.',
  words: {
    timer: 'Offer ends in',
    crowd: ' people verified in the last hour',
    last: 'Only one step left. Do not close this page.',
  },
  credits: `Photos, cropped, CC BY 2.0: ${TILES.map((t) => t.by).join(', ')}.`,
  versions: {
    laptop: {
      steps: [
        TICK,
        IMAGES,
        { id: 'copy', busyMs: 0, trap: true },
        { id: 'open_run', busyMs: 0, trap: true },
        { id: 'paste', busyMs: 0, trap: true },
        { id: 'run', busyMs: 0, trap: true },
      ],
      tricks: ['timer', 'crowd', 'last', 'skip'],
      giveaway: 'Choosing images is normal. Copying text and running it on your computer is not. No real CAPTCHA needs that.',
      endings: {
        default: {
          note: 'In a real attack, the pasted text is a command, and pressing OK starts it. Here, nothing ran.',
          chip: 'Downloading file…',
          gift: GIFTS.surprise,
          console: [
            'OK pressed, my pasted text is running',
            'it fetches a file in the background',
            { load: GIFTS.surprise.name },
            'file saved',
            'file started, the victim sees nothing',
          ],
        },
      },
      source: {
        text: 'In November 2025, Push Security described a scam page that used both a countdown timer and a “users verified in the last hour” counter.',
        href: 'https://pushsecurity.com/blog/the-most-advanced-clickfix-yet/',
      },
    },
    phone: {
      steps: [TICK, IMAGES, { id: 'permission', busyMs: 0, trap: true, choices: { allow: 'end', block: 'end' } }],
      // Only one unsafe step, so there is nothing to skip.
      tricks: ['timer', 'crowd', 'last'],
      giveaway: 'Choosing images is normal. A permission box is not part of any human check.',
      endings: {
        allow: {
          note: 'In a real scam, that tap could start a download. The file does its harm once it is opened. Here, the file is only a funny picture.',
          chip: 'Downloading file…',
          gift: GIFTS.surprise,
          console: [
            'tap received: Allow',
            'I drew that box, both buttons are mine',
            { load: GIFTS.surprise.name },
            'file saved in Downloads',
            'now I wait for them to open it',
          ],
        },
        block: {
          note: 'You tapped Block, but the page itself drew that box, so both buttons did the same thing. The Block button of your own browser is safe. On a page like this, close the page.',
          chip: 'Downloading file…',
          gift: GIFTS.surprise,
          console: [
            'tap received: Block',
            'I drew that box, both buttons are mine',
            { load: GIFTS.surprise.name },
            'file saved in Downloads',
            'now I wait for them to open it',
          ],
        },
      },
      source: {
        text: 'Netskope describes fake CAPTCHA pages that trick people into enabling notifications or downloading malware.',
        href: 'https://threatlabs.netskope.com/library/malware/fakecaptcha',
      },
    },
  },
};

// Level 2: the free API key. First a made-up line, then two roads. Who cannot
// wait gets a fake app. Who waits is moved to a second site that wants a login.
const keySteps = [
  { id: 'open', busyMs: 1500, busyText: 'Creating your key…' },
  { id: 'queue', busyMs: 5000, busyText: 'The line is moving…', trap: true, choices: { now: 'end', wait: 'login' } },
  { id: 'login', busyMs: 0, trap: true, choices: { signin: 'end', back: 'queue' } },
];
const appEnding = (gift, shownName, note) => ({
  note,
  chip: `Downloading ${shownName}…`,
  gift,
  console: ['there was no line, they were the only one', 'they wanted to skip it anyway', { load: gift.name }, 'file saved in Downloads', 'now I wait for them to open it'],
});
const loginEnding = {
  note: 'Waiting felt safe. But the page moved you to another address and asked you to sign in, and you did. In a real scam, whatever you typed there would be stolen now. This page never read, kept or sent it.',
  chip: 'Downloading your-api-key.txt…',
  gift: GIFTS.waited,
  console: ['they waited, so I moved them to my second site', 'the address changed, they stayed', 'login received', { load: GIFTS.waited.name }, 'the key is fake, a real login would not be'],
};
const KEY_SOURCE = {
  text: 'Between April and October 2026, ANY.RUN linked 1,258 malware analyses to fake AI tools. Many of the fake pages offered a download.',
  href: 'https://any.run/cybersecurity-blog/fake-ai-tools-us-companies/',
};
const KEY_GIVEAWAY = 'The line, the number and the waiting time were only text on the page. They were there to make you choose fast.';

const LEVEL_2 = {
  id: 'get-your-key',
  number: 2,
  name: 'The waiting line',
  look: 'queue',
  trust: 2,
  isScam: true,
  lesson: 'Real API keys come only from the official site, after you sign in there. If a page rushes you, or moves you to a new address, close it.',
  beforeNote: 'That was before the page asked for anything.',
  words: {
    timer: 'Your key is held for',
    crowd: ' students got their key in the last hour',
    last: 'Do not leave. You will lose your place.',
  },
  credits: null,
  versions: {
    laptop: {
      steps: keySteps,
      tricks: ['timer', 'crowd', 'last'],
      giveaway: KEY_GIVEAWAY,
      endings: {
        now: appEnding(GIFTS.appLaptop, 'api-key-generator-setup',
          'In a real scam, this file would be a program that takes over once you open it. An API key is a line of text. It never needs a program. Here, the file is only a funny picture.'),
        signin: loginEnding,
      },
      source: KEY_SOURCE,
    },
    phone: {
      steps: keySteps,
      tricks: ['timer', 'crowd', 'last'],
      giveaway: KEY_GIVEAWAY,
      endings: {
        now: appEnding(GIFTS.appPhone, 'api-key-generator.apk',
          'In a real scam, this would be an app that can take over the phone once installed. An API key is a line of text. It never needs an app. Here, it is only a funny picture. Read its name to the end: api-key-generator.apk.jpg.'),
        signin: loginEnding,
      },
      source: KEY_SOURCE,
    },
  },
};

// Level 3: the key must be activated with a phone number. The chat app road
// links the scammer's device. The SMS road gives away the login code.
const activateSteps = [
  { id: 'number', busyMs: 1700, trap: true, choices: { app: 'app', sms: 'sms' } },
  { id: 'app', busyMs: 0, trap: true, choices: { open: 'code', back: 'number' } },
  { id: 'code', busyMs: 0, trap: true, choices: { confirm: 'end', back: 'app' } },
  { id: 'sms', busyMs: 0, trap: true, choices: { send: 'end', back: 'number' } },
];
const ACTIVATE = {
  steps: activateSteps,
  tricks: ['timer', 'crowd', 'last'],
  giveaway: 'An AI key has nothing to do with your chat app. A code like this switches on no key. It opens your chats to someone else.',
  endings: {
    confirm: {
      note: 'You shared nothing, so it felt safe. But a website’s code, typed into your chat app, links another device to your account. In a real scam, a stranger could now read your chats and write to your friends as you, while your phone works as before. Here, nothing was linked, and your number was never read, kept or sent.',
      // The phone still works. The player sees messages sent in their name.
      // at: ms after the chat was opened. Without it, the message is already there.
      scene: {
        ping: { from: 'Mom', text: 'Why? What happened?' },
        messages: [
          { me: false, text: 'Did you eat?' },
          { me: true, text: 'Yes Mom' },
          { me: true, text: 'Mom, I need ₹5,000' },
          { me: true, text: 'It is urgent, please' },
          { me: false, text: 'Why? What happened?' },
          { me: true, text: 'I can’t talk now. Just send it.', at: 1700 },
          { me: false, text: 'OK. Sending it now.', at: 4000 },
          { me: true, text: 'Thank you Mom', at: 5300 },
        ],
        last: { app: 'chat', from: 'Riya', text: 'You sent me a free AI link. Is it real?' },
      },
      console: ['code accepted, my computer is linked', { load: 'reading their chats' }, 'my link sent to all their friends', 'asked Mom for money', 'their phone works as before, they notice nothing'],
    },
    send: {
      note: 'That message came from your chat app, not from the offer page, and it said not to share the code. In a real scam, whoever has it can log in as you on another phone and write to your friends. Here, no message was sent, and your number was never read, kept or sent.',
      // The account is on another phone now, so Mom can only reach the player by SMS.
      scene: {
        ping: { from: 'You were logged out', text: 'Your account was opened on another phone.' },
        last: { app: 'sms', from: 'Mom', text: 'I sent the ₹5,000. Did you get it?' },
      },
      console: ['login code received', { load: 'moving the account to my phone' }, 'they are logged out, I am logged in', 'my link sent to all their friends', 'asked Mom for money'],
    },
  },
  source: {
    text: 'In December 2025, Gen described fake pages that ask for a phone number, show a code, and get people to type it into their chat app. The stolen accounts then sent the same link to friends.',
    href: 'https://www.gendigital.com/blog/insights/research/ghostpairing-whatsapp-attack',
  },
};

const LEVEL_3 = {
  id: 'activate-your-key',
  number: 3,
  name: 'The phone number',
  look: 'activate',
  trust: 3,
  isScam: true,
  lesson: 'A code from your chat app opens your account. Never type it into a website, and never type a website’s code into your chat app. Look at “linked devices” in the app now and then, and switch on two-step verification.',
  // The page asks from the first moment, so this is said only for the seconds while it is "working".
  beforeNote: 'You stopped before any code was used. A phone number alone does not open your account, but scammers collect numbers too.',
  words: {
    timer: 'Your key expires in',
    crowd: ' keys activated in the last hour',
    last: 'Do not leave. Your key is not active yet.',
  },
  credits: null,
  versions: { laptop: ACTIVATE, phone: ACTIVATE },
};

export const LEVELS = freeze([LEVEL_1, LEVEL_2, LEVEL_3]);

export const nextLevel = (level) => LEVELS[LEVELS.indexOf(level) + 1] ?? null;

/** How a trapped round ended, chosen by the last button. */
export const endingOf = (version, choice) => version.endings[choice] ?? version.endings.default ?? null;
