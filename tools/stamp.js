// Puts one version stamp (?v=...) on every script and stylesheet address.
// Browsers keep files for a while. Without a stamp, a visitor can get half of
// the old site and half of the new one, and the two do not fit together.
//   npm run stamp          write the stamp
//   npm run stamp -- -c    only check it (used by the tests)

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const list = (dir, end) => readdirSync(new URL(dir, root)).filter((f) => f.endsWith(end)).map((f) => dir + f);
const files = ['index.html', ...list('js/', '.js'), ...list('js/parts/', '.js'), ...list('js/vision/', '.js'), ...list('css/', '.css')].sort();

const clean = (text) => text.replace(/\?v=[0-9a-f]+/g, '');
const mark = (text, v) => text
  .replace(/((?:from |import\()'\.{1,2}\/[^'?]+\.js)'/g, `$1?v=${v}'`)
  .replace(/((?:src|href)="(?:(?:js|css)\/[^"?]+\.(?:js|css)|img\/icon\.svg))"/g, `$1?v=${v}"`);

export function stamp({ write }) {
  const texts = files.map((f) => [f, readFileSync(new URL(f, root), 'utf8')]);
  const v = createHash('sha256').update(texts.map(([f, t]) => `${f}\n${clean(t)}`).join('\n')).digest('hex').slice(0, 10);
  const stale = texts.filter(([, t]) => mark(clean(t), v) !== t).map(([f]) => f);
  if (write) texts.forEach(([f, t]) => writeFileSync(new URL(f, root), mark(clean(t), v)));
  return { v, stale };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const write = !process.argv.includes('-c');
  const { v, stale } = stamp({ write });
  console.log(write ? `Stamped ${v} (${stale.length} files changed)` : stale.length ? `Old stamp in: ${stale.join(', ')}` : `Stamp ${v} is current`);
  if (!write && stale.length) process.exitCode = 1;
}
