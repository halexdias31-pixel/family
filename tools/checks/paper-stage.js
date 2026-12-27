/* @family. — tools/checks/paper-stage.js A COUNTRY'S OWN PAPER HAS ITS OWN COUNTRY'S STAGE, AND ITS MAKER IS ON THE CURRICULA BOARDS (owner, 27 Dec:
   INEP among the boards; ENEM → Ensino Médio; OBMEP Nível 1-2 → Ensino Fundamental anos finais, Nível 3 → Ensino Médio; stages belong to their
   country, no UK key stage): js/shell.js paperStages_ is run on made-up ENEM and OBMEP cards against settings.json's school and levels, and
   tools/cards-gen.js must map a paper source's `company` to its country. Planted: the exam rule dropped; the tier rule dropped; the maker left off. */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let sh = read('js/shell.js'), cg = read('tools/cards-gen.js');
  if (p === 'exam') sh = sh.replace('filter(st => b && S.exams[st] === b)', 'filter(st => false)');
  if (p === 'tier') sh = sh.replace("(l.tiers || []).indexOf(t) !== -1)", "false)");
  if (p === 'maker') cg = cg.replace("(s.card || {}).company].filter(Boolean)", "].filter(Boolean)");
  const one = require('../lib/one-settings.js').values(), iscedV = (one.iscedLevels || {}), levels = one.levels || {};
  const school = (iscedV.school) || {}, a = sh.indexOf('const paperStages_ = '), b = sh.indexOf('\n/*', a) > 0 ? sh.indexOf('\n', sh.indexOf('return byExam', a)) : -1;
  const C = { SHARED_SETTINGS: { school, levels } };
  const cases = [[{ exam_board: 'ENEM' }, 'Ensino Médio'], [{ exam_board: 'OBMEP', tier: 'Nível 3' }, 'Ensino Médio'], [{ exam_board: 'OBMEP', tier: 'Nível 2' }, 'Ensino Fundamental – Anos Finais'], [{ exam_board: 'AQA', tier: 'Higher' }, '']];
  try { vm.runInNewContext((a < 0 ? '' : sh.slice(a, b)) + '; this.r = ' + JSON.stringify(cases.map(c => c[0])) + '.map(x => paperStages_(x, "br").join());', C); } catch (e) { C.r = ['throws ' + e.message]; }
  cases.forEach((c, i) => { if ((C.r || [])[i] !== c[1]) out.push('js/shell.js paperStages_ gives ' + JSON.stringify(c[0]) + ' the stage "' + (C.r || [])[i] + '", not "' + c[1] + '"'); });
  if (!/concat\(paperStages_\(x, cc\)\)/.test(sh)) out.push('js/shell.js countryStages_ does not say a paper\'s own stage (paperStages_)');
  if (!/\(s\.card \|\| \{\}\)\.company\]\.filter\(Boolean\)/.test(cg)) out.push('tools/cards-gen.js leaves a paper\'s maker (company: INEP) off the curricula boards');
  return out;
}
module.exports = { run, fail: 'a country\'s own paper has no stage of its own, or its maker is not on the boards', pass: 'ENEM and OBMEP papers carry Brazil\'s stages; INEP is on the boards',
  breaks: [{ what: 'the exam rule dropped', p: 'exam' }, { what: 'the tier rule dropped', p: 'tier' }, { what: 'the maker left off the boards', p: 'maker' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('paper-stage: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('paper-stage: planted break not caught: ' + missed.join(', '));
  console.log('paper-stage: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
