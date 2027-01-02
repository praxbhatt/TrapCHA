// Tiny static server. Serves the site under /trappola/, like GitHub Pages does.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

export function startServer(port = 0) {
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (!path.startsWith('/trappola/')) {
      res.writeHead(path === '/' || path === '/trappola' ? 302 : 404, path === '/' || path === '/trappola' ? { location: '/trappola/' } : {}).end();
      return;
    }
    const wanted = normalize(join(ROOT, decodeURIComponent(path.slice('/trappola/'.length)) || 'index.html'));
    const type = TYPES[extname(wanted)];
    if (!wanted.startsWith(ROOT + sep) || !type) {
      res.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(wanted);
      res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve) => {
    server.listen(port, () => resolve({ url: `http://localhost:${server.address().port}/trappola/`, close: () => server.close() }));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await startServer(Number(process.argv[2]) || 8080);
  console.log(`Trappola is running at ${url}`);
}
