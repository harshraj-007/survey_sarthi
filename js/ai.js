/*
 * AI helper: builds a prompt to paste into any AI chat (ChatGPT, Gemini, Claude...)
 * and turns the pasted reply back into survey questions.
 * Accepts JSON (preferred) or a plain numbered list, so it works even if the AI ignores the format.
 */
const QUESTION_TYPES = ['text', 'paragraph', 'number', 'radio', 'checkbox', 'dropdown', 'yesno', 'date', 'phone'];
const CHOICE_TYPES = ['radio', 'checkbox', 'dropdown'];

const AI = {
  buildPrompt({ topic, count, lang }) {
    const both = lang !== 'gu' && lang !== 'en';
    const langLine = {
      gu: 'Write every question and option in simple Gujarati (ગુજરાતી) that rural villagers easily understand.',
      en: 'Write every question and option in simple English.'
    }[lang] || 'Write every question and option in simple Gujarati (ગુજરાતી) that rural villagers easily understand, AND give an English translation of each in "q_en" and "options_en" (same order as "options").';
    const example = both
      ? `[
  {"q": "Gujarati question", "q_en": "English translation", "type": "yesno", "required": true},
  {"q": "Gujarati question", "q_en": "English translation", "type": "radio", "options": ["Gujarati option 1", "Gujarati option 2"], "options_en": ["English option 1", "English option 2"], "required": true}
]`
      : `[
  {"q": "question text", "type": "yesno", "required": true},
  {"q": "question text", "type": "radio", "options": ["option 1", "option 2"], "required": true}
]`;
    return `You are helping an NGO in rural Gujarat, India, that helps poor and rural families get the government benefits (yojana) they are eligible for. Field staff will ask these questions face-to-face and fill the answers on a phone.

Create about ${count} survey questions on this topic: "${topic}"

Rules:
- ${langLine}
- Do NOT ask for village name, family/clan (surname) or head of family name – these are already collected.
- Prefer closed questions (yes/no, single choice, multiple choice, number) so the answers can be counted and compared between villages.
- Keep each question short and respectful.

Reply with ONLY a JSON array (no explanation), in this exact format:
${example}

Allowed values for "type":
text (short answer), paragraph (long answer), number, radio (choose one), checkbox (choose many), dropdown (choose one from a long list), yesno, date, phone (mobile number).
Give "options" only for radio, checkbox and dropdown.`;
  },

  normType(raw, hasOptions) {
    const s = String(raw || '').toLowerCase().replace(/[\s_\-\/]+/g, '');
    const map = [
      [/^(multiplechoice|mcq|singlechoice)$/, 'radio'],
      [/^(yesno|yn|boolean|bool|હાના|હા\/ના|yes)/, 'yesno'],
      [/(checkbox|checkboxes|multiselect|multiple(choice)?s?select|many|multi|એકથીવધુ)/, 'checkbox'],
      [/(dropdown|select|list|ડ્રોપડાઉન)/, 'dropdown'],
      [/(radio|singlechoice|single|mcq|multiplechoice|choice|option|એકવિકલ્પ)/, 'radio'],
      [/(paragraph|long|textarea|essay|લાંબો)/, 'paragraph'],
      [/(number|numeric|integer|int|count|સંખ્યા)/, 'number'],
      [/(date|તારીખ)/, 'date'],
      [/(phone|mobile|tel|contact|મોબાઇલ)/, 'phone'],
      [/(text|short|string|ટૂંકો)/, 'text']
    ];
    for (const [re, t] of map) if (re.test(s)) return t;
    return hasOptions ? 'radio' : 'text';
  },

  normalize(item) {
    if (typeof item === 'string') item = { q: item };
    const label = String(item.q ?? item.question ?? item.label ?? item.text ?? item.title ?? '').trim();
    if (!label) return null;
    let options = item.options ?? item.choices ?? item.answers ?? [];
    if (typeof options === 'string') options = options.split(/[,\n|]/);
    options = options.map(o => String(typeof o === 'object' ? (o.label ?? o.text ?? o.value ?? '') : o).trim()).filter(Boolean);
    let type = this.normType(item.type ?? item.answerType ?? item.kind, options.length > 0);
    if (CHOICE_TYPES.includes(type) && options.length < 2) type = 'text';
    if (!CHOICE_TYPES.includes(type)) options = [];
    const label_en = String(item.q_en ?? item.question_en ?? item.label_en ?? item.english ?? item.en ?? '').trim();
    let options_en = item.options_en ?? item.choices_en ?? item.optionsEn ?? [];
    if (typeof options_en === 'string') options_en = options_en.split(/[,\n|]/);
    options_en = CHOICE_TYPES.includes(type) ? options.map((_, i) => String(options_en[i] ?? '').trim()) : [];
    if (!options_en.some(Boolean)) options_en = [];
    return { label, label_en: label_en === label ? '' : label_en, type, options, options_en, required: item.required === undefined ? false : !!item.required && item.required !== 'false' };
  },

  parse(text) {
    text = String(text || '').trim();
    if (!text) return [];
    // 1) JSON somewhere in the text (AI often wraps it in ```json fences)
    const fenced = text.replace(/```(?:json)?/gi, '');
    const candidates = [];
    const a = fenced.indexOf('['), b = fenced.lastIndexOf(']');
    if (a >= 0 && b > a) candidates.push(fenced.slice(a, b + 1));
    const c = fenced.indexOf('{'), d = fenced.lastIndexOf('}');
    if (c >= 0 && d > c) candidates.push(fenced.slice(c, d + 1));
    for (const cand of candidates) {
      try {
        let data = JSON.parse(cand.replace(/,\s*([\]}])/g, '$1')); // tolerate trailing commas
        if (!Array.isArray(data)) data = data.questions || data.survey?.questions || data.items || [];
        const out = data.map(x => this.normalize(x)).filter(Boolean);
        if (out.length) return out;
      } catch { /* try next */ }
    }
    // 2) Plain-text list
    return this.parseText(text);
  },

  /*
   * Plain text format, e.g.
   *   1. કુટુંબ પાસે રેશન કાર્ડ છે? [હા/ના] *
   *   2. રેશન કાર્ડનો પ્રકાર *
   *      - APL
   *      - BPL
   *   3. કઈ યોજનાઓનો લાભ મળે છે? [એકથી વધુ]
   *      a) PM કિસાન
   *      b) વિધવા સહાય
   */
  parseText(text) {
    const out = [];
    let cur = null;
    const optRe = /^\s*(?:[-•*▪◦○●□☐]|\(?[a-hA-Hક-ઘ]\s*[\)\.]|\(\s*\)|\[\s*\])\s+(.+)$/;
    const qRe = /^\s*(?:(?:Q|પ્ર|પ્રશ્ન)?\s*\.?\s*[0-9૦-૯]+\s*[\.\):\-]|#+|Q\s*:)\s*(.+)$/i;
    const typeTag = /[\[\(]\s*([^\]\)]{2,30})\s*[\]\)]\s*\*?\s*$/;
    const typeWords = /(yes|no|હા|ના|number|સંખ્યા|multi|many|એકથી|single|choice|એક વિકલ્પ|dropdown|date|તારીખ|phone|mobile|મોબાઇલ|text|ટૂંકો|લાંબો|paragraph|long|short|checkbox|radio)/i;
    const push = () => { if (cur) { const n = this.normalize(cur); if (n) out.push(n); } };
    for (let raw of text.split(/\r?\n/)) {
      const line = raw.replace(/\*\*/g, '').trimEnd();
      if (!line.trim()) continue;
      const om = line.match(optRe);
      if (om && cur) { cur.options.push(om[1].trim()); continue; }
      const qm = line.match(qRe);
      let label = (qm ? qm[1] : line).trim();
      if (!qm && cur && /^\s/.test(line) && !/[?？]\s*\*?$/.test(label)) {
        cur.options.push(label); continue; // indented line under a question = option
      }
      push();
      let required = false, type = '';
      if (/\*\s*$/.test(label)) { required = true; label = label.replace(/\*\s*$/, '').trim(); }
      const tm = label.match(typeTag);
      if (tm && typeWords.test(tm[1])) {
        type = /હા|yes/i.test(tm[1]) && /ના|no/i.test(tm[1]) ? 'yesno' : tm[1];
        label = label.replace(typeTag, '').trim();
      }
      if (/\*\s*$/.test(label)) { required = true; label = label.replace(/\*\s*$/, '').trim(); }
      cur = { q: label, type, options: [], required };
    }
    push();
    return out;
  }
};
