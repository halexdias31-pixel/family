/* @family. — tools/checks/essay-model.js THE BOARD EXEMPLARS' LEVEL MODEL IS HELD, FIT ONLY ON BOARD MATERIAL, AND USED (owner, 1 Jan: essays
   marked by the site, no AI; weights only from the boards' own exemplars, never students'). settings.json essayModel is written by
   tools/mark-exemplars.js --write from AQA's indicative standards (196 in 20 schemes); held out a paper at a time it places the level exactly
   on 46% (29% without it) and within one on 87% (80%), 1 Jan, bounded by its content (tools/checks/essay-gaming.js). Here: the model is whole (a mean and spread per rate, a centre per level, its
   source stated); js/mark-words.js uses it only on a scheme of the kind it was fit on (`applies`), places an answer of the top level's
   rates in the top level and one of the lowest's in the lowest, keeps the mark in that level's band, and never counts length (a top answer
   said twice is placed the same); js/mark-levels.js passes it. Planted: the model ignored, used on every scheme, length counted, unwired. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
const SCHEME = 'Indicative Standard\nLevel 4 (7-8 marks) Perceptive analysis. Level 3 (5-6 marks) Clear analysis. Level 2 (3-4 marks) Some comment. Level 1 (1-2 marks) Simple comment.\n'
  + 'Indicative content: • the adjective ugly • the short sentence • the hyena as a threat';
const TOP = 'The writer\'s juxtaposition of "ugly beyond redemption" emphasises the grotesque, establishing a malicious, threatening atmosphere; '
  + 'this deliberately blunt adjective suggests irredeemable monstrousness, therefore intensifying apprehension throughout.';
const LOW = 'The hyena is ugly. It is not a nice animal. He says it is ugly. The writer says it is a bad animal and it is not nice to look at and it is big.';
const PLANTS = { ignored: ['const M = model && model.centroids &&', 'const M = false &&'], every: ["new RegExp(model.applies, 'i').test(mwText_(scheme))", 'true'],
  length: ["return [(t.match(", "return [w, (t.match("], unwired: ['SHARED_SETTINGS.essayModel) || null)', 'SHARED_SETTINGS.noModel) || null)'] };
function faults(read, plant) {
  const out = [], P = PLANTS[plant] || ['\u0000', ''], S = JSON.parse(read('data/settings/settings.json')).essayModel, M = S && S.value;
  if (!M || !M.applies || !M._src || !Array.isArray(M.mu) || !Array.isArray(M.sd) || M.mu.length !== M.sd.length || !M.centroids || Object.keys(M.centroids).length < 2
    || Object.values(M.centroids).some(c => c.length !== M.mu.length)) return ['settings.json essayModel is not a whole model (run node tools/mark-exemplars.js --write)'];
  { const lv = read('js/mark-levels.js').replace(P[0], P[1]), src = [read('js/shared-marking.js'), lv, read('js/mark-words.js')].join('\n');
    const b = { module: undefined, SHARED_SETTINGS: { essayModel: M, outcomes: {} }, WORDS_FILE: {}, TASK_KINDS: {} }; vm.runInNewContext(src + '\nthis.O = markWordsOr_;', b);
    const r = b.O({ answer: SCHEME, marks: 8 }, { key: 'answer' }, LOW, {}); if (!r || r.level !== Math.min(...Object.keys(M.centroids).map(Number))) out.push('js/mark-levels.js does not pass the model to the written marker (the lowest answer at level ' + (r && r.level) + ')'); }
  let src = read('js/mark-words.js'); if (plant !== 'unwired') src = src.replace(P[0], P[1]); const box = { module: undefined }; vm.runInNewContext(src + '\nthis.W = markWordsMark_;', box);
  const W = (s, a) => box.W(s, a, 8, null, null, null, null, M), top = Math.max(...Object.keys(M.centroids).map(Number)), low = Math.min(...Object.keys(M.centroids).map(Number));
  const t = W(SCHEME, TOP), l = W(SCHEME, LOW), t2 = W(SCHEME, TOP + ' ' + TOP);
  if (!t || t.level !== top) out.push('an answer of the top level\'s rates is placed at level ' + (t && t.level) + ', not ' + top);
  if (!l || l.level !== low) out.push('an answer of the lowest level\'s rates is placed at level ' + (l && l.level) + ', not ' + low);
  if (t && (t.marks < 7 || t.marks > 8)) out.push('the top level\'s mark ' + t.marks + ' is outside its band 7-8');
  if (t && t2 && t2.level !== t.level) out.push('length counts: the top answer said twice is placed at level ' + t2.level);
  const plain = SCHEME.replace('Indicative Standard\n', ''), p0 = box.W(plain, LOW, 8), p1 = W(plain, LOW);
  if (JSON.stringify(p0) !== JSON.stringify(p1)) out.push('the model is used on a scheme not of its kind');
  return out;
}
module.exports = { fail: 'the board exemplars\' level model is not held or not used as fit', pass: 'essay levels placed by the board exemplars\' model where the scheme is of its kind',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [['ignored', 'the model ignored'], ['every', 'the model used on every scheme'], ['length', 'length counted'], ['unwired', 'the model not passed']].map(([p, what]) => ({ p, what })) };
if (require.main === module) { const r = p => fs.readFileSync(path.join(ROOT, p), 'utf8'), f = faults(r, null); f.forEach(x => console.error('essay-model: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(r, b.p).length) console.error('essay-model: break "' + b.what + '" not caught'); });
  console.log('essay-model: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
