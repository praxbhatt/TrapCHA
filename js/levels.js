// Level content. Steps are data, so a new level needs no new game logic.
//   busyMs  how long the page pretends to work after the step
//   trap    the step that asks for something unsafe. Tricks are used only here.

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

/** How good the answer was. A fake CAPTCHA never looks at this. We do, for the replay. */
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
        aftermath: null,
        source: {
          text: 'In November 2025, Push Security described a scam page that used both a countdown timer and a “users verified in the last hour” counter.',
          href: 'https://pushsecurity.com/blog/the-most-advanced-clickfix-yet/',
        },
      },
      phone: {
        steps: [TICK, IMAGES, { id: 'allow', busyMs: 0, trap: true }],
        // Only one unsafe step, so there is nothing to skip.
        tricks: ['timer', 'crowd', 'last'],
        giveaway: 'Choosing images is normal. Tapping Allow to prove you are human is not. Notifications prove nothing.',
        trappedNote: 'In a real scam, this site could now send you messages like these. Here, nothing was allowed.',
        aftermath: {
          title: 'Later, on the victim’s phone',
          notes: [
            { from: 'Bank alert', text: 'Your account closes today. Tap to stop it.' },
            { from: 'Phone security', text: '5 viruses found. Tap to clean.' },
            { from: 'Lucky draw', text: 'You won ₹25,000. Claim in 10 minutes.' },
          ],
        },
        source: {
          text: 'In its October 2026 guide, ESET lists being asked to click “allow” for notifications as a sign of a fake CAPTCHA.',
          href: 'https://www.eset.com/blog/en/home-topics/privacy-and-identity-protection/fake-captcha-scam-clickfix',
        },
      },
    },
  },
]);

export const getLevel = (id) => LEVELS.find((l) => l.id === id) ?? null;
