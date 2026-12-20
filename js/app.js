/* ================= Utilities ================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function fmtDate(d) { d = new Date(d); return d.toLocaleDateString(Lang.current === 'gu' ? 'gu-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
function fmtDateTime(d) { d = new Date(d); return fmtDate(d) + ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); }

function toast(msg, kind = '') {
  const el = $('#toast');
  el.textContent = msg; el.className = 'toast show ' + kind;
  clearTimeout(toast._t); toast._t = setTimeout(() => el.className = 'toast', 3200);
}
function openModal(title, html) {
  $('#modalTitle').textContent = title; $('#modalBody').innerHTML = html; $('#modal').hidden = false;
  return $('#modalBody');
}
function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; }

function handleError(e) {
  console.error(e);
  if (e && e.code === 'AUTH') { Session.clear(); toast(t('e_AUTH'), 'error'); location.hash = '#/login'; return; }
  const key = 'e_' + (e && e.code);
  toast(I18N.en[key] ? t(key) : (e && e.message) || t('error'), 'error');
}

function downloadCSV(rows, filename) {
  const csv = rows.map(r => r.map(v => {
    v = Array.isArray(v) ? v.join(', ') : String(v ?? '');
    if (/^[=+\-@]/.test(v) && isNaN(Number(v))) v = "'" + v; // never let typed text become a spreadsheet formula
    return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }); // BOM so Excel shows Gujarati
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function snapshotForm(root) {
  return $$('input, select, textarea', root).filter(el => el.name || el.id).map(el => ({
    key: el.name || el.id, type: el.type, value: el.value, checked: el.checked
  }));
}
function restoreForm(root, snap) {
  snap.forEach(sv => {
    const els = $$(`[name="${CSS.escape(sv.key)}"], #${CSS.escape(sv.key)}`, root);
    els.forEach(el => {
      if (el.type === 'radio' || el.type === 'checkbox') { if (el.value === sv.value) el.checked = sv.checked; }
      else if (el.type === sv.type || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') el.value = sv.value;
    });
  });
}

/* ================= App state ================= */
const State = {
  user: null, surveys: [], villages: [], clans: [], counts: {}, people: [],
  rerender: null, // set by screens that hold unsaved input (builder, fill form)
  apply(d) {
    Object.assign(this, { user: d.user, surveys: d.surveys || [], villages: d.villages || [], clans: d.clans || [], counts: d.counts || {}, people: d.people || [] });
    Cache.set('boot', d);
  },
  isAdmin() { return this.user && this.user.role === 'admin'; }
};

async function bootstrap() {
  try {
    State.apply(await API.call('bootstrap'));
  } catch (e) {
    if (e.code === 'NETWORK' && Cache.get('boot')) { State.apply(Cache.get('boot')); return; } // offline: use last known data
    throw e;
  }
}

/* ================= Shell ================= */
function renderShell() {
  const logged = !!State.user;
  $('#topbar').hidden = !logged;
  const pwWarn = logged && State.user.defaultPassword;
  const banner = $('#demoBanner');
  banner.hidden = !(API.isDemo() || pwWarn);
  banner.classList.toggle('warn', !!pwWarn);
  banner.textContent = pwWarn ? t('defaultPwWarn') : (APP_CONFIG.SAMPLE_DATA ? t('demoMode') : '💾 ' + t('localMode'));
  banner.onclick = pwWarn ? openUserMenu : null;
  $('#orgName').textContent = APP_CONFIG.ORG_NAME[Lang.current] || APP_CONFIG.ORG_NAME.en;
  $('#appName').textContent = t('appName');
  document.title = t('appName') + ' · ' + (APP_CONFIG.ORG_NAME[Lang.current] || '');
  $('#langToggle').textContent = '🌐 ' + t('langSwitch');
  if (!logged) return;
  $('#userChip').textContent = '👤 ' + L(State.user.name, State.user.name_en);
  const route = location.hash.split('/')[1] || 'home';
  const links = [['home', t('home')], ['fill', t('fillSurvey')], ['surveys', t('surveys')], ['responses', t('responses')], ['analytics', t('analytics')], ['export', t('exportNav')]];
  if (State.isAdmin()) links.push(['masters', t('masters')], ['staff', t('staff')]);
  $('#mainnav').innerHTML = links.map(([r, l]) => `<a href="#/${r}" class="${route === r || (route === 'survey' && r === 'surveys') ? 'active' : ''}">${l}</a>`).join('');
  updateSyncPill();
}

function updateSyncPill() {
  const n = API.queue().length;
  const pill = $('#syncPill');
  pill.hidden = !n;
  pill.textContent = '⟳ ' + t('pendingSync', { n });
}

async function trySync(silent) {
  if (!API.queue().length) return;
  try {
    const n = await API.flushQueue();
    if (n) toast(t('synced', { n }), 'success');
    AnalyticsView.stale = true;
  } catch (e) { if (!silent) handleError(e); }
  updateSyncPill();
}

/* ================= Router ================= */
const routes = {
  login: renderLogin,
  home: renderHome,
  surveys: renderSurveys,
  survey: renderBuilder,       // #/survey/new  |  #/survey/<id>
  fill: renderFill,            // #/fill  |  #/fill/<id>
  responses: renderResponses,
  analytics: app => AnalyticsView.render(app),
  export: app => ExportView.render(app),
  masters: renderMasters,
  staff: renderStaff
};

async function router() {
  const [, name = 'home', arg] = location.hash.split('/');
  const app = $('#app');
  if (!Session.token()) {
    State.user = null; renderShell();
    if (name !== 'login') { location.hash = '#/login'; return; }
    return renderLogin(app);
  }
  if (!State.user) {
    app.innerHTML = '<div class="spinner"></div>';
    try { await bootstrap(); } catch (e) { handleError(e); return; }
  }
  if (name === 'login') { location.hash = '#/home'; return; }
  if (['masters', 'staff'].includes(name) && !State.isAdmin()) { location.hash = '#/home'; return; }
  State.rerender = null;
  renderShell();
  closeModal();
  window.scrollTo(0, 0);
  try { await (routes[name] || renderHome)(app, arg); } catch (e) { handleError(e); }
}

