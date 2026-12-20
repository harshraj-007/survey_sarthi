/**
 * Survey Portal – Google Sheets backend (Google Apps Script)
 * -----------------------------------------------------------
 * HOW TO INSTALL (full steps in README.md):
 *  1. Create a new Google Sheet  →  Extensions  →  Apps Script.
 *  2. Delete everything in Code.gs, paste this whole file, Save.
 *  3. Select the function "setup" in the toolbar and click Run (allow permissions).
 *     This creates the tabs and a first admin login:  admin / admin123  (change it after first login!)
 *  4. Deploy → New deployment → type "Web app"
 *       Execute as: Me      Who has access: Anyone
 *     Copy the Web app URL and paste it into js/config.js → API_URL.
 *  After any change to this file: Deploy → Manage deployments → Edit → Version: New version → Deploy.
 *
 * TABS CREATED
 *  Staff      – logins (passwords are stored only as salted SHA-256 hashes)
 *  Surveys    – survey definitions (questions as JSON)
 *  Responses  – every response (master data used by the app & analytics)
 *  Villages, Clans – master lists
 *  📋 <survey name> – one easy-to-read tab per survey, one column per question (for people / Excel / pivot tables)
 */

const SESSION_DAYS = 30;
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/; // ids end up inside HTML attributes, so only plain ids are accepted
const TABS = {
  Staff: ['username', 'name', 'role', 'mobile', 'active', 'salt', 'hash', 'createdAt', 'name_en'],
  Surveys: ['id', 'title', 'description', 'status', 'villages', 'questions', 'sheetName', 'createdBy', 'createdAt', 'updatedAt', 'title_en', 'description_en', 'scope'],
  Responses: ['id', 'surveyId', 'createdAt', 'staff', 'staffName', 'village', 'clan', 'familyHead', 'answers'],
  Villages: ['id', 'name', 'taluka', 'name_en'],
  Clans: ['id', 'name', 'name_en']
};
const BASE_COLS = ['તારીખ / Date', 'Response ID', 'ગામ / Village', 'કુટુંબ / Clan', 'વડાનું નામ / Head of family', 'સ્ટાફ / Staff'];

/* ======================= Setup ======================= */
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold').setBackground('#e3f0ea');
    sh.setFrozenRows(1);
    sh.getRange('A:Z').setNumberFormat('@'); // keep everything as plain text (no auto date/number conversion)
  });
  const def = ss.getSheetByName('Sheet1') || ss.getSheetByName('શીટ1');
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
  if (!table_('Staff').length) {
    const salt = Utilities.getUuid();
    append_('Staff', { username: 'admin', name: 'Admin', role: 'admin', mobile: '', active: 'TRUE', salt: salt, hash: hash_(salt + 'admin123'), createdAt: new Date().toISOString() });
  }
  Logger.log('Setup done. Login: admin / admin123  – change this password after first login.');
}

/* ======================= HTTP ======================= */
function doGet() {
  return json_({ ok: true, data: 'Survey Portal API is running.' });
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const fn = ACTIONS[req.action];
    if (!fn) throw err_('SERVER', 'Unknown action');
    return json_({ ok: true, data: fn(req.payload || {}, req.token) });
  } catch (ex) {
    return json_({ ok: false, code: ex.code || 'SERVER', error: String(ex.message || ex) });
  }
}

