/* Charts (dependency-free HTML/SVG so they work offline) + analytics aggregation. */
const Viz = {
  /** Horizontal ranked bars. items: [{name, value, tip?}] ; denom for % (optional) */
  hbars(items, { denom, limit = 15, unit = '' } = {}) {
    if (!items.length) return `<p class="muted small">${t('noData')}</p>`;
    let list = items;
    if (items.length > limit) {
      const rest = items.slice(limit - 1).reduce((a, b) => a + b.value, 0);
      list = [...items.slice(0, limit - 1), { name: t('others') + ` (${items.length - limit + 1})`, value: rest }];
    }
    const max = Math.max(...list.map(i => i.value), 1);
    return `<div class="hbars viz-root">${list.map(i => {
      const pct = denom ? Math.round(i.value / denom * 1000) / 10 : null;
      const valTxt = (Number.isInteger(i.value) ? i.value : i.value.toFixed(1)) + unit + (pct !== null ? ` · ${pct}%` : '');
      const tip = i.tip || `<b>${esc(i.name)}</b><br>${valTxt}`;
      return `<div class="hbar" data-tip="${esc(tip)}">
        <span class="name" title="${esc(i.name)}">${esc(i.name)}</span>
        <span class="track"><span class="bar" style="width:calc(${(i.value / max * 100).toFixed(2)}% - 4.5rem)"></span><span class="val">${valTxt}</span></span>
      </div>`;
    }).join('')}</div>`;
  },

  /** Placeholder for a column chart, drawn after it is in the DOM (needs real width). */
  columnsHost(points) {
    return `<div class="cols-host viz-root" data-points="${esc(JSON.stringify(points))}"></div>`;
  },

  drawColumns(host) {
    const pts = JSON.parse(host.dataset.points || '[]');
    if (!pts.length) { host.innerHTML = `<p class="muted small">${t('noData')}</p>`; return; }
    const W = Math.max(host.clientWidth, 280), H = 190, padL = 30, padB = 24, padT = 8;
    const max = Math.max(...pts.map(p => p.value), 1);
    const step = Math.max(1, Math.ceil(max / 4));
    const top = step * 4;
    const plotW = W - padL - 4, plotH = H - padB - padT;
    const slot = plotW / pts.length;
    const bw = Math.max(2, Math.min(28, slot - 2)); // 2px surface gap between bars
    const y = v => padT + plotH - (v / top) * plotH;
    let s = `<svg class="cols" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">`;
    for (let g = 0; g <= 4; g++) {
      const v = g * step, yy = y(v);
      s += `<line class="gridline" x1="${padL}" x2="${W}" y1="${yy}" y2="${yy}"/><text class="axis-t" x="${padL - 6}" y="${yy + 4}" text-anchor="end">${v}</text>`;
    }
    const labelEvery = Math.ceil(pts.length / Math.floor(plotW / 52));
    pts.forEach((p, i) => {
      const x = padL + i * slot + (slot - bw) / 2;
      const h = Math.max(p.value ? 2 : 0, (p.value / top) * plotH);
      const r = Math.min(4, bw / 2, h);
      const yy = padT + plotH - h;
      // bar with rounded data-end (top) anchored to baseline
      const path = h > 0 ? `M${x},${padT + plotH} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + bw - r} Q${x + bw},${yy} ${x + bw},${yy + r} V${padT + plotH} Z` : '';
      s += `<g data-tip="${esc(`<b>${esc(p.label)}</b><br>${p.value}`)}"><rect class="hit" x="${padL + i * slot}" y="${padT}" width="${slot}" height="${plotH}"/>${path ? `<path class="colbar" d="${path}"/>` : ''}</g>`;
      if (i % labelEvery === 0) s += `<text class="axis-t" x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${esc(p.short || p.label)}</text>`;
    });
    s += `<line x1="${padL}" x2="${W}" y1="${padT + plotH}" y2="${padT + plotH}" stroke="#bdbdbd"/></svg>`;
    host.innerHTML = s;
  },

  drawAll(root) { root.querySelectorAll('.cols-host').forEach(h => Viz.drawColumns(h)); },

  /** Sequential (one hue, light->dark) fill for a 0..1 share */
  seq(share) {
    const steps = ['#ffffff', 'var(--seq-1)', 'var(--seq-2)', 'var(--seq-3)', 'var(--seq-4)', 'var(--seq-5)', 'var(--seq-6)'];
    const i = share <= 0 ? 0 : Math.min(6, 1 + Math.floor(share * 6));
    return { bg: steps[i], fg: i >= 4 ? '#fff' : 'var(--ink)' };
  },

  initTips() {
    const tip = document.getElementById('vizTip');
    const show = (el, x, y) => {
      tip.innerHTML = el.getAttribute('data-tip'); tip.hidden = false;
      const r = tip.getBoundingClientRect();
      tip.style.left = Math.min(window.innerWidth - r.width - 8, x + 14) + 'px';
      tip.style.top = Math.max(8, y - r.height - 10) + 'px';
    };
    document.addEventListener('mousemove', e => {
      const el = e.target.closest && e.target.closest('[data-tip]');
      if (el) show(el, e.clientX, e.clientY); else tip.hidden = true;
    });
    document.addEventListener('touchstart', e => {
      const el = e.target.closest && e.target.closest('[data-tip]');
      if (el) { const p = e.touches[0]; show(el, p.clientX, p.clientY); } else tip.hidden = true;
    }, { passive: true });
  }
};

