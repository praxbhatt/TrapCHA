// Draws the pictures for the photo tests: node tests/pictures/make.mjs
// The face is drawn from simple shapes. No real person is in any of them.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const face = `<svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block">
  <defs>
    <filter id="soft"><feGaussianBlur stdDeviation="2.6"/></filter>
    <radialGradient id="skin" cx=".5" cy=".45" r=".62"><stop offset="0" stop-color="#e9bd9a"/><stop offset=".7" stop-color="#d5a17c"/><stop offset="1" stop-color="#a87553"/></radialGradient>
  </defs>
  <rect width="200" height="240" fill="#b9c4cf"/>
  <g filter="url(#soft)">
    <path d="M10 240 Q20 196 70 188 L130 188 Q180 196 190 240Z" fill="#35527c"/>
    <rect x="76" y="150" width="48" height="52" fill="#b98562"/>
    <ellipse cx="100" cy="88" rx="66" ry="76" fill="#2a1c14"/>
    <ellipse cx="100" cy="108" rx="53" ry="68" fill="url(#skin)"/>
    <path d="M46 88 Q52 40 100 42 Q148 40 154 88 Q140 62 100 62 Q60 62 46 88Z" fill="#2a1c14"/>
    <path d="M62 90 Q76 82 91 90 M109 90 Q124 82 138 90" stroke="#3a281d" stroke-width="6" fill="none"/>
    <ellipse cx="77" cy="103" rx="13" ry="8" fill="#8d6148"/><ellipse cx="123" cy="103" rx="13" ry="8" fill="#8d6148"/>
    <ellipse cx="77" cy="103" rx="8" ry="6" fill="#1d130d"/><ellipse cx="123" cy="103" rx="8" ry="6" fill="#1d130d"/>
    <path d="M96 104 L92 132 Q100 139 108 132 L104 104Z" fill="#edc6a6"/>
    <path d="M88 134 Q100 142 112 134" stroke="#8a5a40" stroke-width="5" fill="none"/>
    <path d="M78 151 Q100 166 122 151 Q100 156 78 151Z" fill="#8c3f38" stroke="#8c3f38" stroke-width="4"/>
  </g></svg>`;
const print = ['Name: Test Student', 'Enrolment No: 000000000000', 'Branch: Computer Engineering', 'Valid up to: 30 June 2000', 'Blood Group: none'].map((t) => `<p>${t}</p>`).join('');
const box = (w, h) => `<div style="width:${w}px;height:${h}px;flex:none">${face}</div>`;
const card = (turn, withFace) => `<div class="card" style="transform:rotate(${turn}deg)"><h1>MADE-UP COLLEGE (TEST CARD)</h1>
  <div class="row">${withFace ? box(170, 204) : ''}<div>${print}</div></div></div>`;
const PICTURES = {
  selfie: [480, 640, box(480, 640)],
  'two-faces': [760, 460, box(380, 460) + box(380, 460)],
  card: [800, 600, card(3, true)],
  'card-sideways': [600, 800, card(91, true)],
  'card-without-face': [800, 600, card(0, false)],
  wall: [640, 480, ''],
};

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, [width, height, html]] of Object.entries(PICTURES)) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<style>
    body { margin: 0; height: ${height}px; display: flex; align-items: center; justify-content: center; background: repeating-linear-gradient(90deg, #7c5a3a 0 30px, #85623f 30px 62px); font: 600 20px sans-serif; overflow: hidden; }
    .card { width: 600px; height: 380px; flex: none; border-radius: 16px; overflow: hidden; background: #fff; box-shadow: 0 6px 20px #0006; }
    h1 { margin: 0; padding: 14px; background: #123a7a; color: #fff; font-size: 24px; } p { margin: 9px; } .row { display: flex; gap: 20px; padding: 18px; }
  </style>${html}`);
  writeFileSync(new URL(`${name}.jpg`, import.meta.url), await page.screenshot({ type: 'jpeg', quality: 80 }));
}
await browser.close();
