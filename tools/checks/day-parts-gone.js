/* @family. — tools/checks/day-parts-gone.js NO PARTS OF THE DAY (owner, 9 Dec, data/settings/owner.json decisions): no code, setting or
   kind holds a part of the day (no TICK_CYCLE, tickCycleSet_, ownerDay, shared-when, a `cycle` unit, the 8h word, a row's `cycles`); only
   exact times and repeats. The meal is which
   of the day's occurrences (tickNth_): breakfast first. Made-up rows only.
   Planted: a day-part reader back. because: should.once+should.safe+word:time */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
const L = () => require('../lib/docket-rows.js');
const SRC = ['js/shared-time.js', 'js/learn.js', 'backend/nightly.gs', 'backend/store-places.gs', 'backend/post-account.gs', 'backend/push.gs', 'backend/post-booking.gs', 'data/settings/settings.json', 'data/settings/schema.json', 'tools/cards-gen.js'];
function faults(plant) {
  plant = plant || {}; const out = [];
  /* NOTHING HOLDS A PART OF THE DAY */
  /* settings.json as it ships: a build-only entry (site: false, tools/checks/build-only.js) never reaches a page or the backend, so its words (a topic id such as ...eco.cycles) hold no part of anyone's day */
  const shipped = t => { const S = JSON.parse(t); Object.keys(S).forEach(k => { if (S[k] && S[k].site === false) delete S[k]; }); return JSON.stringify(S, null, 1); };
  SRC.forEach(f => { let t = plant.file && plant.file[0] === f ? plant.file[1] : f === require('../lib/schema-text.js').PATH ? require('../lib/schema-text.js').text() : fs.readFileSync(path.join(ROOT, f), 'utf8'); if (f === 'data/settings/settings.json') t = shipped(t);
    [/TICK_CYCLE/, /tickCycleSet_/, /ownerDay/, /shared-when/, /whenOf_|ownerWhen_/, /"cycle"/, /"8h"/, /firstPart/, /\.cycles\b/].forEach(re => { if (re.test(t)) out.push(f + ' holds a part of the day: ' + re); }); });
  if (fs.existsSync(path.join(ROOT, 'js/shared-when.js'))) out.push('js/shared-when.js (the day-part reader) is back');
  const $ = L().book({ v: 1, lists: [{ name: 'Docket', tasks: [{ title: 'Start' }] }] }).$;
  /* THE MEAL IS WHICH OF THE DAY'S OCCURRENCES */
  const nth = JSON.parse($('const m = { every: 8, unit: "hour" }; return JSON.stringify(["00:30", "08:30", "16:30", "23:59"].map(t => tickNth_(m, "2026-12-09 " + t).n));'));
  if (JSON.stringify(nth) !== '[1,2,3,3]') out.push('the day\'s occurrences of an 8-hourly meal are ' + JSON.stringify(nth) + ', not 1, 2, 3, 3');
  return out;
}
module.exports = { fail: 'a part of the day is still kept', pass: 'no parts of the day: only exact times and repeats',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a day-part reader back', file: ['js/shared-time.js', 'const TICK_CYCLE = ["00:00", "08:00", "16:00"];'] },
    { what: 'a part of the day in a shipped setting', file: ['data/settings/settings.json', JSON.stringify(Object.assign(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')), { planted: { value: { unit: 'cycle', cycles: ['"cycle"'] } } }))] }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('day-parts-gone: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) console.error('day-parts-gone: break not caught: ' + b.what); });
  console.log('day-parts-gone: ' + (f.length ? 'FAIL' : 'ok')); process.exit(f.length ? 1 : 0); }
