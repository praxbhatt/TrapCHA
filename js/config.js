// Every timing and every adaptive rule lives here.
// The timings are guesses. Change them, play, and change them again.

export const SIGNALS = Object.freeze({
  PAUSE: 'pause', // no tap or key press for a while
  FAST: 'fast', // a step taken almost at once
  LEAVE: 'leave', // tab hidden, or mouse left from the top
  RETURN: 'return', // tab visible again
});

export const TIMINGS = Object.freeze({
  // Signals
  pauseMs: 4000, // no action for this long counts as a pause
  fastTapMs: 1000, // a step taken quicker than this is a fast tap

  // Limits, so that a long round still gives a short replay
  maxPauses: 3,
  maxFast: 1,
  maxLeaves: 4,

  // Tricks
  countdownMs: 15000, // length of the fake timer
  crowdStart: 1482, // the made-up "people verified" number
  crowdTickMs: 1700, // how often the made-up number grows

  // Level 1 on phones: how long the made-up views climb after the copy
  viewsMs: 3500,

  // Scene changes
  clipboardWaitMs: 500, // stop waiting for the clipboard after this
  endHoldMs: 1700, // the "download" is seen for this long before the story goes on
  calledHoldMs: 900, // the same after the player has closed the page
  flipMs: 900,

  // Levels 3 and 4
  messageDelayMs: 1300, // a message needs a moment to arrive
  resendMs: 30000, // "Resend in 00:30"
  // Level 5: the answer comes line by line
  answer: Object.freeze({
    firstMs: 1500, // "typing…"
    lineMs: 1700, // between two lines
    listMs: 1900, // between the things the player gave away: each one is shown
    doorMs: 900, // after the last line comes the button to the other side
  }),

  // The film after level 5: how long one scene stays
  filmSceneMs: 7000,

  // Replay. Real gaps are squeezed between these two values. Totals are per level.
  replayMinGapMs: 750,
  replayMaxGapMs: 1400,
  replayMaxTotalMs: 11000,
  replayFloorGapMs: 450, // never faster than this at normal speed
  replayEndHoldMs: 1100,
  replayLevelGapMs: 1800, // the last picture of a level stays this long
  consoleGapMs: 550, // between the lines of the fake console
  consoleLoadMs: 1500, // the fake progress bar
  consoleHoldMs: 1800,
});

// Adaptive rules: plain data, read from top to bottom.
// "nth" means: from the nth time this signal is seen.
// A trick is used at most once per round. The engine enforces that.
// Rules apply only while the page is asking for something unsafe. Looking at
// nine images takes time, and that is not a pause worth reacting to.
export const RULES = Object.freeze([
  Object.freeze({
    id: 'pause-1-timer',
    signal: SIGNALS.PAUSE,
    nth: 1,
    trick: 'timer',
    reason: 'A pause is time to think. A countdown takes that time away.',
  }),
  Object.freeze({
    id: 'pause-2-crowd',
    signal: SIGNALS.PAUSE,
    nth: 2,
    trick: 'crowd',
    reason: 'The timer was not enough. People trust what a crowd does.',
  }),
  // For the levels without a timer: there the crowd comes with the first pause.
  Object.freeze({
    id: 'pause-1-crowd',
    signal: SIGNALS.PAUSE,
    nth: 1,
    trick: 'crowd',
    reason: 'A pause is time to think. A crowd looks like an answer.',
  }),
  Object.freeze({
    id: 'leave-1-last',
    signal: SIGNALS.LEAVE,
    nth: 1,
    trick: 'last',
    reason: 'People stay when the end looks close.',
  }),
  Object.freeze({
    id: 'fast-1-skip',
    signal: SIGNALS.FAST,
    nth: 1,
    trick: 'skip',
    reason: 'Quick taps leave little time to notice. So I did the steps in between.',
  }),
]);

// The only text this project ever copies. It does nothing anywhere.
export const DEMO_TEXT = 'TRAPPOLA-DEMO-TEXT';

export const LESSON =
  'A real CAPTCHA finishes inside the page. If it asks you to paste, run, install or allow something, it is a scam.';
