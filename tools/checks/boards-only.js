/* @family. — tools/checks/boards-only.js ONLY THE BOARDS' OWN PAPERS ON THE SITE (owner, 30 Dec: "we're not doing physics and maths tutor or first
   class maths or access tuition"; data/settings/owner.json decisions › Whose papers are on the site). Fails when the one clean (tools/lib/clean.js
   rows, which every library set the build writes passes through) lets a company's paper through: a made-up Physics & Maths Tutor paper, its
   document and its question, must both be held back, an AQA paper's kept; and when any served library file (data/q) holds a row or an index card
   whose publisher is no board (tools/lib/boards.js). Planted: the boards' rule taken out of the clean; a served card made by a company. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '..', '..'), CO = require('../lib/library-schema.js').BOARD_TOPIC_SOURCES.find(x => !require('../lib/boards.js').board(x)); /* a company, no board (Physics & Maths Tutor) */
function clean(plant) { const f = path.join(ROOT, 'tools/lib/clean.js'); if (plant !== 'off') return require(f);
  const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f));
  m._compile(fs.readFileSync(f, 'utf8').replace("require('./boards.js').keep(rs)", '({ rows: rs || [], held: [] })'), f); return m.exports; }
function served(plant) { const B = require('../lib/boards.js'), out = [], dir = path.join(ROOT, 'data/q'); if (!fs.existsSync(dir)) return out;
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) { if (!/^(w|texts)$/.test(e.name)) walk(f); return; }
    if (!f.endsWith('.json') || f.endsWith('.counts.json')) return; let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (x) { return; }
    const rows = Array.isArray(j) ? j : [].concat(j && Array.isArray(j.rows) ? j.rows : [], j && Array.isArray(j.cards) ? j.cards : []);
    rows.forEach(r => { if (r && typeof r === 'object' && r.company && !B.board(r.company)) out.push(path.relative(ROOT, f) + ': ' + (r.paper_id || r.row_id) + ' made by ' + r.company); }); });
  walk(dir); if (plant === 'served' && !out.length) { const r = { paper_id: 'P-MADE-UP', company: CO }; if (!B.board(r.company)) out.push('made-up: P-MADE-UP made by ' + r.company); }
  return out; }
function run(read, tracked, plant) { const p = plant && plant.p, C = clean(p), out = [];
  const rs = [{ row_id: 'D-P-X', paper_id: 'P-X', kind: 'document', company: CO, exam_board: 'AQA', name: 'A worksheet' }, { row_id: 'Q-X-1', paper_id: 'P-X', kind: 'question', question: '1' },
    { row_id: 'D-P-Y', paper_id: 'P-Y', kind: 'document', company: 'AQA', exam_board: 'AQA', name: 'Paper 1' }, { row_id: 'Q-Y-1', paper_id: 'P-Y', kind: 'question', question: '1' }];
  rs.push({ row_id: 'Q-Z-1', paper_id: 'P-1CMP-MADE-UP', kind: 'question', question: '1' }); /* a family with no document: its publisher by its id */
  rs.push({ row_id: 'D-P-W', paper_id: 'P-W', kind: 'document', company: 'ENEM' }, { row_id: 'Q-W-1', paper_id: 'P-W', kind: 'question', question: '1' }); /* a country's own exam (Brazil's, under INEP) */
  const kept = C.rows(rs).rows.map(r => r.row_id);
  if (kept.some(id => /X|Z/.test(id))) out.push("a company's paper passes the clean: " + kept.filter(id => /X|Z/.test(id)).join(', '));
  if (!kept.includes('Q-Y-1') || !kept.includes('D-P-Y')) out.push("a board's own paper is held back");
  if (!kept.includes('Q-W-1')) out.push("a country's own exam (ENEM) is held back");
  return out.concat(served(p).slice(0, 10)); }
module.exports = { run, fail: "a company's paper (no exam board) reaches the site", pass: "only the boards' and the site's own papers are built into the site",
  breaks: [{ what: "the boards' rule taken out of the clean", p: 'off' }, { what: 'a served card made by a company', p: 'served' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('boards-only: ' + x)); console.log('boards-only: ' + (o.length ? 'FAIL' : 'ok')); process.exit(o.length ? 1 : 0); }
