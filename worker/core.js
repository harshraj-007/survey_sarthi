/*
 * The shared database logic: every login, survey, village, clan and response lives here,
 * so all browsers and phones see the same data.
 *
 * Used by worker/index.js (Cloudflare, stored in a Durable Object's SQLite database) and by
 * dev/server.mjs (local testing, stored in a JSON file). Both give it a small "adapter":
 *   loadAll()            -> [{ kind, id, data }]   (data = JSON text)
 *   write(puts, deletes) -> saves the changed rows in one transaction
 *
 * The API matches the on-device backend in js/api.js and apps-script/Code.gs:
 * POST { action, token, payload }  ->  { ok: true, data } | { ok: false, code, error }
 */

export const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;   // ids end up inside HTML attributes
export const USER_RE = /^[a-z0-9._-]{1,40}$/;
export const QUESTION_TYPES = ['text', 'paragraph', 'number', 'date', 'phone', 'yesno', 'radio', 'checkbox', 'dropdown'];

const KEYS = { surveys: 'id', villages: 'id', clans: 'id', staff: 'username', responses: 'id', sessions: 'token' };
const KINDS = Object.keys(KEYS);
const SESSION_DAYS = 30;
const DEFAULT_ADMIN_PASSWORD = 'admin123';
const MAX_FAILS = 8, LOCK_MINUTES = 10;

class ApiError extends Error { constructor(code) { super(code); this.code = code; } }
const err = code => { throw new ApiError(code); };

const uid = prefix => prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const now = () => new Date().toISOString();
const str = (v, max = 2000) => String(v ?? '').slice(0, max);

export class SurveyCore {
  constructor(adapter) {
    this.adapter = adapter;
    this.db = null;          // everything, kept in memory
    this.saved = new Map();  // "kind\u0000id" -> JSON text, as last written
    this.fails = new Map();  // username -> { n, until }  (wrong-password lock)
    this.queue = Promise.resolve(); // one request at a time, so changes never interleave
  }

  /** Handle one request body. Never throws. */
  handle(body) {
    const run = this.queue.then(() => this._handle(body));
    this.queue = run.catch(() => {});
    return run;
  }

  async _handle(body) {
    const { action, token, payload } = body || {};
    const h = this.handlers[action];
    if (typeof h !== 'function' || !Object.hasOwn(this.handlers, action)) return { ok: false, code: 'SERVER', error: 'Unknown action' };
    try {
      await this.load();
      const data = await h.call(this, payload && typeof payload === 'object' ? payload : {}, token);
      await this.flush();
      return { ok: true, data };
    } catch (e) {
      this.db = null; // throw away half-made changes; the next request reloads the saved state
      if (e instanceof ApiError) return { ok: false, code: e.code, error: e.code };
      console.error(e);
      return { ok: false, code: 'SERVER', error: 'Server error' };
    }
  }

  async load() {
    if (this.db) return;
    const db = Object.fromEntries(KINDS.map(k => [k, []]));
    this.saved = new Map();
    for (const row of await this.adapter.loadAll()) {
      if (!db[row.kind]) continue;
      db[row.kind].push(JSON.parse(row.data));
      this.saved.set(row.kind + '\u0000' + row.id, row.data);
    }
    this.db = db;
    if (!db.staff.length) { // brand-new database: create the first admin login
      const salt = uid('');
      db.staff.push({ username: 'admin', name: 'એડમિન', name_en: 'Admin', role: 'admin', mobile: '', active: true,
        salt, hash: await sha256(salt + DEFAULT_ADMIN_PASSWORD), createdAt: now(), updatedAt: now() });
      await this.flush();
    }
  }

  /** Save only the rows that changed since the last save. */
  async flush() {
    const puts = [], deletes = [], seen = new Set();
    for (const kind of KINDS) {
      for (const rec of this.db[kind]) {
        const id = String(rec[KEYS[kind]]), k = kind + '\u0000' + id, data = JSON.stringify(rec);
        seen.add(k);
        if (this.saved.get(k) !== data) puts.push({ kind, id, data });
      }
    }
    for (const k of this.saved.keys()) if (!seen.has(k)) { const [kind, id] = k.split('\u0000'); deletes.push({ kind, id }); }
    if (!puts.length && !deletes.length) return;
    await this.adapter.write(puts, deletes);
    puts.forEach(p => this.saved.set(p.kind + '\u0000' + p.id, p.data));
    deletes.forEach(d => this.saved.delete(d.kind + '\u0000' + d.id));
  }

