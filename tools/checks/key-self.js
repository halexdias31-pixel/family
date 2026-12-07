/* @family. — tools/checks/key-self.js A KEY SCORES ITSELF (owner, 7 Dec: Edexcel June 2024 1H Q1 was thought marked wrong): every form a question's
   key declares typed (each accept that is not a rule, and the expression of each `rule: expr`/`rule: eqn`) is put through the site's own marker
   (js/shared-marking.js, js/mark-levels.js, js/learn.js learnCheck_/learnCriteria_) and must get full marks. Made-up rows always: equivalent forms
   of 4n - 3 score, 4n + 1 and n = 4n - 3 do not, a worked answer's bullets never take marks from its own accept. Where the private words are held
   (data-private/questions.json, never in CI), every held question too. Planted: the expr rule blind, the bullets overriding the accept, the
   spoiled n = 4n - 3 let through. And each rule type of the one marker (js/mark-levels.js markRule_: points, count, lowest, mixed, standard,
   set, ordered, sum) scores a right answer and refuses a wrong one, each with its rule planted blind. because: owner */
'use strict';
const vm = require('vm');
const A = { key: 'answer', accept: 'accept', or: '|' };
const Q1 = { marks: 2, answer: '<b>4<i>n</i> &minus; 3</b> &mdash; B2, oe.', accept: '4n − 3 | rule: expr 4n - 3' };
const ROWS = [
  [Q1, '4n-3', true], [Q1, '4x - 3', true], [Q1, '-3 + 4n', true], [Q1, '4×n − 3', true], [Q1, 'T = 4n - 3', true], [Q1, '4 n - 3', true],
  [Q1, '4n+1', false], [Q1, 'n = 4n - 3', false], [Q1, '4n', false],
  [{ marks: 1, answer: 'x', accept: 'rule: expr 16x^2 - 40x, nobracket' }, '8x(2x - 5)', false],
  [{ marks: 1, answer: 'x', accept: 'rule: expr 16x^2 - 40x, nobracket' }, '-40x + 16x^2', true],
  [{ marks: 1, answer: '<p>100</p><ul><li>Round each size to 1 significant figure: 20 nm and 0.2 nm.</li><li>20 ÷ 0.2 = 100 times larger.</li></ul>', accept: '100 | 100 times' }, '100', true]].concat(
  /* THE ONE MARKER'S RULE TYPES (docs/derive.md "One marker"), each with an answer that scores and one that does not; keys the rule alone holds. */
  [['points max 2; less~reduced sweat~sweating / sweating decreases; [1] heat lost~loss / keeps~retains heat', 2, 'Less sweating so more heat is retained', true, 'It gets hotter', false],
    ['points max 2; noble gases; [2] full outer shell', 2, 'they have a full outer shell', true, 'they are noble', false],
    ['count 2, distinct, each prime over 20 under 40', 1, '23 and 29', true, '23 and 23', false],
    ['count 1, each over 3 under 4', 1, 'about 3.5 kg', true, '3.5 and 3.6', false],
    ['count 2, at 1 over 50.5 under 55.5, at 2 over 124.5 under 129.5', 1, '127°, 53°', true, '53° and 140°', false],
    ['count 3, at 1 eq 0.45, at 2 eq 0.5, at 3 eq 0.55', 1, '45%, 1/2, 0.55', true, '45, 1/2, 0.55', false],
    ['lowest, sum 61/40', 1, '61/40', true, '122/80', false],
    ['mixed, sum 7/3', 1, '2 1/3', true, '7/3', false],
    ['standard 10370', 1, '1.037 × 10^4', true, '10.37 × 10^3', false],
    ['set hhh/hht/hth/htt/thh/tht/tth/ttt, spell h~heads t~tails', 1, 'HHH, HHT, HTH, HTT, THH, THT, TTH, TTT', true, 'HHH, HHT, HTH, HTT', false],
    ['ordered', 1, 'B → A → E → C', true, 'A, B, E, C', false, 'B, A, E, C'],
    ['sum 3.21, from 2/1/1/50p/20p/1p/1p', 1, '£2, £1, 20p, 1p', true, '£2, £1, 10p, 10p, 1p', false]]
    .flatMap(([r, m, yes, y, no, n, key]) => { const q = { marks: m, answer: key || 'see the scheme', accept: (key ? key + ' | ' : '') + 'rule: ' + r }; return [[q, yes, y], [q, no, n]]; }));
