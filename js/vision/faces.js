// Finds faces in a grey picture. It says where a face is, never whose it is.
//
// The method compares the brightness of a few pairs of points: eyes are darker than
// cheeks, and so on. 16 rounds, each harder than the one before, throw out what is not
// a face. Written for this project after jsfeat 0.0.8 (MIT, Eugene Zatepyakin), which
// follows ccv by Liu Liu and a paper by Abramson and Steux. See LICENSES.md.
//
// A picture is {w, h, data}, with one byte per point.

import { FACE } from './face-data.js?v=d071feaf85';

const SIZE = 24; // the smallest face, in points
const INTERVAL = 4; // steps between one size and half of it
const NEXT = INTERVAL + 1;
const SCALE = 2 ** (1 / NEXT);

const STAGES = FACE.map(([threshold, alpha, features]) => ({
  threshold,
  alpha,
  features: features.map(([n, ...v]) => {
    const part = (i) => v.slice(i * n, (i + 1) * n);
    return { n, px: part(0), py: part(1), pz: part(2), nx: part(3), ny: part(4), nz: part(5), p: [], q: [] };
  }),
}));

/** Scales and turns a picture. Outside of it, everything is grey. */
export function resize({ w, h, data }, nw, nh, degrees = 0) {
  const out = new Uint8Array(nw * nh);
  const c = Math.cos(degrees * Math.PI / 180);
  const s = Math.sin(degrees * Math.PI / 180);
  const fx = w / nw;
  const fy = h / nh;
  for (let y = 0; y < nh; y += 1) {
    for (let x = 0; x < nw; x += 1) {
      const dx = (x + 0.5 - nw / 2) * fx;
      const dy = (y + 0.5 - nh / 2) * fy;
      const sx = w / 2 + c * dx - s * dy - 0.5;
      const sy = h / 2 + s * dx + c * dy - 0.5;
      const ix = Math.floor(sx);
      const iy = Math.floor(sy);
      if (sx < -1 || sy < -1 || ix >= w || iy >= h) {
        out[y * nw + x] = 128;
        continue;
      }
      const x0 = Math.max(0, ix);
      const y0 = Math.max(0, iy);
      const x1 = Math.min(w - 1, ix + 1);
      const y1 = Math.min(h - 1, iy + 1);
      const a = sx - ix;
      const b = sy - iy;
      out[y * nw + x] = (data[y0 * w + x0] * (1 - a) + data[y0 * w + x1] * a) * (1 - b)
        + (data[y1 * w + x0] * (1 - a) + data[y1 * w + x1] * a) * b;
    }
  }
  return { w: nw, h: nh, data: out };
}

/** Spreads the brightness, so that dark and pale pictures look alike. */
function equalize({ w, h, data }) {
  const count = new Int32Array(256);
  for (const v of data) count[v] += 1;
  for (let i = 1; i < 256; i += 1) count[i] += count[i - 1];
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += 1) out[i] = Math.round(count[data[i]] * 255 / data.length);
  return { w, h, data: out };
}

/** Half the size. ox, oy: start one point further right or down. */
function half({ w, h, data }, ox = 0, oy = 0) {
  const nw = w >> 1;
  const nh = h >> 1;
  const out = new Uint8Array(nw * nh);
  for (let y = 0; y < nh - oy; y += 1) {
    for (let x = 0; x < nw - ox; x += 1) {
      const i = (y * 2 + oy) * w + x * 2 + ox;
      out[y * nw + x] = (data[i] + data[i + 1] + data[i + w] + data[i + w + 1] + 2) >> 2;
    }
  }
  return { w: nw, h: nh, data: out };
}

function passes(stage, pictures, at) {
  let sum = 0;
  for (let k = 0; k < stage.features.length; k += 1) {
    const f = stage.features[k];
    let low = pictures[f.pz[0]][at[f.pz[0]] + f.p[0]];
    let high = pictures[f.nz[0]][at[f.nz[0]] + f.q[0]];
    let yes = low > high;
    for (let i = 1; yes && i < f.n; i += 1) {
      if (f.pz[i] >= 0) low = Math.min(low, pictures[f.pz[i]][at[f.pz[i]] + f.p[i]]);
      if (f.nz[i] >= 0) high = Math.max(high, pictures[f.nz[i]][at[f.nz[i]] + f.q[i]]);
      yes = low > high;
    }
    sum += stage.alpha[k * 2 + (yes ? 1 : 0)];
  }
  return sum;
}

