// Level content. Steps are data, so a new level needs no new game logic.
//   busyMs  how long the page pretends to work after the step
//   trap    the step that asks for something unsafe. Tricks are used only here.
//   choices where each button leads: a step id, or 'end' for the trap closing.
//           The first choice is what the page wants. Without choices, the next step follows.
//
// The bait is free premium AI for students. People really are caught this way: see HOOK.
// The levels are one story. Each level knows how the one before ended, and the trust that
// the scammer has built grows from level to level.

import { LESSON } from './config.js?v=a22e595e33';
import { GIFTS } from './gift.js?v=a22e595e33';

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
      // "Show us the post you came from": copy its link, paste it here. Nobody needs the
      // link. The copy itself is what counts: it makes the post look popular.
      steps: [
        TICK,
        IMAGES,
        { id: 'share', busyMs: 0, trap: true },
        { id: 'copylink', busyMs: 0, trap: true, choices: { copy: 'pastelink', back: 'share' } },
        { id: 'pastelink', busyMs: 0, trap: true },
      ],
      // Every step has to be the player's own, so there is nothing to skip.
      tricks: ['timer', 'crowd', 'last'],
      giveaway: 'Choosing images is normal. A human check has no use for a post, a share button or a link. Did you see the number of views jump when you copied it?',
      endings: {
        default: {
          note: 'What happened: nobody needed that link. In some apps, a copied link is a strong sign that a post is popular, and the app then shows it to more people. So every copy brings the fake offer to more students. And while you were busy with the link, the page sent a file to your phone. In a real scam, it does its harm once you open it. Here, the post and its numbers were only drawn on this page, and the file is only a funny picture.',
          gave: 'You copied the link of my post. Now more students see it.',
          chip: 'Downloading file…',
          gift: GIFTS.surprise,
          console: [
            'link received, thrown away',
            'I never needed the link, I needed the copy',
            '48.2K views, now 61.4K',
            'and while they were pasting',
            { load: GIFTS.surprise.name },
            'file saved in Downloads',
            'now I wait for them to open it',
          ],
        },
      },
      source: {
        text: 'In December 2026, a researcher called dethective described 536 accounts that promised free AI, films and music, and first made people copy the link of the post. The numbers are the researcher’s own count.',
        href: 'https://x.com/dethective/status/2137683470910673264',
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

// Level 3: confirm a number or an email. It looks like any sign-up. But the code for the
// number comes from the "link a device" page of the player's chat app, and it is typed in
// there. Not a login code by SMS: since 1 January 2027, chat apps in India also want the
// SIM card in the phone. A linked computer needs no SIM card.
// The code by email is the one that sets a new password for another account.
const ACTIVATE = {
  steps: [
    { id: 'contact', busyMs: 1500, trap: true, choices: { phone: 'open', mail: 'code' } },
    { id: 'open', busyMs: 0, trap: true, choices: { open: 'link', back: 'contact' } },
    { id: 'link', busyMs: 0, trap: true, choices: { sendLink: 'end', back: 'open' } },
    { id: 'code', busyMs: 0, trap: true, choices: { sendMail: 'end', back: 'contact' } },
  ],
  tricks: ['timer', 'crowd', 'last'],
  giveaway: 'The message named its sender, and it was not this page. It also said what the code does. No website needs such a code to confirm a number or an email.',
  endings: {
    sendLink: {
      note: 'What happened: the scammer typed your number into the “link a device” page of your chat app, and got a code. This page showed you that code, and you typed it into your app. In a real scam, their computer would now be linked to your account. They could read your messages and ask your family for money as you, while your phone works as always. Here, nothing was linked, and your number was never read, kept or sent.',
      gave: 'You linked my computer to your chat app. I can write to your family as you.',
      console: ['code accepted by their chat app', { load: 'linking my computer' }, 'I am in, as them', 'their phone still works, so they notice nothing', 'I tell them nothing. They would only run away'],
    },
    sendMail: {
      note: 'What happened: you kept your number and gave your email. The scammer typed it into “Forgot password?” of your photo app. The app sent you a code by mail and said not to share it. This page asked for it, and you typed it in. In a real scam, they would now set a new password, lock you out, and write to your friends as you. Here, no mail was sent, and your address was never read, kept or sent.',
      source: {
        text: 'The FTC, the consumer protection agency of the United States, explains why scammers want such codes: a code that arrives by text or mail is the second key to your account.',
        href: 'https://consumer.ftc.gov/consumer-alerts/2024/03/whats-verification-code-and-why-would-someone-ask-me-it',
      },
      gave: 'You gave me the code for your photo app. I can lock you out and write as you.',
      console: ['reset code received', { load: 'setting a new password for their photo app' }, 'the account is mine, and they are locked out', 'their friends will believe what I write', 'I tell them nothing. They would only run away'],
    },
  },
  source: {
    text: 'In December 2025, CERT-In, the cyber security agency of India, warned about this trick under the name GhostPairing: a fake page asks for your number, and a code then links the scammer’s browser to your chat app.',
    href: 'https://www.cert-in.org.in/s2cMainServlet?pageid=PUBVLNOTES02&VLCODE=CIAD-2025-0055',
  },
};

const LEVEL_3 = {
  id: 'activate-your-key',
  number: 3,
  name: 'The code',
  look: 'activate',
  trust: 3,
  isScam: true,
  lesson: 'A code that links a device or sets a new password opens your account. Use it only when you started it yourself, in the app it belongs to. Look at your linked devices now and then, and switch on two-step verification.',
  // The page asks from the first moment, so this is said only for the seconds while it is "working".
  beforeNote: 'You stopped before any code was used. A phone number or an email alone does not open your account, but scammers collect them too.',
  words: {
    timer: 'Your key expires in',
    crowd: ' people confirmed in the last hour',
    last: 'Do not leave. Your AI is still locked.',
  },
  credits: null,
  versions: { laptop: ACTIVATE, phone: ACTIVATE },
};

// Level 4: a photo ID or a face. An empty bank account does not help here: both are
// parts of a false identity, and loans are taken with those. One photo alone is not
// enough for a loan, and the page must never say that it is.
const PROVE = {
  steps: [
    { id: 'prove', busyMs: 0, trap: true, choices: { sendId: 'end', sendSelfie: 'end', type: 'typed' } },
    { id: 'typed', busyMs: 0, trap: true, choices: { sendNumber: 'end', back: 'prove' } },
  ],
  tricks: ['timer', 'crowd', 'last'],
  giveaway: 'Some real student offers do ask for proof. But you open them yourself, on the official site, and they do not lock your account or rush you with a timer.',
  endings: {
    sendId: {
      note: 'What happened: you gave your photo ID to unlock a free AI. One photo is not enough for a loan. But it gives a scammer your name and your face for a forged ID card. With more stolen details and a faked selfie video, gangs take loans in the names of real people. Then you get the bill, also when your own account is empty. Here, your photo was only looked at inside this page. It was not kept, and not sent.',
      gave: 'You gave me your photo ID. I can forge a new one with it.',
      console: ['ID received', { load: 'saving it in their file' }, 'a real name and a real face', 'not enough for a loan yet, but a good start for a forged ID', 'I tell them nothing. They would only run away'],
    },
    sendSelfie: {
      note: 'What happened: you kept your ID to yourself, and gave your face. One selfie is not enough for a loan. But a scammer can put that face on a forged ID card, and turn it into a faked selfie video. With more stolen details, gangs take loans in the names of real people. Then you get the bill, also when your own account is empty. Here, your photo was only looked at inside this page. It was not kept, and not sent.',
      gave: 'You gave me your face. I can put it on a forged ID.',
      console: ['face received', { load: 'saving it in their file' }, 'a face fits on a forged ID card', 'not enough for a loan yet, but a good start', 'I tell them nothing. They would only run away'],
    },
    sendNumber: {
      note: 'What happened: you gave your ID number to unlock a free AI. The number alone is not enough for a loan. But a scammer can print it on a forged ID card. With more stolen details and a faked selfie video, gangs take loans in the names of real people. Then you get the bill, also when your own account is empty. Here, the number was never read, kept or sent.',
      gave: 'You gave me your ID number. I can print it on a forged ID.',
      console: ['ID number received', { load: 'saving it in their file' }, 'a real number makes a forged ID look real', 'not enough for a loan yet, but a good start', 'I tell them nothing. They would only run away'],
    },
  },
  source: {
    text: 'In December 2026, The420 reported that Delhi Police arrested three men over 11 loans, worth more than ₹22 lakh, taken in the names of real people with forged Aadhaar cards and altered selfie videos.',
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
    { text: { safe: 'No.', homework: 'Sure, I can help with that. One moment…', resume: 'Sure, I can write that for you. One moment…' }[choice] ?? 'One moment…' },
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
