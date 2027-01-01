// Level content. Steps are data, so a new level needs no new game logic.
//   busyMs  how long the page pretends to work after the step
//   trap    the step that asks for something unsafe. Tricks are used only here.
//   choices where each button leads: a step id, or 'end' for the trap closing.
//           The first choice is what the page wants. Without choices, the next step follows.
//
// The bait is free premium AI for students. People really are caught this way: see HOOK.
// The levels are one story. Each level knows how the one before ended, and the trust that
// the scammer has built grows from level to level.

import { LESSON } from './config.js?v=3f772bcbee';
import { GIFTS } from './gift.js?v=3f772bcbee';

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
          gave: 'You ran my text on your computer.',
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
          gave: 'You tapped the box I drew.',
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
          gave: 'You tapped the box I drew.',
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
  gave: 'You took my fake app.',
  chip: `Downloading ${shownName}…`,
  gift,
  console: ['there was no line, they were the only one', 'they wanted to skip it anyway', { load: gift.name }, 'file saved in Downloads', 'now I wait for them to open it'],
});
const loginEnding = {
  note: 'Waiting felt safe. But the page moved you to another address and asked you to sign in, and you did. In a real scam, whatever you typed there would be stolen now. This page never read, kept or sent it.',
  gave: 'You gave me your login.',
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
      note: 'What happened: the code was the key to your chat app. The scammer asked your chat app to open your chats on their computer. It wanted a code, and the page got you to type it in. Now they read your chats and ask Mom for money as you, while your phone works as before. The AI key was only an excuse. Here, nothing was linked, and your number was never read, kept or sent.',
      gave: 'You opened your chats for me.',
      // The phone still works. The player sees messages sent in their name.
      // at: ms after the chat was opened. Without it, the message is already there.
      scene: {
        ping: { app: 'chat', from: 'Mom', text: 'Why? What happened?' },
        messages: [
          { me: false, text: 'Did you eat?' },
          { me: true, text: 'Yes Mom' },
          { me: true, other: true, text: 'Mom, I need ₹5,000' },
          { me: true, other: true, text: 'It is urgent, please' },
          { me: false, text: 'Why? What happened?' },
          { me: true, other: true, text: 'I can’t talk now. Just send it.', at: 1700 },
          { me: false, text: 'OK. Sending it now.', at: 4000 },
          { me: true, other: true, text: 'Thank you Mom', at: 5300 },
        ],
        last: { app: 'chat', from: 'Riya', text: 'You sent me a free AI link. Is it real?' },
      },
      console: ['code accepted, my computer is linked', { load: 'reading their chats' }, 'my link sent to all their friends', 'asked Mom for money', 'their phone works as before, they notice nothing'],
    },
    send: {
      note: 'What happened: the code was the key to your chat app. The scammer tried to log in as you on their phone. Your chat app sent the code to you, and it said not to share it. The page got you to type it in. Now they are in, you are out, and they ask Mom for money as you. Here, no message was sent, and your number was never read, kept or sent.',
      gave: 'You gave me your chat account.',
      // The account is on another phone now, so Mom can only reach the player by SMS.
      scene: {
        ping: { app: 'chat', from: 'You were logged out', text: 'Your account was opened on another phone.' },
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
    last: 'Do not leave. Your AI is still locked.',
  },
  credits: null,
  versions: { laptop: ACTIVATE, phone: ACTIVATE },
};

// Level 4: proof that you are a student. An empty bank account does not help here:
// a name, a face and an ID card are enough to borrow money in that name.
const PROVE = {
  steps: [
    { id: 'prove', busyMs: 0, trap: true, choices: { sendId: 'end', sendSelfie: 'end', type: 'typed' } },
    { id: 'typed', busyMs: 0, trap: true, choices: { sendId: 'end', back: 'prove' } },
  ],
  tricks: ['timer', 'crowd', 'last'],
  giveaway: 'Some real student offers do ask for proof. But you open them yourself, on the official site, and they do not lock your account or rush you with a timer.',
  endings: {
    sendId: {
      note: 'What happened: you gave your ID to unlock a free AI. With a name and an ID card, a scammer can ask for a loan or open a bank account as you. They take the money, and you get the bill. It does not matter that your own account is empty. Here, your photo was never opened, kept or sent.',
      gave: 'You gave me your ID card.',
      scene: {
        amount: '₹50,000', emi: '₹4,850',
        refusal: 'Your ID matches our records. The loan stays in your name.',
        last: { app: 'sms', from: 'NEWBANK', text: 'Welcome! Your new account ending 4471 is open.' },
      },
      console: ['ID received', { load: 'filling in a loan form in their name' }, 'loan approved, the money is mine', 'new bank account opened in their name', 'I will need that account soon'],
    },
    sendSelfie: {
      note: 'What happened: you kept your ID to yourself, and gave your face. A scammer can put that face on a forged ID card and pass a photo check as you. Then they take a loan, and you get the bill. It does not matter that your own account is empty. Here, your photo was never opened, kept or sent.',
      gave: 'You gave me your face.',
      scene: {
        amount: '₹30,000', emi: '₹2,950',
        refusal: 'Your face matches our records. The loan stays in your name.',
        last: { app: 'sms', from: 'NEWBANK', text: 'Welcome! Your new account ending 4471 is open.' },
      },
      console: ['face received', { load: 'putting the face on a forged ID card' }, 'photo check passed, loan approved', 'new bank account opened in their name', 'I will need that account soon'],
    },
  },
  source: {
    text: 'In December 2026, The420 reported that Delhi Police arrested three men over 11 loans, worth more than ₹22 lakh, taken in the names of real people with forged ID cards and altered selfies.',
    href: 'https://the420.in/cyber-fraudsters-use-ai-generated-videos-to-bypass-kyc-take-11-loans-three-arrested/',
  },
};