/* ======================= Actions ======================= */
const ACTIONS = {
  login(p) {
    const u = table_('Staff').find(x => x.username === String(p.username || '').trim().toLowerCase());
    if (!u || !truthy_(u.active) || u.hash !== hash_(u.salt + p.password)) throw err_('BAD_LOGIN');
    const token = Utilities.getUuid() + Utilities.getUuid();
    const props = PropertiesService.getScriptProperties();
    cleanSessions_(props);
    props.setProperty('sess_' + token, JSON.stringify({ u: u.username, exp: Date.now() + SESSION_DAYS * 864e5 }));
    return { token: token, user: pub_(u) };
  },

  logout(p, token) {
    PropertiesService.getScriptProperties().deleteProperty('sess_' + token);
    return true;
  },

  bootstrap(p, token) {
    const u = auth_(token);
    const counts = {};
    const sh = sheet_('Responses');
    if (sh.getLastRow() > 1) sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues().forEach(r => { counts[r[0]] = (counts[r[0]] || 0) + 1; });
    const people = table_('Staff').map(x => ({ username: x.username, name: x.name, name_en: x.name_en || '' }));
    return { user: pub_(u), surveys: surveys_(), villages: table_('Villages'), clans: table_('Clans'), counts: counts, people: people };
  },

  saveSurvey(p, token) {
    const u = auth_(token);
    const s = p.survey || {};
    if (!s.title || !s.questions || !s.questions.length) throw err_('VALIDATION');
    if (s.questions.some(q => !ID_RE.test(String(q.id || '')))) throw err_('VALIDATION');
    return withLock_(() => {
      const now = new Date().toISOString();
      const existing = s.id ? table_('Surveys').find(x => x.id === s.id) : null;
      const row = {
        id: existing ? existing.id : uid_('S'),
        title: s.title, description: s.description || '', status: s.status || 'active',
        title_en: s.title_en || '', description_en: s.description_en || '',
        scope: s.scope === 'village' ? 'village' : 'family',
        villages: JSON.stringify(s.villages || []), questions: JSON.stringify(s.questions),
        sheetName: existing ? existing.sheetName : '',
        createdBy: existing ? existing.createdBy : u.username,
        createdAt: existing ? existing.createdAt : now, updatedAt: now
      };
      if (!row.sheetName) row.sheetName = surveySheetName_(row.title, row.id);
      if (existing) update_('Surveys', 'id', row.id, row); else append_('Surveys', row);
      ensureSurveySheet_(parseSurvey_(row));
      return parseSurvey_(row);
    });
  },

  deleteSurvey(p, token) {
    auth_(token, true);
    return withLock_(() => {
      const s = table_('Surveys').find(x => x.id === p.id);
      if (!s) throw err_('NOT_FOUND');
      remove_('Surveys', 'id', p.id);
      removeWhere_('Responses', 'surveyId', p.id);
      const tab = SpreadsheetApp.getActive().getSheetByName(s.sheetName);
      if (tab) tab.setName(('🗑 ' + s.sheetName).slice(0, 99)); // keep the readable tab as a backup, just renamed
      return true;
    });
  },

  submitResponses(p, token) {
    const u = auth_(token);
    return withLock_(() => {
      const sh = sheet_('Responses');
      const existing = new Set(sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : []);
      const surveys = {}; surveys_().forEach(s => surveys[s.id] = s);
      const clans = new Set(table_('Clans').map(c => String(c.name).toLowerCase()));
      const ids = [];
      (p.responses || []).forEach(r => {
        if (!ID_RE.test(String(r.id || '')) || !ID_RE.test(String(r.surveyId || ''))) return; // malformed: ignore
        ids.push(r.id);
        if (existing.has(r.id)) return; // already saved (safe to retry)
        const s = surveys[r.surveyId];
        if (!s) return;
        const row = {
          id: r.id, surveyId: r.surveyId, createdAt: r.createdAt || new Date().toISOString(), staff: u.username, staffName: u.name,
          village: String(r.village || '').trim(), clan: String(r.clan || '').trim(), familyHead: String(r.familyHead || '').trim(),
          answers: JSON.stringify(r.answers || {})
        };
        append_('Responses', row);
        appendToSurveySheet_(s, row, r.answers || {});
        existing.add(r.id);
        if (row.clan && !clans.has(row.clan.toLowerCase())) { append_('Clans', { id: uid_('C'), name: row.clan }); clans.add(row.clan.toLowerCase()); }
      });
      return { ids: ids };
    });
  },

  listResponses(p, token) {
    const u = auth_(token);
    let list = table_('Responses');
    if (p.surveyId) list = list.filter(r => r.surveyId === p.surveyId);
    if (p.mine) list = list.filter(r => r.staff === u.username);
    return list.map(r => Object.assign(r, { answers: safeJson_(r.answers, {}) }));
  },

  deleteResponse(p, token) {
    auth_(token, true);
    return withLock_(() => {
      const r = table_('Responses').find(x => x.id === p.id);
      if (!r) throw err_('NOT_FOUND');
      remove_('Responses', 'id', p.id);
      const s = surveys_().find(x => x.id === r.surveyId);
      const tab = s && SpreadsheetApp.getActive().getSheetByName(s.sheetName);
      if (tab) {
        const f = tab.getRange('B:B').createTextFinder(p.id).matchEntireCell(true).findNext();
        if (f) tab.deleteRow(f.getRow());
      }
      return true;
    });
  },

  saveMaster(p, token) {
    auth_(token, true);
    if (['villages', 'clans'].indexOf(p.kind) < 0) throw err_('VALIDATION');
    const tab = p.kind === 'villages' ? 'Villages' : 'Clans';
    return withLock_(() => {
      const list = table_(tab);
      (p.items || []).forEach(it => {
        const name = String(it.name || '').trim();
        if (!name) return;
        const same = list.find(x => x.name === name);
        const cur = it.id ? list.find(x => x.id === it.id) : null;
        if (cur) {
          update_(tab, 'id', it.id, { name: name, name_en: it.name_en || '' });
          if (cur.name !== name) renameInResponses_(p.kind, cur.name, name);
        }
        else if (same) { if (it.name_en) update_(tab, 'id', same.id, { name_en: it.name_en }); }
        else { const row = { id: uid_(tab[0]), name: name, name_en: it.name_en || '', taluka: it.taluka || '' }; append_(tab, row); list.push(row); }
      });
      return table_(tab);
    });
  },

  deleteMaster(p, token) {
    auth_(token, true);
    const tab = p.kind === 'villages' ? 'Villages' : 'Clans';
    return withLock_(() => { remove_(tab, 'id', p.id); return true; });
  },

  listStaff(p, token) {
    auth_(token, true);
    return table_('Staff').map(pub_);
  },

  saveStaff(p, token) {
    auth_(token, true);
    const s = p.staff || {};
    const username = String(s.username || '').trim().toLowerCase();
    if (!username || !s.name || !/^[a-z0-9._\-]+$/.test(username)) throw err_('VALIDATION');
    return withLock_(() => {
      const u = table_('Staff').find(x => x.username === username);
      if (p.isNew && u) throw err_('EXISTS');
      if (!u && !p.password) throw err_('VALIDATION');
      const row = u || { username: username, salt: Utilities.getUuid(), createdAt: new Date().toISOString() };
      row.name = s.name; row.name_en = s.name_en || ''; row.role = s.role === 'admin' ? 'admin' : 'staff'; row.mobile = s.mobile || ''; row.active = s.active === false ? 'FALSE' : 'TRUE';
      if (p.password) row.hash = hash_(row.salt + p.password);
      if (u) update_('Staff', 'username', username, row); else append_('Staff', row);
      return pub_(row);
    });
  },

  deleteStaff(p, token) {
    const me = auth_(token, true);
    if (p.username === me.username) throw err_('FORBIDDEN');
    return withLock_(() => { remove_('Staff', 'username', p.username); return true; });
  },

  changePassword(p, token) {
    const u = auth_(token);
    if (u.hash !== hash_(u.salt + p.oldPassword)) throw err_('BAD_OLD_PASSWORD');
    if (!p.newPassword || String(p.newPassword).length < 6) throw err_('VALIDATION');
    return withLock_(() => { update_('Staff', 'username', u.username, { hash: hash_(u.salt + p.newPassword) }); return true; });
  }
};

