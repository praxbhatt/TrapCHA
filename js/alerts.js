// What a page can really do so that the player feels it: a buzz on phones that can, a
// sound on computers, and the name of the browser tab. None of it needs a permission, and
// nothing leaves the page.
//
// A website cannot change the volume of a computer, and it cannot play through "mute". All
// it can set is how loud it is itself: LOUDNESS, on top of what the player has chosen.

const LOUDNESS = 0.6;

// kind: [buzz pattern for phones, sound for computers]
const FEEL = {
  message: [[120, 60, 120], (ctx, out, t) => {
    // Two soft notes, and then the rattle of a phone that lies on a table.
    [[880, 0], [1318.5, 0.11]].forEach(([hz, wait]) => tone(ctx, out, t + wait, { hz, type: 'sine', peak: 0.34, length: 0.5 }));
    rattle(ctx, out, t + 0.34, 0.26);
    rattle(ctx, out, t + 0.72, 0.26);
  }],
  // The AI turns out to be a person: the ground gives way.
  reveal: [[200, 80, 200], (ctx, out, t) => {
    tone(ctx, out, t, { hz: 168, to: 40, type: 'sine', peak: 0.58, length: 1.3 });
    tone(ctx, out, t, { hz: 84, to: 31, type: 'sawtooth', peak: 0.1, length: 0.9 });
    rattle(ctx, out, t, 0.3);
  }],
  // Each thing the player gave away: one knock.
  item: [60, (ctx, out, t) => tone(ctx, out, t, { hz: 132, to: 52, type: 'sine', peak: 0.9, length: 0.26 })],
};

function tone(ctx, out, t, { hz, to = hz, type, peak, length }) {
  const source = ctx.createOscillator();
  const gain = ctx.createGain();
  source.type = type;
  source.frequency.setValueAtTime(hz, t);
  source.frequency.exponentialRampToValueAtTime(to, t + length * 0.8);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(gain).connect(out);
  source.start(t);
  source.stop(t + length + 0.02);
}

/** A low hum that is switched on and off thirty times a second. */
function rattle(ctx, out, t, length) {
  const source = ctx.createOscillator();
  const dull = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.type = 'square';
  source.frequency.value = 158;
  dull.type = 'lowpass';
  dull.frequency.value = 620;
  gain.gain.setValueAtTime(0, t);
  for (let x = 0; x < length; x += 1 / 30) {
    gain.gain.linearRampToValueAtTime(0.42, t + x + 0.006);
    gain.gain.linearRampToValueAtTime(0.1, t + x + 0.028);
  }
  gain.gain.linearRampToValueAtTime(0, t + length + 0.03);
  source.connect(dull).connect(gain).connect(out);
  source.start(t);
  source.stop(t + length + 0.05);
}

/** Writes one of the sounds into an audio context. The tests use it without a speaker. */
export function compose(ctx, kind, t = ctx.currentTime) {
  const out = ctx.createGain();
  out.gain.value = LOUDNESS;
  out.connect(ctx.destination);
  FEEL[kind][1](ctx, out, t);
}

let speaker = null;
const canBuzz = () => matchMedia('(pointer: coarse)').matches && typeof navigator.vibrate === 'function';

/** Browsers allow sound only after a tap. Call this from one. */
export function wakeSound() {
  if (canBuzz()) return;
  try {
    speaker ??= new AudioContext();
    speaker.resume();
  } catch {
    // No sound here. The message is on the screen too.
  }
}

/** kind: 'message', 'reveal' or 'item'. Phones buzz. Computers, and phones that cannot, play a sound. */
export function feel(kind) {
  try {
    if (canBuzz()) navigator.vibrate(FEEL[kind][0]);
    else if (speaker?.state === 'running') compose(speaker, kind);
  } catch {
    // A browser that refuses is no problem.
  }
}

const title = document.title;

/** The browser tab shows "(1) New message" while there is one. */
export function unread(count) {
  document.title = count > 0 ? `(${count}) New message` : title;
}
