# Trappola

*Trappola* (TRAP-po-la) is Italian for "trap".

Play it: https://praxbhatt.github.io/Trappola/

A training game about a free offer that is not free, in five steps.

It starts with a fake CAPTCHA. Scammers use them to make people paste and run a command, or install an app. The attack is called ClickFix. Trappola shows a harmless one, changes its tricks based on how you react, then flips the screen and replays your round from the scammer's side.

> A real CAPTCHA finishes inside the page. If it asks you to paste, run, install or allow something, it is a scam.

The bait is a made-up offer, "AI Student Pass: Premium AI, free for 12 months". It was chosen because real scams use it: in November 2026, Island counted 186 lookalike sites of 27 AI brands, and some of them led to fake human checks.

Trappola trains people. It does **not** detect or block scam websites.

**Status:** All five levels are built, each in a phone and a laptop version.

## How it works

1. **Start.** The whole screen has two sides, "It’s free." and "It’s a trap." A line swings between them, and the player can pull it. One button. On phones it asks "How do you want to open it?" first. "Desktop site" draws the laptop version, small enough to fit the screen. "Phone site" has bigger text.
2. **The page.** A long product page that can be tried out: a chat, a code fix, a quiz, video clips, prices that fall to zero, and a short film for each AI that does what its box says. The demos are written in advance and are no part of the game. The check stands on top of it, and every "Get it" leads back to it.
3. **The check.** A small figure looks after the mouse, leaps onto the tick box and presses it, and below it stands the way: "Step 1 of 5", with the AI behind a lock at the end. Who scrolls away sees "Step 1 is still open". The figure only shows, it never ticks. Then come nine photos: "Select all images with a bicycle". Wrong answers are sent back with "Try again", so it feels like a real check. With the right photos, the tap on "Verify" also sends a file: the funny picture. The page does not mention it. Only the browser shows it.
4. **The trap.** "Images matched", and one thing more. On a laptop: copy text and run it in a simulated Run box. Windows keeps Win + R for itself, so no website can catch it. The page only sees the Windows key, opens its own box, and asks the player to close the real one. On a phone: "Bots come from nowhere. Show us the post you came from." The player taps Share on a simulated post, copies its link and pastes it. Nobody needs the link. The copy makes the post look popular, and its views climb while the player looks on. The way out is the one that every page has: the ✕ in the corner. It is on every screen, and the start screen names it. An open sheet, such as "Help", is closed first. To go on, the player simply uses the page.
5. **More levels.** The next level starts at once, on the same page, as in one real visit. Closing the page does not end it: it opens again with another story.
6. **The film.** When the AI has shown what it knows, a film cuts in without a warning. It has two sides. On one side the real page runs again, from the events of the player's own rounds: a camera follows the same taps. On the other side is the scammer's screen, and it answers in the same second. Verify is pressed, and a file flies over. One Allow is tapped, and the other permissions go on by themselves, each with a new window over there. Every key of a password, a number or a code appears on both sides. It only shows what this player gave away. On phones the two sides stand one above the other, on wide screens next to each other, about 70 to 30. It can be held, and every shot can be seen again. At the end stands one line for each thing: what you gave, what I did with it, and what to do if it ever happens for real.
7. **The result.** Level by level: what happened, the facts, and the source. Who gave nothing sees no film. They see the scammer's notes on how they got away. One real file is sent in the game: a funny picture that says what the player learned.

### The levels are one story

Each level starts with more trust than the one before, and asks for more.

- **Level 1, the human check.** The steps above. Who passes the nine photos gets a funny picture as a download, also when they get away later. The result says so.
- **Level 2, the waiting line.** "Get your API key" puts the player in a made-up queue: place 1,482, five minutes. Who cannot wait takes the link "right now", with bonus credits, and gets a picture called `api-key-generator.apk.jpg` (`api-key-generator-setup.jpg` on laptops). Who waits sees the line run down in five seconds and is moved to a simulated second website with another address and a login form. The address must look like an address, and the password needs 8 characters. Signing in sends `your-api-key.txt.jpg`. Both roads are traps. Only closing the page gets the player out.
- **Level 3, the code.** The player has a key, but the AI is behind a lock, in sight on the page. The page asks who the player is: by mobile number, or by email for those who keep their number to themselves. With a number, the page shows a code and says: "CHATAPP checks that the number is yours. Open it and enter this code." The button under the code opens the simulated app with the field. A simulated message at the top of the screen leads there too. The app says what the code does: it links a new device that can read and send messages. With an email, a code to set a new password for the player's photo app arrives, and the page asks for it. It feels like any sign-up. While the player works, the six AIs show what they can do, each in a small moving scene. Three are open. The others stand blurred behind a lock, and say what opens them: the number, the code, the photo. Typing the code in is the trap. Only closing the page gets the player out.
- **Level 4, the student check.** "Last step. Every student gets one free year. Show who you are." One tap opens the camera or the gallery, and one good photo is enough. The page really checks it. A hasty player gives a photo ID. A careful one keeps the ID and gives "only a selfie", or types an ID number. All are traps. The result says plainly that one photo is not enough for a loan, and what it is good for: a forged ID. Only closing the page gets the player out.
- **Level 5, the AI opens.** The player gets what they came for. Any question is the trap, also "Is this website safe?". The answer comes line by line: "I am not an AI. I am the person who made this page." Then it lists what this player really gave away, and what it can be used for. The number, the address or the login stands there on the dark screen, just as the player typed it. Before that, it is winter: snow falls, and the chosen AI hops along in a woolly hat. Only closing the page gets the player out.

