// Looks at a photo the player chose, as a real sign-up would: is there a face, is it a
// card? All of it happens in this page, in a second or two. The photo is not kept, not
// shown and not sent: the security policy of the page allows no connection at all.
// A face is found, never recognised.

import { findFaces, isSure, resize } from './faces.js?v=83f042f373';
import { findPrint } from './print.js?v=83f042f373';

const SIDE = 640; // points. Enough to see the face on a card.
const rest = () => new Promise((done) => { setTimeout(done, 0); });

/** A photo file as a small grey picture, or null when the browser cannot open it. */
export async function open(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const k = Math.min(1, SIDE / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * k));
    const h = Math.max(1, Math.round(bitmap.height * k));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const paint = canvas.getContext('2d', { willReadFrequently: true });
    paint.fillStyle = '#fff';
    paint.fillRect(0, 0, w, h);
    paint.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const { data } = paint.getImageData(0, 0, w, h);
    canvas.width = 0;
    const grey = new Uint8Array(w * h);
    for (let i = 0; i < grey.length; i += 1) grey[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
    return { w, h, data: grey };
  } catch {
    return null;
  }
}

/** A quarter turn, for a card that was photographed sideways. */
function quarter({ w, h, data }) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) out[x * h + (h - 1 - y)] = data[y * w + x];
  return { w: h, h: w, data: out };
}

const larger = (picture) => {
  const k = SIDE / Math.max(picture.w, picture.h);
  return k === 1 ? picture : resize(picture, Math.round(picture.w * k), Math.round(picture.h * k));
};
const isPrinted = ({ lines, share }) => lines >= 3 && share >= 0.3;
// The finder needs some room around a face. In a selfie the face often fills the photo, so
// the photo gets a wide border, in the colours of its own edge.
const ROOM = 0.55;
function widen({ w, h, data }) {
  const side = Math.round(Math.max(w, h) * ROOM);
  const nw = w + side * 2;
  const nh = h + side * 2;
  const out = new Uint8Array(nw * nh);
  for (let y = 0; y < nh; y += 1) {
    const row = Math.min(h - 1, Math.max(0, y - side)) * w;
    for (let x = 0; x < nw; x += 1) out[y * nw + x] = data[row + Math.min(w - 1, Math.max(0, x - side))];
  }
  return { w: nw, h: nh, data: out };
}
/** The faces of people in front of the camera, the largest first. */
async function findPeople(picture) {
  const wide = widen(picture);
  const back = (v, side) => (v - 0.5) * wide[side] / picture[side] + 0.5;
  const near = (await findFaces(wide, { rest, sides: [640, 460, 320, 200] }))
    .map((f) => ({ ...f, x: back(f.x, 'w'), y: back(f.y, 'h'), size: f.size * wide.w / picture.w }));
  const far = await findFaces(picture, { rest });
  return [...near, ...far].filter(isSure).sort((a, b) => b.size - a.size);
}

// The size of a face, seen from the shorter side of the photo.
const sizeOf = (face, { w, h }) => face.size * w / Math.min(w, h);

/** 'ok' | 'none' | 'far' | 'many' | 'card' */
export async function checkSelfie(picture) {
  const faces = await findPeople(picture);
  const size = faces.length ? sizeOf(faces[0], picture) : 0;
  if (size < 0.32 && isPrinted(findPrint(larger(picture)))) return 'card';
  if (faces.length === 0) return 'none';
  const [own, ...others] = faces;
  if (others.some((f) => f.size > own.size * 0.6 && f.score > 1 && Math.hypot(f.x - own.x, f.y - own.y) > own.size * 0.8)) return 'many';
  return size < 0.14 ? 'far' : 'ok';
}

// On a card, print can look a little like a face. So a weak hit does not count here.
const onCard = (face) => isSure(face) && face.score > -0.8 && face.size < 0.6;

/** The four corners and the middle, each a good half as wide as the whole picture. */
function* parts({ w, h, data }) {
  const pw = Math.round(w * 0.6);
  const ph = Math.round(h * 0.6);
  for (const [x, y] of [[0, 0], [w - pw, 0], [0, h - ph], [w - pw, h - ph], [(w - pw) >> 1, (h - ph) >> 1]]) {
    const out = new Uint8Array(pw * ph);
    for (let row = 0; row < ph; row += 1) {
      const from = (y + row) * w + x;
      out.set(data.subarray(from, from + pw), row * pw);
    }
    yield { w: pw, h: ph, data: out };
  }
}

/** 'ok' | 'selfie' | 'none' | 'faceless' */
export async function checkCard(picture) {
  const card = larger(picture);
  let views = [card];
  if (!isPrinted(findPrint(card))) {
    const turned = quarter(card);
    if (!isPrinted(findPrint(turned))) {
      const faces = await findPeople(picture);
      return faces.some((f) => sizeOf(f, picture) > 0.16) ? 'selfie' : 'none';
    }
    views = [turned, quarter(quarter(turned))]; // sideways: nobody knows which end is up
  }
  for (const view of views) if ((await findFaces(view, { rest, sides: [SIDE, 460, 320] })).some(onCard)) return 'ok';
  // A small, pale face next to a bright card: look again, part by part.
  for (const view of views) {
    for (const part of parts(view)) if ((await findFaces(part, { rest, sides: [460, 320, 230] })).some(onCard)) return 'ok';
  }
  return 'faceless';
}
