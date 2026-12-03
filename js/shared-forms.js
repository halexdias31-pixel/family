/* @family. — js/shared-forms.js FORM GAPS, CLASHES, PHONE, HANDLE AND EMAIL: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should (least work: time spent on work that helps nobody is taken from what should asks) */
/* ---------- from js/form.js ---------- */
/* WHAT A FORM STILL LACKS (job G: one form engine): its kind's form `gaps` in kinds.json, each a `say` and `all` (or `any` of lists) of "field:test". */
/* The phone asks it before sending and the backend again on receipt (this same code, with FORM_GAPS). */
const FORM_TESTS = {
  filled: v => String(v == null ? '' : v).trim() !== '',
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim()),
  postcode: v => /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i.test(String(v || '').trim()),
  isodate: v => /^\d{4}-\d\d-\d\d$/.test(String(v || '').trim()),
  image: v => /^data:image\//i.test(String(v || '')),
  pics: v => [].concat(v || []).some(x => /^data:image\//i.test(String(x || ''))),
  yes: v => v === true || /^true$/i.test(String(v || '')),
  yesno: v => /^(yes|no)$/i.test(String(v || '').trim()),
  rate: v => Number(v) > 0 && isFinite(Number(v)), /* because: keeper (a positive amount of money, nothing more) */
};
function formGaps_(gaps, body) {
  const ok = t => { const [f, test] = t.split(':'); return FORM_TESTS[test](body[f]); };
  return (gaps || []).filter(g => !(g.any ? g.any.some(l => l.every(ok)) : (g.all || []).every(ok))).map(g => g.say);
}
/* ONE CLASH RULE (owner, 26 Nov: the timetable as a tool, no double-booking): a kind's kinds.json `clash` names its id, name, days, start, end */
/* and term fields; an item sharing a day with another row whose times cross (17:00–18:00 then 18:00–19:00 is fine), the same term or either */
/* without one, is refused with the clash named. The phone asks it (storeWrite_), the backend again (items.gs itemWrite_; this same code). */
const CLASH_DAYS = MON_FIRST_.map(d => d.toLowerCase());
function clashDays_(v) {
  const s = String(v == null ? '' : v).toLowerCase(), out = [];
  if (/\b(daily|every ?day)\b/.test(s)) return [0, 1, 2, 3, 4, 5, 6];
  const day = w => { w = w.replace(/[^a-z]/g, '').replace(/(..)s$/, '$1'); return w.length < 2 ? -1 : CLASH_DAYS.findIndex(d => d.indexOf(w) === 0); };
  s.replace(/\s*(?:-|–|\bto\b)\s*/g, '-').split(/[\s,;/&+]+|\band\b/).filter(Boolean).forEach(t => {
    if (/^weekdays?$/.test(t)) { out.push(0, 1, 2, 3, 4); return; }
    if (/^weekends?$/.test(t)) { out.push(5, 6); return; }
    const [a, b] = t.split('-').map(day);
    if (a < 0) return;
    if (b == null || b < 0) { out.push(a); return; }
    for (let i = a; ; i = (i + 1) % 7) { out.push(i); if (i === b) break; }
  });
  return out.filter((d, i) => out.indexOf(d) === i);
}
function clashMin_(v) {
  const m = String(v == null ? '' : v).trim().toLowerCase().match(/^(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]) % (m[3] ? 12 : 24);
  if (m[3] === 'pm') h += 12;
  return h * 60 + Number(m[2] || 0);
}
function clashOf_(rule, item, rows) {
  if (!rule || !item) return '';
  const days = clashDays_(item[rule.days]), s = clashMin_(item[rule.start]), e = clashMin_(item[rule.end]);
  if (!days.length || s == null || e == null) return '';
  const term = x => String(x == null ? '' : x).trim().toLowerCase(), t = term(item[rule.term]), id = String(item[rule.id] == null ? '' : item[rule.id]);
  const hm = n => fmtTime_(Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')); /* because: persons+world:cldr (a person reads best in their own language) */
  for (const r of rows || []) {
    if (id && String(r[rule.id]) === id) continue;
    const rs = clashMin_(r[rule.start]), re = clashMin_(r[rule.end]), rt = term(r[rule.term]);
    if (rs == null || re == null || !(s < re && rs < e) || (t && rt && t !== rt)) continue;
    const d = clashDays_(r[rule.days]).find(x => days.indexOf(x) !== -1);
    if (d == null) continue;
    const name = String(r[rule.name] == null ? '' : r[rule.name]).trim() || 'another session';
    return 'Overlaps ' + fmtWhen_(new Date(2024, 0, 1 + d), { weekday: 'long' }) /* 1 Jan 2024 was a Monday. because: world:standards */ + ' ' + hm(rs) + '–' + hm(re) + ' with ' + name + '.';
  }
  return '';
}
/* ONE PHONE, HANDLE AND EMAIL RULE (unify lane D, 21 Nov): the site and the backend (this same code) read and refuse by these alone; tools/one-contact.js fails a second copy. */
/* THE CODES OFFERED, the first the default: constants.gs PHONE_CODES on the backend, get-start's `phoneCodes` on the site. */
function phoneCodes_() {
  const c = typeof PHONE_CODES !== 'undefined' ? PHONE_CODES : (typeof DATA !== 'undefined' && DATA ? DATA.phoneCodes : null);
  return Array.isArray(c) && c.length ? c : ['+44'];
}
/* THE PHONE CELL AS TWO BOXES (code, number). */
/* because: world:standards (phone numbers as country code and number (E.164)) */
function phoneOut(cellValue) {
  const codes = phoneCodes_();
  let v = String(cellValue == null ? '' : cellValue).trim().replace(/^00/, '+');
  if (!v) return { phone_cc: codes[0], phone_no: '' };
  if (v[0] === '+') {
    const digits = v.slice(1).replace(/\D/g, '');
    const cc = codes.filter(c => digits.indexOf(c.slice(1)) === 0).sort((a, b) => b.length - a.length)[0];
    if (cc) return { phone_cc: cc, phone_no: v.replace(/^\+\s*/, '').replace(new RegExp('^' + cc.slice(1)), '').trim() };
    const m = v.match(/^\+(\d{1,4})\s*(.*)$/);
    return { phone_cc: m ? '+' + m[1] : codes[0], phone_no: m ? m[2].trim() : v };
  }
  return { phone_cc: codes[0], phone_no: v.replace(/^0(?=\d)/, '') };
}
/* TWO BOXES BACK AS ONE CELL: digits and spaces, a code typed twice dropped, one trunk 0 off (Italy keeps it). */
function phoneIn(fields) {
  const t = x => String(x == null ? '' : x).trim();
  const cc = /^\+\d{1,4}$/.test(t(fields.phone_cc)) ? t(fields.phone_cc) : phoneCodes_()[0];
  let no = t(fields.phone_no);
  const ccd = cc.slice(1);
  if (/^(\+|00)/.test(no)) no = no.replace(/^(\+|00)\s*/, '').replace(new RegExp('^' + ccd + '\\s*'), '');
  no = no.replace(/[^\d ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (cc !== '+39') no = no.replace(/^0(?=\d)/, '');
  return no ? cc + ' ' + no : '';
}
/* A HANDLE: 3 to 30, a letter first, then letters, numbers, _ and -. As typed (no @, lower case), and as meant (look-alike digits folded). */
const HANDLE_SHAPE = /^[a-z][a-z0-9_-]{2,29}$/;
const handleTyped_ = v => String(v == null ? '' : v).trim().replace(/^@/, '').toLowerCase();
function handleFold_(v) {
  return String(v == null ? '' : v).toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a')
    .replace(/5/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/9/g, 'g');
}
