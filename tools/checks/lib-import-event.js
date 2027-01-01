/* @family. — tools/checks/lib-import-event.js THE LIBRARY IMPORT RUNS ON AN EVENT, NEVER HOURLY (owner: no job on a clock, 1 Jan). backend's vm:
   the keep-booked step removes an hourly trigger and books none; the setup run's import step books one one-shot import a minute later.
   A run that imported nothing books no more (a file that fails every time, 1 Jan). Planted: the stall re-booked; the hourly trigger kept; the setup run not booking an import. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', f), 'utf8');
function run(t, tracked, plant) {
  const out = [], trig = [{ fn: 'libImportHourly' }, { fn: 'refreshPageCounts' }], made = [], props = {}, fold = { newer: [] };
  const B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} }, src: plant ? plant.src() : {}, google: {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    DriveApp: { getFoldersByName: () => { let d = false; return { hasNext: () => !d, next: () => { d = true; return { isTrashed: () => false, searchFiles: q => { const at = (/modifiedDate > '([^']+)'/.exec(q) || [])[1]; const l = fold.newer.filter(t => t > at); return { hasNext: () => l.length > 0 }; } }; } }; } },
    ScriptApp: { getProjectTriggers: () => trig.map(x => ({ getHandlerFunction: () => x.fn, __x: x })), deleteTrigger: t => { const i = trig.indexOf(t.__x); if (i >= 0) trig.splice(i, 1); },
      newTrigger: fn => ({ timeBased: () => { const o = k => () => ({ create: () => { made.push(fn + ':' + k); trig.push({ fn }); } }); return { after: o('once'), everyHours: o('hourly'), everyMinutes: o('clock'), everyDays: o('clock') }; } }) } } });
  try { B.$('orphanTriggersOff_()'); } catch (e) { out.push('orphanTriggersOff_ threw: ' + e.message); }
  if (trig.some(x => x.fn === 'refreshPageCounts')) out.push('a trigger whose function is gone (refreshPageCounts) is still booked');
  if (!trig.some(x => x.fn === 'libImportHourly')) out.push('the orphan sweep removed a trigger whose function exists');
  try { B.$('libImportKeepBooked_()'); } catch (e) { return ['libImportKeepBooked_ threw: ' + e.message]; }
  if (trig.some(x => x.fn === 'libImportHourly')) out.push('the hourly import trigger is still booked');
  if (made.some(m => !/:once$/.test(m))) out.push('a recurring trigger was booked: ' + made.join(', '));
  const setup = (plant && plant.src()['setup.gs']) || R('setup.gs'), m = require('./no-clock-jobs.js').setupRunOf(setup);
  if (!m || !/libImportOnEvent_\(\)/.test(m[0])) out.push('the setup run does not book an import: files dropped in the folder would never import');
  made.length = 0; try { B.$('libImportOnEvent_()'); } catch (e) { out.push('libImportOnEvent_ threw: ' + e.message); }
  if (made.join() !== 'libImportMore:once') out.push('an import event booked ' + (made.join(', ') || 'nothing') + ' (one one-shot libImportMore)');
  made.length = 0; B.$('libImportOnEvent_()'); if (made.length) out.push('a setup run with the folder unchanged booked an import (' + made.join(', ') + '): one a write, for nothing');
  fold.newer = ['9999-12-31T00:00:00.000Z']; made.length = 0; B.$('libImportOnEvent_()'); if (made.join() !== 'libImportMore:once') out.push('a folder changed since last seen booked ' + (made.join(', ') || 'nothing'));
  /* A RUN THAT IMPORTED NOTHING BOOKS NO MORE (a file failing every time would re-book forever); busy still waits its turn */
  made.length = 0; B.$("libImportMoreBook_({ imported: 0, failed: 1, left: 1 })"); if (made.length) out.push('a run that imported nothing re-booked itself (' + made.join(', ') + '): a failing file would loop forever');
  made.length = 0; B.$("libImportMoreBook_({ imported: 0, failed: 0, left: 3, why: 'busy' })"); if (made.join() !== 'libImportMore:once') out.push('a busy run did not wait its turn');
  made.length = 0; B.$("libImportMoreBook_({ imported: 2, failed: 0, left: 3 })"); if (made.join() !== 'libImportMore:once') out.push('a run with files left after progress did not continue');
  return out;
}
module.exports = { run, fail: 'the library import runs on a clock', pass: 'the library import runs on an event, continued by one-shots',
  breaks: [{ what: 'a run that imported nothing re-booked', src: () => ({ 'library-drive.gs': R('library-drive.gs').replace("const stalled = res && res.imported === 0 && res.why !== 'busy';", 'const stalled = false;') }) }, { what: 'the search not asked', src: () => ({ 'library-drive.gs': R('library-drive.gs').replace("any = f.searchFiles(\"modifiedDate > '\" + seen + \"' and trashed = false\").hasNext();", 'any = false;') }) },
    { what: 'the orphan trigger left', src: () => ({ 'setup.gs': R('setup.gs').replace('ScriptApp.deleteTrigger(t); out.push(fn);', 'out.push(fn);') }) },
    { what: 'the hourly trigger kept', src: () => ({ 'library-drive.gs': R('library-drive.gs').replace('  mine.forEach(t => ScriptApp.deleteTrigger(t));\n  return mine.length ?', '  return mine.length ?') }) },
    { what: 'an import booked with the folder unchanged', src: () => ({ 'library-drive.gs': R('library-drive.gs').replace('if (!any) return null;', '') }) },
    { what: 'the setup run not booking an import', src: () => ({ 'setup.gs': R('setup.gs').replace('() => libImportOnEvent_(), ', '') }) }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('lib-import-event: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('lib-import-event: break not caught: ' + b.what)); console.log('lib-import-event: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
