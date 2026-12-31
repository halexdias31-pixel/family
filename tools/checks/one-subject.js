/* @family. — tools/checks/one-subject.js ONE SUBJECT A SERIES (live walk, 31 Dec: STA KS2 2025 GPS Paper 1 said "English Language" where every
   other year says "English", KS1 Reading Paper 2 said "History" two years running; a subject came and went as slices loaded and the Finder's
   first step flipped). tools/split-library.js split gives each paper its series' subject (its id without its date), the one most years say;
   run over made-up documents and questions: the odd year's card and its slice both say the series' subject; a series of two keeps each its own;
   a paper whose id names a specification in data/spec says that specification's subject (AQA 7172, Philosophy), and one naming a board's component its range's (settings componentSubjects: OCR Y205, History A). Planted: split no longer asks for it. because: should.once */
'use strict';
const PLANTS = { off: t => t.replace('  oneSubject(cards);\n', '') };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0);
  const Module = require('module'), path = require('path'), file = path.join(__dirname, '..', 'split-library.js');
  let L = require(file);
  if (plant && PLANTS[plant]) { const src = PLANTS[plant](require('fs').readFileSync(file, 'utf8')), m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); L = m.exports; }
  const doc = (id, subject, extra) => Object.assign({ kind: 'document', paper_id: id, subject, exam_board: 'MADE', key_stage: 'KS2', level: 'KS2', active: 'True' }, extra || {});
  const q = id => ({ kind: 'question', paper_id: id, row_id: 'Q-' + id, question: '1', active: 'True' });
  const ids = ['P-MADE-KS2-2023-GPS1', 'P-MADE-KS2-2024-GPS1', 'P-MADE-KS2-2025-GPS1', 'P-MADE-KS2-2026-GPS1'], two = ['P-MADE-KS1-2024-R2', 'P-MADE-KS1-2025-R2'];
  const rows = [doc(ids[0], 'English'), doc(ids[1], 'English'), doc(ids[2], 'English Language'), doc(ids[3], 'English'), doc(two[0], 'English'), doc(two[1], 'History'), doc('P-AQA-7172-2206-1', ['Religious Studies'], { exam_board: 'AQA', level: 'A-Level' }), doc('P-OCR-Y205-2306-01', ['Portuguese'], { exam_board: 'OCR', level: 'A-Level' })].concat(ids.concat(two, ['P-AQA-7172-2206-1', 'P-OCR-Y205-2306-01']).map(q));
  let out; try { out = L.split(rows, {}, { ideas: [] }); } catch (e) { return ['split threw on made-up rows: ' + e.message]; }
  const f = [], cards = out && (out.cards || out[0]), get = id => (cards instanceof Map ? cards.get(id) : [].concat(cards || []).find(c => c.paper_id === id)) || {};
  if (!cards) return ['split returned no cards to read (' + Object.keys(out || {}).join(',') + ')'];
  if (JSON.stringify(get(ids[2]).subject) !== '"English"') f.push('a paper whose series says English keeps its own "' + get(ids[2]).subject + '"');
  if (JSON.stringify(get('P-AQA-7172-2206-1').subject) !== '["Philosophy"]') f.push('a paper of AQA 7172 says ' + JSON.stringify(get('P-AQA-7172-2206-1').subject) + ', not its specification\'s Philosophy (data/spec/aqa-7172.json)');
  if (JSON.stringify(get('P-OCR-Y205-2306-01').subject) !== '["History A"]') f.push('OCR component Y205 says ' + JSON.stringify(get('P-OCR-Y205-2306-01').subject) + ', not History A (settings componentSubjects)');
  if (get(two[1]).subject !== 'History') f.push('a series of two was changed: too small to say');
  const sl = Object.keys((out && (out.slices || out[1])) || {}); if (sl.some(k => /english-language/.test(k))) f.push('the odd year still has a slice of its own subject: ' + sl.join(', '));
  return f; }
module.exports = { run, fail: 'a paper says a subject its series does not', pass: 'every paper says its series\' subject', breaks: [{ what: 'split no longer asks for one subject', p: 'off' }] };
