// Level content. Steps are data, so a new level needs no new game logic.
//   busyMs  how long the page pretends to work after the step
//   trap    the step that asks for something unsafe. Tricks are used only here.

import { GIFT_NAME } from './gift.js';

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

const TICK = { id: 'tick', busyMs: 900, busyText: 'Checking…' };
const IMAGES = { id: 'images', busyMs: 900, busyText: 'Checking images…' };

export const LEVELS = freeze([
  {
    id: 'one-last-step',
    number: 1,
    isScam: true,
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
        trappedNote: 'In a real attack, the pasted text is a command, and pressing OK starts it. Here, nothing ran.',
        aftermath: [
          'OK pressed, my pasted text is running',
          'it fetches a file in the background',
          { file: GIFT_NAME },
          'file saved',
          'file started, the victim sees nothing',
        ],
        source: {
          text: 'In November 2025, Push Security described a scam page that used both a countdown timer and a “users verified in the last hour” counter.',
          href: 'https://pushsecurity.com/blog/the-most-advanced-clickfix-yet/',
        },
      },
      phone: {
        steps: [TICK, IMAGES, { id: 'permission', busyMs: 0, trap: true }],
        // Only one unsafe step, so there is nothing to skip.
        tricks: ['timer', 'crowd', 'last'],
        giveaway: 'Choosing images is normal. A permission box is not part of any human check.',
        trappedNote: 'In a real scam, that tap could start a download. The file does its harm once it is opened. Here, the file is only a funny picture.',
        blockedNote: 'You tapped Block, but the page itself drew that box, so both buttons did the same thing. The Block button of your own browser is safe. On a page like this, close the page.',
        aftermath: [
          'tap received: {button}',
          'I drew that box, both buttons are mine',
          { file: GIFT_NAME },
          'file saved in Downloads',
          'now I wait for them to open it',
        ],
        source: {
          text: 'Netskope describes fake CAPTCHA pages that trick people into enabling notifications or downloading malware.',
          href: 'https://threatlabs.netskope.com/library/malware/fakecaptcha',
        },
      },
    },
  },
]);

export const getLevel = (id) => LEVELS.find((l) => l.id === id) ?? null;
