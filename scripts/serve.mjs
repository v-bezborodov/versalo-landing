// Minimal static server that mounts the repo root at /versalo-landing/
// to mimic GitHub Pages project-site hosting. Usage: node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PREFIX = '/versalo-landing/';
const PORT = Number(process.argv[2] || process.env.PORT || 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
  '.ico': 'image/x-icon',
};
const PUBLIC = /^(index\.html|main\.js|favicon\.(svg|png)|og-image\.png|robots\.txt|sitemap\.xml)$/;

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/__health') { res.writeHead(200); return res.end('ok'); }
  if (path === '/versalo-landing') { res.writeHead(301, { Location: PREFIX }); return res.end(); }
  if (!path.startsWith(PREFIX)) { res.writeHead(404); return res.end('Not found'); }
  let rel = normalize(path.slice(PREFIX.length)) || 'index.html';
  if (rel === '.' || rel.endsWith('/')) rel = 'index.html';
  if (!PUBLIC.test(rel)) { res.writeHead(404); return res.end('Not found'); }
  const file = join(ROOT, rel);
  try {
    await stat(file);
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}).listen(PORT, () => console.log(`Serving on http://localhost:${PORT}${PREFIX}`));
