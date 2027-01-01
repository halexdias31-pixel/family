/* @family. — tools/checks/web-stageless.js THE WEB HOLDS NO STAGE (owner, 1 Jan: "On the learning web, it doesn't recognize key stage. That's
   purely arbitrary and for UK"): a key stage, GCSE or school year is a country's word, so it lives only in that country's view (the maths
   web's `view.uk`, worked out from data/curriculum/uk; Brazil's its own, js/shell.js curriculumOf_), never on an idea. Walked: every step of
   data/web/*.json (its claim, what it rests on and its rule; `about` is prose about the files) and every idea and level of the derived maths
   web (tools/lib/maths-derive.js), which must still have a UK view that gives stages. Planted: the UK stage laid back on the web's ideas. because: word:derive */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), ROOT = path.join(__dirname, '../..'), LIB = path.join(ROOT, 'tools/lib/maths-derive.js');
const STAGE = /\b(?:KS ?\d|Key Stage|GCSE|A[ -]?level|Year \d+|Ano \d+|Ensino)\b/i, OWN = "levels: ['Level ' + steps] };";
function web(plant) {
  let D = require(LIB);
  if (plant) { const m = new Module(LIB, module); m.filename = LIB; m.paths = Module._nodeModulePaths(path.dirname(LIB)); m._compile(fs.readFileSync(LIB, 'utf8').replace(OWN, "levels: [VIEW.of(x) || 'Level ' + steps] };"), LIB); D = m.exports; }
  return D.web(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')), f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
}
function faults(read, tracked, plant) {
  const out = [], said = (where, v) => { const t = JSON.stringify(v); const m = STAGE.exec(t); if (m) out.push(where + ' says "' + m[0] + '": a stage on the web itself'); };
  tracked.filter(f => /^data\/web\/[^/]+\.json$/.test(f)).forEach(f => { let j; try { j = JSON.parse(read(f)); } catch (e) { return; } (j.steps || []).forEach((s, i) => said(f + ' step ' + i, [s.claim, s.on, s.rule])); });
  const W = web(plant); W.nodes.forEach(n => { const o = Object.assign({}, n); said('maths web idea ' + n.id, o); }); said('maths web gen', W.gen);
  if (!W.view || !W.view.uk || !Object.values(W.view.uk.of).some(l => STAGE.test(l))) out.push('the maths web has no UK view giving stages');
  return out.slice(0, 20);
}
module.exports = { fail: 'a stage (key stage, GCSE, year) is held on the learning web itself', pass: 'the web holds no stage; the UK view gives its own',
  run: (read, tracked, p) => faults(read, tracked, p && p.p), breaks: [{ what: 'the UK stage laid on the web\'s ideas', p: 'stage' }] };
if (require.main === module) { const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), tracked = require('child_process').execSync('git ls-files data/web', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const f = faults(read, tracked, process.argv[2] === '--plant'); f.forEach(x => console.error('web-stageless: ' + x)); console.log('web-stageless: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