/* ================= Login ================= */
function renderLogin(app) {
  app.innerHTML = `<div class="login-wrap"><div class="login-card">
    <div class="login-lang"><button id="lgLang">🌐 ${t('langSwitch')}</button></div>
    <form class="card" id="loginForm">
      <div class="brand-mark">✦</div>
      <h1>${t('login')}</h1>
      <p class="muted">${esc(APP_CONFIG.ORG_NAME[Lang.current] || '')} · ${t('appName')}</p>
      <div class="stack" style="margin-top:1rem">
        <label class="field"><span class="lbl">${t('username')}</span><input type="text" name="username" autocomplete="username" autocapitalize="none" required></label>
        <label class="field"><span class="lbl">${t('password')}</span><input type="password" name="password" autocomplete="current-password" required></label>
        <button class="btn primary block" type="submit">${t('signIn')}</button>
      </div>
      ${API.isDemo() ? `<p class="hint" style="margin-top:1rem">${APP_CONFIG.SAMPLE_DATA ? t('demoLogin') : t('firstLogin')}</p>` : ''}
    </form>
    ${API.isDemo() ? `<div class="card" style="margin-top:1rem;text-align:center">
      <label class="btn block">${t('setupFromFile')}<input type="file" id="lgFile" accept=".json,application/json" hidden></label>
      <div class="hint">${t('setupFromFileHint')}</div></div>` : ''}
  </div></div>`;
  $('#lgLang').onclick = () => { Lang.toggle(); renderShell(); renderLogin(app); };
  const lgFile = $('#lgFile');
  if (lgFile) lgFile.onchange = () => importDataFile(lgFile.files[0]);
  $('#loginForm').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = t('signingIn');
    try {
      const res = await API.call('login', { username: f.username.value.trim().toLowerCase(), password: f.password.value });
      Session.set(res);
      State.user = null;
      location.hash = '#/home';
      trySync(true);
    } catch (err) { handleError(err); btn.disabled = false; btn.textContent = t('signIn'); }
  };
}

/* ================= Home ================= */
async function renderHome(app) {
  const active = State.surveys.filter(s => s.status !== 'closed');
  const total = Object.values(State.counts).reduce((a, b) => a + b, 0);
  app.innerHTML = `
    <div class="page-head"><div><h1>${t('welcome', { name: esc(L(State.user.name, State.user.name_en)) })}</h1><p>${t('homeSub')}</p></div></div>
    <div class="kpis">
      ${kpi(active.length, t('kpiSurveys'))}
      ${kpi(total, t('kpiResponses'))}
      ${kpi(State.villages.length, t('villages'))}
      ${kpi(State.clans.length, t('kpiClans'))}
    </div>
    <div class="quick">
      <a href="#/fill"><div class="ic">📝</div><strong>${t('qFill')}</strong><span class="muted small">${t('qFillSub')}</span></a>
      <a href="#/survey/new"><div class="ic">➕</div><strong>${t('qCreate')}</strong><span class="muted small">${t('qCreateSub')}</span></a>
      <a href="#/analytics"><div class="ic">📊</div><strong>${t('qAnalytics')}</strong><span class="muted small">${t('qAnalyticsSub')}</span></a>
    </div>
    <h2 style="margin-top:1.5rem">${t('chooseSurvey')}</h2>
    ${surveyCards(active, true)}`;
}

/* ================= Surveys list ================= */
function surveyCards(list, fillOnly) {
  if (!list.length) return `<div class="card empty"><div class="big">📋</div>${t('noActiveSurveys')}</div>`;
  return `<div class="grid grid-3">${list.map(s => `
    <div class="card survey-card">
      <div class="row"><span class="badge ${s.status === 'closed' ? 'red' : 'green'}">${s.status === 'closed' ? t('closed') : t('active')}</span>
        <span class="badge">${isVillageSurvey(s) ? '🏘️ ' + t('badgeVillage') : '👨‍👩‍👧 ' + t('badgeFamily')}</span>
        <span class="spacer"></span><span class="muted small">${fmtDate(s.updatedAt || s.createdAt)}</span></div>
      <h3>${esc(sTitle(s))}</h3>
      ${s.description ? `<p class="muted small" style="margin:0">${esc(sDesc(s)).slice(0, 140)}</p>` : ''}
      <div class="meta"><span>❓ ${t('questionsCount', { n: s.questions.length })}</span><span>✅ ${t('responsesCount', { n: State.counts[s.id] || 0 })}</span>
        <span>📍 ${s.villages && s.villages.length ? esc(s.villages.map(v => placeName('villages', v)).join(', ')) : t('allVillages')}</span></div>
      <div class="actions">
        ${s.status !== 'closed' ? `<a class="btn primary sm" href="#/fill/${s.id}">📝 ${t('fillNow')}</a>` : ''}
        ${fillOnly ? '' : `
          <a class="btn sm" href="#/survey/${s.id}">✏️ ${t('edit')}</a>
          <button class="btn sm" data-dup="${s.id}">⧉ ${t('duplicate')}</button>
          <button class="btn sm" data-toggle="${s.id}">${s.status === 'closed' ? t('reopen') : t('closeSurvey')}</button>
          ${State.isAdmin() ? `<button class="btn sm danger" data-del="${s.id}">🗑</button>` : ''}`}
      </div>
    </div>`).join('')}</div>`;
}

async function renderSurveys(app) {
  app.innerHTML = `<div class="page-head"><div><h1>${t('surveys')}</h1><p>${t('surveysSub')}</p></div>
    <a class="btn primary" href="#/survey/new">${t('newSurvey')}</a></div>${surveyCards(State.surveys, false)}`;
  $$('[data-dup]', app).forEach(b => b.onclick = () => {
    const s = State.surveys.find(x => x.id === b.dataset.dup);
    sessionStorage.setItem('svp_dup', JSON.stringify({ ...s, id: '', title: s.title + I18N.gu.copySuffix, title_en: s.title_en ? s.title_en + I18N.en.copySuffix : '', status: 'active' }));
    location.hash = '#/survey/new';
  });
  $$('[data-toggle]', app).forEach(b => b.onclick = async () => {
    const s = State.surveys.find(x => x.id === b.dataset.toggle);
    try { await API.call('saveSurvey', { survey: { ...s, status: s.status === 'closed' ? 'active' : 'closed' } }); await bootstrap(); renderSurveys(app); toast(t('saved'), 'success'); }
    catch (e) { handleError(e); }
  });
  $$('[data-del]', app).forEach(b => b.onclick = async () => {
    // Deleting a survey also deletes all its responses for good, so the admin must first check
    // that the Google Sheet holds the same number of responses, and type that number to confirm.
    try { await bootstrap(); } catch (e) { return handleError(e); }
    const s = State.surveys.find(x => x.id === b.dataset.del);
    if (!s) return;
    const n = State.counts[s.id] || 0;
    openModal(t('delSurveyTitle'), `<form id="delForm" class="stack">
      <div class="note"><b>${esc(sTitle(s))}</b><br>${t('delSurveyCount', { n })}</div>
      <p class="small" style="margin:0">${t('delSurveyWarn')}</p>
      <ol class="small" style="margin:0;padding-left:1.2rem;line-height:1.7">
        <li>${t('delSurveyStep1')}</li><li>${t('delSurveyStep2', { n })}</li><li>${t('delSurveyStep3')}</li></ol>
      <label class="field"><span class="lbl small">${t('delSurveyType', { n })}</span><input type="text" name="cnt" inputmode="numeric" autocomplete="off"></label>
      <div class="row"><span class="spacer"></span><button type="button" class="btn ghost" onclick="closeModal()">${t('cancel')}</button>
        <button class="btn danger" id="delGo" disabled>🗑 ${t('delSurveyBtn')}</button></div></form>`);
    const f = $('#delForm'), go = $('#delGo');
    f.cnt.oninput = () => { go.disabled = f.cnt.value.trim() !== String(n); };
    f.cnt.focus();
    f.onsubmit = async e => {
      e.preventDefault();
      if (f.cnt.value.trim() !== String(n)) return;
      go.disabled = true;
      try { await API.call('deleteSurvey', { id: s.id }); closeModal(); await bootstrap(); renderSurveys(app); toast(t('deleted')); AnalyticsView.stale = true; }
      catch (err) { go.disabled = false; handleError(err); }
    };
  });
}