/** A village / clan was renamed: move its existing responses (and survey village lists) to the new name. */
function renameInResponses_(kind, oldName, newName) {
  const col = TABS.Responses.indexOf(kind === 'villages' ? 'village' : 'clan') + 1;
  const sh = sheet_('Responses');
  if (sh.getLastRow() > 1) sh.getRange(2, col, sh.getLastRow() - 1, 1).createTextFinder(oldName).matchEntireCell(true).replaceAllWith(newName);
  if (kind === 'villages') {
    table_('Surveys').forEach(s => {
      const v = safeJson_(s.villages, []);
      if (v.indexOf(oldName) >= 0) update_('Surveys', 'id', s.id, { villages: JSON.stringify(v.map(x => x === oldName ? newName : x)) });
    });
  }
}

/* ======================= Auth helpers ======================= */
function auth_(token, adminOnly) {
  if (!token) throw err_('AUTH');
  const raw = PropertiesService.getScriptProperties().getProperty('sess_' + token);
  if (!raw) throw err_('AUTH');
  const sess = JSON.parse(raw);
  if (sess.exp < Date.now()) throw err_('AUTH');
  const u = table_('Staff').find(x => x.username === sess.u);
  if (!u || !truthy_(u.active)) throw err_('AUTH');
  if (adminOnly && u.role !== 'admin') throw err_('FORBIDDEN');
  return u;
}
function cleanSessions_(props) {
  const all = props.getProperties(), now = Date.now();
  Object.keys(all).forEach(k => { if (k.indexOf('sess_') === 0) { try { if (JSON.parse(all[k]).exp < now) props.deleteProperty(k); } catch (e) { props.deleteProperty(k); } } });
}
function pub_(u) { return { username: u.username, name: u.name, name_en: u.name_en || '', role: u.role, mobile: u.mobile || '', active: truthy_(u.active) }; }
function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)
    .map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}
function truthy_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }

