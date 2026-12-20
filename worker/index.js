/*
 * Cloudflare Worker: serves the website files and answers POST /api.
 * All data lives in ONE Durable Object ("main") with its own SQLite database, so every
 * browser and phone sees the same logins, surveys and responses.
 */
import { SurveyCore } from './core.js';

const MAX_BODY = 5 * 1024 * 1024; // 5 MB per request is plenty (a full backup file)

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname === '/api/') {
      if (request.method !== 'POST') return json({ ok: false, code: 'SERVER', error: 'Use POST' }, 405);
      const store = env.STORE.get(env.STORE.idFromName('main'));
      return store.fetch(request);
    }
    return env.ASSETS.fetch(request); // index.html, js/, css/, ...
  }
};

export class SurveyStore {
  constructor(state) {
    this.state = state;
    const sql = state.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS records (kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (kind, id))');
    this.core = new SurveyCore({
      loadAll: () => sql.exec('SELECT kind, id, data FROM records').toArray(),
      write: (puts, deletes) => state.storage.transactionSync(() => {
        for (const p of puts) sql.exec('INSERT OR REPLACE INTO records (kind, id, data) VALUES (?, ?, ?)', p.kind, p.id, p.data);
        for (const d of deletes) sql.exec('DELETE FROM records WHERE kind = ? AND id = ?', d.kind, d.id);
      })
    });
  }

  async fetch(request) {
    const text = await request.text();
    if (text.length > MAX_BODY) return json({ ok: false, code: 'VALIDATION', error: 'Too large' }, 413);
    let body;
    try { body = JSON.parse(text); } catch { return json({ ok: false, code: 'VALIDATION', error: 'Bad request' }, 400); }
    return json(await this.core.handle(body));
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
