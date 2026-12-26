/* @family. — tools/checks/no-clock.js NO JOB RUNS BECAUSE A CLOCK SAYS SO (owner, 26 Dec: work runs when something happens that needs it, never at
   an arbitrary time): no workflow has a `schedule:`; no backend file installs a recurring time trigger (everyMinutes, everyHours, everyDays,
   atHour, onWeekDay) beyond those still listed in CLOCKS below, which may only shrink as each becomes an event. A one-shot `.after(ms)`
   continuing work an event started is no clock. Planted: a scheduled workflow; a new hourly trigger in the backend. */
'use strict';
const fs = require('fs'), path = require('path');
/* STILL ON A CLOCK, each to become an event (26 Dec inventory); a file named here holding fewer is fine, any other file or more is a fault */
const CLOCKS = { 'backend/core.gs': 1, 'backend/library-drive.gs': 1, 'backend/nightly.gs': 2, 'backend/setup.gs': 1 };
const RECUR = /\.timeBased\(\)\s*\.(everyMinutes|everyHours|everyDays|everyWeeks|atHour|onWeekDay|onMonthDay)\(/g;
function faults(files) {
  const out = [];
  Object.keys(files).forEach(f => { const s = files[f];
    if (/^\.github\/workflows\/.*\.ya?ml$/.test(f) && /^\s*schedule\s*:/m.test(s)) out.push(f + ': runs on a clock (`schedule:`)');
    if (/^backend\/.*\.gs$/.test(f)) { const n = (s.match(RECUR) || []).length; if (n > (CLOCKS[f] || 0)) out.push(f + ': installs ' + n + ' recurring time trigger(s), ' + (CLOCKS[f] || 0) + ' allowed'); } });
  return out;
}
function read(root) { const files = {};
  ['.github/workflows', 'backend'].forEach(d => fs.readdirSync(path.join(root, d)).forEach(n => { files[d + '/' + n] = fs.readFileSync(path.join(root, d, n), 'utf8'); }));
  return files; }
const ROOT = path.join(__dirname, '../..');
const BREAKS = [{ what: 'a scheduled workflow', add: { '.github/workflows/x.yml': "on:\n  schedule:\n    - cron: '1 2 * * *'\n" } },
  { what: 'a new hourly backend trigger', add: { 'backend/x.gs': "ScriptApp.newTrigger('f').timeBased().everyHours(1).create();" } }];
const run = p => faults(Object.assign(read(ROOT), (p && p.add) || {}));
module.exports = { fail: 'a job runs on a clock', pass: 'no workflow is scheduled; no new recurring backend trigger', run: (r, tr, p) => run(p), breaks: BREAKS };
if (require.main === module) { const f = run(); f.forEach(x => console.error('no-clock: ' + x)); const miss = BREAKS.filter(b => !run(b).length);
  miss.forEach(b => console.error('no-clock: planted break not caught: ' + b.what)); console.log('no-clock: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
