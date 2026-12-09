/* @family. — tools/checks/per-part.js A PAPER PARTLY KEYED GOES THROUGH WITH ITS SURE KEYS (9 Dec; never a wrong score): judge() takes a held
   paper whose scheme keyed some parts, each part with no answer read taking none ("Can not be marked yet"); a scheme that keyed nothing still
   holds the paper back, and so do the guards for a real misread: a place not read, marks that differ. Planted: per-part dropped (the paper held
   back), the keyed-nothing guard dropped, the marks guard dropped, the place guard dropped. because: owner */
'use strict';
const path = require('path');
const ROWS = [{ row_id: 'Q-AQA-9999-2406-1B-011', paper_id: 'P-AQA-9999-2406-1B', kind: 'question', marks: '1', active: 'True' },
  { row_id: 'Q-AQA-9999-2406-1B-012', paper_id: 'P-AQA-9999-2406-1B', kind: 'question', marks: '2', active: 'True' }];
const g = (place, marks, answer) => ({ place, id: 'Q-AQA-9999-2406-1B-' + '01' + place.split('.')[1], marks, words: 'Define a variable.', answer });
function load(read, p) {
  if (!p) return require(path.join(__dirname, '../gen/paper-pdfs.js'));
  let src = read('tools/gen/paper-pdfs.js');
  const swap = { partly: ["&& !partly ? 'no answer'", "? 'no answer'"], nothing: ['const partly = got.some(x => x.answer);', 'const partly = true;'],
    marks: ["want !== g.marks &&", 'false &&'], place: ["const g = byPlace.get(place(r)),", "const g = byPlace.get(place(r)) || { words: 'w', marks: +r.marks, answer: '' },"] }[p];
  if (!src.includes(swap[0])) throw new Error('plant ' + p + ' finds nothing to change');
  src = src.split(swap[0]).join(swap[1]).replace(/if \(require\.main === module\)[\s\S]*$/, '') + '\nmodule.exports = { judge };';
  const m = { exports: {}, paths: module.paths }; new Function('module', 'exports', 'require', '__dirname', '__filename', src)(m, m.exports, require, path.join(__dirname, '../gen'), path.join(__dirname, '../gen/paper-pdfs.js')); return m.exports;
}
function faults(read, p) {
  let P; try { P = load(read, p); } catch (e) { return ['tools/gen/paper-pdfs.js does not load: ' + e.message]; }
  const out = [], J = got => P.judge(ROWS.map(r => Object.assign({}, r)), got, false);
  const half = J([g('1.1', 1, 'integer'), g('1.2', 2, '')]);
  if (half.miss.length) out.push('a paper partly keyed was held back (' + half.miss.join(' ') + ')');
  else if (half.map.find(([id]) => /012$/.test(id))[1].answer) out.push('an unkeyed part was given a key');
  if (!J([g('1.1', 1, ''), g('1.2', 2, '')]).miss.length) out.push('a paper whose scheme keyed nothing went through');
  if (!J([g('1.1', 1, 'integer'), g('1.2', 3, '')]).miss.length) out.push('a part whose marks differ went through');
  let one; try { one = J([g('1.1', 1, 'integer')]); } catch (e) { return out.concat('judge throws: ' + e.message); }
  if (!one.miss.length) out.push('a part whose place was not read went through');
  return out;
}
module.exports = { fail: 'a partly keyed paper must go through with its sure keys, and a real misread must still hold it back',
  pass: 'a partly keyed paper goes through, unkeyed parts with no key; misreads still held back',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'per-part acceptance dropped', p: 'partly' }, { what: 'a scheme that keyed nothing let through', p: 'nothing' }, { what: 'the marks guard dropped', p: 'marks' }, { what: 'the place guard dropped', p: 'place' }] };
