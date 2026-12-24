/* @family. — tools/checks/mark-words.js EVERY WRITTEN ANSWER AND ROUGH SKETCH IS MARKED BY CODE (owner, 24 Dec, owner.json: never AI; not 100%
   accurate, accepted; refined against real mark schemes). js/mark-words.js markWordsMark_ against a calibration table of made-up schemes in
   the exam boards' shapes (bulleted points with "(1)", "/" alternatives, "accept", required quotes, numbers, level bands with indicative
   content), each answer with the marks an examiner would give: agreement must stay at or above the floors below, and the table is printed
   when run by hand (`node tools/checks/mark-words.js`) so the weights in MW_ can be refined. The marker is wired: a question whose key is a
   written scheme is marked through js/mark-levels.js markAnswer_, never "Can not be marked yet". A sketch key naming its shape (turning points,
   region, rising) is marked by js/mark-draw.js markDrawn_ and passes its self-test. Planted: synonyms ignored, the cap removed, function
   words counted, numbers unchecked, quotes unchecked, the levels' measured form ignored, the fallback unwired, a sketch's turning points
   anywhere, a sketch's near miss never tried. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
const FLOOR = { exact: 0.6, near: 0.9 }; /* shares of the table: the same mark, within one mark */
const S1 = '• Water evaporates from the sea (1)<br>• Water vapour condenses to form clouds (1)<br>• Precipitation falls as rain / snow (1)<br>Do not accept steam';
const S2 = 'Any two from: • the cell is large / big (1) • it has a nucleus (1) • it has mitochondria (1)';
const S3 = 'Speed = 12 m/s (1) • distance 240 m (1)';
const S4 = 'Identifies the quotation "a terrible beauty is born" (1); explains that it shows change is both frightening and wonderful (1)';
const S6 = '• a large cell (1)';
const S5 = 'Level 3 (5-6 marks) A detailed explanation, well developed, linking causes. Level 2 (3-4 marks) Some explanation of causes. Level 1 (1-2 marks) Basic statements. '
  + 'Indicative content: • burning fossil fuels releases carbon dioxide • deforestation means fewer trees absorb carbon dioxide • cattle farming produces methane • the greenhouse effect traps heat';