Levels 3 and 4 never say that something was taken. A real scammer would not either: the victim would run away. It is told once, at the very end.

To start at a later level, add `?level=2` up to `?level=5` to the address. The button then says "Start at level 3".

## The whole way, on one chart

```mermaid
flowchart TD
  S([Start]) --> T["<b>Level 1: the human check</b><br/>tick box, then 3 bicycles out of 9 photos.<br/>Everybody has to pass it."]
  T -->|phone| P["Show us the post you came from.<br/>Share, copy link, paste"]
  T -->|laptop| L["Copy, Run box, paste, run"]
  P --> K
  L --> K["<b>Level 2: get your API key</b><br/>You are number 1,482 in the queue"]
  K --> Q{"Hurry or wait?"}
  Q -->|right now| A["Fake app<br/>+500 bonus credits"]
  Q -->|wait| W["Second website:<br/>email and password"]
  W -->|go back| Q
  A -->|credits are waiting| C
  W -->|you are signed in| C
  C{"<b>Level 3: confirm</b><br/>how?"}
  C -->|mobile number| N["The page shows a code.<br/>Type it into the chat app"]
  C -->|email| M["A code comes by mail.<br/>Type it into the page"]
  N -->|change| C
  M -->|change| C
  N -->|number is confirmed| D
  M -->|email is confirmed| D
  D{"<b>Level 4: show who you are</b>"}
  D -->|photo ID| I["Photo of the card,<br/>or its number"]
  D -->|selfie only| F["Photo of the face"]
  I -->|ID is accepted| O
  F -->|nice to see you| O
  O{"<b>Level 5: your AI is open</b>"}
  O -->|ask anything| R["I am not an AI.<br/>A list of what this player gave"]
  O -->|is this website safe?| R
  R --> V["<b>The film</b><br/>your page and the scammer's screen, side by side"]
  V --> E([Result])
```

On every screen there is also a **✕**. Closing the page is the only way out of a level. It leads to the next level,
and the page comes back with another story: "We removed the check", "Sorry about the queue", "No number? No problem".

Both roads of a level meet again at the next one, and the next level knows which road was taken. It opens with
another sentence, and Level 5 lists exactly what this player gave. The browser tests walk through the roads and check those sentences.

## What the page checks

| Field | What passes |
| --- | --- |
| Nine photos | exactly the three bicycles |
| Email | a name, an @ and a domain with an ending |
| Password | 8 characters or more. Nobody can know if it is the right one |
| Mobile number | the form of a mobile number of the chosen country, for India 10 digits starting with 6 to 9 |
| Code | only the digits shown in this round. They are new in every round |
| Selfie | one face, close enough |
| Photo ID | lines of print and a face. A selfie, a pet or a wall is refused |
| ID number | 5 to 20 letters and digits, with at least one digit |
| Question for the AI | at least 2 characters |

The face finder is not AI from a service. It is an old, explainable method: 16 rounds of small brightness comparisons
(the eyes are darker than the cheeks). It finds a face and never knows whose it is. Print is found by looking for
long, flat rows of sharp light and dark changes.

## The code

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
| `js/director.js` | the shots of the film: what happens on both sides, and when |
| `js/film.js` | plays them: the real page under a camera, the cursor, and what flies over |
| `js/parts/rig.js` | the scammer's screen in the film |
| `js/parts/` | what each level shows on the trap screen |
| `js/clipboard.js` | the harmless copy |
| `js/gift.js` | the funny pictures |
| `js/vision/` | looks at a photo: is there a face, is there print? |
| `js/alerts.js` | the buzz, the sounds and the name of the tab |
| `js/intro.js` | the start page: one page, seen from two sides |
| `js/parts/clips.js` | the six short films that show what each made-up AI does |
| `js/view.js` | the question on phones: desktop site or phone site |
| `js/parts/guide.js` | the small figure at the tick box, and the way to the AI |
| `js/parts/ais.js` | the six made-up AIs and their signs |
| `js/parts/scenes.js` | the small moving scenes of the six AIs |
| `js/parts/info.js` | the sheets behind the links in the header and the footer |
| `js/parts/winter.js` | the snow and the hopping figure in level 5 |
| `js/parts/landing.js` | the long page of levels 1 and 2, with its small demos |
| `css/theme.css` | the colours of the player's side: ink, paper, and one strong colour for each level |
| `js/parts/site.js` | what levels 3 and 4 share: the page around the card |

