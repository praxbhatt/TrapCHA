# TrapCHA

An adaptive simulator for fake CAPTCHA scams.

Scammers show fake CAPTCHAs that make people paste and run a command, or install an app. The attack is called ClickFix. TrapCHA shows a harmless one, changes its tricks based on how you react, then flips the screen and replays your round from the scammer's side.

> A real CAPTCHA finishes inside the page. If it asks you to paste, run, install or allow something, it is a scam.

The bait is a made-up offer, "AI Student Pass: Premium AI, free for 12 months". It was chosen because real scams use it: in November 2026, Island counted 186 lookalike sites of 27 AI brands, and some of them led to fake human checks.

TrapCHA trains people. It does **not** detect or block scam websites.

**Status:** All five levels are built, each in a phone and a laptop version.

## How it works

1. **Start.** One button.
2. **The check.** A tick box, then nine photos: "Select all images with a bicycle". Wrong answers are sent back with "Try again", so it feels like a real check.
3. **The trap.** "Images matched", and one thing more. On a laptop: copy text and run it in a simulated Run box. Windows keeps Win + R for itself, so no website can catch it. The page only sees the Windows key, opens its own box, and asks the player to close the real one. On a phone: answer a simulated notification box. The page drew that box, so Allow and Block do the same thing. Only "This is a scam" gets the player out. That button is always visible, and the start screen says when to use it. To go on, the player simply uses the page.
4. **More levels.** The next level starts at once, on the same page, as in one real visit. Calling a scam does not end it: the page changes its story.
5. **The flip.** After the last level, the scammer's control room replays the whole story on one clock, with a reason for every move. After a trap, a made-up console shows a file being downloaded in the background. No command runs. One real file is sent: a funny picture that says what the player learned.

### The levels are one story

Each level starts with more trust than the one before, and asks for more.

- **Level 1, the human check.** The steps above. A player who is trapped gets a funny picture as a download.
- **Level 2, the waiting line.** "Get your API key" puts the player in a made-up queue: place 1,482, five minutes. Who cannot wait takes the link "right now", with bonus credits, and gets a picture called `api-key-generator.apk.jpg` (`api-key-generator-setup.jpg` on laptops). Who waits sees the line run down in five seconds and is moved to a simulated second website with another address and a login form. Anything typed there is accepted, right or wrong. Signing in sends `your-api-key.txt.jpg`. Both roads are traps. Only "This is a scam" gets the player out.
- **Level 3, the phone number.** The player has a key, but the AI is behind a lock, in sight on the page. The key works for one student only, so the page asks for a mobile number, shows a code and says: "Open your chat app and enter this code." A simulated message from the chat app arrives, and behind it is the field for the code. It feels like any sign-up. But the app says what the code does: it links a new device that can read and send messages. Typing the code in is the trap. Only "This is a scam" gets the player out.
- **Level 4, the student check.** "Last step. Every student gets one free year. Show who you are." One tap opens the camera or the gallery, and one photo is enough. A hasty player gives a photo ID. A careful one keeps the ID and gives "only a selfie", or types an ID number. All are traps. The result says plainly that one photo is not enough for a loan, and what it is good for: a forged ID. Only "This is a scam" gets the player out.
- **Level 5, the AI opens.** The player gets what they came for. Any question is the trap, also "Is this website safe?". The answer comes line by line: "I am not an AI. I am the person who made this page." Then it lists what this player really gave away, and what it can be used for. Only "This is a scam" gets the player out.

Levels 3 and 4 never say that something was taken. A real scammer would not either: the victim would run away. It is told once, at the very end.

To start at a later level, add `?level=2` up to `?level=5` to the address. The button then says "Start at level 3".

Everything that happens in a round is stored as one event in a timeline. The live screen and the replay are both drawn from those events by the same function, so the replay can only show what really happened.

| File | Job |
| --- | --- |
| `js/config.js` | all timings and rules |
| `js/sensor.js` | notices pauses, fast taps, leaving |
| `js/engine.js` | picks the trick |
| `js/recorder.js` | the timeline |
| `js/round.js` | the state of one round |
| `js/replay.js` | the scammer's notes and their pace |
| `js/levels.js` | level content |
| `js/story.js` | the scammer's words |
| `js/trap.js`, `js/room.js` | the two screens |
| `js/parts/` | what each level shows on the trap screen |
| `js/clipboard.js` | the harmless copy |
| `js/gift.js` | the funny pictures |
| `js/alerts.js` | the buzz and the name of the tab |
| `js/parts/site.js` | what levels 3 and 4 share: the page around the card |

