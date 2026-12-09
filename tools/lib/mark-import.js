/* @family. — tools/lib/mark-import.js THE ONE WOOD CHIPPER'S MARKING STEP (owner, 7 Dec; docs/derive.md "One marker"): at import, a question
   that carries no `rule:` gets the one its type gives (marking.json `type` rows, by its id) or, with no scheme key, the key computed from its
   own words (marking.json `compute` rows), written into its `accept` as data. The site's own marker code decides both (js/mark-levels.js
   markTypeRule_), so the import and the card never differ. A scheme fed in later keeps its own rules: they refine, never get replaced.
   Pure: tools/content.js `keys` runs it on every imported row. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
let M = null;
function marker() {
  if (M) return M;
  const box = { WORDS_FILE: {} }, read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  vm.runInNewContext(read('js/shared-marking.js') + '\n' + read('js/mark-levels.js') + '\nthis.T = markTypeRule_; this.K = markKeyed_;', box);
  return (M = { T: box.T, K: box.K, D: { rows: JSON.parse(read('data/settings/marking.json')) } });
}
/* THE RULE A ROW GETS AT IMPORT: '' where it has one already or nothing decides one. */
function ruleAtImport(row) {
  if (!row || /(^|\|)\s*rule:/i.test(String(row.accept || ''))) return '';
  const m = marker(); return m.T(row, m.D) || '';
}
/* CAN THE CODE MARK IT: the site's one decision (js/mark-levels.js markKeyed_), so the importer's count and the card never differ. */
function markable(row) { const m = marker(); return m.K(row, null, m.D); }
/* EACH ROW GIVEN ITS RULE: the rule appended to its accept (`|` between forms). Returns how many were given one. */
function rulesAtImport(rows) {
  let n = 0;
  (rows || []).forEach(r => { const k = r && r.kind; if (k && k !== 'question') return; const rule = ruleAtImport(r); if (!rule) return;
    r.accept = [r.accept, rule].filter(a => a != null && String(a).trim()).join(' | '); n++; });
  return n;
}
/* A WORKSHEET QUESTION'S RULE (data/settings/sources.json, kind worksheet; owner, 8 Dec: never a wrong score): its words as the key reads them -- the
   answer lines ("x = ……", "……cm") and "show your working" left out, a printed power (<sup>2</sup>) and minus sign (−) as typed -- and a key
   computed only where the question is one line: a sum or equation the page set over several lines (a fraction's bar, a power) may have lost
   a part in the reading, so it waits ("can not be marked yet"). Its type's rule (by id) as for any question. */
function sheetRule(row) {
  const P = String(row && row.html || '').split(/<\/p>\s*/).map(p => p.replace(/^\s*<p>/, '')).filter(p => p.trim())
    .filter(p => !/^\s*(?:[a-z]\s*=\s*)?(?:…|\.{3,})[\s….]*(?:[a-z£$%²³]{0,4}\s*)$/i.test(p) && !/^\s*[a-z]\s*=\s*$/i.test(p) && !/^\s*you must show (?:all )?your working\.?\s*$/i.test(p));
  /* (an answer line printed bare, "x =", is no part of the question; a dash set as an en dash, "x – 3", is the minus sign) */
  const html = P.map(p => '<p>' + p.replace(/<sup>\s*(\d)\s*<\/sup>/g, '^$1').replace(/[\u2212\u2013]/g, '-') + '</p>').join('');
  const rule = ruleAtImport(Object.assign({}, row, { html }));
  return /^rule: count \d/.test(rule) && P.length !== 1 ? '' : rule;
}
/* A HANDWRITTEN ANSWER, TAKEN ONLY WHERE IT IS SURE (owner, 8 Dec: never a wrong score; data/settings/sources.json `solutions.read:
   "handwritten"`, read by tools/hand-read.py): the ink above a question's answer line read twice, from two preprocessings. It becomes the key
   only (1) where it equals the key computed from the question's own numbers (two sources, one mechanical), or (2) where there is no computed key
   and both reads are the same plain number for a question that asks for a number, where the source trusts that (`trust` holds "twice"). Where both reads agree on a number that is NOT its computed
   key, neither stands ("can not be marked yet"): one of them is wrong and nothing says which. Anything else changes nothing.
   Returns { rule, answer, why }: the rule the row carries ('' none), the answer read ('' none), and why. */
