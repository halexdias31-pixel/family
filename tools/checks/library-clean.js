/* @family. — tools/checks/library-clean.js THE LIBRARY'S NAMES ARE CLEAN WHEN BUILT (owner, 12 Dec: data refused if it doesn't fit; names as the
   source wrote them). Rebuilt as tools/split-library.js builds it (every row through tools/lib/clean.js, then split), with the set texts
   (tools/lib/text-rows.js), the textbooks and the icons: fails on any HTML entity in a plain field, a topics scrap or sentence, a name glued to
   its parents' details, a maker in a name, a curriculum statement as a live paper's name, a name recased from its source, and a century that is a
   year or a range. Planted: the rows built without the rules. because: should.word+should.once */
'use strict';
function run(read, tracked, plant) {
  const C = require('../lib/clean.js'), L = require('../split-library.js'), raw = plant && plant.p === 'raw';
  const bad = {}, add = (rule, id, v) => { (bad[rule] = bad[rule] || []).push(id + ': ' + String(v).slice(0, 80)); };
  const pass = rs => raw ? rs : C.rows(rs).rows;
  /* THE PLANTED ROWS, one per rule, built with the library: the rules must make each clean (or hold it back); without them each is caught. */
  const PL = [{ row_id: 'D-PLANT-1', paper_id: 'PLANT-1', kind: 'document', name: 'Le Chatelier and rsquo;s Principle (AQA)', subject: 'Chemistry', level: 'GCSE', exam_board: 'AQA', active: 'True' },
    { row_id: 'Q-PLANT-1', paper_id: 'PLANT-1', kind: 'question', topics: 'using \u2013ing, \u2013ed, \u2013er and \u2013est where no change is needed', active: 'True' },
    { row_id: 'D-PLANT-2', paper_id: 'PLANT-2', kind: 'document', name: 'KS3 Biology, Cell biology', subject: 'Biology', key_stage: 'KS3', active: 'True' },
    { row_id: 'D-PLANT-3', paper_id: 'PLANT-3', kind: 'document', name: 'read and write numbers to at least 100 in numerals and in words', subject: 'Maths', active: 'True' }];
  const src = JSON.parse(read('data/questions.json')).concat(PL), q = pass(src);
  const planted = new Map([['D-PLANT-1', 'Le Chatelier\u2019s Principle'], ['D-PLANT-2', 'Cell biology']]);
  if (!raw) q.forEach(r => { if (planted.has(r.row_id) && r.name !== planted.get(r.row_id)) add('a planted row not made clean', r.row_id, r.name); if (r.row_id === 'D-PLANT-3' && r.objective !== r.name) add('a statement not kept as its objective', r.row_id, r.name); });
  const built = [].concat(q.filter(r => r.kind === 'document'), ...Object.values(L.split(q, {}).slices).map(s => s.rows));
  const tb = pass(JSON.parse(read('data/textbooks.json')));
  let tx = []; try { tx = pass(require('../lib/text-rows.js').rows()); } catch (e) { /* no texts on this machine */ }
  const icons = JSON.parse(read('data/icons.json')), texts = JSON.parse(read('data/texts/index.json')).texts || [], pd = JSON.parse(read('data/pdtexts/index.json')).texts || [];
  const named = [].concat(built, tb, tx);
  named.forEach(r => C.PLAIN.forEach(k => { if (typeof r[k] === 'string' && C.hasEntity(r[k])) add('an HTML entity in a plain field', r.row_id || r.book_id, r[k]); }));
  built.forEach(r => { if (r.kind === 'question') [].concat(r.topics || []).forEach(t => { if (C.isBadTopic(t)) add('a topic that is a scrap or a sentence', r.row_id, t); }); });
  [].concat(built.filter(r => r.kind === 'document'), tx).forEach(r => {
    if (C.isGlued(r.name, r) || (r.writing && String(r.name).indexOf(r.writing + ', ') === 0)) add('a name glued to its parents', r.row_id, r.name);
    if (C.stripMaker(r.name, r).maker) add('a maker in a name', r.row_id, r.name);
  });
  tb.forEach(r => { if (C.stripMaker(r.title, r).maker) add('a maker in a name', r.book_id, r.title); if (r.chapter && C.isGlued(r.title, r)) add('a name glued to its parents', r.book_id, r.title); });
  texts.forEach(t => { if (C.stripMaker(t.writing, t).maker) add('a maker in a name', t.id, t.writing); });
  pd.forEach(t => { ['title', 'anthology'].forEach(k => { if (C.stripMaker(t[k] || '', { exam_board: t.made_by }).maker) add('a maker in a name', t.id, t[k]); }); });
  built.forEach(r => { if (r.kind === 'document' && String(r.active) === 'True' && C.isStatement(r.name) && !(r.objective && r.row_id === 'D-PLANT-3')) add('a curriculum statement as a paper\'s name (its objective)', r.paper_id, r.name); });
  const was = new Map(src.map(r => [r.row_id, r.name]));
  built.forEach(r => { const w = was.get(r.row_id); if (typeof w === 'string' && w !== r.name && C.decode(w).toLowerCase() === String(r.name).toLowerCase()) add('a name recased from its source', r.row_id, w + ' -> ' + r.name); });
  icons.forEach(r => { if (!C.isCentury(r.century)) add('a century that is a year or a range', r.id, r.century); });
  /* REFUSED AT IMPORT (tools/lib/library-schema.js validate, which tools/content.js import and library split call through refuse): each planted
     unclean row is a fresh problem, so nothing is written. */
  const SC = require('../lib/library-schema.js'), IMP = [PL[0], { row_id: 'D-PLANT-4', paper_id: 'PLANT-4', kind: 'document', name: 'Cell biology (AQA)', exam_board: 'AQA', active: 'True' }];
  IMP.push({ row_id: 'Q-PLANT-5', paper_id: 'PLANT-5', kind: 'question', active: 'True', web_level: 'N\u00edvel de leitura 1' }, { row_id: 'Q-PLANT-6', paper_id: 'PLANT-6', kind: 'question', active: 'True', subject: 'Matem\u00e1tica' });
  IMP.forEach(r => { const probs = plant && plant.p === 'accept' ? [] : SC.validate(r, 'questions').filter(x => x.rule === 'clean' || x.rule === 'web-level' || x.rule === 'english'); if (!probs.length) add('an unclean row not refused at import', r.row_id, r.name || r.topics); });
  return Object.keys(bad).map(k => k + ': ' + bad[k].length + ' (' + bad[k].slice(0, 3).join('; ') + ')');
}
module.exports = { guards: 'rows', run, fail: 'the built library holds broken names', pass: 'every built name is clean: no entity, scrap, glued parent, maker, statement name, recasing or bad century',
  breaks: [{ what: 'the rows built without the rules', p: 'raw' }, { what: 'the schema accepting an unclean row at import', p: 'accept' }] };
