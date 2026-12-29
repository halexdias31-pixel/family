/* @family. — tools/checks/wrong-awards.js NO WRONG AWARD, OF ANY KEY TYPE (owner, hard rule: "Never a wrong score: Can not be marked yet
   instead"; 14 Dec: 35 + 1, -(3) and 61 or 75 were each marked right). Every key is worked on so the answer is surely wrong: (K) + 1, 2(K),
   (K)^2, -(K), K or 7.123 for a number, a unit or algebra; not K and K or something else for words. Each must not be marked right by the one
   marker (js/mark-levels.js markAnswer_): wrong, or "Can not be marked yet", never right. Made-up questions of every key type always (each
   also scoring its own key, so a marker that marks nothing does not pass); where the private words are held (data-private/questions.json,
   never in CI), every held question too. A ratchet at 0: WRONG_AWARDS never rises.
   Planted: the key's number among others, a sign the number lost, a range taking any number in it, algebra's key words over its value,
   a form held inside a longer answer. because: owner */
'use strict';
const vm = require('vm');
const WRONG_AWARDS = 0;
const PLANTS = {
  among: [0, s => s.replace('? markNumOnly_(g, +p)', '? markNums_(g).some(n => Math.abs(n - +p) < 1e-9)')],
  sign: [0, s => s.replace("(g.match(/-/g) || []).length === (n[0] < 0 ? 1 : 0)", 'true')],
  range: [0, s => s.replace('const n = markOneNum_(g); return n !== null && (!lo || n >= +lo[1]) && (!hi || n <= +hi[1]); }', 'return markNums_(g).some(n => (!lo || n >= +lo[1]) && (!hi || n <= +hi[1])); }')],
  algebra: [1, s => s.replace('if (Q && Q.marks === 0) return false;', '')],
  bracket: [1, s => s.replace('markOpen_(l.slice(0, i)) > 0 ? null : ', '')],
  deny: [1, s => s.replace(/\n  \|\| \[\.\.\.String\(g\)\.matchAll\(MARK_DENY_ALL_\)\][^\n]*;/, ';')],
  head: [1, s => s.replace(' && markOpen_(m[1]) <= 0', '')],
  form: [0, s => s.replace(" && !/[\\d+×÷*\\/^√π()=-]/.test(g.split(p).join(' '))", '')],
};
function load(read, plant) {
  const P = PLANTS[plant], f = [read('js/shared-marking.js'), read('js/mark-levels.js')]; if (P) f[P[0]] = P[1](f[P[0]]);
  const box = { WORDS_FILE: {}, module: undefined }; vm.runInNewContext(f.join('\n') + '\nthis.M = markAnswer_; this.P = markPlain_;', box);
  return { M: box.M, P: box.P, D: { rows: require('../lib/marking-rows.js')(read) } };
}
const A = { key: 'answer', accept: 'accept', or: '|' };
const MADE = [
  { html: '<p>Work out the mean</p>', answer: '<b>6</b> &mdash; 42 ÷ 7.', accept: '6 | 6.0' },
  { html: '<p>How far did the car go?</p>', answer: '<b>35 m</b> &mdash; 7 × 5.', accept: '35 | 35 m' },
  { html: '<p>Work out 3 − 8</p>', answer: '<b>&minus;5</b>', accept: '-5' },
  { html: '<p>Work out f(<i>x</i>) + g(<i>x</i>)</p>', answer: '2<i>x</i> + 2' },
  { html: '<p>Write down the square root of 48</p>', answer: '6.93 (√48)' },
  { html: '<p>Name the part of the cell where respiration happens.</p>', answer: '<b>mitochondria</b>', accept: 'mitochondria | mitochondrion' },
  { html: '<p>Which graph shows this? Write the letter.</p>', answer: '<b>C</b>', accept: 'C' },
  { html: '<p>Write down two multiples of 4.</p>', answer: '<b>4 and 8</b> &mdash; any two.', accept: '4, 8 | rule: count 2, distinct, each mult 4 over 0' },
  { html: '<p>Write down a whole number between 60 and 70.</p>', answer: 'Any whole number from 61 to 69', accept: '65 | rule: count 1, each over 60 under 70 mult 1' },
  { html: '<p>Factorise 6<i>x</i> + 3</p>', answer: '3(2x + 1)', accept: 'rule: simplest factorise 6x + 3' },
  { html: '<p>Find the highest common factor (HCF) of 12 and 20</p>', answer: null },
  /* the held classes, made up (29 Dec: 438 held wrong awards): an equation key wrapped, 2(x = 9); a denial of a key's words, not red giant; a point moved; a bracket cut at "using" */
  { html: '<p>Solve &nbsp; <i>x</i> &minus; 3 = 6</p>', answer: '<b><i>x</i> = 9</b> &mdash; Add 3 to both sides.', accept: '9 | x=9 | x = 9' },
  { html: '<p>Which stage comes after the main sequence for this star?</p>', answer: '<b>Red giant</b>', accept: 'Red giant | giant' },
  { html: '<p>Reflect the triangle in the line <i>y</i> = 3. Write down the corners of the image.</p>', answer: 'corners at (1, 2), (1, 5) and (3, 5)' },
  { html: '<p>Work out the illuminance.</p>', answer: 'A valid attempt using R = 2840 Ω &mdash; log 2840 = 3.45 (1); E = 132 lx (2).' },
];
const KIND = h => (/^-?[\d.,]+$/.test(h) ? 'number' : /^-?[\d.,]+\s*[a-z%°£]{1,4}\d?$/.test(h) ? 'unit' : /^[a-z]$/.test(h) || /^[a-z][a-z' -]*$/.test(h) ? 'words' : 'maths');
/* a key naming points, (1, 2) and (3, 5), is marked by its points: wrapping it, 2(…), keeps every point and is no surely wrong answer; one point moved is */
const PAIR = /\(\s*([-−]?\d+(?:\.\d+)?)\s*,\s*([-−]?\d+(?:\.\d+)?)\s*\)/;
function wrongs(h) { const P = PAIR.exec(h); if (P) return [h.replace(PAIR, '(' + (+P[1].replace('−', '-') + 1) + ', ' + P[2] + ')'), h.replace(PAIR, '(' + P[1] + ', ' + (+P[2].replace('−', '-') + 7) + ')')];
  return KIND(h) === 'words' ? ['not ' + h, h + ' or something else'] : ['(' + h + ') + 1', '2(' + h + ')', '(' + h + ')^2', '-(' + h + ')', h + ' or 7.123']; }
function count(L, rows, own) {
  let n = 0; const ex = [];
  rows.forEach(([id, x]) => { const k = x.answer == null ? '4' : L.P(String(x.answer).split(/&mdash;|—/)[0]); if (!k || k.length > 40) return;
    if (own && x.answer != null && L.M(x, k, null, A, L.D) !== true && L.M(x, String(x.accept || '').split('|')[0].trim(), null, A, L.D) !== true) ex.push(id + ': its own key is not marked right');
    /* a key whose scheme also accepts its negative (?² = 1/64: ±1/8) has -(K) right, not surely wrong */
    const alts = String(x.accept || '').split('|').map(a => a.trim());
    wrongs(k).filter(t => !(t === '-(' + k + ')' && alts.includes('-' + k))).forEach(t => { let r; try { r = L.M(x, t, null, A, L.D); } catch (e) { r = null; } if (r === true) { n++; if (ex.length < 12) ex.push(id + ': ' + JSON.stringify(t) + ' marked right against ' + JSON.stringify(k)); } }); });
  return { n, ex };
}
function faults(read, plant, lib) {
  let L; try { L = load(read, plant); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const out = [], m = count(L, MADE.map((x, i) => ['made ' + (i + 1), x]), true);
  if (m.n) out.push(m.n + ' wrong answers to made-up questions marked right'); out.push(...m.ex);
  if (lib) { const h = count(L, Object.keys(lib).filter(id => lib[id].answer != null && !lib[id].draw_answer).map(id => [id, lib[id]]), false);
    if (h.n > WRONG_AWARDS) out.push(h.n + ' wrong answers to held questions marked right (at most ' + WRONG_AWARDS + ')', ...h.ex); }
  return out;
}
const held = read => { try { return JSON.parse(read('data-private/questions.json')); } catch (e) { return null; } };
module.exports = { fail: 'a surely wrong answer is marked right', pass: 'no surely wrong answer is marked right, for any key type',
  run: (read, tracked, plant) => faults(read, plant && plant.p, plant ? null : held(read)),
  breaks: [{ what: 'the key\'s number among others marked right', p: 'among' }, { what: 'a sign the number lost', p: 'sign' }, { what: 'a range taking any number in it', p: 'range' },
    { what: 'algebra\'s key words over its value', p: 'algebra' }, { what: 'a form held inside a longer answer', p: 'form' },
    { what: 'an equation wrapped, 2(x = 9), marked by its = 9', p: 'bracket' }, { what: 'a denial of the key\'s words, not red giant, marked by giant', p: 'deny' },
    { what: 'an answer cut inside an open bracket at its reason', p: 'head' }] };
