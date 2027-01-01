// Finds lines of print in a grey picture, such as the name and the numbers on a card.
// It cannot read them. It only sees that something is printed there.
//
// Print is a row of many sharp changes from light to dark, close together, longer than
// it is high, with calm space above and below. Grass and gravel have sharp changes too,
// but no calm space. A picture is {w, h, data}, with one byte per point.

const CELL = 4; // points. Everything is counted in small square cells.
const AREA = 6; // cells. The contrast is judged in areas of this size.

/**
 * {lines, share}: how many lines of print there are, and which part of everything
 * busy in the picture they are. On gravel a few patches look like lines, but most do not.
 */
export function findPrint({ w, h, data }) {
  const cw = Math.floor(w / CELL);
  const ch = Math.floor(h / CELL);
  const at = (x, y) => y * cw + x;

  // 1. How strong is the contrast around here? Pale print on a pale card counts too.
  const aw = Math.ceil(cw / AREA);
  const ah = Math.ceil(ch / AREA);
  const low = new Uint8Array(aw * ah).fill(255);
  const high = new Uint8Array(aw * ah);
  for (let y = 0; y < ch * CELL; y += 1) {
    for (let x = 0; x < cw * CELL; x += 1) {
      const a = Math.floor(y / CELL / AREA) * aw + Math.floor(x / CELL / AREA);
      const v = data[y * w + x];
      if (v < low[a]) low[a] = v;
      if (v > high[a]) high[a] = v;
    }
  }

  // 2. Which cells lie on letters? A letter goes dark and light again within a few
  // points. The edge of a thing changes only once.
  const busy = new Uint8Array(cw * ch);
  for (let cy = 0; cy < ch; cy += 1) {
    for (let cx = 0; cx < cw; cx += 1) {
      const a = Math.floor(cy / AREA) * aw + Math.floor(cx / AREA);
      const range = high[a] - low[a];
      if (range < 30) continue;
      const step = Math.max(9, range * 0.12);
      let rows = 0;
      for (let y = cy * CELL; y < (cy + 1) * CELL; y += 1) {
        let up = false;
        let down = false;
        for (let x = Math.max(0, cx * CELL - 2); x < Math.min(w - 1, (cx + 1) * CELL + 2); x += 1) {
          const change = data[y * w + x + 1] - data[y * w + x];
          if (change > step) up = true;
          else if (change < -step) down = true;
        }
        if (up && down) rows += 1;
      }
      if (rows >= 2) busy[at(cx, cy)] = 1;
    }
  }

  // 3. Letters and words of one line stand close together: close the small gaps.
  const joined = busy.slice();
  for (let cy = 0; cy < ch; cy += 1) {
    let last = -9;
    for (let cx = 0; cx < cw; cx += 1) {
      if (!busy[at(cx, cy)]) continue;
      if (cx - last <= 3) for (let i = last + 1; i < cx; i += 1) joined[at(i, cy)] = 1;
      last = cx;
    }
  }

  // 4. A patch is a line if it is long, flat, well filled, and has calm space around it.
  const seen = new Uint8Array(cw * ch);
  let lines = 0;
  let inLines = 0;
  let inAll = 0;
  for (let start = 0; start < joined.length; start += 1) {
    if (!joined[start] || seen[start]) continue;
    const stack = [start];
    const patch = [];
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop();
      patch.push(i);
      const x = i % cw;
      const y = (i - x) / cw;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || nx >= cw || ny < 0 || ny >= ch || !joined[at(nx, ny)] || seen[at(nx, ny)]) continue;
        seen[at(nx, ny)] = 1;
        stack.push(at(nx, ny));
      }
    }
    // The height is taken column by column, so that a tilted line is still a flat one.
    const columns = new Map();
    for (const i of patch) {
      const x = i % cw;
      const y = (i - x) / cw;
      const c = columns.get(x) ?? { top: y, end: y, n: 0 };
      columns.set(x, { top: Math.min(c.top, y), end: Math.max(c.end, y), n: c.n + 1 });
    }
    const all = [...columns.values()];
    const wide = all.length;
    const tall = all.reduce((sum, c) => sum + c.end - c.top + 1, 0) / wide;
    const filled = patch.length / all.reduce((sum, c) => sum + c.end - c.top + 1, 0);
    let calm = 0;
    for (const [x, c] of columns) {
      if (!joined[at(x, c.top - 2)] && !(joined[at(x, c.end + 2)] ?? 0)) calm += 1;
    }
    if (wide >= 12 && tall <= 7 && wide >= tall * 2.5 && filled >= 0.8 && calm / wide >= 0.7) {
      lines += 1;
      inLines += patch.length;
    }
    inAll += patch.length;
  }
  return { lines, share: inAll ? inLines / inAll : 0 };
}