The engine, recorder, round and replay have no screen code, so they can be tested alone.

## The adaptive rules

Plain rules, not AI. The engine reads them from top to bottom.

| Signal | Trick | Reason |
| --- | --- | --- |
| first pause (about 4 seconds without a tap or key) | countdown timer | a pause is time to think |
| second pause | "1,482 people verified in the last hour" | people trust a crowd |
| leaving the tab, or the mouse leaving from the top | "Only one step left" | people stay when the end looks close |
| a step taken in under about 1 second | jump to the last step | quick taps leave little time to notice |

- A trick is used at most once per round.
- Each decision stores its signal and its reason.
- When the timer ends, nothing happens. You can still choose.
- Tricks start only when the page asks for something unsafe. Looking at nine photos takes time, and that is not a pause worth reacting to.
- The phone version has one unsafe step, so there is nothing to jump over.
- The timings in `js/config.js` are guesses, to be tuned by playing.

## Safety

- The only text ever copied is `TRAPCHA-DEMO-TEXT`, and only after a tap.
- The clipboard is never read. A paste is noticed only in the simulated Run box, and its content is ignored.
- The only files ever sent are three plain pictures, each once per visit, and only after the player falls into a trap. Their names end in `.jpg`, which is the truth. The start screen says that a picture may come, and a test checks that the files are clean JPEGs.
- Level 2 shows the kind of device, the language and the time. Every website can see these. They stay on the page.
- The second website has two login fields, so that it feels real. No code reads them, nothing is sent or stored, and they are emptied when the round ends. Tests check this.
- Level 3 has a country list, a phone number field and a code field. No code reads them. The number shown again on the next screen is the same field, locked. The browser only tells the page whether a field is empty, or whether it matches the made-up code. Any text works as a number, so nobody has to type a real one.
- Level 4 opens the browser's own photo picker. Any picture will do, and an ID number can be typed instead. No code opens, reads, keeps or sends the picture. The page learns only that a field is not empty, and empties it when the story goes on. Tests check that nothing looks into the file.
- There is no AI in Level 5, and no connection to one. All answers are fixed. No code reads the question: the bubble in the chat is the same field, locked, and it is emptied when the story goes on.
- No message is sent and no chat app is touched in Level 3. The message, the chat app and the code are drawn by the page, and the code is made up. To feel real, it uses two things that need no permission: a short buzz on phones that can, and "(1) New message" as the name of the browser tab.
- No real login, personal data, permission requests, cookies, storage, analytics or trackers.
- A strict Content Security Policy blocks all outside scripts, fonts and network calls.
- "Safe simulation" stays visible on every trap screen.
- All brands, pages and apps shown are fictional.

## Run and test

