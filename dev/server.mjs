/*
 * Local test server (no installs needed): serves the website and the same /api as Cloudflare,
 * using worker/core.js. Data is kept in dev/data.json (not committed to git).
 *   node dev/server.mjs            -> http://localhost:8765
 */
import { createServer } from 'node:http';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SurveyCore } from '../worker/core.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'dev', 'data.json');
const PORT = Number(process.env.PORT) || 8765;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.ico': 'image/x-icon' };
const HIDDEN = ['/dev/', '/worker/', '/.git', '/apps-script/', '/wrangler.jsonc', '/.claude'];

let rows = existsSync(DATA) ? JSON.parse(await readFile(DATA, 'utf8')) : {};
const core = new SurveyCore({
  loadAll: () => Object.entries(rows).map(([k, data]) => { const [kind, id] = k.split('\u0000'); return { kind, id, data }; }),
  write: async (puts, deletes) => {
    puts.forEach(p => { rows[p.kind + '\u0000' + p.id] = p.data; });
    deletes.forEach(d => { delete rows[d.kind + '\u0000' + d.id]; });
    await writeFile(DATA + '.tmp', JSON.stringify(rows)); await rename(DATA + '.tmp', DATA);
  }
});

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api') {
    if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
    let body = ''; for await (const c of req) body += c;
    let out; try { out = await core.handle(JSON.parse(body)); } catch { out = { ok: false, code: 'VALIDATION', error: 'Bad request' }; }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(out));
  }
  let path = normalize(decodeURIComponent(url.pathname));
  if (path.endsWith('/')) path += 'index.html';
  if (HIDDEN.some(h => path.startsWith(h))) { res.writeHead(404); return res.end('Not found'); }
  try {
    const file = await readFile(join(ROOT, path));
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(file);
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(PORT, () => console.log(`Survey portal: http://localhost:${PORT}  (data: dev/data.json)`));