/* ================= Survey builder ================= */
function newQ(partial = {}) { return { id: uid('q'), label: '', type: 'text', options: [], required: false, ...partial }; }

function renderBuilder(app, id) {
  let survey;
  if (id && id !== 'new') survey = JSON.parse(JSON.stringify(State.surveys.find(s => s.id === id) || null));
  else {
    const dup = sessionStorage.getItem('svp_dup'); sessionStorage.removeItem('svp_dup');
    survey = dup ? JSON.parse(dup) : { id: '', title: '', description: '', scope: 'family', villages: [], status: 'active', questions: [] };
    if (dup) survey.questions = survey.questions.map(q => ({ ...q, id: uid('q') }));
  }
  if (!survey) { app.innerHTML = `<div class="empty">${t('e_NOT_FOUND')}</div>`; return; }

  const draw = () => {
    app.innerHTML = `
      <div class="page-head"><div><a href="#/surveys" class="small">${t('back')}</a><h1>${survey.id ? t('editSurvey') : t('newSurvey').replace('+ ', '')}</h1></div></div>
      <div class="card stack">
        <div class="field"><span class="lbl">${t('surveyScope')} <span class="req">*</span></span>
          <div class="scope-opts">${['family', 'village'].map(sc => `<label class="scope-opt">
            <input type="radio" name="sScope" value="${sc}" ${(survey.scope || 'family') === sc ? 'checked' : ''}>
            <span><strong>${t(sc === 'family' ? 'scopeFamily' : 'scopeVillage')}</strong><small>${t(sc === 'family' ? 'scopeFamilyHint' : 'scopeVillageHint')}</small></span>
          </label>`).join('')}</div></div>
        <label class="field"><span class="lbl">${t('surveyTitle')} <span class="req">*</span></span><input type="text" id="sTitle" value="${esc(survey.title)}"></label>
        <label class="field"><span class="lbl">${t('titleEn')}</span><input type="text" id="sTitleEn" value="${esc(survey.title_en || '')}"></label>
        <label class="field"><span class="lbl">${t('surveyDesc')}</span><textarea id="sDesc" rows="2">${esc(survey.description)}</textarea></label>
        <label class="field"><span class="lbl">${t('descEn')}</span><textarea id="sDescEn" rows="2">${esc(survey.description_en || '')}</textarea></label>
        <div class="hint">🌐 ${t('enHint')}</div>
        <div class="field"><span class="lbl">${t('targetVillages')}</span>
          <div class="chips">${State.villages.map(v => `<label class="chip"><input type="checkbox" class="sVil" value="${esc(v.name)}" ${survey.villages.includes(v.name) ? 'checked' : ''}> ${esc(L(v.name, v.name_en))}</label>`).join('') || '<span class="muted small">—</span>'}</div>
          <div class="hint">${t('targetVillagesHint')}</div></div>
      </div>
      <div class="page-head" style="margin-top:1.4rem;margin-bottom:.6rem"><h2 style="margin:0">${t('questions')} (${survey.questions.length})</h2>
        <div class="row"><button class="btn accent" id="aiOpen">${t('aiBtn')}</button><button class="btn" id="qAddTop">${t('addQuestion')}</button></div></div>
      <div id="qList">${survey.questions.length ? survey.questions.map((q, i) => qEditor(q, i, survey.questions.length)).join('') : `<div class="card empty">${t('noQuestions')}</div>`}</div>
      <div class="builder-bar">
        <button class="btn" id="qAdd">${t('addQuestion')}</button><span class="spacer"></span>
        <a class="btn ghost" href="#/surveys">${t('cancel')}</a><button class="btn primary" id="sSave">💾 ${t('save')}</button>
      </div>`;
    bind();
  };

  const syncFromDom = () => {
    survey.title = $('#sTitle').value.trim();
    survey.description = $('#sDesc').value.trim();
    survey.title_en = $('#sTitleEn').value.trim();
    survey.scope = ($('input[name="sScope"]:checked') || {}).value || 'family';
    survey.description_en = $('#sDescEn').value.trim();
    survey.villages = $$('.sVil:checked').map(x => x.value);
    $$('.q-item').forEach(el => {
      const q = survey.questions.find(x => x.id === el.dataset.id);
      q.label = $('.qLabel', el).value.trim();
      q.label_en = $('.qLabelEn', el).value.trim();
      q.type = $('.qType', el).value;
      q.required = $('.qReq', el).checked;
      const opt = $('.qOpts', el);
      if (opt) q.options = opt.value.split('\n').map(s => s.trim()).filter(Boolean);
      const optEn = $('.qOptsEn', el);
      if (optEn) q.options_en = optEn.value.split('\n').map(s => s.trim()).slice(0, q.options.length);
    });
  };

  const bind = () => {
    const add = () => { syncFromDom(); survey.questions.push(newQ()); draw(); const items = $$('.q-item'); items[items.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' }); $('.qLabel', items[items.length - 1]).focus(); };
    $('#qAdd').onclick = add; $('#qAddTop').onclick = add;
    $('#aiOpen').onclick = () => { syncFromDom(); openAIModal(survey.title, qs => { survey.questions.push(...qs.map(q => newQ(q))); draw(); toast(t('aiAdded', { n: qs.length }), 'success'); }); };
    $$('.qType').forEach(sel => sel.onchange = () => { syncFromDom(); draw(); });
    $$('[data-qact]').forEach(b => b.onclick = () => {
      syncFromDom();
      const i = survey.questions.findIndex(q => q.id === b.closest('.q-item').dataset.id);
      const a = b.dataset.qact, qs = survey.questions;
      if (a === 'del') qs.splice(i, 1);
      if (a === 'up' && i > 0) [qs[i - 1], qs[i]] = [qs[i], qs[i - 1]];
      if (a === 'down' && i < qs.length - 1) [qs[i + 1], qs[i]] = [qs[i], qs[i + 1]];
      if (a === 'copy') qs.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(qs[i])), id: uid('q') });
      draw();
    });
    $('#sSave').onclick = async () => {
      syncFromDom();
      if (!survey.title) return toast(t('titleRequired'), 'error');
      if (!survey.questions.length) return toast(t('needQuestion'), 'error');
      for (const [i, q] of survey.questions.entries()) {
        if (!q.label) return toast(t('emptyLabel', { n: i + 1 }), 'error');
        if (CHOICE_TYPES.includes(q.type) && q.options.length < 2) return toast(t('needOptions', { n: i + 1 }), 'error');
        if (!CHOICE_TYPES.includes(q.type)) { q.options = []; q.options_en = []; }
        else q.options_en = (q.options_en || []).some(Boolean) ? q.options.map((_, j) => (q.options_en[j] || '')) : [];
      }
      const btn = $('#sSave'); btn.disabled = true;
      try { await API.call('saveSurvey', { survey }); await bootstrap(); toast(t('saved'), 'success'); location.hash = '#/surveys'; }
      catch (e) { handleError(e); btn.disabled = false; }
    };
  };
  draw();
  State.rerender = () => { syncFromDom(); draw(); };
}