/* ======================= Survey tab helpers ======================= */
function surveys_() { return table_('Surveys').map(parseSurvey_); }
function parseSurvey_(r) {
  return Object.assign({}, r, { villages: safeJson_(r.villages, []), questions: safeJson_(r.questions, []) });
}
function surveySheetName_(title, id) {
  const clean = String(title).replace(/[\[\]\*\?\/\\:']/g, ' ').trim().slice(0, 60);
  return '📋 ' + clean + ' (' + id.slice(-4) + ')';
}
function ensureSurveySheet_(s) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(s.sheetName);
  if (!sh) {
    sh = ss.insertSheet(s.sheetName);
    sh.setFrozenRows(1);
    sh.getRange('B:B').setNumberFormat('@');
  }
  const lastCol = Math.max(sh.getLastColumn(), 1);
  const current = sh.getRange(1, 1, 1, lastCol).getValues()[0].filter(String);
  const wanted = BASE_COLS.concat(s.questions.map(q => q.label));
  const header = current.length ? current.slice() : [];
  wanted.forEach(h => { if (header.indexOf(h) < 0) header.push(h); }); // new questions → new columns (old ones are kept)
  sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold').setBackground('#e3f0ea').setWrap(true);
  return { sheet: sh, header: header };
}
function appendToSurveySheet_(s, row, answers) {
  const t = ensureSurveySheet_(s);
  const byLabel = {};
  s.questions.forEach(q => {
    let v = answers[q.id];
    if (Array.isArray(v)) v = v.join(', ');
    byLabel[q.label] = v === undefined || v === null ? '' : v;
  });
  const base = {};
  base[BASE_COLS[0]] = new Date(row.createdAt); base[BASE_COLS[1]] = row.id; base[BASE_COLS[2]] = row.village;
  base[BASE_COLS[3]] = row.clan; base[BASE_COLS[4]] = row.familyHead; base[BASE_COLS[5]] = row.staffName;
  const values = t.header.map(h => cell_((h in base) ? base[h] : (h in byLabel ? byLabel[h] : '')));
  t.sheet.appendRow(values);
  t.sheet.getRange(t.sheet.getLastRow(), 1).setNumberFormat('dd-mm-yyyy hh:mm');
}

/* ======================= Generic sheet helpers ======================= */
function sheet_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw err_('SERVER', 'Missing tab "' + name + '". Run setup() in Apps Script.');
  return sh;
}
function table_(name) {
  const sh = sheet_(name);
  if (sh.getLastRow() < 2) return [];
  const vals = sh.getRange(1, 1, sh.getLastRow(), TABS[name].length).getValues();
  vals.shift();
  const head = TABS[name];
  return vals.filter(r => r[0] !== '').map(r => {
    const o = {};
    head.forEach((h, i) => { o[h] = r[i] instanceof Date ? r[i].toISOString() : r[i]; });
    return o;
  });
}
function rowArray_(name, obj) { return TABS[name].map(h => cell_(obj[h] === undefined ? '' : obj[h])); }
// stop typed text like "=..." being treated as a spreadsheet formula
function cell_(v) { return typeof v === 'string' && /^[=+@]/.test(v) ? "'" + v : v; }
function append_(name, obj) { sheet_(name).appendRow(rowArray_(name, obj)); }
function findRow_(name, key, value) {
  const sh = sheet_(name), col = TABS[name].indexOf(key) + 1;
  if (sh.getLastRow() < 2) return -1;
  const f = sh.getRange(2, col, sh.getLastRow() - 1, 1).createTextFinder(String(value)).matchEntireCell(true).findNext();
  return f ? f.getRow() : -1;
}
function update_(name, key, value, patch) {
  const r = findRow_(name, key, value);
  if (r < 0) throw err_('NOT_FOUND');
  const sh = sheet_(name), cols = TABS[name].length;
  const cur = sh.getRange(r, 1, 1, cols).getValues()[0];
  const next = TABS[name].map((h, i) => patch[h] === undefined ? cur[i] : patch[h]);
  sh.getRange(r, 1, 1, cols).setValues([next]);
}
function remove_(name, key, value) { const r = findRow_(name, key, value); if (r > 0) sheet_(name).deleteRow(r); }
function removeWhere_(name, key, value) {
  const sh = sheet_(name), col = TABS[name].indexOf(key), cols = TABS[name].length;
  if (sh.getLastRow() < 2) return;
  const range = sh.getRange(2, 1, sh.getLastRow() - 1, cols);
  const keep = range.getValues().filter(r => r[col] !== value);
  range.clearContent();
  if (keep.length) sh.getRange(2, 1, keep.length, cols).setValues(keep.map(r => r.map(cell_)));
  if (sh.getLastRow() > keep.length + 1) sh.deleteRows(keep.length + 2, sh.getLastRow() - keep.length - 1);
}
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function uid_(p) { return p + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(); }
function safeJson_(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }
function err_(code, msg) { const e = new Error(msg || code); e.code = code; return e; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
