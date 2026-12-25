/* @family. — tools/lib/mark-import.js THE ONE WOOD CHIPPER'S MARKING STEP (owner, 7 Dec; docs/derive.md "One marker"): at import, a question
   that carries no `rule:` gets the one its type gives (markRows `type` rows, by its id) or, with no scheme key, the key computed from its
   own words (markRows `compute` rows), written into its `accept` as data. The site's own marker code decides both (js/mark-levels.js
   markTypeRule_), so the import and the card never differ. A scheme fed in later keeps its own rules: they refine, never get replaced.
   Pure: tools/content.js `keys` runs it on every imported row. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
let M = null;
function marker() {
  if (M) return M;
  const box = { WORDS_FILE: {} }, read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  vm.runInNewContext(read('js/shared-marking.js') + '\n' + read('js/mark-levels.js') + '\nthis.T = markTypeRule_; this.K = markKeyed_;', box);
  return (M = { T: box.T, K: box.K, D: { rows: require('./marking-rows.js')(read) } });
}
/* THE RULE A ROW GETS AT IMPORT: '' where it has one already or nothing decides one. */
function ruleAtImport(row) {
  if (!row || /(^|\|)\s*rule:(?!\s*ft\b)/i.test(String(row.accept || ''))) return ''; /* (a follow-through rule adds to the type's rule, never stands for it) */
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
/* A HANDWRITTEN ANSWER, TAKEN ONLY WHERE THE SITE'S OWN WORKING AGREES (owner, 8 Dec: never a wrong score; 14 Dec hard rule: no AI, and a read
   only where it agrees with the site's own working; data/settings/sources.json `solutions.read: "handwritten"`, read by tools/hand-read.py):
   the ink above a question's answer line, read twice from two preprocessings, becomes the key only where a read equals the key the site
   computed from the question's own numbers. Where both reads agree on a number that is NOT its computed key, neither stands ("can not be
   marked yet"): one of them is wrong and nothing says which. With nothing computed, no read is ever a key. Returns { rule, answer, why }. */
const HAND_NUM = /^-?\d+(?:\.\d+)?$/;
const handOf = s => String(s || '').replace(/[\u2212\u2013\u2014]/g, '-').replace(/\s+/g, '').replace(/^[a-z]=/i, '');
/* a question whose answer is a number: none that asks for an expression, a reason, a drawing or a form other than a number */
const wantsNumber = row => !/\b(?:simplify|expand|factori[sz]e|express|expression|explain|show that|give a reason|reason|draw|plot|sketch|complete|prove|describe|make \w+ the subject|inequalit|ratio|formula|write down an? (?:equation|expression|rule)|nth term|coordinates?|vector|tick|circle|shade|which)\b/i
  .test(String(row && row.html || '').replace(/<[^>]+>/g, ' '));
/* TWO ENGINES (trust "engines"; owner: a stronger open-source handwriting reader, trusted only if never wrong on a gold set): reads[2] is
   the handwriting engine's (TrOCR), reads[0..1] tesseract's. The engine's read is taken as it is (spaces out, a thousands comma out); a
   tesseract read only by the shapes it is known to confuse (S 5, O 0, l | I 1, Z 2, B 8, a dash or comma between digits as the point).
   Where the two engines, which share no code or model, read the same number, that number is the key; where they differ, nothing. A small
   separate mark (a written decimal point) the agreed number has no point or sign for, and it is not taken. */
const HAND_SHAPES = { S: '5', s: '5', O: '0', o: '0', D: '0', l: '1', I: '1', '|': '1', ']': '1', '[': '1', Z: '2', z: '2', B: '8' };
const engineOf = s => { const t = handOf(s).replace(/·/g, '.'); return /^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(t) ? t.replace(/,/g, '') : t; };
const tessOf = s => handOf(s).replace(/[SsOoDlI|\][Zz B]/g, c => HAND_SHAPES[c] || c).replace(/(\d)[-,·](?=\d)/g, '$1.');
const sameNum = (a, b) => HAND_NUM.test(a) && HAND_NUM.test(b) && +a === +b && a.replace(/^-?0+(?=\d)/, '') === b.replace(/^-?0+(?=\d)/, '');
function enginesAgree(h) {
  const r = (h && h.reads) || [], e = engineOf(r[2]);
  if (r.length < 3 || !HAND_NUM.test(e) || !r.slice(0, 2).some(t => sameNum(tessOf(t), e))) return '';
  if ((h.specks || 0) > (e.match(/[.-]/g) || []).length) return '';
  return e;
}
/* A HAND KEY AS THE ONE MARKER READS IT: a whole number or a short decimal is the number itself; a long decimal (an iteration's 0.7577088, the
   writer's own cut) is met by any answer that is the same number to the places it gives, three significant figures at least (markTests_ `near`) */
const handRule = v => 'rule: count 1, each ' + ((v.split('.')[1] || '').length > 3 ? 'near ' : 'eq ') + v;
function handKey(row, h, rule, trust) {
  const reads = Array.isArray(h) ? h : (h && h.reads) || [], hh = Array.isArray(h) ? { reads: h } : h || {};
  const r = reads.map(handOf), num = r.filter(s => HAND_NUM.test(s)).concat(reads[2] != null ? [engineOf(reads[2])].filter(s => HAND_NUM.test(s)) : []), twice = r.length >= 2 && r[0] === r[1] && HAND_NUM.test(r[0]);
  const comp = /^rule: count 1, each eq (-?[\d.]+(?:e-?\d+)?)$/.exec(String(rule || ''));
  if (comp) { const v = +comp[1], is = s => Math.abs(+s - v) <= 1e-9 * Math.max(1, Math.abs(v));
    if (num.some(is)) return { rule, answer: String(v), why: 'read agrees with its computed key' };
    if (twice || enginesAgree(hh)) return { rule: '', answer: '', why: 'read as ' + (enginesAgree(hh) || r[0]) + ' but its computed key is ' + v + ': neither stands' };
    return { rule, answer: '', why: 'read does not agree; its computed key stands' }; }
  if (rule) return { rule, answer: '', why: 'its own rule stands' };
  /* NOTHING COMPUTED: a read stands only where the source trusts two engines agreeing (owner, 14 Dec hard rule: a handwritten read only where
     it is checked; owner, later: a stronger open-source reader, trusted only if never wrong on a gold set, tools/checks/hand-gold.js), on a
     question whose answer is a number */
  /* (not on a question of money: a pound sign written before the answer reads as a digit to both engines alike, "£24.50" as 824.50) */
  const money = /[£$€]|\b(?:pence|cost|price|pounds?|dollars?|euros?)\b/i.test(String(row && row.html || '').replace(/<[^>]+>/g, ' '));
  const e = (trust || []).includes('engines') && wantsNumber(row) && !money ? enginesAgree(hh) : '';
  if (e) return { rule: handRule(e), answer: e, why: 'two engines read the same number' };
  return { rule: '', answer: '', why: r.some(Boolean) ? 'nothing computed, and the engines do not agree' : 'nothing read' };
}
/* THE SHEET'S HANDWRITTEN ANSWERS (tools/hand-read.py; the sheet's own PDF gives the question numbers and where its answer lines are), read once a file and kept beside it (<pdf>.hand.json): [{q, k, reads}]; null where the
   reader can not run here (no tesseract), so the sheet comes as it did, unmarked where nothing else decides */
/* a kept read is used only when made by today's reader (`v` 2: the handwriting engine's read beside tesseract's two); an older one is read again */
const HAND_V = 2, handFresh = pdf => { try { return JSON.parse(require('fs').readFileSync(pdf + '.hand.json', 'utf8')).v >= HAND_V; } catch (e) { return false; } };
function handLines(pdf, sheet) {
  const fs = require('fs'), keep = pdf + '.hand.json';
  if (handFresh(pdf)) return JSON.parse(fs.readFileSync(keep, 'utf8')).lines;
  if (!fs.existsSync(pdf) || !fs.existsSync(sheet)) return null;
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
module.exports = { handFresh, enginesAgree, handRule, markable, ruleAtImport, rulesAtImport, sheetRule, handKey, handLines, handFor, wantsNumber };