function qEditor(q, i, n) {
  return `<div class="q-item" data-id="${q.id}">
    <div class="q-head"><span class="q-num">${i + 1}.</span><span class="spacer"></span>
      <button class="icon-btn" data-qact="up" title="${t('moveUp')}" ${i === 0 ? 'disabled' : ''}>↑</button>
      <button class="icon-btn" data-qact="down" title="${t('moveDown')}" ${i === n - 1 ? 'disabled' : ''}>↓</button>
      <button class="icon-btn" data-qact="copy" title="${t('duplicate')}">⧉</button>
      <button class="icon-btn" data-qact="del" title="${t('delete')}">🗑</button></div>
    <div class="q-grid">
      <input type="text" class="qLabel" placeholder="${t('qGu')}" aria-label="${t('qGu')}" value="${esc(q.label)}">
      <select class="qType">${QUESTION_TYPES.map(tp => `<option value="${tp}" ${tp === q.type ? 'selected' : ''}>${t('t_' + tp)}</option>`).join('')}</select>
      <input type="text" class="qLabelEn en-field" placeholder="🌐 ${t('qEn')}" aria-label="${t('qEn')}" value="${esc(q.label_en || '')}">
    </div>
    ${CHOICE_TYPES.includes(q.type) ? `<div class="opt-grid">
      <label class="field"><span class="lbl small">${t('optsGu')}</span><textarea class="qOpts" rows="4">${esc(q.options.join('\n'))}</textarea></label>
      <label class="field"><span class="lbl small">🌐 ${t('optsEn')}</span><textarea class="qOptsEn en-field" rows="4">${esc((q.options_en || []).join('\n'))}</textarea></label>
    </div>` : ''}
    <label class="check" style="margin-top:.6rem"><input type="checkbox" class="qReq" ${q.required ? 'checked' : ''}> ${t('required')}</label>
  </div>`;
}

