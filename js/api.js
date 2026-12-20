/*
 * Data layer.
 *  - SERVER mode (API_URL = '/api', the default): talks to the Cloudflare Worker in worker/, one shared
 *    database for all browsers and phones. (API_URL may also be a Google Apps Script web app URL.)
 *  - ON-DEVICE mode (API_URL = ''): same API, stored in this browser only (IndexedDB).
 *  - Offline queue: if a submission fails because there is no internet, it is kept on the device and sent later.
 */
class ApiError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

const Session = {
  get() { try { return JSON.parse(localStorage.getItem('svp_session')) || null; } catch { return null; } },
  set(s) { localStorage.setItem('svp_session', JSON.stringify(s)); },
  clear() { localStorage.removeItem('svp_session'); },
  token() { const s = this.get(); return s && s.token; },
  user() { const s = this.get(); return s && s.user; }
};

const Cache = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('svp_cache_' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('svp_cache_' + k, JSON.stringify(v)); } catch { /* quota */ } }
};

function uid(prefix) {
  return prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
}

async function sha256(text) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return 'plain:' + text; // very old browsers (demo only)
}

/* ------------------------------------------------------------------ */
/* REMOTE (Google Apps Script)                                         */
/* ------------------------------------------------------------------ */
const RemoteBackend = {
  async call(action, payload) {
    let res;
    try {
      res = await fetch(APP_CONFIG.API_URL.trim(), {
        method: 'POST',
        // text/plain avoids a CORS preflight, which Apps Script cannot answer
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, token: Session.token(), payload: payload || {} })
      });
    } catch (e) {
      throw new ApiError('NETWORK');
    }
    let data;
    try { data = await res.json(); } catch { throw new ApiError(res.status >= 500 || res.status === 0 ? 'NETWORK' : 'SERVER', 'Invalid server response'); }
    if (!data.ok) throw new ApiError(data.code || 'SERVER', data.error);
    return data.data;
  }
};

/* ------------------------------------------------------------------ */
/* ON-DEVICE mode (no server) – mirrors the Apps Script API            */
/* Data is kept in the browser's IndexedDB (hundreds of MB), not        */
/* localStorage (~5 MB), so thousands of responses fit.                 */
/* ------------------------------------------------------------------ */