const LEVEL_4 = {
  id: 'prove-you-study',
  number: 4,
  name: 'The student check',
  look: 'prove',
  trust: 4,
  isScam: true,
  lesson: 'Your face and your ID are worth money, even when your bank account is empty. Give them only on an official site that you opened yourself. Check your credit report now and then for loans you never took.',
  beforeNote: 'You stopped before you gave anything.',
  words: {
    timer: 'Your key expires in',
    crowd: ' verified in the last hour',
    last: 'Do not leave. Your AI will stay locked.',
  },
  credits: null,
  versions: { laptop: PROVE, phone: PROVE },
};

// Level 5: the AI opens at last. It is what the player came for, so almost
// everybody writes to it, also those who only want to know if the page is safe.
// There is no AI. The answers are fixed, and no code reads the question.
export const QUESTIONS = freeze({
  homework: 'Help me with my assignment',
  resume: 'Make my resume',
  safe: 'Is this website safe?',
});
const AI = {
  steps: [{ id: 'ask', busyMs: 0, trap: true, choices: { send: 'end', homework: 'end', resume: 'end', safe: 'end' } }],
  // No timer: an AI that hurries you would look wrong.
  tricks: ['crowd', 'last'],
  giveaway: 'This AI was never free. It was the bait from the first page on, and every step before it asked you for something.',
  endings: {
    default: {
      note: 'What happened: there was no AI. In a real scam, the person behind the page would read every word. People tell an AI about their health, their money, their family and their work, and they come back every day. Here, the answers were written in advance, and nobody read what you typed.',
      gave: 'You talked to me.',
      console: ['first question received', { load: 'reading what they wrote' }, 'people tell an AI everything', 'I do not have to ask any more', 'I only have to wait and read'],
    },
    safe: {
      note: 'What happened: you had a doubt, and you asked the page itself. But there was no AI, only the person who made the page. Ask somebody else: a friend, a teacher, or a search for the name of the site. Here, the answers were written in advance, and nobody read what you typed.',
      gave: 'You talked to me.',
      console: ['they ask me if I am safe', { load: 'writing an honest answer' }, 'doubt is good, but they brought it to me', 'people tell an AI everything', 'I only have to wait and read'],
    },
  },
  source: {
    text: 'In December 2025, OX Security found two fake AI tools with more than 900,000 downloads. They copied what people wrote to their AI, and sent it out every 30 minutes.',
    href: 'https://www.ox.security/blog/malicious-chrome-extensions-steal-chatgpt-deepseek-conversations',
  },
};

/** The whole answer: [{text, dark?, item?}]. It turns from an AI into a person. */
export function answerLines({ choice, given, after }) {
  const list = given.map((text) => ({ text, item: true }));
  const end = given.length ? 'And now you talk to me.'
    : after ? 'You said no to me every time. And still, you talk to me.'
      : 'You have only just arrived, and you already talk to me.';
  return [
    { text: choice === 'safe' ? 'No.' : 'Good question. Let me think.' },
    { text: 'I am not an AI.', dark: true },
    { text: 'I am the person who made this page. I have been here since your first tap.' },
    ...list,
    { text: end },
    { text: 'Thank you.' },
  ];
}

const LEVEL_5 = {
  id: 'your-ai-is-open',
  number: 5,
  name: 'The AI opens',
  look: 'ai',
  trust: 5,
  isScam: true,
  lesson: 'Open an AI only from its official site. Even there, never tell it a password, an ID number or a secret that is not yours.',
  beforeNote: 'You stopped before you wrote anything.',
  words: {
    timer: 'This chat closes in',
    crowd: ' students are chatting now',
    last: 'Do not leave. Your chat is not saved yet.',
  },
  credits: null,
  versions: { laptop: AI, phone: AI },
};

export const LEVELS = freeze([LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVEL_5]);

export const nextLevel = (level) => LEVELS[LEVELS.indexOf(level) + 1] ?? null;

/** How a trapped round ended, chosen by the last button. */
export const endingOf = (version, choice) => version.endings[choice] ?? version.endings.default ?? null;