function marker(read, plant) {
  const L = read('js/learn.js');
  const grab = n => { const i = L.search(new RegExp('^(const ' + n + ' =|function ' + n + '\\()', 'm')); if (i < 0) return '';
    let j = L.indexOf('\n', i); while (j !== -1 && !/^(const |function |\/\*|let |document\.|\[)/.test(L.slice(j + 1, j + 12))) j = L.indexOf('\n', j + 1); return L.slice(i, j); };
  let mk = read('js/shared-marking.js'), crit = grab('learnCriteria_');
  if (plant === 'blind') mk = mk.replace('function markExprSame_(given, rule) {', 'function markExprSame_(given, rule) { return false;');
  if (plant === 'loose') mk = mk.replace('if (!K.lhs && G.lhs && g.vars.indexOf(G.lhs) !== -1) return false;', '');
  let lv = read('js/mark-levels.js');
  const P2 = { points: ['if (hit) { got += weight;', 'if (true) { got += weight;'], count: ["ok = ok && nums.length === +m[1];", ''], at: ['ok = ok && fit(0, new Set());', ''],
    lowest: ['return f ? markGcd_(+f[1], +f[2]) === 1', 'return f ? true'], set: ['const ok = got.length === want.length &&', 'const ok ='],
    ordered: ['k.every((t, i) => t.join', 'k.some((t, i) => t.join'], standard: ['Math.abs(+s[1]) >= 10) return false;', '!s) return false;'], sumfrom: ['if (i < 0) ok = false; else { left.splice(i, 1); sum += v; }', 'sum += v;'] };
  if (P2[plant]) lv = lv.replace(P2[plant][0], P2[plant][1]);
  if (plant === 'bullets') crit = crit.replace(/\n\s*if \(typed\.trim\(\) && learnCheck_\(x, typed\.split\('\\n'\)\[0\]\)\) return [^\n]*/, '');
  const box = { module: undefined, WORDS_FILE: {} };
  vm.runInNewContext(mk + '\n' + lv + '\nconst learnAsk_ = x => (' + JSON.stringify(A) + '); const learnDrawKey_ = x => null;\n' +
    ['learnPlain_', 'learnCheck_'].map(grab).join('\n') + '\n' + crit +
    '\nthis.mark = (x, g) => { const C = learnCriteria_(x, g), of = Number(x.marks) || 1; if (C === null) return null; if (C) return C.marks >= C.of; return learnCheck_(x, g); };', box);
  return box.mark;
}
/* the forms a key declares typed: its accepts, and each rule's expression (its words after the first comma dropped). */
const formsOf = x => String(x.accept == null ? '' : x.accept).split('|').map(s => s.trim()).filter(Boolean)
  .map(a => /^rule:/i.test(a) ? ((/^rule:\s*(?:expr|eqn)\s+([^,]*)/i.exec(a) || [])[1] || '').trim() : a).filter(Boolean);
function faults(read, plant, library) {
  let mark; try { mark = marker(read, plant); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const out = [];
  ROWS.forEach(([x, g, want]) => { if (mark(x, g) !== want) out.push(JSON.stringify(g) + (want ? ' is not full marks' : ' is full marks') + ' against ' + JSON.stringify(x.accept)); });
  if (library) Object.keys(library).forEach(id => { const x = Object.assign({ marks: 1 }, library[id]);
    if (x.answer == null || x.draw_answer) return;
    formsOf(x).forEach(g => { const r = mark(x, g); if (r === false) out.push(id + ': its own form ' + JSON.stringify(g) + ' does not score'); }); });
  return out;
}
const held = read => { try { return JSON.parse(read('data-private/questions.json')); } catch (e) { return null; } };
module.exports = {
  fail: 'a key does not score its own forms', pass: 'every key scores its own forms: equivalent expressions score, wrong ones do not',
  run: (read, tracked, plant) => faults(read, plant && plant.p, plant ? null : held(read)),
  breaks: [{ what: 'the expr rule blind', p: 'blind' }, { what: 'a worked answer\'s bullets overriding its accept', p: 'bullets' }, { what: 'n = 4n - 3 let through', p: 'loose' }].concat(
    [['points', 'every point met'], ['count', 'any number of numbers counted'], ['at', 'a number at its place untested'], ['lowest', 'a fraction not in its lowest terms'],
      ['set', 'a set with a repeat'], ['ordered', 'an order ignored'], ['standard', 'standard form unchecked'], ['sumfrom', 'a coin not in the stock']].map(([p, w]) => ({ what: 'the ' + p + ' rule blind: ' + w, p })))
};
if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(process.env.LIB_ROOT && /^data-private\//.test(f) ? process.env.LIB_ROOT : path.join(__dirname, '../..'), f), 'utf8');
  const lib = held(read), f = faults(read, null, lib); f.slice(0, 40).forEach(x => console.error('key-self: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0);
  if (lib) console.log('key-self: ' + Object.keys(lib).length + ' held questions read; ' + f.length + ' fault(s)');
  console.log('key-self: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
