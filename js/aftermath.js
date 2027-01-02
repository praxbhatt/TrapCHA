// What a real scammer would do with the things this player gave away. No DOM here.
//   aftermath()   the finished rounds -> the scenes of the film. Empty when nothing was given.
//   doorTo()      the words on the button that leads to the film
//
// The film shows only what belongs to this player: no file, no scene about a file.
// Every name, message and number in it is made up. What the player typed is not used.

import { GIFTS } from './gift.js?v=4f5816a65a';
import { endingOf } from './levels.js?v=4f5816a65a';
import { EVENT } from './recorder.js?v=4f5816a65a';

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

/** The four scenes about the file, or about the text that was run. */
function deviceScenes({ device, files, ran }) {
  const phone = device === 'phone';
  const many = files.length > 1;
  const app = files.at(-1);
  const scenes = [];
  if (files.length) {
    scenes.push({
      id: 'file', on: device, files,
      lead: many ? `These ${files.length} files came to your ${phone ? 'phone' : 'computer'}.` : `This file came to your ${phone ? 'phone' : 'computer'}.`,
      sub: `Here, ${many ? 'they are' : 'it is'} only ${many ? 'funny pictures' : 'a funny picture'}. In a real scam, ${phone ? 'an app' : 'a program'} hides behind the name.`,
    });
  }
  // The text in the Run box is the shorter way in, but a program that was asked for comes first.
  const command = ran && !app?.asked;
  scenes.push(phone ? {
    id: 'install', on: device, app: app.real,
    lead: 'You open it. It asks for one permission.',
    sub: '“Allow this to see your key.” It sounds small, so people tap Allow.',
  } : command ? {
    id: 'command', on: device,
    lead: 'You pressed OK. A black window flashes, and it is gone.',
    sub: 'You see nothing more. But my program is running now.',
  } : {
    id: 'setup', on: device, app: app.real,
    lead: 'You open it. It says “Preparing your key”.',
    sub: 'While you watch the bar, my program starts behind it.',
  });
  scenes.push(phone ? {
    id: 'allow', on: device,
    lead: 'Now it taps Allow by itself.',
    sub: 'That one permission lets my app read your screen and tap for you. So it says yes to all the others.',
  } : {
    id: 'collect', on: device,
    lead: 'It does not ask you for anything.',
    sub: 'A program that you started can open what you can open. So it copies what your browser has saved.',
  });
  scenes.push(phone ? {
    id: 'phone', on: 'desk',
    lead: 'This is your phone, on my screen.',
    sub: 'When your bank sends a code, I read it too.',
  } : {
    id: 'computer', on: 'desk',
    lead: 'This is your computer, on my screen.',
    sub: 'Where you are still logged in, I do not even need the password.',
  });
  return scenes;
}

// What was given, by the last button of its level.
const INFO = {
  signin: {
    id: 'login',
    lead: 'You gave me your login. I try it everywhere.',
    sub: 'Many people use one password for everything. One is enough for me.',
    have: 'Your login',
    undo: 'Change that password everywhere you use it. Use a different one for each site.',
  },
  sendLink: {
    id: 'chat',
    lead: 'You linked my computer. Now I write as you.',
    sub: 'Your phone works as always, so you notice nothing. Your family sees your name.',
    have: 'Your chats',
    undo: 'Open “Linked devices” in your chat app and log out what you do not know. Warn your family.',
  },
  sendMail: {
    id: 'locked',
    lead: 'You gave me the code. I set a new password.',
    sub: 'Now your photos are mine, and you are the stranger.',
    have: 'Your photo account',
    undo: 'Use “Forgot password?” yourself at once, then switch on two-step verification.',
  },
};
const card = (lead, have) => ({
  id: 'forged',
  lead,
  sub: 'This is not a loan yet. It is the first paper I need for one, in your name.',
  have,
  undo: 'Check your credit report now and then. Report every loan that is not yours.',
});
INFO.sendId = card('You showed me your ID. I make a second one.', 'Your photo ID');
INFO.sendSelfie = card('You showed me your face. I put it on an ID.', 'Your face');
INFO.sendNumber = card('You typed your ID number. I print it on an ID.', 'Your ID number');

const DEVICE_HAVE = {
  phone: { have: 'Your whole phone', undo: 'Switch off Wi-Fi and mobile data. Restart the phone in safe mode and remove the app. If it comes back, reset the phone. Call your bank.' },
  laptop: { have: 'Your saved passwords', undo: 'Take the computer off the internet. From another device, change your passwords and log out everywhere.' },
};

/** rounds as they come from the game: [{device, level, events, gift, early}]. */
export function aftermath(rounds) {
  const files = [];
  let ran = false;
  let device = null;
  const info = [];
  for (const { device: on, level, events, gift, early } of rounds) {
    const version = level.versions[on];
    const end = events.at(-1);
    const ending = !end || end.type === EVENT.SCAM ? null : endingOf(version, end.choice);
    for (const got of [early && version.onImages, gift && ending?.gift]) {
      if (!got || files.some((f) => f.name === got.name)) continue;
      // "asked": the player wanted this file, it did not just arrive.
      files.push({ name: got.name, real: REAL[got.name][on], asked: end.choice === 'now' });
      device = on;
    }
    if (ending && level.number === 1 && on === 'laptop') {
      ran = true;
      device ??= on;
    }
    if (ending && INFO[end.choice]) info.push(INFO[end.choice]);
  }

  const scenes = device ? deviceScenes({ device, files, ran: ran && device === 'laptop' }) : [];
  scenes.push(...info.map(({ id, lead, sub }) => ({ id, on: 'desk', lead, sub })));
  if (!scenes.length) return [];
  scenes.push({
    id: 'sum', on: null,
    lead: 'In a real scam, I would have all this now.',
    sub: 'But this was a game. Nothing was installed, and nothing left this page.',
    have: [...(device ? [DEVICE_HAVE[device]] : []), ...info].map((x) => ({ have: x.have, undo: x.undo })),
    source: SOURCES[device] ?? null,
  });
  return scenes;
}

/** The button on the dark screen of level 5. It promises only what the film shows. */
export function doorTo(scenes) {
  const file = scenes.some((x) => ['file', 'command'].includes(x.id));
  const info = scenes.some((x) => ['login', 'chat', 'locked', 'forged'].includes(x.id));
  if (file && info) return 'See what happened with your information, and what you downloaded';
  if (info) return 'See what happened with your information';
  return file ? 'See what you downloaded, and what it does' : 'See the scammer’s side';
}