  /* ---------------- helpers ---------------- */
  auth(token, adminOnly) {
    const s = this.db.sessions.find(x => x.token === token);
    if (!token || !s || Date.parse(s.at) < Date.now() - SESSION_DAYS * 864e5) err('AUTH');
    const u = this.db.staff.find(x => x.username === s.username && x.active);
    if (!u) err('AUTH');
    if (adminOnly && u.role !== 'admin') err('FORBIDDEN');
    return u;
  }
  async pub(u) {
    return { username: u.username, name: u.name, name_en: u.name_en || '', role: u.role, mobile: u.mobile || '', active: u.active,
      // warn the admin while the well-known first password is still in use
      defaultPassword: u.username === 'admin' && u.hash === await sha256(u.salt + DEFAULT_ADMIN_PASSWORD) };
  }
  pubSync(u) { return { username: u.username, name: u.name, name_en: u.name_en || '', role: u.role, mobile: u.mobile || '', active: u.active }; }
  counts() {
    const m = {};
    this.db.responses.forEach(r => { m[r.surveyId] = (m[r.surveyId] || 0) + 1; });
    return m;
  }
  addClanIfNew(name) {
    name = str(name, 120).trim();
    if (name && !this.db.clans.some(c => c.name.toLowerCase() === name.toLowerCase())) this.db.clans.push({ id: uid('C'), name, name_en: '' });
  }
  cleanSurvey(s) {
    if (!s || typeof s !== 'object' || !str(s.title).trim() || !Array.isArray(s.questions) || !s.questions.length) err('VALIDATION');
    const questions = s.questions.map(q => {
      if (!q || !ID_RE.test(q.id || '') || !QUESTION_TYPES.includes(q.type)) err('VALIDATION');
      return { id: q.id, label: str(q.label, 500), label_en: str(q.label_en, 500), type: q.type, required: !!q.required,
        options: (Array.isArray(q.options) ? q.options : []).map(o => str(o, 300)).slice(0, 100),
        options_en: (Array.isArray(q.options_en) ? q.options_en : []).map(o => str(o, 300)).slice(0, 100) };
    });
    return { title: str(s.title, 200).trim(), title_en: str(s.title_en, 200), description: str(s.description), description_en: str(s.description_en),
      scope: s.scope === 'village' ? 'village' : 'family', status: s.status === 'closed' ? 'closed' : 'active',
      villages: (Array.isArray(s.villages) ? s.villages : []).map(v => str(v, 120)), questions };
  }
  cleanResponse(r) {
    if (!r || !ID_RE.test(r.id || '') || !ID_RE.test(r.surveyId || '')) err('VALIDATION');
    const answers = {};
    if (r.answers && typeof r.answers === 'object') for (const [k, v] of Object.entries(r.answers)) {
      if (!ID_RE.test(k)) continue;
      answers[k] = Array.isArray(v) ? v.map(x => str(x, 300)).slice(0, 100) : str(v, 5000);
    }
    const created = Date.parse(r.createdAt);
    return { id: r.id, surveyId: r.surveyId, village: str(r.village, 120).trim(), clan: str(r.clan, 120).trim(), familyHead: str(r.familyHead, 200).trim(),
      createdAt: Number.isFinite(created) ? new Date(created).toISOString() : now(), answers };
  }