/** All places in one picture that pass every round: [{x, y, size, score}], in points. */
function scan(picture) {
  const levels = Math.floor(Math.log(Math.min(picture.w, picture.h) / (SIZE * 2)) / Math.log(SCALE));
  if (levels < 1) return [];
  const pyramid = [picture];
  for (let i = 1; i < levels + NEXT * 2; i += 1) {
    pyramid.push(i <= INTERVAL
      ? resize(picture, Math.floor(picture.w / SCALE ** i), Math.floor(picture.h / SCALE ** i))
      : half(pyramid[i - NEXT]));
  }
  const found = [];
  for (let i = 0; i < levels; i += 1) {
    const big = pyramid[i];
    const mid = pyramid[i + NEXT];
    const small = pyramid[i + NEXT * 2];
    const widths = [big.w, mid.w, small.w];
    for (const stage of STAGES) {
      for (const f of stage.features) {
        for (let q = 0; q < f.n; q += 1) {
          f.p[q] = f.px[q] + f.py[q] * widths[f.pz[q]];
          f.q[q] = f.nx[q] + f.ny[q] * widths[f.nz[q]];
        }
      }
    }
    const scale = SCALE ** i;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const pictures = [big.data, mid.data, (dx || dy ? half(mid, dx, dy) : small).data];
      for (let y = 0; y < small.h - (SIZE >> 2); y += 1) {
        for (let x = 0; x < small.w - (SIZE >> 2); x += 1) {
          const at = [(y * 4 + dy * 2) * big.w + x * 4 + dx * 2, (y * 2 + dy) * mid.w + x * 2 + dx, y * small.w + x];
          let score = 0;
          const all = STAGES.every((stage) => {
            score = passes(stage, pictures, at);
            return score >= stage.threshold;
          });
          if (all) found.push({ x: (x * 4 + dx * 2) * scale, y: (y * 4 + dy * 2) * scale, size: SIZE * scale, score });
        }
      }
    }
  }
  return found;
}

// One face is hit many times, also in the turned and resized copies.
const SIDES = [320, 230, 150];
const TURNS = [0, -15, 15];

/**
 * Finds what may be a face, the best first: [{x, y, size, score, hits, votes}], the middle and the size as a part of the
 * picture's width and height. rest() is awaited between two passes, so the page can breathe.
 */
export async function findFaces(picture, { rest = async () => {}, sides = SIDES } = {}) {
  const long = Math.max(picture.w, picture.h);
  const hits = [];
  for (const [n, { side, turn }] of sides.flatMap((side) => TURNS.map((turn) => ({ side, turn }))).entries()) {
    const w = Math.round(picture.w * side / long);
    const h = Math.round(picture.h * side / long);
    for (const f of scan(equalize(resize(picture, w, h, turn)))) {
      // Turn the middle of the face back to where it is in the picture.
      const a = turn * Math.PI / 180;
      const dx = f.x + f.size / 2 - w / 2;
      const dy = f.y + f.size / 2 - h / 2;
      hits.push({ x: (Math.cos(a) * dx - Math.sin(a) * dy) / w + 0.5, y: (Math.sin(a) * dx + Math.cos(a) * dy) / h + 0.5, size: f.size / w, score: f.score, pass: n });
    }
    await rest();
  }
  const ratio = picture.w / picture.h;
  const faces = [];
  for (const hit of hits.sort((a, b) => b.score - a.score)) {
    const near = faces.find((f) => Math.hypot(f.x - hit.x, (f.y - hit.y) / ratio) < f.size * 0.45 && hit.size < f.size * 2 && hit.size > f.size / 2);
    if (near) {
      near.hits += 1;
      near.passes.add(hit.pass);
    } else faces.push({ x: hit.x, y: hit.y, size: hit.size, score: hit.score, hits: 1, passes: new Set([hit.pass]) });
  }
  return faces.map(({ x, y, size, score, hits: n, passes }) => ({ x, y, size, score, hits: n, votes: passes.size }));
}

// Measured on pictures with and without faces: one strong hit, or several weak ones that agree.
export const isSure = (f) => (f.score > 0 && f.hits >= 3) || f.votes >= 3;