/* ---------------- aggregation helpers ---------------- */
const Agg = {
  countBy(list, fn) {
    const m = new Map();
    list.forEach(r => { const k = fn(r); if (k === '' || k == null) return; m.set(k, (m.get(k) || 0) + 1); });
    return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  },
  dayKey(iso) { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
  timeline(list) {
    if (!list.length) return [];
    const days = list.map(r => Agg.dayKey(r.createdAt)).sort();
    const start = new Date(days[0] + 'T00:00'), end = new Date(days[days.length - 1] + 'T00:00');
    const span = Math.round((end - start) / 86400000) + 1;
    const weekly = span > 62;
    const m = new Map();
    list.forEach(r => {
      let d = new Date(Agg.dayKey(r.createdAt) + 'T00:00');
      if (weekly) d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const k = Agg.dayKey(d); m.set(k, (m.get(k) || 0) + 1);
    });
    const out = [];
    const cur = new Date(start);
    if (weekly) cur.setDate(cur.getDate() - ((cur.getDay() + 6) % 7));
    while (cur <= end) {
      const k = Agg.dayKey(cur);
      out.push({ label: (weekly ? '▸ ' : '') + fmtDate(cur), short: `${cur.getDate()}/${cur.getMonth() + 1}`, value: m.get(k) || 0 });
      cur.setDate(cur.getDate() + (weekly ? 7 : 1));
    }
    return out;
  },
  /** answer values for one question -> array of strings (choice) */
  choiceValues(q, r) {
    const v = r.answers ? r.answers[q.id] : undefined;
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return [];
    return Array.isArray(v) ? v : [String(v)];
  },
  optionList(q, list) {
    const base = q.type === 'yesno' ? ['હા', 'ના'] : [...(q.options || [])];
    list.forEach(r => Agg.choiceValues(q, r).forEach(v => { if (!base.includes(v)) base.push(v); }));
    return base;
  }
};

const displayVal = (q, v) => optLabel(q, v);
const named = (kind, list) => list.map(x => ({ ...x, name: placeName(kind, x.name) }));

/* ---------------- Analytics view ---------------- */
const AnalyticsView = {
  state: { surveyId: '', village: '', clan: '', from: '', to: '', xq: '', xby: 'village' },
  all: [],

  async render(app) {
    app.innerHTML = `<div class="page-head"><div><h1>${t('analytics')}</h1><p>${t('analyticsSub')}</p></div>
      <button class="btn sm" id="anRefresh">↻ ${t('refresh')}</button></div><div id="anBody"><div class="spinner"></div></div>`;
    document.getElementById('anRefresh').onclick = () => this.load(true);
    if (!this.state.surveyId && State.surveys.length === 1) this.state.surveyId = State.surveys[0].id;
    await this.load(false);
  },

  async load(force) {
    try {
      if (force || !this.all.length || this.stale) this.all = await API.call('listResponses', {});
      this.stale = false;
      this.draw();
    } catch (e) { handleError(e); document.getElementById('anBody').innerHTML = `<div class="empty">${t('error')}</div>`; }
  },

  filtered() {
    const s = this.state;
    return this.all.filter(r =>
      (!s.surveyId || r.surveyId === s.surveyId) &&
      (!s.village || r.village === s.village) &&
      (!s.clan || r.clan === s.clan) &&
      (!s.from || Agg.dayKey(r.createdAt) >= s.from) &&
      (!s.to || Agg.dayKey(r.createdAt) <= s.to));
  },

  draw() {
    const body = document.getElementById('anBody');
    if (!body) return;
    const s = this.state;
    const list = this.filtered();
    const survey = State.surveys.find(x => x.id === s.surveyId);
    const villages = [...new Set([...State.villages.map(v => v.name), ...this.all.map(r => r.village)])].filter(Boolean);
    const clans = [...new Set([...State.clans.map(c => c.name), ...this.all.map(r => r.clan)])].filter(Boolean).sort();
    const today = Agg.dayKey(new Date());
    const byVillage = Agg.countBy(list, r => r.village);
    const byClan = Agg.countBy(list, r => r.clan);
    const byStaff = Agg.countBy(list, r => r.staff).map(x => ({ ...x, name: personName(x.name, (list.find(r => r.staff === x.name) || {}).staffName) }));

    const noClan = isVillageSurvey(survey); // village surveys have no family / clan
    if (noClan) { s.clan = ''; if (s.xby === 'clan') s.xby = 'village'; }
    body.innerHTML = `
      <div class="filters card">
        <label class="field"><span class="lbl">${t('survey')}</span>
          <select data-f="surveyId"><option value="">${t('allSurveys')}</option>${State.surveys.map(x => `<option value="${x.id}" ${x.id === s.surveyId ? 'selected' : ''}>${esc(sTitle(x))}</option>`).join('')}</select></label>
        <label class="field"><span class="lbl">${t('village')}</span>
          <select data-f="village"><option value="">${t('all')}</option>${villages.map(v => `<option value="${esc(v)}" ${v === s.village ? 'selected' : ''}>${esc(placeName('villages', v))}</option>`).join('')}</select></label>
        ${noClan ? '' : `<label class="field"><span class="lbl">${t('clan')}</span>
          <select data-f="clan"><option value="">${t('all')}</option>${clans.map(v => `<option value="${esc(v)}" ${v === s.clan ? 'selected' : ''}>${esc(placeName('clans', v))}</option>`).join('')}</select></label>`}
        <label class="field"><span class="lbl">${t('from')}</span><input type="date" data-f="from" value="${s.from}"></label>
        <label class="field"><span class="lbl">${t('to')}</span><input type="date" data-f="to" value="${s.to}"></label>
      </div>

      <div class="kpis">
        ${kpi(list.length, t('kpiResponses'))}
        ${kpi(list.filter(r => Agg.dayKey(r.createdAt) === today).length, t('kpiToday'))}
        ${kpi(byVillage.length, t('kpiVillages'))}
        ${noClan ? '' : kpi(byClan.length, t('kpiClans'))}
      </div>

      <div class="grid grid-2">
        <div class="card chart-card"><h3>${t('byVillage')}</h3><div class="sub">${t('count')} · % ${t('total')}</div>${Viz.hbars(named('villages', byVillage), { denom: list.length })}</div>
        ${noClan ? '' : `<div class="card chart-card"><h3>${t('byClan')}</h3><div class="sub">${byClan.length > 15 ? t('topN', { n: 14 }) + ' + ' + t('others') : t('count') + ' · % ' + t('total')}</div>${Viz.hbars(named('clans', byClan), { denom: list.length })}</div>`}
        <div class="card chart-card"><h3>${t('overTime')}</h3><div class="sub">${t('perDay')}</div>${Viz.columnsHost(Agg.timeline(list))}</div>
        <div class="card chart-card"><h3>${t('byStaff')}</h3><div class="sub">${t('count')}</div>${Viz.hbars(byStaff, { denom: list.length })}</div>
      </div>

      <h2 style="margin-top:1.6rem">${t('questionAnalysis')}</h2>
      ${survey ? this.crossTab(survey, list) + this.questionCards(survey, list) : `<div class="card empty">${t('pickSurveyForQ')}</div>`}
    `;
    body.querySelectorAll('[data-f]').forEach(el => el.onchange = () => { s[el.dataset.f] = el.value; if (el.dataset.f === 'surveyId') s.xq = ''; this.draw(); });
    body.querySelectorAll('[data-x]').forEach(el => el.onchange = () => { s[el.dataset.x] = el.value; this.draw(); });
    const exp = document.getElementById('xExport');
    if (exp) exp.onclick = () => downloadCSV(this._xRows, 'comparison.csv');
    Viz.drawAll(body);
  },

  crossTab(survey, list) {
    const s = this.state;
    const qs = survey.questions.filter(q => ['radio', 'dropdown', 'yesno', 'checkbox'].includes(q.type));
    if (!qs.length) return `<div class="card muted">${t('noChoiceQ')}</div>`;
    if (!qs.some(q => q.id === s.xq)) s.xq = qs[0].id;
    const q = qs.find(x => x.id === s.xq);
    const keyFn = { village: r => r.village, clan: r => r.clan, staff: r => r.staff }[s.xby];
    const showName = k => s.xby === 'staff' ? personName(k) : placeName(s.xby === 'village' ? 'villages' : 'clans', k);
    const groups = Agg.countBy(list, keyFn).slice(0, 40);
    const opts = Agg.optionList(q, list);
    const rows = groups.map(g => {
      const rs = list.filter(r => keyFn(r) === g.name);
      const cells = opts.map(o => rs.filter(r => Agg.choiceValues(q, r).includes(o)).length);
      const none = rs.filter(r => !Agg.choiceValues(q, r).length).length;
      return { name: g.name, n: rs.length, cells, none };
    });
    const totals = opts.map((o, i) => rows.reduce((a, r) => a + r.cells[i], 0));
    const totalN = rows.reduce((a, r) => a + r.n, 0);
    const byLabel = { village: t('village'), clan: t('clan'), staff: t('staff') }[s.xby];
    this._xRows = [[byLabel, t('total'), ...opts.map(o => displayVal(q, o))], ...rows.map(r => [showName(r.name), r.n, ...r.cells])];
    const cell = (c, n) => {
      const share = n ? c / n : 0, col = Viz.seq(share);
      return `<td class="cell" style="background:${col.bg};color:${col.fg}" data-tip="${esc(`<b>${Math.round(share * 100)}%</b> (${c}/${n})`)}">${Math.round(share * 100)}%<small>${c}</small></td>`;
    };
    return `<div class="card">
      <div class="row" style="justify-content:space-between;align-items:flex-start">
        <div><h3 style="margin:0">${t('crossTab')}</h3><div class="muted small">${t('crossTabSub')}</div></div>
        <button class="btn sm" id="xExport">⬇ ${t('export')}</button>
      </div>
      <div class="filters" style="margin:.8rem 0">
        <label class="field" style="grid-column:span 2"><span class="lbl">${t('pickQuestion')}</span>
          <select data-x="xq">${qs.map(x => `<option value="${x.id}" ${x.id === q.id ? 'selected' : ''}>${esc(qLabel(x))}</option>`).join('')}</select></label>
        <label class="field"><span class="lbl">${t('compareBy')}</span>
          <select data-x="xby">${(isVillageSurvey(survey) ? ['village', 'staff'] : ['village', 'clan', 'staff']).map(k => `<option value="${k}" ${k === s.xby ? 'selected' : ''}>${{ village: t('village'), clan: t('clan'), staff: t('staff') }[k]}</option>`).join('')}</select></label>
      </div>
      ${rows.length ? `<div class="table-wrap"><table class="heat">
        <thead><tr><th>${esc(byLabel)}</th><th class="num">${t('total')}</th>${opts.map(o => `<th class="num">${esc(displayVal(q, o))}</th>`).join('')}<th class="num">${t('noAnswer')}</th></tr></thead>
        <tbody>${rows.map(r => `<tr><td><b>${esc(showName(r.name))}</b></td><td class="num">${r.n}</td>${r.cells.map(c => cell(c, r.n)).join('')}<td class="num muted">${r.none || ''}</td></tr>`).join('')}</tbody>
        <tfoot><tr><th>${t('total')}</th><th class="num">${totalN}</th>${totals.map(c => cell(c, totalN)).join('')}<th></th></tr></tfoot>
      </table></div>
      <div class="legend-seq">0% ${['#fff', 'var(--seq-1)', 'var(--seq-2)', 'var(--seq-3)', 'var(--seq-4)', 'var(--seq-5)', 'var(--seq-6)'].map(c => `<span class="sw" style="background:${c};border:1px solid var(--line)"></span>`).join('')} 100% · ${t('rowPctNote')}</div>`
        : `<p class="muted">${t('noData')}</p>`}
    </div>`;
  },

  questionCards(survey, list) {
    const cards = survey.questions.map((q, i) => {
      const answered = list.filter(r => Agg.choiceValues(q, r).length);
      let inner = '';
      if (['radio', 'dropdown', 'yesno', 'checkbox'].includes(q.type)) {
        const items = Agg.optionList(q, list).map(o => ({ name: displayVal(q, o), value: answered.filter(r => Agg.choiceValues(q, r).includes(o)).length }));
        if (q.type !== 'checkbox') items.sort((a, b) => b.value - a.value);
        inner = Viz.hbars(items, { denom: answered.length || 1, limit: 12 });
      } else if (q.type === 'number') {
        const nums = answered.map(r => Number(r.answers[q.id])).filter(n => !isNaN(n));
        const sum = nums.reduce((a, b) => a + b, 0);
        const fmt = n => (Math.round(n * 10) / 10).toLocaleString('en-IN');
        inner = nums.length ? `<div class="stat-row">
            <div><div class="v">${fmt(sum / nums.length)}</div><div class="k">${t('avg')}</div></div>
            <div><div class="v">${fmt(Math.min(...nums))}</div><div class="k">${t('min')}</div></div>
            <div><div class="v">${fmt(Math.max(...nums))}</div><div class="k">${t('max')}</div></div>
            <div><div class="v">${fmt(sum)}</div><div class="k">${t('sum')}</div></div></div>
          <div class="sub" style="margin-top:.8rem">${t('avg')} · ${t('village')}</div>
          ${Viz.hbars(named('villages', Agg.countBy(answered, r => r.village).map(g => {
            const vs = answered.filter(r => r.village === g.name).map(r => Number(r.answers[q.id])).filter(n => !isNaN(n));
            return { name: g.name, value: vs.reduce((a, b) => a + b, 0) / (vs.length || 1), tip: `<b>${esc(placeName('villages', g.name))}</b><br>${t('avg')}: ${fmt(vs.reduce((a, b) => a + b, 0) / (vs.length || 1))} (n=${vs.length})` };
          })).sort((a, b) => b.value - a.value))}` : `<p class="muted small">${t('noData')}</p>`;
      } else if (q.type === 'phone') {
        inner = '';
      } else {
        const latest = [...answered].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
        inner = latest.length ? `<div class="sub">${t('latestAnswers')}</div><ul class="text-answers">${latest.map(r => `<li>${esc(String(r.answers[q.id]))} <span class="muted small">— ${esc(placeName('villages', r.village))}</span></li>`).join('')}</ul>` : '';
      }
      return `<div class="card chart-card"><h3>${i + 1}. ${esc(qLabel(q))}</h3>
        <div class="sub">${t('t_' + q.type)} · ${t('answered')}: ${answered.length}/${list.length}</div>${inner}</div>`;
    });
    return `<div class="grid grid-2" style="margin-top:1rem">${cards.join('')}</div>`;
  }
};

function kpi(v, k) { return `<div class="kpi"><div class="v">${Number(v).toLocaleString('en-IN')}</div><div class="k">${k}</div></div>`; }