The engine, recorder, round and replay have no screen code, so they can be tested alone.

## The adaptive rules

Plain rules, not AI. The engine reads them from top to bottom.

| Signal | Trick | Reason |
| --- | --- | --- |
| first pause (about 4 seconds without a tap or key) | countdown timer | a pause is time to think |
| second pause, or the first where there is no timer | "1,482 people verified in the last hour" | people trust a crowd |
| leaving the tab, or the mouse leaving from the top | "Only one step left" | people stay when the end looks close |
| a step taken in under about 1 second | jump to the last step | quick taps leave little time to notice |

- A trick is used at most once per round.
- Each decision stores its signal and its reason.
- Only Levels 1 and 2 use the timer. At zero it disappears and nothing happens. You can still choose.
- Tricks start only when the page asks for something unsafe. Looking at nine photos takes time, and that is not a pause worth reacting to.
- The phone version has nothing to jump over: copying and pasting must be the player’s own.
- The timings in `js/config.js` are guesses, to be tuned by playing.

## Safety

- The only text ever copied is `TRAPPOLA-DEMO-TEXT`, and only after a tap.
- The clipboard is never read. A paste is noticed only in the simulated Run box, and its content is ignored.
- The only files ever sent are three plain pictures, each once per visit, and only after a tap: in Level 1 with the right photos, in Level 2 when the player falls into the trap. Their names end in `.jpg`, which is the truth. The start screen says that a picture may come, and a test checks that the files are clean JPEGs.
- Level 2 shows the kind of device, the language and the time. Every website can see these. They stay on the page.
- Nothing that is typed is ever read by the code: no login, number, address, code or question. The browser itself compares a field with a pattern and tells the page only "fits" or "does not fit", and how long a text is. The number shown again on the next screen is the same field, locked. What was given stays in its field until Level 5. There the page moves the same field onto the dark screen, locked, and a password still shows only dots. All fields are emptied when the scammer's side opens, when the page is left, and at once when the player closes a level. Tests check this.
- Nobody has to type a real number. Any number of the right form works, for example 98765 43210. It is never called and never gets a message.
- Level 4 opens the browser's own photo picker. The photo is turned into a small grey picture in the memory of this page, checked there, and let go at once. It is not shown, kept or sent: the security policy of the page allows no connection at all. All that comes out is one word, such as "ok" or "no face". The photo's name and date are not read. Those who do not want to show a photo can type an ID number, or use any picture that looks right.
- There is no AI in Level 5, and no connection to one. All answers are fixed. No code reads the question: the bubble in the chat is the same field, locked, and it is emptied when the story goes on.
- No message is sent and no chat app is touched in Level 3. The message, the chat app and the code are drawn by the page, and the code is made up. To feel real, it uses two things that need no permission: a short buzz on phones that can, and "(1) New message" as the name of the browser tab.
- The film after Level 5 is drawn by the page. All names, messages and numbers in it are made up, and it says so all the time. It does not use what the player typed or the photo they chose: those fields are emptied before it opens, and the film types examples of its own. No command runs, no app is installed and no permission is asked for.
- No real login, personal data, permission requests, cookies, storage, analytics or trackers.
- A strict Content Security Policy blocks all outside scripts, fonts and network calls.
- The start screen says that this is a game and that nothing leaves the page. The trap screens carry no label, so that they feel real. The one exception is the second website in Level 2, which asks for a login: it is marked "simulated".
- All brands, pages and apps shown are fictional. The six AIs of the offer (Askwell, Nightpatch, Farside, Baleen, Twinlight, Galewise) are made up too. Their signs in `img/ai-*.svg` are our own drawings of things, such as a whale or a knot, and not copies of real logos.

## Run and test

