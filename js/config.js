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

  // Scene changes
  clipboardWaitMs: 500, // stop waiting for the clipboard after this
  endHoldMs: 1700, // the "download" is seen for this long before the story goes on
  calledHoldMs: 900, // the same after "This is a scam"
  flipMs: 900,

  // Level 3: made-up messages
  messageDelayMs: 1300, // a message needs a moment to arrive
  resendMs: 30000, // "Resend in 00:30"
  ending: Object.freeze({
    pingMs: 1700, // "Key activated" is seen for this long before the first message
    waitMs: 5000, // the message opens by itself after this
    checkMs: 1300, // "Log in again" pretends to work
    lastMs: 6400, // from here on counted from the moment the message was opened
    endMs: 9200,
  }),
  // Level 4: one photo, and the loan is there
  loan: Object.freeze({
    checkMs: 1200, // "Checking…", also after "I did not take this loan"
    showMs: 1300, // "You are verified" is seen for this long
    lastMs: 4600, // from here on counted from the moment the loan is shown
    endMs: 7600,
  }),
  // Level 5: the answer comes line by line
  answer: Object.freeze({
    firstMs: 1500, // "typing…"
    lineMs: 1700, // between two lines
    listMs: 850, // between the things the player gave away
    holdMs: 2600, // the last line stays for this long
  }),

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
export const DEMO_TEXT = 'TRAPCHA-DEMO-TEXT';

export const LESSON =
  'A real CAPTCHA finishes inside the page. If it asks you to paste, run, install or allow something, it is a scam.';
