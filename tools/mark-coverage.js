#!/usr/bin/env node
/* @family. — tools/mark-coverage.js HOW MUCH OF THE LIBRARY THE ONE MARKER MARKS (docs/derive.md "One marker"): over the held questions
   (data-private/questions.json, never in CI; LIB_ROOT names where it is), each `rule:` type in an accept, how many the engine reads
   (js/mark-levels.js markRule_) and how many of those score their own key or accept full marks; and the questions no code can mark yet (a rule
   of a type not read), the gaps. Run by hand: `node tools/mark-coverage.js [type]` lists that type's misses. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..');
const box = { module: undefined, WORDS_FILE: {}, TASK_KINDS: { answers: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')).qengine.answers.details } };
vm.runInNewContext(['js/shared-marking.js', 'js/mark-levels.js', 'js/mark-words.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + '\nthis.WK = markWorkSteps_; this.MM = markMethod_; this.SC = markScheme_; this.R = markRule_; this.O = markRulesOf_; this.S = markRuleSelf_; this.T = markTypeRule_; this.E = markExprKey_; this.L = markLeadIn_; this.ST = markStepsOf_; this.W = markWordsMark_; this.F = markKeyFirm_;', box);
const D = { rows: require('./lib/marking-rows.js')(f => fs.readFileSync(path.join(ROOT, f), 'utf8')), freq: new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/word-freq.json'), 'utf8')).words.map((w, i) => [w, i])) };
/* LEVELS AND PEEL mark an essay, not a key: one is markable when its type's rule set is held (its own scheme text is no essay to score). */
const ESSAY = { levels: 1, peel: 1 };
const lib = JSON.parse(fs.readFileSync(path.join(process.env.LIB_ROOT || ROOT, 'data-private/questions.json'), 'utf8'));
const by = {}, miss = {}; let ruled = 0, gaps = 0, full = 0;
Object.keys(lib).forEach(id => { const x = lib[id], rules = box.O(x); if (!rules.length) return; ruled++;
  /* its own forms: the key's words before its explanation, the key, each accept that is not a rule */
  const forms = [String(x.answer || '').split(/&mdash;|—/)[0], x.answer].concat(String(x.accept || '').split('|').filter(a => !/^\s*rule:/i.test(a))).filter(f => f && String(f).trim());
  let read = false, ok = false;
  rules.forEach(r => { const t = /rule:\s*([a-z]+)/i.exec(r)[1].toLowerCase(), s = by[t] = by[t] || { rules: 0, read: 0, full: 0 }; s.rules++;
    const got = forms.map(f => box.R(r, ESSAY[t] ? 'An answer.' : f, x, '|', D, '')); if (!got.length || got[0] === null) return; s.read++; read = true;
    if (ESSAY[t] || got.some(g => g && g.marks >= g.of)) { s.full++; ok = true; } else (miss[t] = miss[t] || []).push(id + '  ' + r.slice(0, 120)); });
  if (!rules.some(r => box.S(r, x, null, D))) gaps++; else full++; });
console.log('one marker: ' + Object.keys(lib).length + ' questions; ' + ruled + ' carry rules: ' + full + ' fully markable by the engine, ' + gaps +
  ' gaps (no rule scores its own key: they say "Can not be marked yet")');
Object.keys(by).sort((a, b) => by[b].rules - by[a].rules).forEach(t => console.log('  ' + t.padEnd(9) + String(by[t].rules).padStart(6) + ' rules, ' + String(by[t].read).padStart(6) + ' read, ' + String(by[t].full).padStart(6) + ' score their key'));
/* ALGEBRA BY ITS TYPE (js/mark-levels.js markAlgebraKey_): simplify, expand and factorise questions that carry no rule, given `rule: simplest` from
   their own expression (where a scheme key is held, only where it is equal and in that form), each scoring its own key. */
{ let asked = 0, given = 0, self = 0, keyless = 0; const src = {};
  Object.keys(lib).forEach(id => { const x = lib[id]; if (!/^\s*(?:simplify|expand|factori[sz]e|multiply out)\b/i.test(String(x.html || '').replace(/<[^>]+>|&nbsp;/g, ' '))) return; asked++;
    const s = id.split('-').slice(0, 2).join('-'), b = src[s] = src[s] || [0, 0]; b[0]++; if (box.O(x).length) return; const r = box.T(x, D); if (!/^rule: simplest /.test(r || '')) return;
    given++; if (x.answer == null) keyless++; if (box.S(r, x, null, D)) { self++; b[1]++; } });
  console.log('  algebra   ' + asked + ' simplify/expand/factorise questions: ' + given + ' given rule: simplest by their type (' + keyless + ' with no key), ' + self + ' score their key; by source ' +
    Object.keys(src).map(k => k + ' ' + src[k][1] + '/' + src[k][0]).join(', ')); }
