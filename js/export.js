/*
 * Export: copy responses in a paste-ready format for Google Sheets (tab-separated, so every value
 * lands in its own cell), or download CSV. Also: data files to move/merge data between phones.
 */
const ExportView = {
  state: { surveyId: '', village: '', from: '', to: '', layout: 'wide', lang: 'gu', onlyNew: true, header: null },
  all: [],

  /* ---- "already copied" marks, kept per device and per layout ---- */
  marks(layout) { try { return new Set(JSON.parse(localStorage.getItem('svp_exported_' + layout)) || []); } catch { return new Set(); } },
  saveMarks(layout, set) { localStorage.setItem('svp_exported_' + layout, JSON.stringify([...set])); },

  async render(app) {
    app.innerHTML = `<div class="page-head"><div><h1>${t('exportTitle')}</h1><p>${t('exportSub')}</p></div></div><div class="spinner"></div>`;
    try { this.all = await API.call('listResponses', State.isAdmin() ? {} : { mine: true }); }
    catch (e) { handleError(e); return; }
    if (!this.state.surveyId && State.surveys.length) this.state.surveyId = State.surveys[0].id;
    this.state.lang = this.state.lang || Lang.current;
    this.draw(app);
  },

  /** run fn with the display language temporarily set to lang (for headers/values in the sheet) */
  inLang(lang, fn) { const prev = Lang.current; Lang.current = lang; try { return fn(); } finally { Lang.current = prev; } },

  filtered() {
    const s = this.state, marks = this.marks(s.layout);
    return this.all.filter(r =>
      (!s.surveyId || r.surveyId === s.surveyId) &&
      (!s.village || r.village === s.village) &&
      (!s.from || Agg.dayKey(r.createdAt) >= s.from) &&
      (!s.to || Agg.dayKey(r.createdAt) <= s.to) &&
      (!s.onlyNew || !marks.has(r.id)))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)); // oldest first, so pasted rows stay in order
  },

  /** -> array of rows (arrays). Header row first when wanted. */
  buildRows(list, withHeader) {
    const s = this.state;
    return this.inLang(s.lang, () => {
      const stamp = iso => { const d = new Date(iso); return `${Agg.dayKey(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
      const surveyOf = r => State.surveys.find(x => x.id === r.surveyId);
      // a village survey (one survey, one row per village) has no family / clan column
      const one = s.layout === 'wide' ? surveyOf({ surveyId: s.surveyId }) : null;
      const noClan = isVillageSurvey(one);
      const base = r => [stamp(r.createdAt), r.id, placeName('villages', r.village), ...(noClan ? [] : [placeName('clans', r.clan)]), r.familyHead || '', personName(r.staff, r.staffName)];
      const baseHead = [t('date'), 'Response ID', t('village'), ...(noClan ? [] : [t('clan')]), one ? headLabel(one) : t('familyHead'), t('filledBy')];
      const rows = [];
      if (s.layout === 'wide') {
        const survey = surveyOf({ surveyId: s.surveyId });
        const qs = survey ? survey.questions : [];
        if (withHeader) rows.push([...baseHead, ...qs.map(qLabel)]);
        list.forEach(r => rows.push([...base(r), ...qs.map(q => {
          const v = r.answers ? r.answers[q.id] : '';
          if (Array.isArray(v)) return v.map(x => optLabel(q, x)).join(', ');
          return v === undefined || v === null ? '' : (typeof v === 'number' ? v : optLabel(q, v));
        })]));
      } else {
        if (withHeader) rows.push([...baseHead, t('survey'), t('questionCol'), t('answerCol')]);
        list.forEach(r => {
          const sv = surveyOf(r);
          (sv ? sv.questions : []).forEach(q => {
            const v = r.answers ? r.answers[q.id] : '';
            const vals = Array.isArray(v) ? v : [v];
            vals.forEach(x => {
              if (x === '' || x === undefined || x === null) return;
              rows.push([...base(r), sTitle(sv), qLabel(q), typeof x === 'number' ? x : optLabel(q, x)]);
            });
          });
        });
      }
      return rows;
    });
  },

  /** Tab-separated text: what Google Sheets / Excel split into cells on paste */
  toTSV(rows) {
    const cell = v => {
      if (typeof v === 'number') return String(v);
      v = String(v ?? '').replace(/[\t\r\n]+/g, ' ').trim();
      if (/^[=+\-@]/.test(v) && isNaN(Number(v))) v = "'" + v; // never let typed text become a formula
      return v;
    };
    return rows.map(r => r.map(cell).join('\t')).join('\n');
  },

  draw(app) {
    const s = this.state;
    if (s.layout === 'wide' && !s.surveyId && State.surveys.length) s.surveyId = State.surveys[0].id;
    const list = this.filtered();
    const marks = this.marks(s.layout);
    const survey = State.surveys.find(x => x.id === s.surveyId);
    if (s.header === null) s.header = !this.all.some(r => r.surveyId === s.surveyId && marks.has(r.id)); // first export → header on
    const rows = this.buildRows(list, s.header);
    const dataRows = rows.length - (s.header && rows.length ? 1 : 0);
    const villages = [...new Set(this.all.map(r => r.village))].filter(Boolean);
    const copiedCount = this.all.filter(r => marks.has(r.id) && (!s.surveyId || r.surveyId === s.surveyId)).length;
    const opt = (v, cur, label) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;

    app.innerHTML = `
      <div class="page-head"><div><h1>${t('exportTitle')}</h1><p>${t('exportSub')}</p></div>
        <a class="btn" href="https://sheets.new" target="_blank" rel="noopener">${t('openSheets')}</a></div>

      <div class="card">
        <div class="filters" style="margin-bottom:.6rem">
          <label class="field"><span class="lbl">${t('survey')}</span><select data-e="surveyId">
            ${s.layout === 'long' ? opt('', s.surveyId, t('allSurveys')) : ''}${State.surveys.map(x => opt(x.id, s.surveyId, sTitle(x))).join('')}</select></label>
          <label class="field"><span class="lbl">${t('village')}</span><select data-e="village">${opt('', s.village, t('all'))}${villages.map(v => opt(v, s.village, placeName('villages', v))).join('')}</select></label>
          <label class="field"><span class="lbl">${t('from')}</span><input type="date" data-e="from" value="${s.from}"></label>
          <label class="field"><span class="lbl">${t('to')}</span><input type="date" data-e="to" value="${s.to}"></label>
          <label class="field"><span class="lbl">${t('layout')}</span><select data-e="layout">${opt('wide', s.layout, t('layoutWide'))}${opt('long', s.layout, t('layoutLong'))}</select></label>
          <label class="field"><span class="lbl">${t('exportLang')}</span><select data-e="lang">${opt('gu', s.lang, t('langGu'))}${opt('en', s.lang, t('langEn'))}</select></label>
        </div>
        <div class="row" style="gap:1.2rem">
          <label class="check"><input type="checkbox" data-c="onlyNew" ${s.onlyNew ? 'checked' : ''}> ${t('onlyNew')}</label>
          <label class="check"><input type="checkbox" data-c="header" ${s.header ? 'checked' : ''}> ${t('withHeader')}</label>
        </div>
        <div class="hint">${t('headerHint')}</div>

        <div class="row" style="margin-top:1rem">
          <span class="badge ${dataRows ? 'green' : ''}" style="font-size:.9rem">${t('rowsReady', { n: dataRows })}</span>
          <span class="spacer"></span>
          <button class="btn" id="eCsv" ${dataRows ? '' : 'disabled'}>⬇ ${t('export')}</button>
          <button class="btn primary" id="eCopy" ${dataRows ? '' : 'disabled'}>${t('copySheets')}</button>
        </div>
        ${copiedCount ? `<div class="hint" style="margin-top:.5rem">${t('exportedCount', { n: copiedCount })} · <a href="#" id="eReset">${t('resetMarks')}</a></div>` : ''}

        ${!State.surveys.length ? `<div class="empty"><div class="big">📋</div>${t('noActiveSurveys')}</div>` : dataRows ? `<h3 style="margin-top:1.2rem;font-size:.95rem">${t('preview')}</h3>
          <div class="table-wrap"><table>${rows.slice(0, s.header ? 6 : 5).map((r, i) =>
            `<tr>${r.map(c => i === 0 && s.header ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`
          : `<div class="empty"><div class="big">✅</div>${s.onlyNew ? t('nothingNew') : t('noData')}</div>`}
      </div>

      <div class="card">
        <h3>${t('howToPaste')}</h3>
        <ol class="small" style="margin:0;padding-left:1.2rem;line-height:1.8">
          <li>${t('paste1')}</li><li>${t('paste2')}</li><li>${t('paste3')}</li><li>${t('paste4')}</li>
        </ol>
      </div>

      ${API.isDemo() ? `<div class="card">
        <h3>${t('shareTitle')}</h3>
        <p class="muted small">${t('shareSub')}</p>
        <ol class="small" style="padding-left:1.2rem;line-height:1.8">
          <li>${t('shareStep1')}</li><li>${t('shareStep2')}</li><li>${t('shareStep3')}</li>
        </ol>
        <div class="row">
          <label class="check"><input type="checkbox" id="dResp" checked> ${t('includeResponses')}</label>
          <button class="btn" id="dDown">${t('downloadData')}</button>
          <label class="btn primary">${t('loadData')}<input type="file" id="dLoad" accept=".json,application/json" hidden></label>
        </div>
        <div class="hint">🔒 ${t('dataFileWarn')}</div>
      </div>` : ''}
      ${!API.isDemo() && State.isAdmin() ? `<div class="card">
        <h3>${t('backupTitle')}</h3>
        <p class="muted small">${t('backupSub')}</p>
        <div class="row">
          <label class="check"><input type="checkbox" id="dResp" checked> ${t('includeResponses')}</label>
          <button class="btn" id="dDown">${t('downloadBackup')}</button>
          <label class="btn">${t('restoreBackup')}<input type="file" id="dLoad" accept=".json,application/json" hidden></label>
        </div>
        <div id="oldData"></div>
        <div class="hint">🔒 ${t('dataFileWarn')}</div>
      </div>` : ''}`;

    $$('[data-e]', app).forEach(el => el.onchange = () => {
      s[el.dataset.e] = el.value;
      if (['surveyId', 'layout'].includes(el.dataset.e)) s.header = null; // re-decide header default
      this.draw(app);
    });
    $$('[data-c]', app).forEach(el => el.onchange = () => { s[el.dataset.c] = el.checked; this.draw(app); });

    const markCopied = () => {
      if (!s.onlyNew) return;
      const m = this.marks(s.layout); list.forEach(r => m.add(r.id)); this.saveMarks(s.layout, m);
    };
    const copyBtn = $('#eCopy');
    if (copyBtn) copyBtn.onclick = async () => {
      const text = this.toTSV(rows);
      try { await navigator.clipboard.writeText(text); }
      catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      toast(t('copiedRows', { n: dataRows }), 'success');
      markCopied();
      s.header = false; // next time, append below without the header
      setTimeout(() => this.draw(app), 1500);
    };
    const csvBtn = $('#eCsv');
    if (csvBtn) csvBtn.onclick = () => downloadCSV(rows, (survey ? sTitle(survey) : 'responses') + '-' + Agg.dayKey(new Date()) + '.csv');
    const reset = $('#eReset');
    if (reset) reset.onclick = e => {
      e.preventDefault();
      if (!confirm(t('resetMarksConfirm'))) return;
      localStorage.removeItem('svp_exported_' + s.layout); s.header = null; this.draw(app);
    };

    const down = $('#dDown');
    if (down) down.onclick = async () => {
      try {
        const data = await API.call('exportAll', { responses: $('#dResp').checked });
        const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `sarthi-data-${State.user.username}-${Agg.dayKey(new Date())}.json`;
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      } catch (e) { handleError(e); }
    };
    const oldBox = $('#oldData');
    if (oldBox && !localStorage.getItem('svp_old_sent')) readOldDeviceData().then(old => {
      if (!old || !((old.surveys || []).length || (old.responses || []).length)) return;
      oldBox.innerHTML = `<div class="note" style="margin-top:.8rem">${t('oldDataFound', { s: (old.surveys || []).length, r: (old.responses || []).length, u: (old.staff || []).length })}
        <div style="margin-top:.5rem"><button class="btn primary sm" id="oldSend">${t('oldDataBtn')}</button></div></div>`;
      $('#oldSend').onclick = async () => {
        try {
          const res = await API.call('importAll', { data: { ...old, app: 'sarthi-survey', version: 1 } });
          localStorage.setItem('svp_old_sent', new Date().toISOString());
          toast(t('oldDataDone') + ' – ' + t('importDone', { r: res.responses, s: res.surveys, u: res.staff, v: res.places }), 'success');
          await bootstrap(); AnalyticsView.stale = true; this.render(app);
        } catch (e) { handleError(e); }
      };
    });
    const load = $('#dLoad');
    if (load) load.onchange = async () => {
      const res = await importDataFile(load.files[0]);
      if (res) { await bootstrap(); AnalyticsView.stale = true; this.render(app); }
    };
  }
};

/** Read a data file chosen by the user and merge it into this device. Returns the summary or null. */
async function importDataFile(file) {
  if (!file) return null;
  try {
    const data = JSON.parse(await file.text());
    const res = await API.call('importAll', { data });
    toast(t('importDone', { r: res.responses, s: res.surveys, u: res.staff, v: res.places }), 'success');
    return res;
  } catch (e) {
    if (e instanceof SyntaxError || (e && e.code === 'VALIDATION')) toast(t('importBad'), 'error'); else handleError(e);
    return null;
  }
}