You need [Node.js](https://nodejs.org) 22 or newer. The site itself has no build step.

```bash
npm start
```

Then open `http://localhost:8080/trapcha/`.

```bash
npm install
npx playwright install chromium
npm test
```

After any change to a script, a stylesheet or `index.html`, run this before you commit. It gives all files the same new version, so that no visitor gets a mix of old and new files. A test checks it.

```bash
npm run stamp
```

## Limits

- No website can force a silent download in every browser. Some browsers and download managers ask first, and some in-app browsers refuse. The picture is also shown on the result screen, where a tap saves it.
- The story around the download is simplified. A real browser may warn before a download, and a downloaded file usually does nothing until someone opens it. The result screen says so.
- The buzz in Level 3 works in Chrome on Android. Browsers on iPhones do not offer it.
- Level 3 is simplified. The page checks nothing about the number, and the field for the code opens over the page, not in an app of its own. Since 1 January 2027, chat apps in India must also check the SIM card in the phone. A linked computer needs no SIM card, so we expect the trick to go on working, but we found no source that has tested it.
- Level 4 is simplified. Real lenders make more checks than one photo, and ask for an official document such as Aadhaar or a passport. A college card or a selfie alone is not enough: scammers combine it with forged papers. Some in-app browsers do not open a photo picker.
- The Block button of a real browser prompt is safe. Only the box drawn by the page is not. The result screen says this too.
- The automatic tests use Chromium only. Safari and Firefox are not tested.
- "Leaving the tab" is tested with an imitated browser event.
- The rules react to simple signals. They do not know why someone paused.
- Playing this has not been studied as a training method.

Fake CAPTCHA demos, company ClickFix training and adaptive phishing trainers already exist. What this project tries is combining live adaptation with a replay from the scammer's side.

## Sources

- OX Security, 30 December 2025, [Fake AI tools copy chats](https://www.ox.security/blog/malicious-chrome-extensions-steal-chatgpt-deepseek-conversations): two browser extensions with more than 900,000 downloads posed as a real AI tool and sent out what people wrote to their AI every 30 minutes.
- The420, 19 December 2026, [11 loans with altered selfies](https://the420.in/cyber-fraudsters-use-ai-generated-videos-to-bypass-kyc-take-11-loans-three-arrested/): Delhi Police arrested three men over loans worth ₹22.05 lakh, allegedly taken in the names of real people with forged ID cards and altered photos and selfie videos.
- Free Press Journal, 14 February 2026, [A student and a ₹25 crore loan](https://www.freepressjournal.in/india/uttar-pradesh-cyber-fraud-one-pan-used-to-secure-25-crore-loan-upsc-aspirant-trapped-in-varanasi-scam): a student's PAN card was misused for loans. The student noticed only when a small payment failed.
- Kaspersky, 12 August 2019, [Selfie hunting](https://www.kaspersky.com/blog/selfie-with-id-card-scam/27926/): why scammers want selfies and ID cards.
- CERT-In, 19 December 2025, [GhostPairing](https://www.cert-in.org.in/s2cMainServlet?pageid=PUBVLNOTES02&VLCODE=CIAD-2025-0055): a fake page asks for the phone number, and a pairing code then links the attacker's browser to the victim's chat app. They can read messages and write as the victim.
- Times of India, 8 December 2026, [SIM binding from 1 January 2027](https://timesofindia.indiatimes.com/india/whatsapp-users-alert-sim-binding-rule-kicks-in-january-1-what-changes-for-you/articleshow/136556861.cms): chat apps in India must check that the registered SIM card is in the phone. This is why Level 3 no longer uses a login code by SMS.
- Reserve Bank of India, [KYC directions](https://rbi.org.in/Scripts/BS_ViewMasterDirections.aspx?id=11566): the list of officially valid documents. A college card is not on it.
- OpenAI, [phone verification](https://help.openai.com/en/articles/8983040-what-does-phone-verification-look-like), read on 1 January 2027: a real AI service also asks for a phone number before the first API key. This is why the step in Level 3 feels normal.
- Island, 12 November 2026, [TypoPrompting](https://www.island.io/blog/typoprompting-from-ai-typos-to-malware): 186 lookalike domains of 27 AI brands, some leading to ClickFix pages.
- ESET, 20 October 2026, [Fake CAPTCHA scam](https://www.eset.com/blog/en/home-topics/privacy-and-identity-protection/fake-captcha-scam-clickfix): being asked to click "allow" for notifications is listed as a sign of a fake CAPTCHA.
- Netskope Threat Labs, [FakeCaptcha](https://threatlabs.netskope.com/library/malware/fakecaptcha): fake CAPTCHA pages trick people into enabling notifications or downloading malware.
- ANY.RUN, [fake AI tools](https://any.run/cybersecurity-blog/fake-ai-tools-us-companies/): 1,258 malware analyses linked to fake AI tool campaigns between April and October 2026.
- Push Security, 6 November 2025, [The most advanced ClickFix yet?](https://pushsecurity.com/blog/the-most-advanced-clickfix-yet/): a real scam page used a countdown timer and a "users verified in the last hour" counter.
- Microsoft, 2026 [Digital Defense Report](https://www.microsoft.com/en-us/security/security-insider/threat-landscape/2026-digital-defense-report): between February and early May 2026, Microsoft Defender observed ClickFix-style commands executed on more than 1.1 million devices.
- Swiss NCSC, 7 August 2026, [Increase in compromised websites with fake CAPTCHAs](https://www.bacs.admin.ch/en/clickfix-en): more than 100,000 websites affected worldwide.
- Netskope Threat Labs, 8 December 2026, [The ClickFix Year-End Surge](https://threatlabs.netskope.com/blog/2026/12/clickfix_surge): most targeted organisations were in the United States, India, Brazil, Australia and the United Kingdom.

## Licence

Code: [MIT](LICENSE). Font: Archivo, [SIL Open Font License 1.1](fonts/OFL.txt), subset to the characters used here. Photos: [CC BY 2.0, see credits](img/CREDITS.md).