  /* ---------------- actions ---------------- */
  handlers = {
    async login(p) {
      const username = str(p.username, 60).trim().toLowerCase();
      const f = this.fails.get(username);
      if (f && f.until > Date.now()) err('LOCKED');
      const u = this.db.staff.find(x => x.username === username);
      if (!u || !u.active || u.hash !== await sha256(u.salt + str(p.password, 200))) {
        const n = (f && f.until > Date.now() - LOCK_MINUTES * 6e4 ? f.n : 0) + 1;
        this.fails.set(username, { n, until: n >= MAX_FAILS ? Date.now() + LOCK_MINUTES * 6e4 : 0 });
        err('BAD_LOGIN');
      }
      this.fails.delete(username);
      const cutoff = Date.now() - SESSION_DAYS * 864e5;
      this.db.sessions = this.db.sessions.filter(s => Date.parse(s.at) > cutoff);
      const token = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, '');
      this.db.sessions.push({ token, username: u.username, at: now() });
      return { token, user: await this.pub(u) };
    },
    logout(p, token) { this.db.sessions = this.db.sessions.filter(s => s.token !== token); return true; },
    async bootstrap(p, token) {
      const u = this.auth(token);
      const d = this.db;
      return { user: await this.pub(u), surveys: d.surveys, villages: d.villages, clans: d.clans, counts: this.counts(),
        people: d.staff.map(x => ({ username: x.username, name: x.name, name_en: x.name_en || '' })) };
    },
    saveSurvey(p, token) {
      const u = this.auth(token);
      const clean = this.cleanSurvey(p.survey);
      const id = p.survey && p.survey.id;
      const i = id ? this.db.surveys.findIndex(x => x.id === id) : -1;
      if (i >= 0) { this.db.surveys[i] = { ...this.db.surveys[i], ...clean, updatedAt: now() }; return this.db.surveys[i]; }
      const s = { ...clean, id: uid('S'), createdBy: u.username, createdAt: now(), updatedAt: now() };
      this.db.surveys.push(s);
      return s;
    },
    deleteSurvey(p, token) {
      this.auth(token, true);
      this.db.surveys = this.db.surveys.filter(s => s.id !== p.id);
      this.db.responses = this.db.responses.filter(r => r.surveyId !== p.id);
      return true;
    },
    submitResponses(p, token) {
      const u = this.auth(token);
      const ids = [];
      const have = new Set(this.db.responses.map(r => r.id));
      for (const raw of (Array.isArray(p.responses) ? p.responses : []).slice(0, 500)) {
        const r = this.cleanResponse(raw);
        if (!have.has(r.id)) { // already saved = safe to send again
          this.db.responses.push({ ...r, staff: u.username, staffName: u.name, receivedAt: now() });
          have.add(r.id);
          this.addClanIfNew(r.clan);
        }
        ids.push(r.id);
      }
      return { ids };
    },
    listResponses(p, token) {
      const u = this.auth(token);
      let list = this.db.responses;
      if (p.surveyId) list = list.filter(r => r.surveyId === p.surveyId);
      if (p.mine) list = list.filter(r => r.staff === u.username); // Responses / Export pages ask for staff's own rows
      return list;
    },
    deleteResponse(p, token) { this.auth(token, true); this.db.responses = this.db.responses.filter(r => r.id !== p.id); return true; },
    saveMaster(p, token) {
      this.auth(token, true);
      if (!['villages', 'clans'].includes(p.kind)) err('VALIDATION');
      const list = this.db[p.kind];
      for (const it of (Array.isArray(p.items) ? p.items : []).slice(0, 1000)) {
        const name = str(it && it.name, 120).trim(), name_en = str(it && it.name_en, 120).trim();
        if (!name) continue;
        const i = it.id ? list.findIndex(x => x.id === it.id) : -1;
        const same = list.find(x => x.name === name);
        if (i >= 0) {
          const old = list[i].name;
          list[i] = { ...list[i], name, name_en };
          if (old !== name) { // renamed: move existing responses (and survey village lists) to the new name
            const field = p.kind === 'villages' ? 'village' : 'clan';
            this.db.responses.forEach(r => { if (r[field] === old) r[field] = name; });
            if (p.kind === 'villages') this.db.surveys.forEach(s => { s.villages = (s.villages || []).map(v => v === old ? name : v); });
          }
        } else if (same) { if (name_en) same.name_en = name_en; }
        else list.push({ id: uid(p.kind === 'villages' ? 'V' : 'C'), name, name_en, ...(p.kind === 'villages' ? { taluka: '' } : {}) });
      }
      return list;
    },
    deleteMaster(p, token) {
      this.auth(token, true);
      if (!['villages', 'clans'].includes(p.kind)) err('VALIDATION');
      this.db[p.kind] = this.db[p.kind].filter(x => x.id !== p.id);
      return true;
    },
    listStaff(p, token) { this.auth(token, true); return this.db.staff.map(u => this.pubSync(u)); },
    async saveStaff(p, token) {
      const me = this.auth(token, true);
      const s = p.staff || {};
      const username = str(s.username, 60).trim().toLowerCase();
      if (!USER_RE.test(username) || !str(s.name).trim()) err('VALIDATION');
      const pw = p.password ? str(p.password, 200) : '';
      if (pw && pw.length < 6) err('VALIDATION');
      let u = this.db.staff.find(x => x.username === username);
      if (p.isNew && u) err('EXISTS');
      if (!u) {
        if (!pw) err('VALIDATION');
        u = { username, createdAt: now(), salt: uid('') };
        this.db.staff.push(u);
      }
      const role = s.role === 'admin' ? 'admin' : 'staff', active = s.active !== false;
      if (u.username === me.username && (role !== 'admin' || !active)) err('FORBIDDEN'); // can't lock yourself out
      Object.assign(u, { name: str(s.name, 120).trim(), name_en: str(s.name_en, 120).trim(), role, mobile: str(s.mobile, 20).trim(), active });
      if (pw) {
        u.hash = await sha256(u.salt + pw);
        this.db.sessions = this.db.sessions.filter(x => x.username !== u.username || u.username === me.username); // sign them out elsewhere
      }
      if (!active) this.db.sessions = this.db.sessions.filter(x => x.username !== u.username);
      u.updatedAt = now();
      return this.pubSync(u);
    },
    deleteStaff(p, token) {
      const me = this.auth(token, true);
      if (p.username === me.username) err('FORBIDDEN');
      this.db.staff = this.db.staff.filter(x => x.username !== p.username);
      this.db.sessions = this.db.sessions.filter(x => x.username !== p.username);
      return true;
    },
    async changePassword(p, token) {
      const u = this.auth(token);
      if (u.hash !== await sha256(u.salt + str(p.oldPassword, 200))) err('BAD_OLD_PASSWORD');
      const nw = str(p.newPassword, 200);
      if (nw.length < 6) err('VALIDATION');
      u.hash = await sha256(u.salt + nw);
      u.updatedAt = now();
      this.db.sessions = this.db.sessions.filter(x => x.username !== u.username || x.token === token); // sign out other devices
      return true;
    },
    /* ---- backup / restore (admin) ---- */
    exportAll(p, token) {
      const u = this.auth(token, true);
      const d = this.db;
      return { app: 'sarthi-survey', version: 1, exportedAt: now(), exportedBy: u.username,
        surveys: d.surveys, villages: d.villages, clans: d.clans, staff: d.staff,
        responses: p.responses === false ? [] : d.responses };
    },
    importAll(p, token) {
      this.auth(token, true);
      const d = p.data;
      if (!d || d.app !== 'sarthi-survey' || !Array.isArray(d.surveys)) err('VALIDATION');
      const out = { responses: 0, surveys: 0, staff: 0, places: 0 };
      for (const s of d.surveys) {
        if (!s || !ID_RE.test(s.id || '')) continue;
        let clean; try { clean = this.cleanSurvey(s); } catch { continue; }
        const rec = { ...clean, id: s.id, createdBy: str(s.createdBy, 60), createdAt: str(s.createdAt, 40) || now(), updatedAt: str(s.updatedAt, 40) || now() };
        const i = this.db.surveys.findIndex(x => x.id === s.id);
        if (i < 0) { this.db.surveys.push(rec); out.surveys++; }
        else if (rec.updatedAt > (this.db.surveys[i].updatedAt || '')) { this.db.surveys[i] = rec; out.surveys++; }
      }
      for (const kind of ['villages', 'clans']) for (const it of Array.isArray(d[kind]) ? d[kind] : []) {
        const name = str(it && it.name, 120).trim();
        if (!name) continue;
        const same = this.db[kind].find(x => x.name.toLowerCase() === name.toLowerCase());
        if (!same) { this.db[kind].push({ id: uid(kind === 'villages' ? 'V' : 'C'), name, name_en: str(it.name_en, 120) }); out.places++; }
        else if (it.name_en && !same.name_en) same.name_en = str(it.name_en, 120);
      }
      // staff from a file are only ADDED; existing logins on the server are never overwritten
      for (const s of Array.isArray(d.staff) ? d.staff : []) {
        if (!s || !USER_RE.test(s.username || '') || typeof s.hash !== 'string' || typeof s.salt !== 'string') continue;
        if (this.db.staff.some(x => x.username === s.username)) continue;
        this.db.staff.push({ username: s.username, name: str(s.name, 120), name_en: str(s.name_en, 120), role: s.role === 'admin' ? 'admin' : 'staff',
          mobile: str(s.mobile, 20), active: s.active !== false, salt: s.salt.slice(0, 100), hash: s.hash.slice(0, 200), createdAt: str(s.createdAt, 40) || now(), updatedAt: now() });
        out.staff++;
      }
      const have = new Set(this.db.responses.map(r => r.id));
      for (const r of Array.isArray(d.responses) ? d.responses : []) {
        let clean; try { clean = this.cleanResponse(r); } catch { continue; }
        if (have.has(clean.id)) continue;
        this.db.responses.push({ ...clean, staff: str(r.staff, 60), staffName: str(r.staffName, 120), receivedAt: now() });
        have.add(clean.id); out.responses++;
      }
      return out;
    }
  };
}