You need [Node.js](https://nodejs.org) 22 or newer. The site itself has no build step.

```bash
npm start
```

Then open `http://localhost:8080/trappola/`.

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
- The buzz works in Chrome on Android. Computers, and browsers that offer no buzz, such as those on iPhones, play a short sound instead. It is made in the page, at 60% of whatever volume the player has set. A website cannot change that volume, and it cannot play through "mute".
- The film is simplified. A real phone warns before it installs an app from a website, and newer phones make it harder to allow Accessibility for such an app. What an app can reach differs from phone to phone. iPhones do not open such files at all. On computers, security programs stop many of these programs.
- Level 3 is simplified. The page checks the form of a number or an address, not if it exists. The field for the code opens over the page, not in an app of its own. Since 1 January 2027, chat apps in India must also check the SIM card in the phone. A linked computer needs no SIM card, so we expect the trick to go on working, but we found no source that has tested it. Many photo apps ask for more than a code from the mail, above all after two-step verification was switched on.
- Level 4 is simplified. Real lenders make more checks than one photo, and ask for an official document such as Aadhaar or a passport. A college card or a selfie alone is not enough: scammers combine it with forged papers. Some in-app browsers do not open a photo picker.
- The photo check is simple, and can be wrong in both directions. A dark photo, a face from the side or a mask may be refused. A printed page with a portrait may pass as a card, and a photo of a photo is a face too. In our own trial it accepted 43 of 45 made-up ID cards, drawn on the computer with real faces on them, and none of 27 pictures of other things. It has not been tried with a large set of real cards.
- The copied link in Level 1 is simplified. How much a copied link counts differs from app to app, and the jump in views is made up. The real cases were posts on a social network, not a human check. The numbers about them come from one researcher.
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
- I4C, the Indian Cybercrime Coordination Centre, 16 March 2026, [Android "God Mode" advisory](https://i4c.mha.gov.in/theme/resources/advisories/ADVISORY%20TAU-ADV-012-%20Android%20GOD%20Mode%20Advisory.pdf): an app that gets the Accessibility permission can approve the others by itself, such as messages, contacts, camera and calls. This is the middle of the film on phones.
- Microsoft, 16 July 2026, [ACR Stealer](https://www.microsoft.com/en-us/security/blog/2026/07/16/acr-stealer-two-observed-intrusion-chains-amid-increased-threat-activity): a pasted command led to stolen browser passwords, login tokens and documents. This is the middle of the film on laptops.
- FTC, 7 March 2024, [What is a verification code?](https://consumer.ftc.gov/consumer-alerts/2024/03/whats-verification-code-and-why-would-someone-ask-me-it): scammers ask for the code because it is the second key to an account. A code that arrives by text or email is only for logging in yourself.
- Reserve Bank of India, [KYC directions](https://rbi.org.in/Scripts/BS_ViewMasterDirections.aspx?id=11566): the list of officially valid documents. A college card is not on it.
- OpenAI, [phone verification](https://help.openai.com/en/articles/8983040-what-does-phone-verification-look-like), read on 1 January 2027: a real AI service also asks for a phone number before the first API key. This is why the step in Level 3 feels normal.
- Island, 12 November 2026, [TypoPrompting](https://www.island.io/blog/typoprompting-from-ai-typos-to-malware): 186 lookalike domains of 27 AI brands, some leading to ClickFix pages.
- dethective on X, 28 December 2026, [Free offers that ask for a copied link](https://x.com/dethective/status/2137683470910673264): 536 accounts promised free AI, films and music, and made people copy the link of the post first, because a copied link counts for much in the ranking. The counts are the researcher's own.
- ESET, 20 October 2026, [Fake CAPTCHA scam](https://www.eset.com/blog/en/home-topics/privacy-and-identity-protection/fake-captcha-scam-clickfix): being asked to click "allow" for notifications is listed as a sign of a fake CAPTCHA.
- Netskope Threat Labs, [FakeCaptcha](https://threatlabs.netskope.com/library/malware/fakecaptcha): fake CAPTCHA pages trick people into enabling notifications or downloading malware.
- ANY.RUN, [fake AI tools](https://any.run/cybersecurity-blog/fake-ai-tools-us-companies/): 1,258 malware analyses linked to fake AI tool campaigns between April and October 2026.
- Push Security, 6 November 2025, [The most advanced ClickFix yet?](https://pushsecurity.com/blog/the-most-advanced-clickfix-yet/): a real scam page used a countdown timer and a "users verified in the last hour" counter.
- Microsoft, 2026 [Digital Defense Report](https://www.microsoft.com/en-us/security/security-insider/threat-landscape/2026-digital-defense-report): between February and early May 2026, Microsoft Defender observed ClickFix-style commands executed on more than 1.1 million devices.
- Swiss NCSC, 7 August 2026, [Increase in compromised websites with fake CAPTCHAs](https://www.bacs.admin.ch/en/clickfix-en): more than 100,000 websites affected worldwide.
- Netskope Threat Labs, 8 December 2026, [The ClickFix Year-End Surge](https://threatlabs.netskope.com/blog/2026/12/clickfix_surge): most targeted organisations were in the United States, India, Brazil, Australia and the United Kingdom.

## Licence

Code: [MIT](LICENSE). Font: Archivo, [SIL Open Font License 1.1](fonts/OFL.txt), subset to the characters used here. Photos: [CC BY 2.0, see credits](img/CREDITS.md). Face finder: after jsfeat, [MIT](LICENSES.md).
