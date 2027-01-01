/* @family. — tools/checks/lib-import-event.js THE LIBRARY IMPORT RUNS ON AN EVENT, NEVER HOURLY (owner: no job on a clock, 1 Jan). backend's vm:
   the keep-booked step removes an hourly trigger and books none; the setup run's import step books one one-shot import a minute later.
   Planted: the hourly trigger kept; the setup run not booking an import. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', f), 'utf8');
function run(t, tracked, plant) {
  const out = [], trig = [{ fn: 'libImportHourly' }], made = [];
  const B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} }, src: plant ? plant.src() : {}, google: {
    ScriptApp: { getProjectTriggers: () => trig.map(x => ({ getHandlerFunction: () => x.fn, __x: x })), deleteTrigger: t => { const i = trig.indexOf(t.__x); if (i >= 0) trig.splice(i, 1); },
      newTrigger: fn => ({ timeBased: () => { const o = k => () => ({ create: () => { made.push(fn + ':' + k); trig.push({ fn }); } }); return { after: o('once'), everyHours: o('hourly'), everyMinutes: o('clock'), everyDays: o('clock') }; } }) } } });
  try { B.$('libImportKeepBooked_()'); } catch (e) { return ['libImportKeepBooked_ threw: ' + e.message]; }
  if (trig.some(x => x.fn === 'libImportHourly')) out.push('the hourly import trigger is still booked');
  if (made.some(m => !/:once$/.test(m))) out.push('a recurring trigger was booked: ' + made.join(', '));
  const setup = (plant && plant.src()['setup.gs']) || R('setup.gs'), m = /function setupRun\(\) \{[\s\S]*?\n\}/.exec(setup);
  if (!m || !/libImportOnEvent_\(\)/.test(m[0])) out.push('the setup run does not book an import: files dropped in the folder would never import');
  made.length = 0; try { B.$('libImportOnEvent_()'); } catch (e) { out.push('libImportOnEvent_ threw: ' + e.message); }
  if (made.join() !== 'libImportMore:once') out.push('an import event booked ' + (made.join(', ') || 'nothing') + ' (one one-shot libImportMore)');
  return out;
}
module.exports = { run, fail: 'the library import runs on a clock', pass: 'the library import runs on an event, continued by one-shots',
  breaks: [{ what: 'the hourly trigger kept', src: () => ({ 'library-drive.gs': R('library-drive.gs').replace('  mine.forEach(t => ScriptApp.deleteTrigger(t));\n  return mine.length ?', '  return mine.length ?') }) },
    { what: 'the setup run not booking an import', src: () => ({ 'setup.gs': R('setup.gs').replace('() => libImportOnEvent_(), ', '') }) }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('lib-import-event: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('lib-import-event: break not caught: ' + b.what)); console.log('lib-import-event: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