/* AN EXPRESSION OR NTH TERM ASKED FOR (js/mark-levels.js markExprKey_): keyed questions given `rule: simplest tidy K`, any equal simplified form. */
{ let given = 0, self = 0; const src = {};
  Object.keys(lib).forEach(id => { const x = lib[id]; if (box.O(x).length) return; const r = box.E(x, D); if (!r) return; given++;
    const s = id.split('-').slice(0, 2).join('-'); src[s] = (src[s] || 0) + 1; if (box.S(r, x, null, D)) self++; });
  console.log('  expression ' + given + ' expression and nth-term questions given rule: simplest tidy from their key, ' + self + ' score their key; by source ' +
    Object.keys(src).map(k => k + ' ' + src[k]).join(', ')); }
/* EACH MARK ONE STEP (js/mark-levels.js markStepsOf_, markWorkedOf_, markMethod_): every multi-mark question, by how the one marker gives its
   marks: by step (a scheme split one calculation per mark, or its worked values each a step), by feature (levels, points, a written scheme's words,
   a drawing's features), or still whole-answer (and why). Calibrated: the scheme's own working with a wrong last line earns its steps through the
   one marker, never full marks. */
{ const pub = {}; JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')).forEach(q => { pub[q.row_id] = q; });
  const mark = require('./checks/key-self.js').marker(f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const c = { total: 0, split: 0, worked: 0, method: 0, feature: 0, whole: 0 }, why = {}, maths = { total: 0, step: 0 }, cal = { n: 0, ok: 0, full: 0 }, bad = [];
  Object.keys(lib).forEach(id => { const of = Number((pub[id] || {}).marks), x = lib[id], k = x.answer; if (!(of > 1)) return; c.total++;
    const isMaths = /^Q-(1MA1|9MA0|8300|1CM|AQA-83|STA)|^Q\d/.test(id); if (isMaths) maths.total++;
    const rules = box.O(x), say = r => { why[r] = (why[r] || 0) + 1; c.whole++; };
    if (k != null && box.ST(k, of)) { c.split++; if (isMaths) maths.step++; return; }
    const W = k != null && box.WK(k, of, x.html);
    if (W) { const work = W.map(w => w.calc || w.alg || w.exact != null ? w.says : w.says.slice(2)).join(', ') + ', so 0.123', r = mark.crit(Object.assign({}, x, { marks: of, lib_has: 'answer' }), work); cal.n++;
      if (r && r.marks >= of) cal.full++;
      if (r && r.marks === Math.min(W.length, of - 1) && r.missed.length + r.met.length === W.length) { cal.ok++; c.worked++; if (isMaths) maths.step++; return; }
      if (bad.length < 15) bad.push(id + ' got ' + (r && r.marks) + ' want ' + Math.min(W.length, of - 1)); } /* its values held, but the one marker reads it another way first (a level, a rule): counted below */
    if (k != null && box.MM(k, '', of)) { c.method++; if (isMaths) maths.step++; return; }
    if (x.draw_answer || rules.some(r => /rule:\s*(levels|peel|points|accuracy|length|quote)\b/i.test(r)) || x.mark_words || (k != null && box.SC(k, of))) { c.feature++; return; }
    if (rules.length) return say('marked by its own rule (a set, an order, an expression): whole answer by design');
    if (k == null) return say('no key held');
    const t = String(k).replace(/<[^>]+>/g, ' ');
    if (!/&mdash;|—/.test(k)) return say('a key with no worked line: no step to read');
    if (!/=/.test(t.split(/&mdash;|—/).slice(1).join(' '))) { if (/[a-z]{4,}/i.test(t)) { c.feature++; return; } return say('a worked line with no value reached'); } /* words with no values: the written marker reads its features */
    const w = t.split(/&mdash;|—/).slice(1).join(' ');
    if (/\d\s*(?:<[^>]+>)*\s*[a-z]\b|\([a-z]|[a-z]\s*[+−-]\s*\d/i.test(w)) return say('algebra working: its steps are expressions, marked whole by the algebra marker (equal and simplified)');
    if (/&radic;|&#8731;|√|∛|sin|cos|tan|log|ln\b/.test(w)) return say('a surd, root or function in the working: no plain value to check');
    say('one written step: every value is given in the question or is the key'); });
  console.log('  steps     ' + c.total + ' multi-mark questions: ' + (c.split + c.worked + c.method) + ' step-marked (' + c.split + ' split one calculation a mark, ' + c.worked + ' by worked values, ' + c.method + ' by M1 notes), ' +
    c.feature + ' by feature, ' + c.whole + ' still whole-answer; maths ' + maths.step + '/' + maths.total + ' step-marked');
  Object.keys(why).sort((a, b) => why[b] - why[a]).forEach(r => console.log('            ' + String(why[r]).padStart(5) + '  ' + r));
  console.log('  calibrated ' + cal.n + ' worked schemes: the scheme\'s own working with a wrong last line earns its steps through the one marker in ' + cal.ok + ' (the rest are read first by a level, a rule or its algebra), full marks in ' + cal.full + (bad.length ? '; e.g. ' + bad.slice(0, 6).join('; ') : '')); }
/* LEAD-INS (js/shared-marking.js markLeadIn_): the words before a question's parts, a 5-a-day's lead line: not questions, so never unmarked. */
{ const has = i => i in lib; let n = 0; const src = {}; Object.keys(lib).forEach(id => { if (!/^Q/.test(id) || !box.L(id, lib[id], has)) return; n++; const s = id.split('-').slice(0, 3).join('-'); src[s] = (src[s] || 0) + 1; });
  console.log('  lead-ins  ' + n + ' rows are the words before their parts, not questions; by source ' + Object.keys(src).sort((a, b) => src[b] - src[a]).slice(0, 8).map(k => k + ' ' + src[k]).join(', ')); }
/* THE ESSAY LEVELS AGAINST AN EXAMINER: AQA's examiner-marked exemplars (held privately beside the library), each marked by its question's type. */
try { const ex = JSON.parse(fs.readFileSync(path.join(process.env.LIB_ROOT || ROOT, 'data-private/essay-exemplars.json'), 'utf8')).exemplars,
    ins = JSON.parse(fs.readFileSync(path.join(process.env.LIB_ROOT || ROOT, 'data-private/inserts.json'), 'utf8'));
  let n = 0, same = 0, near = 0;
  ex.forEach(e => { const x = lib[e.row], r = x && String(x.accept || '').split('|').find(a => /rule:\s*levels/.test(a)); if (!r) return;
    const src = (ins['INS-AQA-8700-' + e.row.replace(/^Q-/, 'P-').replace(/-[^-]+$/, '')] || {}).source_text || '', m = box.R(r, e.text, x, '|', D, src); if (!m) return;
    n++; const L = m.each[0].level; if (L === e.level) same++; if (Math.abs(L - e.level) <= 1) near++; });
  console.log('  essay levels against ' + n + ' examiner-marked exemplars: ' + same + ' the same level, ' + near + ' within one');
  /* THE WRITTEN MARKER (js/mark-words.js) against the same examiners: its level, and its mark against the exemplar's where one is held */
  let wn = 0, wsame = 0, wnear = 0, mn = 0, mnear = 0;
  ex.forEach(e => { const x = lib[e.row]; if (!x || x.answer == null) return; const r = box.W(x.answer, e.text, Number(x.marks) || 0); if (!r) return;
    if (r.level && e.level != null) { wn++; if (r.level === e.level) wsame++; if (Math.abs(r.level - e.level) <= 1) wnear++; }
    if (e.marks != null) { mn++; if (Math.abs(r.marks - e.marks) <= Math.max(1, r.of / 10)) mnear++; } });
  console.log('  written marker against the exemplars: ' + wn + ' levelled, ' + wsame + ' the same level, ' + wnear + ' within one; ' + mn + ' with marks, ' + mnear + ' within a tenth of the marks (at least one)');
} catch (e) { /* no exemplars held */ }
/* THE WRITTEN MARKER'S REACH: questions whose key is a written scheme (not firm: js/shared-marking.js markKeyFirm_), how many it reads into checkable points */
{ let n = 0, read = 0; Object.keys(lib).forEach(id => { const x = lib[id]; if (x.answer == null || box.F(x.answer, x.accept, '|')) return; n++; if (box.W(x.answer, 'An answer.', Number(x.marks) || 0)) read++; });
  console.log('  written   ' + n + ' questions keyed by a written scheme: ' + read + ' read into checkable points by js/mark-words.js, ' + (n - read) + ' still "Can not be marked yet"'); }
if (process.argv[2]) (miss[process.argv[2]] || []).slice(0, 40).forEach(l => console.log('    ' + l));
/* BY SUBJECT AND BOARD (owner.json "Questions, answers and marking"): every held question with marks, by how the one mark (js/shared-mark-one.js
   markOne_) gives them: by level (a levelled scheme, js/mark-words.js), by step (each M/A/B line or worked value its own mark), by point (a
   written scheme's points), whole answer (a firm key: right is every mark), or not yet ("Can not be marked yet": its own key's words give no
   mark); English long answers and 2–6 mark maths and science parts apart. */
{ const pub = {}; JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')).forEach(q => { pub[q.row_id] = q; });
  const specs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/specs.json'), 'utf8')), byCode = {}; (Array.isArray(specs) ? specs : Object.values(specs)).forEach(s => { byCode[s.code] = s.board + ' ' + s.subject; });
  const one = {}; vm.runInNewContext(['js/shared-lost.js', 'js/shared-marking.js', 'js/mark-levels.js', 'js/mark-words.js', 'js/mark-draw.js', 'js/shared-mark-one.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + '\nthis.M = markOne_; this.K = markCodesOf_; this.WS = mwScheme_;', Object.assign(one, { module: undefined, WORDS_FILE: {} }));
  const A = { key: 'answer', accept: 'accept', or: '|', form: { drawn: 'draw_answer' } }, rows = {}, eng = { n: 0, level: 0, none: 0 }, mid = { n: 0, step: 0, whole: 0, none: 0 };
  Object.keys(lib).forEach(id => { const p = pub[id], of = Number(p && p.marks); if (!(of > 0)) return; const x = Object.assign({}, lib[id], { marks: of }), k = x.answer;
    const code = (require('./lib/paper-id.js').head(p.paper_id) || [])[2] || id.split('-')[1] || 'own', who = byCode[code] || byCode[String(code).replace(/[A-Z]$/, '')] || (/^R\d{4}$/.test(code) ? 'English reading packs (R0xxx)' : 'code ' + code);
    let how; const S = k != null && one.WS(k, of);
    if (k == null && !x.draw_answer && !box.O(x).length && !box.T(x, D)) how = 'not yet';
    else if (S && S.levels.length) how = 'level';
    else if (k != null && of > 1 && (one.K(k, of) || box.ST(k, of) || box.WK(k, of, x.html) || box.MM(k, '', of))) how = 'step';
    else if (x.draw_answer) how = 'drawn';
    else if (k != null && !box.F(k, x.accept, '|')) how = 'point';
    else how = 'whole';
    if (how !== 'not yet' && how !== 'drawn') { let r; try { r = one.M(x, String(box.F(k, x.accept, '|') ? String(k).split(/&mdash;|—/)[0].replace(/<[^>]+>/g, ' ') : 'An answer.'), 'sent', A, D); } catch (e) { r = { ok: null }; } if (r.ok === null && how === 'whole') how = 'not yet'; }
    const b = rows[who] = rows[who] || { n: 0, level: 0, step: 0, point: 0, whole: 0, drawn: 0, 'not yet': 0 }; b.n++; b[how]++;
    if (/English/.test(who) && of >= 4) { eng.n++; if (how === 'level') eng.level++; if (how === 'not yet') eng.none++; }
    if (/Math|Physics|Chemistry|Biology|Science|code (?:1MA1|1CM|STA|\d{4}$)/.test(who) && of >= 2 && of <= 6) { mid.n++; if (how === 'step' || how === 'level') mid.step++; else if (how === 'not yet') mid.none++; else mid.whole++; } });
  console.log('  by subject and board (held questions with marks): level / step / point / whole answer / drawn / not yet');
  Object.keys(rows).sort((a, b) => rows[b].n - rows[a].n).forEach(w => { const r = rows[w]; console.log('    ' + w.padEnd(34) + String(r.n).padStart(5) + ':' + ['level', 'step', 'point', 'whole', 'drawn', 'not yet'].map(h => String(r[h]).padStart(5)).join('')); });
  console.log('  English long answers (4+ marks): ' + eng.n + ', ' + eng.level + ' by level, ' + eng.none + ' not yet; maths and science 2–6 mark parts: ' + mid.n + ', ' + mid.step + ' by step or level, ' + mid.whole + ' whole-answer or by point, ' + mid.none + ' not yet'); }