const HAND_NUM = /^-?\d+(?:\.\d+)?$/;
const handOf = s => String(s || '').replace(/[\u2212\u2013\u2014]/g, '-').replace(/\s+/g, '').replace(/^[a-z]=/i, '');
/* a question whose answer is a number: none that asks for an expression, a reason, a drawing or a form other than a number */
const wantsNumber = row => !/\b(?:simplify|expand|factori[sz]e|express|expression|explain|show that|give a reason|reason|draw|plot|sketch|complete|prove|describe|make \w+ the subject|inequalit|ratio|formula|write down an? (?:equation|expression|rule)|nth term|coordinates?|vector|tick|circle|shade|which)\b/i
  .test(String(row && row.html || '').replace(/<[^>]+>/g, ' '));
function handKey(row, reads, rule, specks, trust) {
  const r = (reads || []).map(handOf), num = r.filter(s => HAND_NUM.test(s)), twice = r.length === 2 && r[0] === r[1] && HAND_NUM.test(r[0]);
  /* a small mark apart in the ink (a decimal point written as a dot, "6·5" read "65") the reads did not keep: the reads alone are not sure */
  const dotLost = +specks > 0 && !/\./.test(r[0] || '');
  const comp = /^rule: count 1, each eq (-?[\d.]+(?:e-?\d+)?)$/.exec(String(rule || ''));
  if (comp) { const v = +comp[1], is = s => Math.abs(+s - v) <= 1e-9 * Math.max(1, Math.abs(v));
    if (num.some(is)) return { rule, answer: String(v), why: 'read agrees with its computed key' };
    if (twice) return { rule: '', answer: '', why: 'read twice as ' + r[0] + ' but its computed key is ' + v + ': neither stands' };
    return { rule, answer: '', why: 'read does not agree; its computed key stands' }; }
  if (rule) return { rule, answer: '', why: 'its own rule stands' };
  /* the second way is the source's to allow (`solutions.trust` holds "twice"): two reads by one engine are not two sources */
  if (twice && trust && !trust.includes('twice')) return { rule: '', answer: '', why: 'read twice alike, but this source trusts only its computed keys' };
  if (twice && dotLost) return { rule: '', answer: '', why: 'read twice alike, but a mark apart in the ink (a decimal point?) is not in the read' };
  if (twice && wantsNumber(row)) return { rule: 'rule: count 1, each eq ' + +r[0], answer: r[0], why: 'read twice alike, a number' };
  return { rule: '', answer: '', why: twice ? 'read twice alike, but the question asks for no number' : r.some(Boolean) ? 'reads differ or are no number' : 'nothing read' };
}
/* THE SHEET'S HANDWRITTEN ANSWERS (tools/hand-read.py; the sheet's own PDF gives the question numbers and where its answer lines are), read once a file and kept beside it (<pdf>.hand.json): [{q, k, reads}]; null where the
   reader can not run here (no tesseract), so the sheet comes as it did, unmarked where nothing else decides */
function handLines(pdf, sheet) {
  const fs = require('fs'), keep = pdf + '.hand.json';
  if (fs.existsSync(keep)) return JSON.parse(fs.readFileSync(keep, 'utf8')).lines;
  const r = require('child_process').spawnSync('python3', [path.join(ROOT, 'tools', 'hand-read.py'), pdf, sheet], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
    input: require('./pdf-text.js').pdftotext(sheet, ['-bbox'], { quiet: true, maxBuffer: 1 << 28 }) }); /* the sheet's words with positions, by the one PDF-to-text path */
  if (r.status) { console.log('hand-read: ' + path.basename(pdf) + ' not read (' + String(r.stderr || r.error || '').trim().split('\n').pop() + ')'); return null; }
  fs.writeFileSync(keep, r.stdout); return JSON.parse(r.stdout).lines;
}
/* EACH QUESTION'S READS ({reads, specks}): its answer lines in order against its parts in order (by place: "3", "3a", "3b"); a question whose number of answer
   lines is not its number of parts takes none (a line for working, a part with no line: which read is whose is not sure) */
function handFor(got, lines) {
  const by = {}, out = new Map(); (lines || []).forEach(l => (by[l.q] = by[l.q] || []).push(l));
  const parts = {}; (got || []).forEach(g => { const q = parseInt(String(g.place), 10); if (q) (parts[q] = parts[q] || []).push(g); });
  Object.keys(parts).forEach(q => { const L = by[q] || []; if (L.length === parts[q].length) parts[q].forEach((g, i) => out.set(g.id, L[i])); });
  return out;
}
module.exports = { markable, ruleAtImport, rulesAtImport, sheetRule, handKey, handLines, handFor, wantsNumber };
