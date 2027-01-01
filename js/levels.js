// Level content. Steps are data, so a new level needs no new game logic.
//   busyMs  how long the page pretends to work after the step
//   trap    the step that asks for something unsafe. Tricks are used only here.
//   choices where each button leads: a step id, or 'end' for the trap closing.
//           The first choice is what the page wants. Without choices, the next step follows.
//
// The bait is free premium AI for students. People really are caught this way: see HOOK.
// The levels are one story. Level 2 knows how Level 1 ended, and the trust that
// the scammer has built grows from level to level.

import { LESSON } from './config.js?v=b98107d321';
import { GIFTS } from './gift.js?v=b98107d321';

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

// Level 2: a fake virus warning pushes a fake browser update. Whoever says no
// is offered something that sounds safer. Both roads belong to the scammer.
const updateSteps = [
  { id: 'open', busyMs: 1700, busyText: 'Activating Premium…' },
  { id: 'alert', busyMs: 0, trap: true, choices: { update: 'end', later: 'shield' } },
  { id: 'shield', busyMs: 0, trap: true, choices: { add: 'end', cancel: 'alert' } },
];
const shieldEnding = (gift, shownName) => ({
  note: `Saying no to the update was right. But the “safer” offer came from the same page. A real add-on like this could read every page you open. Here, it is only a funny picture. Read its name to the end: ${gift.name}.`,
  chip: `Downloading ${shownName}…`,
  gift,
  console: [
    'they said no to the update',
    'so I offered a shield',
    { load: gift.name },
    'a real one could read every page they open',
    'now I wait for them to log in somewhere',
  ],
});
const updateEnding = (gift, shownName, opened, note) => ({
  note,
  chip: `Downloading ${shownName}…`,
  gift,
  console: ['there was no virus, only my warning', 'they asked for the update themselves', { load: gift.name }, 'file saved in Downloads', opened],
});

const LEVEL_2 = {
  id: 'update-now',
  number: 2,
  name: 'The virus warning',
  look: 'alert',
  trust: 2,
  isScam: true,
  lesson: 'A web page cannot scan your device. If a page says it found a virus, close the page. Update your browser only from its own settings or your app store.',
  beforeNote: 'That was before the page asked for anything.',
  words: {
    timer: 'Files at risk in',
    crowd: ' people updated in the last hour',
    last: 'Do not leave. The code is still running.',
  },
  credits: null,
  versions: {
    laptop: {
      steps: updateSteps,
      tricks: ['timer', 'crowd', 'last'],
      giveaway: 'Nothing was scanned. The warning was only text on the page.',
      endings: {
        update: updateEnding(GIFTS.updateLaptop, 'browser-update-setup', 'now I wait for them to open it',
          'In a real scam, this file would be a program that takes over once you open it. Here, it is only a funny picture, and your browser is as old as before.'),
        add: shieldEnding(GIFTS.shieldLaptop, 'browser-shield-setup'),
      },
      source: {
        text: 'Proofpoint describes hacked websites that show a fake browser update. Whoever clicks gets malware, not an update.',
        href: 'https://www.proofpoint.com/us/blog/threat-insight/are-you-sure-your-browser-date-current-landscape-fake-browser-updates',
      },
    },
    phone: {
      steps: updateSteps,
      tricks: ['timer', 'crowd', 'last'],
      giveaway: 'Nothing was scanned. The warning was only text on the page.',
      endings: {
        update: updateEnding(GIFTS.updatePhone, 'browser-update.apk', 'now I wait for them to install it',
          'In a real scam, this would be an app that can take over the phone once installed. Here, it is only a funny picture. Read its name to the end: browser-update.apk.jpg.'),
        add: shieldEnding(GIFTS.shieldPhone, 'browser-shield.apk'),
      },
      source: {
        text: 'In December 2026, DomainTools described a fake browser update page that downloads an APK as soon as it opens. The app inside can watch the screen and read messages.',
        href: 'https://dti.domaintools.com/securitysnacks/securitysnack-btmob-android-rat-targeting-spanish-speakers',
      },
    },
  },
};

export const LEVELS = freeze([LEVEL_1, LEVEL_2]);

export const nextLevel = (level) => LEVELS[LEVELS.indexOf(level) + 1] ?? null;

/** How a trapped round ended, chosen by the last button. */
export const endingOf = (version, choice) => version.endings[choice] ?? version.endings.default ?? null;