const L5 = 'Burning fossil fuels releases carbon dioxide, which traps heat because of the greenhouse effect. Therefore temperatures rise. Deforestation also means fewer trees absorb carbon dioxide. In addition, cattle farming produces methane, for example in Brazil.';
const TABLE = [ /* [scheme, marks, answer, an examiner's mark, pinned: the code must give exactly that] */
  [S1, 3, 'The sun heats the sea and water evaporates. The vapour condenses into clouds. Then it falls as rain.', 3],
  [S1, 3, 'Water evaporates from the sea and condenses to form clouds.', 2],
  [S1, 3, 'It rains a lot in the clouds.', 0],
  [S1, 3, 'the and of it is', 0],
  [S1, 3, '', 0],
  [S1, 3, 'water from the sea to form as', 0, 1],
  [S6, 1, 'a big cell', 1, 1],
  [S2, 2, 'It is big and has a nucleus.', 2],
  [S2, 2, 'It has mitochondria, a nucleus and it is large.', 2],
  [S2, 2, 'It is green.', 0],
  [S3, 2, 'The speed is 12 m/s and the distance is 240 m', 2],
  [S3, 2, 'The speed is 15 m/s and the distance is 240 m', 1, 1],
  [S4, 2, 'Yeats writes "a terrible beauty is born", which shows the change is frightening but also wonderful.', 2],
  [S4, 2, 'He says beauty is terrible.', 0],
  [S5, 6, L5, 6],
  [S5, 6, 'Fossil fuels are burnt and release carbon dioxide. This traps heat.', 3],
  [S5, 6, 'Pollution is bad for the planet.', 0],
  [S5, 6, 'Cattle farming produces methane.', 1]
];
const LEX = (() => { try { const r = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/english-records.json'), 'utf8')).words; return w => (r[w] || {}).syn || []; } catch (e) { return null; } })();
const PLANTS = {
  syn: ['if (lex) words.forEach', 'if (false) words.forEach'],
  cap: ['return { marks: Math.min(S.of, got), of: S.of, level: 0, met, missed };', 'return { marks: got + 1, of: S.of, level: 0, met, missed };'],
  stop: ["filter(w => w.length > 1 && !MW_STOP.has(w) && !MW_MARKING.has(w))", 'filter(w => w.length > 0)'],
  nums: ['if (!alt.nums.every(', 'if (false && !alt.nums.every('],
  quote: ['if (!alt.quotes.every(', 'if (false && !alt.quotes.every('],
  form: ['const score = MW_.wPoints * Math.min(1, got / need)', 'const score = 1 || MW_.wPoints * Math.min(1, got / need)']
};
function table(read, plant) {
  let src = read('js/mark-words.js'); if (PLANTS[plant]) src = src.replace(PLANTS[plant][0], PLANTS[plant][1]);
  const box = { module: undefined }; vm.runInNewContext(src + '\nthis.M = markWordsMark_;', box);
  return TABLE.map(([s, of, a, want, pin]) => { const r = box.M(s, a, of, LEX); return { got: r ? r.marks : null, want, a, pin }; });
}
function wired(read, plant) {
  let lv = read('js/mark-levels.js'); if (plant === 'unwired') lv = lv.replace("typeof markWordsMark_ !== 'function' ||", 'true ||');
  const box = { module: undefined, WORDS_FILE: {}, TASK_KINDS: { answers: {} } };
  vm.runInNewContext([read('js/shared-marking.js'), lv, read('js/mark-words.js')].join('\n') + '\nthis.M = markAnswer_;', box);
  const A = { key: 'answer', accept: 'accept', or: '|' }, x = { answer: S1, marks: 3, html: 'Describe the water cycle.' };
  return [box.M(x, 'Water evaporates from the sea, condenses into clouds and falls as rain.', 'sent', A, null), box.M(x, 'It is hot.', 'sent', A, null)];
}
let SVG = '<svg viewBox="0 0 200 200">'; for (let i = 0; i <= 10; i++) SVG += '<line x1="' + i * 20 + '" y1="0" x2="' + i * 20 + '" y2="200" stroke-opacity="0.3"/><line x1="0" y1="' + i * 20 + '" x2="200" y2="' + i * 20 + '" stroke-opacity="0.3"/>';
SVG += '</svg>';
const pad = (x, y) => Math.round(x * 100) + ',' + Math.round(1000 - y * 100), curve = f => { const o = []; for (let x = 1; x <= 9; x += 0.25) o.push(pad(x, f(x))); return o.join(' '); };
const KEY = t => JSON.stringify({ one: 1, frame: { is: 'grid', at: 'grid' }, pieces: [Object.assign({ is: 'curve', as: 'sketch' }, t)] });
const cap = x => 8 - 0.375 * (x - 5) * (x - 5);
const SKETCHES = [[{ turns: [[5, 8]] }, cap, 1], [{ turns: [[5, 8]] }, x => 2 + 0.375 * (x - 5) * (x - 5), 0], [{ turns: [[5, 8]] }, x => cap(x - 2), 0],
  [{ test: ['inc'] }, x => x, 1], [{ test: ['inc'] }, x => 10 - x, 0], [{ region: [0, 5, 10, 10] }, x => 7 + Math.sin(x) / 2, 1], [{ region: [0, 5, 10, 10] }, () => 2, 0]];
function sketches(read, plant) {
  let src = read('js/mark-draw.js');
  if (plant === 'turnsany') src = src.replace('it.turns.every(t => T.some(q => Math.abs(q[0] - t[0]) <= xt * 2', 'it.turns.every(t => T.some(q => Math.abs(q[0] - t[0]) <= 1e9');
  if (plant === 'noflip') src = src.replace('return !!good && good.got >= good.of && !!flip && flip.got < flip.of;', 'return !!good && good.got >= good.of;');
  const box = {}; vm.runInNewContext(src + '\nthis.D = markDrawn_; this.S = markDrawnSound_;', box);
  const out = [];
  SKETCHES.forEach(([t, f, want]) => { const r = box.D(curve(f), KEY(t), SVG, 1); if (!r || r.marks !== want) out.push('the sketch ' + JSON.stringify(t) + ' drawn ' + f + ' got ' + (r && r.marks) + ', not ' + want); });
  [{ turns: [[5, 8]] }, { test: ['inc'] }, { region: [0, 5, 10, 10] }].forEach(t => { if (!box.S(KEY(t), SVG, 1)) out.push('the sketch key ' + JSON.stringify(t) + ' fails its self-test'); });
  if (box.S(KEY({ test: ['flatleft'] }), SVG, 1)) out.push('a sketch key whose upside-down drawing scores full passed its self-test');
  if (box.D(curve(x => x), KEY({}), SVG, 1) !== null) out.push('a sketch naming nothing to measure was marked');
  return out;
}
function faults(read, plant, show) {
  const out = [];
  try { const T = table(read, plant), n = T.length, exact = T.filter(r => r.got === r.want).length, near = T.filter(r => r.got != null && Math.abs(r.got - r.want) <= 1).length;
    if (show) { console.log('mark-words calibration (examiner / code):'); T.forEach(r => console.log('  ' + String(r.want).padStart(2) + ' / ' + String(r.got).padStart(4) + '  ' + r.a.slice(0, 70))); console.log('  exact ' + exact + '/' + n + ', within one ' + near + '/' + n); }
    if (exact < n * FLOOR.exact) out.push('the written marker agrees exactly on ' + exact + ' of ' + n + ' calibration answers (floor ' + FLOOR.exact + ')');
    if (near < n * FLOOR.near) out.push('the written marker is within one mark on ' + near + ' of ' + n + ' calibration answers (floor ' + FLOOR.near + ')');
    T.filter(r => r.pin && r.got !== r.want).forEach(r => out.push('a pinned calibration answer "' + r.a.slice(0, 40) + '" got ' + r.got + ', not ' + r.want));
    T.filter(r => r.want === 0 && r.got > 0 || r.got > (r.want + 2)).forEach(r => out.push('a nothing answer scored: "' + r.a.slice(0, 40) + '" got ' + r.got + ', not ' + r.want));
  } catch (e) { out.push('the written marker does not load: ' + e.message); }
  try { const [right, wrong] = wired(read, plant); if (right !== true || wrong !== false) out.push('a written scheme is not marked through the one marker (right ' + right + ', wrong ' + wrong + '): it would say "Can not be marked yet"'); }
  catch (e) { out.push('the one marker with the written marker does not load: ' + e.message); }
  try { sketches(read, plant).forEach(f => out.push(f)); } catch (e) { out.push('the sketch marker does not load: ' + e.message); }
  return out;
}
module.exports = { fail: 'a written answer or sketch is not marked by code', pass: 'written answers marked by their scheme\'s measurable points and levels, sketches by their shape',
  run: (read, tracked, plant) => faults(read, plant && plant.p, false),
  breaks: [['syn', 'synonyms ignored'], ['cap', 'the question\'s marks not a cap'], ['stop', 'function words counted as terms'], ['nums', 'numbers unchecked'], ['quote', 'required quotes unchecked'],
    ['form', 'the levels\' measured form ignored'], ['unwired', 'the written marker not wired into the one marker'], ['turnsany', 'a sketch\'s turning points anywhere'], ['noflip', 'a sketch\'s near miss never tried']].map(([p, what]) => ({ p, what })) };
if (require.main === module) { const f = faults(p => fs.readFileSync(path.join(ROOT, p), 'utf8'), null, true); f.forEach(x => console.error('mark-words: ' + x)); console.log('mark-words: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