/** Tiny key-value store on top of IndexedDB */
const IDB = {
  _db: null,
  available() { return typeof indexedDB !== 'undefined'; },
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('sarthi-survey', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { this._db = r.result; res(this._db); };
      r.onerror = () => rej(r.error);
    });
  },
  async get(key) {
    const d = await this.open();
    return new Promise((res, rej) => { const q = d.transaction('kv').objectStore('kv').get(key); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  },
  async set(key, value) {
    const d = await this.open();
    return new Promise((res, rej) => {
      const tx = d.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(value, key);
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
    });
  }
};

/** Only plain ids are accepted (they are placed inside HTML attributes). */
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const USER_RE = /^[a-z0-9._-]{1,40}$/;

/** Data saved in this browser by the old on-device mode (used to move it to the server). */
async function readOldDeviceData() {
  try { return IDB.available() ? await IDB.get('svp_demo_db_v2') : null; } catch { return null; }
}

const LocalBackend = (() => {
  const KEY = 'svp_demo_db_v2';
  let db = null;

  async function load() {
    if (db) return db;
    if (IDB.available()) {
      try { db = await IDB.get(KEY); } catch (e) { console.warn('IndexedDB read failed', e); }
      if (!db) { // one-time move from the older localStorage copy
        try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
        if (db) { await IDB.set(KEY, db); localStorage.removeItem(KEY); }
      }
    } else {
      try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
    }
    return db;
  }
  async function persist() {
    try {
      if (IDB.available()) await IDB.set(KEY, db);
      else localStorage.setItem(KEY, JSON.stringify(db));
    } catch (e) {
      console.error(e);
      throw new ApiError('STORAGE');
    }
  }

  async function ensureSeed() {
    if (await load()) return;
    const salt = 'demo';
    db = {
      staff: [
        { username: 'admin', name: 'એડમિન', name_en: 'Admin', role: 'admin', mobile: '', active: true, salt, hash: await sha256(salt + 'admin123'), createdAt: new Date().toISOString() },
        { username: 'staff1', name: 'મીના પટેલ', name_en: 'Meena Patel', role: 'staff', mobile: '', active: true, salt, hash: await sha256(salt + 'staff123'), createdAt: new Date().toISOString() }
      ],
      sessions: {},
      villages: [['ગોધર', 'Godhar'], ['રામપુર', 'Rampur'], ['સુખપર', 'Sukhpar'], ['નવાગામ', 'Navagam'], ['ભાદરવા', 'Bhadarva']].map(([n, e]) => ({ id: uid('V'), name: n, name_en: e, taluka: '' })),
      clans: [['પટેલ', 'Patel'], ['પરમાર', 'Parmar'], ['ચૌહાણ', 'Chauhan'], ['વસાવા', 'Vasava'], ['રાઠોડ', 'Rathod'], ['ડામોર', 'Damor'], ['ભીલ', 'Bhil']].map(([n, e]) => ({ id: uid('C'), name: n, name_en: e })),
      surveys: [],
      responses: []
    };
    if (!APP_CONFIG.SAMPLE_DATA) { // real use: start empty with just the first admin login
      db.staff = db.staff.filter(x => x.username === 'admin');
      db.villages = []; db.clans = [];
      await persist(); return;
    }
    // A sample survey with generated sample answers so the analytics screen has something to show.
    const s = {
      id: uid('S'), title: 'સરકારી યોજનાઓની જાણકારી (નમૂનો)', description: 'ડેમો માટેનો નમૂનો સર્વે – આ ડેટા કાલ્પનિક છે.',
      title_en: 'Awareness of government schemes (sample)', description_en: 'Sample survey for the demo – this data is made up.',
      status: 'active', villages: [], createdBy: 'admin', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      questions: [
        { id: 'q1', label: 'રેશન કાર્ડનો પ્રકાર', label_en: 'Type of ration card', type: 'radio', options: ['APL', 'BPL', 'અંત્યોદય', 'રેશન કાર્ડ નથી'], options_en: ['APL', 'BPL', 'Antyodaya', 'No ration card'], required: true },
        { id: 'q2', label: 'શું કુટુંબ પાસે આયુષ્માન કાર્ડ છે?', label_en: 'Does the family have an Ayushman card?', type: 'yesno', options: [], required: true },
        { id: 'q3', label: 'કુટુંબમાં કુલ સભ્યો', label_en: 'Total family members', type: 'number', options: [], required: true },
        { id: 'q4', label: 'કઈ યોજનાઓનો લાભ મળે છે?', type: 'checkbox', options: ['PM કિસાન', 'વિધવા સહાય', 'વૃદ્ધ પેન્શન', 'ઉજ્જવલા ગેસ', 'મનરેગા'], label_en: 'Which schemes does the family benefit from?', options_en: ['PM Kisan', 'Widow assistance', 'Old-age pension', 'Ujjwala gas', 'MGNREGA'], required: false },
        { id: 'q5', label: 'મુખ્ય વ્યવસાય', type: 'dropdown', options: ['ખેતી', 'ખેત મજૂરી', 'પશુપાલન', 'નોકરી', 'અન્ય'], label_en: 'Main occupation', options_en: ['Farming', 'Farm labour', 'Animal husbandry', 'Job', 'Other'], required: true },
        { id: 'q6', label: 'મોબાઇલ નંબર', label_en: 'Mobile number', type: 'phone', options: [], required: false },
        { id: 'q7', label: 'નોંધ', label_en: 'Notes', type: 'paragraph', options: [], required: false }
      ]
    };
    db.surveys.push(s);
    const rnd = a => a[Math.floor(Math.random() * a.length)];
    const heads = ['રમેશભાઈ', 'સુરેશભાઈ', 'કાંતિભાઈ', 'લક્ષ્મીબેન', 'મણિબેન', 'ભરતભાઈ', 'જશુભાઈ', 'શાંતાબેન'];
    for (let i = 0; i < 64; i++) {
      const v = db.villages[i % 5].name;
      const c = rnd(db.clans).name;
      const d = new Date(Date.now() - Math.floor(Math.random() * 20) * 86400000 - Math.random() * 36e6);
      const schemes = s.questions[3].options.filter(() => Math.random() < .3);
      db.responses.push({
        id: uid('R') + i, surveyId: s.id, createdAt: d.toISOString(), staff: i % 3 ? 'staff1' : 'admin', staffName: i % 3 ? 'મીના પટેલ' : 'એડમિન',
        village: v, clan: c, familyHead: rnd(heads) + ' ' + c,
        answers: {
          q1: rnd(v === 'ભાદરવા' ? ['BPL', 'અંત્યોદય', 'રેશન કાર્ડ નથી'] : ['APL', 'BPL', 'BPL', 'અંત્યોદય', 'રેશન કાર્ડ નથી']),
          q2: Math.random() < (v === 'ગોધર' ? .75 : .4) ? 'હા' : 'ના',
          q3: 2 + Math.floor(Math.random() * 7),
          q4: schemes,
          q5: rnd(s.questions[4].options),
          q6: '', q7: ''
        }
      });
    }
    await persist();
  }

  function err(code) { throw new ApiError(code); }
  function auth(token, adminOnly) {
    const sess = db.sessions[token];
    if (!sess) err('AUTH');
    const u = db.staff.find(x => x.username === sess.username && x.active);
    if (!u) err('AUTH');
    if (adminOnly && u.role !== 'admin') err('FORBIDDEN');
    return u;
  }
  const pub = u => ({ username: u.username, name: u.name, name_en: u.name_en || '', role: u.role, mobile: u.mobile || '', active: u.active });
  function addClanIfNew(name) {
    name = (name || '').trim();
    if (name && !db.clans.some(c => c.name.toLowerCase() === name.toLowerCase())) db.clans.push({ id: uid('C'), name });
  }
  function counts() {
    const m = {};
    db.responses.forEach(r => { m[r.surveyId] = (m[r.surveyId] || 0) + 1; });
    return m;
  }

  const handlers = {
    async login(p) {
      const u = db.staff.find(x => x.username === (p.username || '').trim().toLowerCase());
      if (!u || !u.active || u.hash !== await sha256(u.salt + p.password)) err('BAD_LOGIN');
      const token = uid('T') + Math.random().toString(36).slice(2);
      const monthAgo = Date.now() - 30 * 864e5; // forget sessions older than 30 days
      for (const k in db.sessions) if (db.sessions[k].at < monthAgo) delete db.sessions[k];
      db.sessions[token] = { username: u.username, at: Date.now() };
      return { token, user: pub(u) };
    },
    logout(p, token) { delete db.sessions[token]; return true; },
    bootstrap(p, token) {
      const u = auth(token);
      return { user: pub(u), surveys: db.surveys, villages: db.villages, clans: db.clans, counts: counts(),
        people: db.staff.map(x => ({ username: x.username, name: x.name, name_en: x.name_en || '' })) };
    },
    saveSurvey(p, token) {
      const u = auth(token);
      const s = p.survey;
      if (!s.title || !s.questions || !s.questions.length) err('VALIDATION');
      if (s.questions.some(q => !ID_RE.test(q.id || ''))) err('VALIDATION');
      const now = new Date().toISOString();
      const i = db.surveys.findIndex(x => x.id === s.id);
      if (i >= 0) db.surveys[i] = { ...db.surveys[i], ...s, updatedAt: now };
      else db.surveys.push({ ...s, id: uid('S'), status: s.status || 'active', createdBy: u.username, createdAt: now, updatedAt: now });
      return i >= 0 ? db.surveys[i] : db.surveys[db.surveys.length - 1];
    },
    deleteSurvey(p, token) {
      auth(token, true);
      db.surveys = db.surveys.filter(s => s.id !== p.id);
      db.responses = db.responses.filter(r => r.surveyId !== p.id);
      return true;
    },
    submitResponses(p, token) {
      const u = auth(token);
      const ids = [];
      for (const r of p.responses) {
        if (!ID_RE.test(r.id || '') || !ID_RE.test(r.surveyId || '')) err('VALIDATION');
        if (!db.responses.some(x => x.id === r.id)) {
          db.responses.push({ ...r, staff: u.username, staffName: u.name });
          addClanIfNew(r.clan);
        }
        ids.push(r.id);
      }
      return { ids };
    },
    listResponses(p, token) {
      const u = auth(token);
      let list = db.responses;
      if (p.surveyId) list = list.filter(r => r.surveyId === p.surveyId);
      if (p.mine) list = list.filter(r => r.staff === u.username);
      return list;
    },
    deleteResponse(p, token) { auth(token, true); db.responses = db.responses.filter(r => r.id !== p.id); return true; },
    saveMaster(p, token) {
      auth(token, true);
      const list = db[p.kind];
      const names = (p.items || []).map(x => ({ ...x, name: (x.name || '').trim() })).filter(x => x.name);
      for (const it of names) {
        const i = it.id ? list.findIndex(x => x.id === it.id) : -1;
        const same = list.find(x => x.name === it.name);
        if (i >= 0) {
          const old = list[i].name;
          list[i] = { ...list[i], ...it };
          if (old !== it.name) { // renamed: move existing responses (and survey village lists) to the new name
            const field = p.kind === 'villages' ? 'village' : 'clan';
            db.responses.forEach(r => { if (r[field] === old) r[field] = it.name; });
            if (p.kind === 'villages') db.surveys.forEach(s => { s.villages = (s.villages || []).map(v => v === old ? it.name : v); });
          }
        }
        else if (same) { if (it.name_en) same.name_en = it.name_en; }
        else list.push({ ...it, id: uid(p.kind === 'villages' ? 'V' : 'C') });
      }
      return list;
    },
    deleteMaster(p, token) { auth(token, true); db[p.kind] = db[p.kind].filter(x => x.id !== p.id); return true; },
    listStaff(p, token) { auth(token, true); return db.staff.map(pub); },
    async saveStaff(p, token) {
      auth(token, true);
      const s = p.staff;
      const username = (s.username || '').trim().toLowerCase();
      if (!username || !s.name) err('VALIDATION');
      let u = db.staff.find(x => x.username === username);
      if (p.isNew && u) err('EXISTS');
      if (!u) {
        if (!p.password) err('VALIDATION');
        u = { username, createdAt: new Date().toISOString(), salt: uid('') };
        db.staff.push(u);
      }
      Object.assign(u, { name: s.name, name_en: s.name_en || '', role: s.role === 'admin' ? 'admin' : 'staff', mobile: s.mobile || '', active: s.active !== false });
      if (p.password) u.hash = await sha256(u.salt + p.password);
      u.updatedAt = new Date().toISOString();
      return pub(u);
    },
    deleteStaff(p, token) {
      const me = auth(token, true);
      if (p.username === me.username) err('FORBIDDEN');
      db.staff = db.staff.filter(x => x.username !== p.username);
      return true;
    },
    /* ---- data files: move / merge data between phones ---- */
    exportAll(p, token) {
      const u = auth(token);
      return {
        app: 'sarthi-survey', version: 1, exportedAt: new Date().toISOString(), exportedBy: u.username,
        surveys: db.surveys, villages: db.villages, clans: db.clans,
        staff: db.staff, // passwords are only stored as salted hashes
        responses: p.responses === false ? [] : db.responses
      };
    },
    importAll(p) { // allowed before login, so a new phone can be set up from the admin's file
      const d = p.data;
      if (!d || d.app !== 'sarthi-survey' || !Array.isArray(d.surveys)) err('VALIDATION');
      const out = { responses: 0, surveys: 0, staff: 0, places: 0 };
      // a data file comes from outside this device: accept only well-formed records
      const okSurvey = s => s && ID_RE.test(s.id || '') && typeof s.title === 'string' && Array.isArray(s.questions) &&
        s.questions.every(q => q && ID_RE.test(q.id || '') && QUESTION_TYPES.includes(q.type));
      const okResp = r => r && ID_RE.test(r.id || '') && ID_RE.test(r.surveyId || '') && typeof r.createdAt === 'string' && r.answers && typeof r.answers === 'object';
      d.surveys = (d.surveys || []).filter(okSurvey);
      d.responses = (d.responses || []).filter(okResp);
      d.staff = (d.staff || []).filter(x => x && USER_RE.test(x.username || '') && typeof x.hash === 'string');
      for (const s of d.surveys) {
        const i = db.surveys.findIndex(x => x.id === s.id);
        if (i < 0) { db.surveys.push(s); out.surveys++; }
        else if ((s.updatedAt || '') > (db.surveys[i].updatedAt || '')) { db.surveys[i] = s; out.surveys++; }
      }
      for (const kind of ['villages', 'clans']) for (const it of d[kind] || []) {
        if (!it || typeof it.name !== 'string' || !it.name.trim()) continue;
        const same = db[kind].find(x => x.name.toLowerCase() === it.name.trim().toLowerCase());
        if (!same) { db[kind].push({ id: uid(kind === 'villages' ? 'V' : 'C'), name: it.name.trim(), name_en: String(it.name_en || ''), taluka: String(it.taluka || '') }); out.places++; }
        else if (it.name_en && !same.name_en) same.name_en = it.name_en;
      }
      for (const s of d.staff) {
        const i = db.staff.findIndex(x => x.username === s.username);
        if (i < 0) { db.staff.push(s); out.staff++; }
        else if ((s.updatedAt || '') > (db.staff[i].updatedAt || '')) { db.staff[i] = s; out.staff++; }
      }
      const have = new Set(db.responses.map(r => r.id));
      for (const r of d.responses) if (r.id && !have.has(r.id)) { db.responses.push(r); have.add(r.id); out.responses++; }
      return out;
    },
    async changePassword(p, token) {
      const u = auth(token);
      if (u.hash !== await sha256(u.salt + p.oldPassword)) err('BAD_OLD_PASSWORD');
      if (!p.newPassword || String(p.newPassword).length < 6) err('VALIDATION');
      u.hash = await sha256(u.salt + p.newPassword);
      u.updatedAt = new Date().toISOString();
      return true;
    }
  };

  return {
    async call(action, payload) {
      await ensureSeed();
      const h = handlers[action];
      if (!h) throw new ApiError('SERVER', 'Unknown action ' + action);
      await new Promise(r => setTimeout(r, 120)); // feel like a network call
      const out = await h(JSON.parse(JSON.stringify(payload || {})), Session.token());
      await persist();
      return JSON.parse(JSON.stringify(out));
    }
  };
})();

/* ------------------------------------------------------------------ */
/* Public API used by the app                                          */
/* ------------------------------------------------------------------ */
const API = {
  isDemo() { return !(APP_CONFIG.API_URL || '').trim(); },
  backend() { return this.isDemo() ? LocalBackend : RemoteBackend; },
  call(action, payload) { return this.backend().call(action, payload); },

  // ---- offline queue ----
  queue() { try { return JSON.parse(localStorage.getItem('svp_queue')) || []; } catch { return []; } },
  setQueue(q) { localStorage.setItem('svp_queue', JSON.stringify(q)); },

  /** Submit one response. Returns {queued:true} if saved offline. */
  async submit(response) {
    try {
      await this.call('submitResponses', { responses: [response] });
      return { queued: false };
    } catch (e) {
      if (e.code === 'NETWORK') {
        this.setQueue([...this.queue(), response]);
        return { queued: true };
      }
      throw e;
    }
  },

  /** Try to send everything waiting in the offline queue. Returns number sent. */
  async flushQueue() {
    const q = this.queue();
    if (!q.length || !Session.token()) return 0;
    const res = await this.call('submitResponses', { responses: q });
    const sent = new Set(res.ids);
    this.setQueue(this.queue().filter(r => !sent.has(r.id)));
    return sent.size;
  }
};
