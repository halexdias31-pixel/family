/* @family. — tools/checks/clock-off.js NO JOB ON A CLOCK COMES BACK (owner, 28 Dec): no backend file books a clock trigger (`timeBased()`)
   for a handler named in backend/access-job-clockOff28Dec.gs CLOCK_OFF_, by its name or by a constant holding it. Planted: warmPayload
   booked every five minutes again. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '../../backend');
function faults(plant) {
  const files = {}; fs.readdirSync(DIR).filter(f => f.endsWith('.gs')).forEach(f => { files[f] = fs.readFileSync(path.join(DIR, f), 'utf8'); });
  if (plant === 'back') files['core.gs'] += "\nfunction plantedWarm_() { ScriptApp.newTrigger('warmPayload').timeBased().everyMinutes(5).create(); }\n";
  const m = /const CLOCK_OFF_ = (\[[^\]]*\])/.exec(files['access-job-clockOff28Dec.gs'] || ''); if (!m) return ['backend/access-job-clockOff28Dec.gs: CLOCK_OFF_ not found'];
  const names = JSON.parse(m[1].replace(/'/g, '"')), out = [];
  Object.keys(files).forEach(f => { const t = files[f];
    const consts = {}; (t.match(/const\s+(\w+)\s*=\s*'(\w+)'/g) || []).forEach(d => { const x = /const\s+(\w+)\s*=\s*'(\w+)'/.exec(d); consts[x[1]] = x[2]; });
    (t.match(/newTrigger\(([^)]*)\)\s*\.timeBased\(\)/g) || []).forEach(c => { const a = /newTrigger\(([^)]*)\)/.exec(c)[1].trim(), h = /^'(\w+)'$/.test(a) ? a.slice(1, -1) : consts[a];
      if (names.indexOf(h) !== -1) out.push('backend/' + f + ' books ' + h + ' on a clock again'); }); });
  return out;
}
module.exports = { run: (t, tr, b) => faults(b && b.plant), fail: 'a job taken off the clock is booked on a clock again', pass: 'no job taken off the clock is booked on one',
  breaks: [{ what: 'warmPayload booked every five minutes again', plant: 'back' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('clock-off: ' + x));
  if (!faults('back').length) { console.error('clock-off: break not caught'); process.exitCode = 1; }
  console.log('clock-off: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