/* ================= AI modal ================= */
function openAIModal(defaultTopic, onAdd) {
  const body = openModal(t('aiTitle'), `
    <div class="ai-steps">
      <div class="ai-step">
        <strong>${t('aiStep1')}</strong>
        <input type="text" id="aiTopic" style="margin-top:.4rem" placeholder="${t('aiTopicPh')}" value="${esc(defaultTopic || '')}">
        <div class="row" style="margin-top:.5rem">
          <label class="field" style="flex:1"><span class="lbl small">${t('aiCount')}</span><input type="number" id="aiCount" value="10" min="1" max="50"></label>
          <label class="field" style="flex:2"><span class="lbl small">${t('aiLang')}</span><select id="aiLang">
            <option value="both">${t('aiLangBoth')}</option><option value="gu">${t('aiLangGu')}</option><option value="en">${t('aiLangEn')}</option></select></label>
        </div>
      </div>
      <div class="ai-step">
        <strong>${t('aiStep2')}</strong>
        <div class="prompt-box" id="aiPrompt" style="margin-top:.4rem"></div>
        <div class="row" style="margin-top:.5rem">
          <button class="btn sm primary" id="aiCopy">${t('copyPrompt')}</button>
          <a class="btn sm" href="https://chatgpt.com/" target="_blank" rel="noopener">${t('openChatGPT')} ↗</a>
          <a class="btn sm" href="https://gemini.google.com/" target="_blank" rel="noopener">${t('openGemini')} ↗</a>
          <a class="btn sm" href="https://claude.ai/new" target="_blank" rel="noopener">${t('openClaude')} ↗</a>
        </div>
      </div>
      <div class="ai-step">
        <strong>${t('aiStep3')}</strong>
        <textarea id="aiPaste" rows="7" style="margin-top:.4rem" placeholder="${t('aiPastePh')}"></textarea>
        <div class="hint">${t('aiManualTip')}</div>
        <div id="aiPreview" style="margin-top:.75rem"></div>
        <div class="row" style="margin-top:.75rem"><span class="spacer"></span><button class="btn primary" id="aiAdd" disabled>${t('aiAdd')}</button></div>
      </div>
    </div>`);
  const promptText = () => AI.buildPrompt({ topic: $('#aiTopic').value.trim() || '...', count: $('#aiCount').value || 10, lang: $('#aiLang').value });
  const refreshPrompt = () => $('#aiPrompt').textContent = promptText();
  refreshPrompt();
  ['aiTopic', 'aiCount', 'aiLang'].forEach(id => $('#' + id).addEventListener('input', refreshPrompt));
  $('#aiCopy').onclick = async () => {
    try { await navigator.clipboard.writeText(promptText()); }
    catch { const ta = document.createElement('textarea'); ta.value = promptText(); document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    toast(t('copied'), 'success');
  };
  let parsed = [];
  const preview = () => {
    parsed = AI.parse($('#aiPaste').value);
    $('#aiAdd').disabled = !parsed.length;
    $('#aiPreview').innerHTML = !$('#aiPaste').value.trim() ? '' : parsed.length
      ? `<div class="badge green">${t('aiFound', { n: parsed.length })}</div><ol class="preview-list">${parsed.map(q => `<li><b>${esc(q.label)}</b>${q.required ? ' <span class="req">*</span>' : ''}${q.label_en ? `<br><span class="muted small">🌐 ${esc(q.label_en)}</span>` : ''}<br><span class="badge">${t('t_' + q.type)}</span> ${q.options.length ? `<span class="muted small">${q.options.map((o, j) => esc(o) + (q.options_en[j] ? ` (${esc(q.options_en[j])})` : '')).join(' · ')}</span>` : ''}</li>`).join('')}</ol>`
      : `<div class="badge red">${t('aiNone')}</div>`;
  };
  $('#aiPaste').addEventListener('input', preview);
  $('#aiAdd').onclick = () => { closeModal(); onAdd(parsed); };
  body.scrollTop = 0;
}

/* ================= Fill ================= */
function renderFill(app, id) {
  if (!id) {
    const active = State.surveys.filter(s => s.status !== 'closed');
    app.innerHTML = `<div class="page-head"><div><h1>${t('fillSurvey')}</h1><p>${t('chooseSurvey')}</p></div></div>${surveyCards(active, true)}`;
    return;
  }
  const s = State.surveys.find(x => x.id === id);
  if (!s) { app.innerHTML = `<div class="empty">${t('e_NOT_FOUND')}</div>`; return; }
  if (s.status === 'closed') { app.innerHTML = `<div class="card empty"><div class="big">🔒</div>${t('surveyClosed')}</div>`; return; }
  const last = JSON.parse(sessionStorage.getItem('svp_lastctx') || '{}');
  const villageNames = s.villages && s.villages.length ? s.villages : State.villages.map(v => v.name);
  const isVil = isVillageSurvey(s);
  // family survey: keep the last village selected (house-to-house); village survey: each village is filled once
  const ctx = { village: !isVil && villageNames.includes(last.village) ? last.village : '', clan: '' };

  const qHtml = (q, i) => {
    const name = 'a_' + q.id;
    let input = '';
    switch (q.type) {
      case 'paragraph': input = `<textarea name="${name}" rows="3" placeholder="${t('yourAnswer')}"></textarea>`; break;
      case 'number': input = `<input type="number" inputmode="decimal" name="${name}" placeholder="0">`; break;
      case 'date': input = `<input type="date" name="${name}">`; break;
      case 'phone': input = `<input type="tel" inputmode="numeric" maxlength="10" name="${name}" placeholder="98XXXXXXXX">`; break;
      case 'yesno': input = `<div class="yesno"><label class="opt"><input type="radio" name="${name}" value="હા"> ${t('yes')}</label><label class="opt"><input type="radio" name="${name}" value="ના"> ${t('no')}</label></div>`; break;
      case 'radio': input = q.options.map(o => `<label class="opt"><input type="radio" name="${name}" value="${esc(o)}"> ${esc(optLabel(q, o))}</label>`).join(''); break;
      case 'checkbox': input = q.options.map(o => `<label class="opt"><input type="checkbox" name="${name}" value="${esc(o)}"> ${esc(optLabel(q, o))}</label>`).join(''); break;
      case 'dropdown': input = `<select name="${name}"><option value="">${t('select')}</option>${q.options.map(o => `<option value="${esc(o)}">${esc(optLabel(q, o))}</option>`).join('')}</select>`; break;
      default: input = `<input type="text" name="${name}" placeholder="${t('yourAnswer')}">`;
    }
    return `<div class="fill-q" data-q="${q.id}"><span class="qlabel">${i + 1}. ${esc(qLabel(q))} ${q.required ? '<span class="req">*</span>' : ''}</span>${input}<div class="err-msg">${t('requiredMsg')}</div></div>`;
  };

  const drawForm = () => { app.innerHTML = `<div class="fill-wrap">
    <a href="#/fill" class="small">${t('back')}</a>
    <div class="card fill-head" style="margin-top:.4rem"><h1>${esc(sTitle(s))}</h1>${s.description ? `<p class="muted" style="white-space:pre-line">${esc(sDesc(s))}</p>` : ''}
      <div class="muted small">${t('filledBy')}: ${esc(L(State.user.name, State.user.name_en))}</div></div>
    <form id="fillForm" novalidate>
      <div class="fill-q context-box" data-q="_ctx">
        <span class="qlabel">${isVil ? '🏘️ ' + t('villageDetails') : '🏠 ' + t('familyDetails')}</span>
        <div class="stack">
          <label class="field" data-ctx="village"><span class="lbl">${t('village')} <span class="req">*</span></span>
            ${villageNames.length ? `<select name="village"><option value="">${t('selectVillage')}</option>${villageNames.map(v => `<option value="${esc(v)}" ${v === ctx.village ? 'selected' : ''}>${esc(placeName('villages', v))}</option>`).join('')}</select>`
              : `<input type="text" name="village" value="${esc(ctx.village)}">`}</label>
          ${isVil ? '' : `<label class="field"><span class="lbl">${t('clan')} <span class="req">*</span></span>
            <input type="text" name="clan" list="clanList" autocomplete="off"><datalist id="clanList">${State.clans.map(c => `<option value="${esc(c.name)}">${c.name_en ? esc(c.name_en) : ''}</option>`).join('')}</datalist>
            <div class="hint">${t('clanHint')}</div></label>`}
          <label class="field"><span class="lbl">${headLabel(s, true)}</span><input type="text" name="familyHead"></label>
        </div>
        <div class="err-msg">${t('requiredMsg')}</div>
      </div>
      ${s.questions.map(qHtml).join('')}
      <div style="margin-top:1rem"><button class="btn primary block" type="submit" style="min-height:52px;font-size:1.05rem">✔ ${t('submit')}</button></div>
    </form></div>`;
  $('#fillForm').onsubmit = onSubmit;
  };
  State.rerender = () => {
    const form = $('#fillForm');
    if (!form) return renderFill(app, id); // on the success screen
    const snap = snapshotForm(form), errs = $$('.fill-q.err', form).map(el => el.dataset.q);
    drawForm();
    restoreForm($('#fillForm'), snap);
    errs.forEach(q => { const el = $(`[data-q="${q}"]`); if (el) el.classList.add('err'); });
  };

  const onSubmit = async e => {
    e.preventDefault();
    const f = e.target;
    const answers = {};
    let firstErr = null;
    const ctxEl = $('[data-q="_ctx"]', f);
    const village = f.village.value.trim();
    const typedClan = isVil ? '' : f.clan.value.trim();
    const known = State.clans.find(c => c.name_en && c.name_en.toLowerCase() === typedClan.toLowerCase());
    const clan = known ? known.name : typedClan;
    const ctxBad = !village || (!isVil && !clan);
    ctxEl.classList.toggle('err', ctxBad);
    if (ctxBad) firstErr = ctxEl;
    for (const q of s.questions) {
      const el = $(`[data-q="${q.id}"]`, f);
      let v;
      if (q.type === 'checkbox') v = $$(`input[name="a_${q.id}"]:checked`, f).map(x => x.value);
      else if (['radio', 'yesno'].includes(q.type)) v = ($(`input[name="a_${q.id}"]:checked`, f) || {}).value || '';
      else v = (f['a_' + q.id].value || '').trim();
      if (q.type === 'number' && v !== '') v = Number(v);
      const empty = v === '' || (Array.isArray(v) && !v.length);
      let bad = q.required && empty;
      if (q.type === 'phone' && !empty && !/^[6-9]\d{9}$/.test(v)) { bad = true; $('.err-msg', el).textContent = t('phoneInvalid'); }
      else $('.err-msg', el).textContent = t('requiredMsg');
      el.classList.toggle('err', bad);
      if (bad && !firstErr) firstErr = el;
      answers[q.id] = v;
    }
    if (firstErr) { toast(t('fixErrors'), 'error'); firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = t('submitting');
    const response = { id: uid('R'), surveyId: s.id, createdAt: new Date().toISOString(), village, clan, familyHead: f.familyHead.value.trim(), answers, staff: State.user.username, staffName: State.user.name };
    try {
      const res = await API.submit(response);
      sessionStorage.setItem('svp_lastctx', JSON.stringify({ village }));
      if (clan && !State.clans.some(c => c.name === clan || c.name_en === clan)) State.clans.push({ id: '', name: clan });
      if (!res.queued) State.counts[s.id] = (State.counts[s.id] || 0) + 1;
      AnalyticsView.stale = true;
      updateSyncPill();
      app.innerHTML = `<div class="fill-wrap"><div class="card success-box">
        <div class="big">${res.queued ? '📥' : '✅'}</div>
        <h2>${res.queued ? t('offlineSaved') : t('submitted')}</h2>
        <p class="muted">${esc(placeName('villages', village))}${clan ? ' · ' + esc(placeName('clans', clan)) : ''}${response.familyHead ? ' · ' + esc(response.familyHead) : ''}</p>
        <div class="row" style="justify-content:center;margin-top:1rem">
          <button class="btn primary" id="again">➕ ${isVil ? t('fillAnotherVillage') : t('fillAnother')}</button><a class="btn" href="#/home">${t('home')}</a></div>
      </div></div>`;
      $('#again').onclick = () => renderFill(app, id);
      window.scrollTo(0, 0);
    } catch (err) { handleError(err); btn.disabled = false; btn.textContent = '✔ ' + t('submit'); }
  };
  drawForm();
}

/* ================= Responses ================= */
async function renderResponses(app) {
  app.innerHTML = `<div class="page-head"><div><h1>${t('responses')}</h1><p>${t('responsesSub')}</p></div></div><div class="spinner"></div>`;
  let all;
  try { all = await API.call('listResponses', State.isAdmin() ? {} : { mine: true }); } catch (e) { handleError(e); return; }
  const f = { surveyId: State.surveys.length === 1 ? State.surveys[0].id : '', village: '', q: '' };
  const draw = () => {
    const survey = State.surveys.find(s => s.id === f.surveyId);
    const q = f.q.toLowerCase();
    const list = all.filter(r => (!f.surveyId || r.surveyId === f.surveyId) && (!f.village || r.village === f.village) &&
      (!q || [r.village, r.clan, placeName('villages', r.village), placeName('clans', r.clan), r.familyHead, r.staffName, personName(r.staff)].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const villages = [...new Set(all.map(r => r.village))].sort();
    const qCols = survey ? survey.questions : [];
    const noClan = isVillageSurvey(survey);
    const fmtA = (qq, v) => Array.isArray(v) ? v.map(x => optLabel(qq, x)).join(', ') : optLabel(qq, v ?? '');
    app.innerHTML = `<div class="page-head"><div><h1>${t('responses')}</h1><p>${t('responsesSub')}</p></div>
      <button class="btn" id="rExport">⬇ ${t('export')}</button></div>
      <div class="filters card">
        <label class="field"><span class="lbl">${t('survey')}</span><select id="rSurvey"><option value="">${t('allSurveys')}</option>${State.surveys.map(s => `<option value="${s.id}" ${s.id === f.surveyId ? 'selected' : ''}>${esc(sTitle(s))}</option>`).join('')}</select></label>
        <label class="field"><span class="lbl">${t('village')}</span><select id="rVillage"><option value="">${t('all')}</option>${villages.map(v => `<option value="${esc(v)}" ${v === f.village ? 'selected' : ''}>${esc(placeName('villages', v))}</option>`).join('')}</select></label>
        <label class="field"><span class="lbl">${t('search')}</span><input type="search" id="rQ" value="${esc(f.q)}" placeholder="${t('clan')}, ${t('familyHead')}..."></label>
      </div>
      <p class="muted small">${t('rowsShown', { n: list.length })} ${list.length > 500 ? t('showingFirst', { n: 500 }) : ''}</p>
      ${list.length ? `<div class="table-wrap" style="max-height:70vh"><table>
        <thead><tr><th>${t('date')}</th>${survey ? '' : `<th>${t('survey')}</th>`}<th>${t('village')}</th>${noClan ? '' : `<th>${t('clan')}</th>`}<th>${survey ? headLabel(survey) : t('familyHead')}</th>
          ${qCols.map(qq => { const l = qLabel(qq); return `<th title="${esc(l)}">${esc(l.length > 28 ? l.slice(0, 26) + '…' : l)}</th>`; }).join('')}<th>${t('filledBy')}</th><th></th></tr></thead>
        <tbody>${list.slice(0, 500).map(r => `<tr>
          <td style="white-space:nowrap">${fmtDateTime(r.createdAt)}</td>${survey ? '' : `<td>${esc(sTitle(State.surveys.find(s => s.id === r.surveyId)) || '—')}</td>`}
          <td>${esc(placeName('villages', r.village))}</td>${noClan ? '' : `<td>${esc(placeName('clans', r.clan))}</td>`}<td>${esc(r.familyHead)}</td>
          ${qCols.map(qq => `<td>${esc(fmtA(qq, r.answers[qq.id]))}</td>`).join('')}
          <td>${esc(personName(r.staff, r.staffName))}</td>
          <td style="white-space:nowrap"><button class="icon-btn" data-view="${r.id}" title="${t('viewResponse')}">👁</button>${State.isAdmin() ? `<button class="icon-btn" data-rdel="${r.id}" title="${t('delete')}">🗑</button>` : ''}</td></tr>`).join('')}</tbody>
      </table></div>` : `<div class="card empty"><div class="big">📭</div>${t('noData')}</div>`}`;
    $('#rSurvey').onchange = e => { f.surveyId = e.target.value; draw(); };
    $('#rVillage').onchange = e => { f.village = e.target.value; draw(); };
    $('#rQ').oninput = e => { f.q = e.target.value; clearTimeout(draw._t); draw._t = setTimeout(() => { draw(); const el = $('#rQ'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 300); };
    $('#rExport').onclick = () => {
      const head = [t('submittedAt'), t('survey'), t('village'), t('clan'), survey ? headLabel(survey) : t('familyHead'), ...qCols.map(qLabel), t('filledBy'), 'ID'];
      downloadCSV([head, ...list.map(r => [fmtDateTime(r.createdAt), sTitle(State.surveys.find(s => s.id === r.surveyId)), placeName('villages', r.village), placeName('clans', r.clan), r.familyHead,
        ...qCols.map(qq => fmtA(qq, r.answers[qq.id])), personName(r.staff, r.staffName), r.id])], (survey ? sTitle(survey) : 'responses') + '.csv');
    };
    $$('[data-view]', app).forEach(b => b.onclick = () => {
      const r = all.find(x => x.id === b.dataset.view), s = State.surveys.find(x => x.id === r.surveyId);
      openModal(s ? sTitle(s) : t('viewResponse'), `<table><tbody>
        <tr><th>${t('submittedAt')}</th><td>${fmtDateTime(r.createdAt)}</td></tr>
        <tr><th>${t('village')}</th><td>${esc(placeName('villages', r.village))}</td></tr>${isVillageSurvey(s) ? '' : `<tr><th>${t('clan')}</th><td>${esc(placeName('clans', r.clan))}</td></tr>`}
        <tr><th>${headLabel(s)}</th><td>${esc(r.familyHead)}</td></tr><tr><th>${t('filledBy')}</th><td>${esc(personName(r.staff, r.staffName))}</td></tr>
        ${(s ? s.questions : []).map(qq => `<tr><th style="white-space:normal">${esc(qLabel(qq))}</th><td>${esc(fmtA(qq, r.answers[qq.id]))}</td></tr>`).join('')}
      </tbody></table>`);
    });
    $$('[data-rdel]', app).forEach(b => b.onclick = async () => {
      if (!confirm(t('confirmDelete'))) return;
      try { await API.call('deleteResponse', { id: b.dataset.rdel }); all = all.filter(r => r.id !== b.dataset.rdel); State.counts = {}; await bootstrap(); AnalyticsView.stale = true; draw(); toast(t('deleted')); }
      catch (e) { handleError(e); }
    });
  };
  draw();
}

/* ================= Villages & clans ================= */
function renderMasters(app) {
  const block = (kind, title, addLbl) => `<div class="card">
    <div class="row" style="justify-content:space-between"><h2 style="margin:0">${title} <span class="badge">${State[kind].length}</span></h2></div>
    <label class="field" style="margin-top:.8rem"><span class="lbl small">${t('bulkAdd')}</span><textarea id="add_${kind}" rows="3"></textarea></label>
    <button class="btn primary sm" data-add="${kind}" style="margin-top:.5rem">${addLbl}</button>
    <div class="table-wrap" style="margin-top:.9rem;max-height:420px"><table>
      <thead><tr><th>${t('nameGu')}</th><th>${t('nameEn')}</th><th></th></tr></thead><tbody>
      ${State[kind].map(x => `<tr><td>${esc(x.name)}</td><td>${x.name_en ? esc(x.name_en) : '<span class="muted">—</span>'}</td><td class="num" style="white-space:nowrap"><button class="icon-btn" data-ren="${kind}|${x.id}" title="${t('edit')}">✏️</button><button class="icon-btn" data-mdel="${kind}|${x.id}" title="${t('delete')}">🗑</button></td></tr>`).join('') || `<tr><td class="muted">${t('noData')}</td></tr>`}
    </tbody></table></div></div>`;
  app.innerHTML = `<div class="page-head"><div><h1>${t('masters')}</h1><p>${t('mastersSub')}</p></div></div>
    <div class="grid grid-2">${block('villages', t('villages'), t('addVillage'))}${block('clans', t('clans'), t('addClan'))}</div>`;
  const reload = async () => { await bootstrap(); renderMasters(app); };
  $$('[data-add]', app).forEach(b => b.onclick = async () => {
    const kind = b.dataset.add;
    // one per line; optional English name after a comma or |  e.g.  "ગોધર, Godhar"
    const items = $('#add_' + kind).value.split('\n').map(line => {
      const [name, name_en] = line.split(/[,|]/).map(x => (x || '').trim());
      return name ? { name, name_en: name_en || '' } : null;
    }).filter(Boolean);
    if (!items.length) return;
    try { await API.call('saveMaster', { kind, items }); toast(t('saved'), 'success'); reload(); } catch (e) { handleError(e); }
  });
  $$('[data-ren]', app).forEach(b => b.onclick = async () => {
    const [kind, id] = b.dataset.ren.split('|');
    const item = State[kind].find(x => x.id === id);
    openModal(t('editName'), `<form id="mForm" class="stack">
      <label class="field"><span class="lbl">${t('nameGu')}</span><input type="text" name="name" value="${esc(item.name)}" required></label>
      <label class="field"><span class="lbl">${t('nameEn')}</span><input type="text" name="name_en" value="${esc(item.name_en || '')}"></label>
      <div class="row"><span class="spacer"></span><button type="button" class="btn ghost" onclick="closeModal()">${t('cancel')}</button><button class="btn primary">${t('save')}</button></div></form>`);
    $('#mForm').onsubmit = async e => {
      e.preventDefault();
      try { await API.call('saveMaster', { kind, items: [{ ...item, name: e.target.name.value.trim(), name_en: e.target.name_en.value.trim() }] }); closeModal(); reload(); } catch (err) { handleError(err); }
    };
  });
  $$('[data-mdel]', app).forEach(b => b.onclick = async () => {
    const [kind, id] = b.dataset.mdel.split('|');
    if (!confirm(t('confirmDelete') + '\n' + State[kind].find(x => x.id === id).name)) return;
    try { await API.call('deleteMaster', { kind, id }); reload(); } catch (e) { handleError(e); }
  });
}

/* ================= Staff ================= */
async function renderStaff(app) {
  app.innerHTML = `<div class="page-head"><div><h1>${t('staff')}</h1><p>${t('staffSub')}</p></div><button class="btn primary" id="stAdd">${t('addStaff')}</button></div><div class="spinner"></div>`;
  let list;
  try { list = await API.call('listStaff'); } catch (e) { handleError(e); return; }
  app.innerHTML = `<div class="page-head"><div><h1>${t('staff')}</h1><p>${t('staffSub')}</p></div><button class="btn primary" id="stAdd">${t('addStaff')}</button></div>
    <div class="table-wrap"><table><thead><tr><th>${t('name')}</th><th>${t('username')}</th><th>${t('role')}</th><th>${t('mobile')}</th><th>${t('status')}</th><th></th></tr></thead>
    <tbody>${list.map(u => `<tr><td><b>${esc(L(u.name, u.name_en))}</b> ${u.username === State.user.username ? `<span class="muted small">${t('you')}</span>` : ''}</td><td>${esc(u.username)}</td>
      <td><span class="badge ${u.role === 'admin' ? 'orange' : ''}">${u.role === 'admin' ? t('admin') : t('staffRole')}</span></td><td>${esc(u.mobile)}</td>
      <td>${u.active ? `<span class="badge green">${t('active')}</span>` : `<span class="badge red">${t('inactive')}</span>`}</td>
      <td class="num" style="white-space:nowrap"><button class="icon-btn" data-sedit="${esc(u.username)}">✏️</button>${u.username !== State.user.username ? `<button class="icon-btn" data-sdel="${esc(u.username)}">🗑</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  const form = (u) => {
    const isNew = !u; u = u || { username: '', name: '', name_en: '', role: 'staff', mobile: '', active: true };
    openModal(isNew ? t('addStaff').replace('+ ', '') : t('editStaff'), `<form id="stForm" class="stack">
      <label class="field"><span class="lbl">${t('name')} <span class="req">*</span></span><input type="text" name="name" value="${esc(u.name)}" required></label>
      <label class="field"><span class="lbl">${t('nameEn')}</span><input type="text" name="name_en" value="${esc(u.name_en || '')}"></label>
      <label class="field"><span class="lbl">${t('username')} <span class="req">*</span></span><input type="text" name="username" value="${esc(u.username)}" ${isNew ? '' : 'readonly'} autocapitalize="none" pattern="[a-zA-Z0-9._\\-]+" required></label>
      <label class="field"><span class="lbl">${isNew ? t('password') : t('newPassword')} ${isNew ? '<span class="req">*</span>' : ''}</span><input type="text" name="password" autocomplete="new-password">${isNew ? '' : `<div class="hint">${t('passwordKeep')}</div>`}</label>
      <div class="row"><label class="field" style="flex:1"><span class="lbl">${t('role')}</span><select name="role"><option value="staff">${t('staffRole')}</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>${t('admin')}</option></select></label>
        <label class="field" style="flex:1"><span class="lbl">${t('mobile')}</span><input type="tel" name="mobile" value="${esc(u.mobile)}"></label></div>
      <label class="check"><input type="checkbox" name="active" ${u.active ? 'checked' : ''}> ${t('isActive')}</label>
      <div class="row"><span class="spacer"></span><button type="button" class="btn ghost" onclick="closeModal()">${t('cancel')}</button><button class="btn primary">${t('save')}</button></div></form>`);
    $('#stForm').onsubmit = async e => {
      e.preventDefault();
      const f = e.target;
      const pw = f.password.value;
      if ((isNew || pw) && pw.length < 6) return toast(t('pwMin'), 'error');
      try {
        await API.call('saveStaff', { isNew, password: pw, staff: { username: f.username.value.trim().toLowerCase(), name: f.name.value.trim(), name_en: f.name_en.value.trim(), role: f.role.value, mobile: f.mobile.value.trim(), active: f.active.checked } });
        closeModal(); toast(t('saved'), 'success'); renderStaff(app);
      } catch (err) { handleError(err); }
    };
  };
  $('#stAdd').onclick = () => form(null);
  $$('[data-sedit]', app).forEach(b => b.onclick = () => form(list.find(u => u.username === b.dataset.sedit)));
  $$('[data-sdel]', app).forEach(b => b.onclick = async () => {
    if (!confirm(t('confirmDelete') + '\n' + b.dataset.sdel)) return;
    try { await API.call('deleteStaff', { username: b.dataset.sdel }); renderStaff(app); } catch (e) { handleError(e); }
  });
}

/* ================= User menu ================= */
function openUserMenu() {
  openModal(L(State.user.name, State.user.name_en), `<div class="stack">
    <p class="muted">${esc(State.user.username)} · ${State.isAdmin() ? t('admin') : t('staffRole')}</p>
    <form id="pwForm" class="card stack" style="box-shadow:none">
      <strong>${t('changePassword')}</strong>
      <label class="field"><span class="lbl small">${t('oldPassword')}</span><input type="password" name="old" required autocomplete="current-password"></label>
      <label class="field"><span class="lbl small">${t('newPassword')}</span><input type="password" name="nw" required minlength="6" autocomplete="new-password"><div class="hint">${t('pwMin')}</div></label>
      <label class="field"><span class="lbl small">${t('confirmPassword')}</span><input type="password" name="nw2" required autocomplete="new-password"></label>
      <label class="check small"><input type="checkbox" id="pwShow"> 👁 ${t('showPassword')}</label>
      <div class="form-msg" id="pwMsg" role="alert" hidden></div>
      <button class="btn primary">${t('save')}</button>
    </form>
    <a class="btn block" href="docs/Sarthi-Survey-Tutorial.pdf" target="_blank" rel="noopener" style="margin-bottom:.6rem">📘 ${t('tutorial')}</a>
    <button class="btn danger block" id="doLogout">⎋ ${t('logout')}</button></div>`);
  const f = $('#pwForm'), msg = $('#pwMsg');
  // show the problem inside the form, next to the boxes (a toast at the bottom is easy to miss)
  const say = (text) => { msg.textContent = text; msg.hidden = !text; };
  $('#pwShow').onchange = e => ['old', 'nw', 'nw2'].forEach(n => { f[n].type = e.target.checked ? 'text' : 'password'; });
  f.oninput = () => say('');
  f.onsubmit = async e => {
    e.preventDefault();
    const old = f.old.value, nw = f.nw.value;
    if (nw.length < 6) { say(t('pwMin')); return f.nw.focus(); }
    if (nw !== f.nw2.value) { say(t('pwMismatch')); return f.nw2.focus(); }
    if (nw === old) { say(t('pwSame')); return f.nw.focus(); }
    const btn = f.querySelector('button.primary'); btn.disabled = true;
    try {
      await API.call('changePassword', { oldPassword: old, newPassword: nw });
      State.user.defaultPassword = false; renderShell();
      closeModal(); toast(t('passwordChanged'), 'success');
    }
    catch (err) {
      btn.disabled = false;
      if (err && err.code === 'AUTH') return handleError(err);
      say(t('e_' + (err && err.code)) !== 'e_' + (err && err.code) ? t('e_' + err.code) : t('error'));
      if (err && err.code === 'BAD_OLD_PASSWORD') { f.old.value = ''; f.old.focus(); }
    }
  };
  $('#doLogout').onclick = async () => {
    await trySync(true);
    if (API.queue().length && !confirm(t('pendingSync', { n: API.queue().length }) + '. ' + t('logout') + '?')) return;
    try { await API.call('logout'); } catch { /* ignore */ }
    Session.clear(); State.user = null; closeModal(); location.hash = '#/login';
  };
}

/* ================= Boot ================= */
$('#langToggle').onclick = () => {
  Lang.toggle();
  if (State.rerender) { renderShell(); State.rerender(); } // builder / fill form: redraw without losing typed input
  else router();
};
$('#userChip').onclick = openUserMenu;
$('#syncPill').onclick = () => trySync(false);
$('#modalClose').onclick = closeModal;
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
window.addEventListener('hashchange', router);
window.addEventListener('online', () => trySync(true));
window.addEventListener('resize', () => { clearTimeout(window._rz); window._rz = setTimeout(() => Viz.drawAll(document), 200); });
setInterval(() => trySync(true), 60000);
Viz.initTips();
// ask the browser not to clear this app's saved data when the phone is low on space
if (API.isDemo() && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
router();
