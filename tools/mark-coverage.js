#!/usr/bin/env node
/* @family. — tools/mark-coverage.js HOW MUCH OF THE LIBRARY THE ONE MARKER MARKS (docs/derive.md "One marker"): over the held questions
   (data-private/questions.json, never in CI; LIB_ROOT names where it is), each `rule:` type in an accept, how many the engine reads
   (js/mark-levels.js markRule_) and how many of those score their own key or accept full marks; and the questions no code can mark yet (a rule
   of a type not read), the gaps. Run by hand: `node tools/mark-coverage.js [type]` lists that type's misses. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..');
const box = { module: undefined, WORDS_FILE: {}, TASK_KINDS: { answers: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')).qengine.answers.details } };
vm.runInNewContext(['js/shared-marking.js', 'js/mark-levels.js', 'js/mark-words.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + '\nthis.R = markRule_; this.O = markRulesOf_; this.S = markRuleSelf_; this.T = markTypeRule_; this.E = markExprKey_; this.L = markLeadIn_; this.ST = markStepsOf_; this.W = markWordsMark_; this.F = markKeyFirm_;', box);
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
/* EACH MARK ONE STEP (js/mark-levels.js markStepsOf_): multi-mark questions whose scheme codes are method and accuracy marks, how many split into steps. */
{ const pub = {}; JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')).forEach(q => { pub[q.row_id] = q; }); let coded = 0, split = 0;
  Object.keys(lib).forEach(id => { const of = Number((pub[id] || {}).marks), k = String(lib[id].answer || ''); if (!(of > 1) || !/\b[MPA]\d\b/.test(k)) return; coded++; if (box.ST(k, of)) split++; });
  console.log('  steps     ' + coded + ' multi-mark questions with M/P/A codes: ' + split + ' split into one step per mark, the rest whole-answer marked'); }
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
