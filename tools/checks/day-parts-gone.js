/* @family. — tools/checks/day-parts-gone.js NO PARTS OF THE DAY (owner, 9 Dec, data/settings/owner.json decisions): no code, setting or
   kind holds a part of the day (no TICK_CYCLE, tickCycleSet_, ownerDay, shared-when, a `cycle` unit, the 8h word, a row's `cycles`); only
   exact times and repeats. The job day-parts-gone-9dec on a book(): the owner's cell (`cycle: owner`, three parts) with every old form
   (every 1, 3, 21; unit cycle; again; 8h; FREQ=HOURLY) and another person's (no cycle) end with no `cycle` and each repeat the same period
   in hours (the owner's every-8-hours routines every 8 hours from 00:00: 00:00, 08:00, 16:00); a food row's `cycles` its `meals`; a lesson's
   `every` (parts) its `hours`, read as the same weekly rule; the backup first; a re-run "nothing to do"; the proof holds. The meal is which
   of the day's occurrences (tickNth_): breakfast first. Made-up rows only.
   Planted: a day-part reader back; the job losing a period; the job without a backup. because: should.once+should.safe+word:time */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
const L = () => require('../lib/docket-rows.js');
const OWN = { v: 1, cycle: 'owner', lists: [{ name: 'Docket', items: [
  { id: 'trash', title: 'Throw trash away', every: 1 }, { id: 'pray', title: 'Pray', every: 3 }, { id: 'serve', title: 'Service', every: 21 },
  { id: 'cyc', title: 'Water', every: 2, unit: 'cycle' }, { id: 'again', title: 'Stretch', again: true }, { id: 'eight', title: 'Teeth', repeat: '8h' },
  { id: 'hourly', title: 'Check', rrule: 'FREQ=HOURLY;INTERVAL=2' }, { id: 'hours', title: 'Pill', every: 5, unit: 'hour' }, { id: 'rent', title: 'Rent', when: '2026-12-01', rrule: 'FREQ=MONTHLY;BYMONTHDAY=1' },
  { id: 'plain', title: 'Plain' }] }] };
const WANT = { trash: 8, pray: 24, serve: 168, cyc: 16, again: 8, eight: 8, hourly: 16, hours: 5, rent: null, plain: null };
const OTHER = { v: 1, lists: [{ name: 'Docket', items: [{ id: 'walk', title: 'Walk', every: 2 }] }] };
const SRC = ['js/shared-time.js', 'js/learn.js', 'backend/nightly.gs', 'backend/store-lessons.gs', 'backend/post-account.gs', 'backend/push.gs', 'backend/post-booking.gs', 'data/settings/settings.json', 'data/settings/kinds.json', 'tools/cards-gen.js'];
function faults(plant) {
  plant = plant || {}; const out = [];
  /* NOTHING HOLDS A PART OF THE DAY */
  SRC.forEach(f => { const t = plant.file && plant.file[0] === f ? plant.file[1] : fs.readFileSync(path.join(ROOT, f), 'utf8');
    [/TICK_CYCLE/, /tickCycleSet_/, /ownerDay/, /shared-when/, /whenOf_|ownerWhen_/, /"cycle"/, /"8h"/, /firstPart/, /\.cycles\b/].forEach(re => { if (re.test(t)) out.push(f + ' holds a part of the day: ' + re); }); });
  if (fs.existsSync(path.join(ROOT, 'js/shared-when.js'))) out.push('js/shared-when.js (the day-part reader) is back');
  /* THE JOB, ON A BOOK() */
  const x = L().book(OWN), $ = x.$;
  x.bk.tabs.things.v.push(x.person('B', 'PB', OTHER).slice(),
    ['F1', 'food', '"Oats"', 'food', '[]', '', JSON.stringify({ group: 'Main', cycles: '1' })],
    ['L-A', 'lesson', '"Maths"', 'lesson', '["PT","PL"]', JSON.stringify({ when: '2026-12-12T10:00', minutes: 60, every: 21 }), JSON.stringify({ id: 'L-A', learnerId: 'PL', tutorId: 'PT', learners: ['PL'] })]);
  { const f = L().on($); if (f) return out.concat(f); } /* ONE STORE (9 Dec): the Docket is rows, always */
  if (plant.code) $(plant.code);
  const run = () => $('return MIGRATIONS.find(m => m.id === "day-parts-gone-9dec").run();');
  const s = run(); if (/threw/.test(String(s)) || s === 'nothing to do') return out.concat('the job: ' + s);
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  const bk = x.bk.tabs.backup_day_parts_gone_9dec; if (!bk || JSON.stringify(bk.v).indexOf('owner') < 0 || JSON.stringify(bk.v).indexOf('cycles') < 0) out.push('no backup holding the old cells (backup_day_parts_gone_9dec)');
  const cell = pid => JSON.parse($('clearCache(); return read(TAB.people).rows.find(r => r.person_id === "' + pid + '").todo;'));
  const g = cell('POWN'); if ('cycle' in g) out.push('the owner\'s Docket still holds its parts of the day');
  const got = JSON.parse($('const it = ' + JSON.stringify(g.lists[0].items) + '; return JSON.stringify(it.map(x => [x.id, every_(x), x.unit || "", repeatAt_(x, "2026-12-09 09:30") == null ? null : tickIso_(repeatAt_(x, "2026-12-09 09:30")).slice(11)]));'));
  got.forEach(([id, h, u]) => { if (h !== WANT[id]) out.push(id + ' repeats every ' + h + ' hours, not ' + WANT[id]); if (u === 'cycle') out.push(id + ' is still in cycles'); });
  if ((got.find(r => r[0] === 'trash') || [])[3] !== '08:00') out.push('an 8-hour routine is not from 00:00 (at 09:30 its occurrence began ' + (got.find(r => r[0] === 'trash') || [])[3] + ')');
  if ((g.lists[0].items.find(i => i.id === 'again') || {}).again !== true) out.push('`again` was lost');
  const b = cell('PB').lists[0].items[0]; if ($('return String(every_(' + JSON.stringify(b) + '));') !== '48') out.push('another person\'s every 2 (days, one part a day) is not 48 hours: ' + JSON.stringify(b));
  const f1 = JSON.parse(x.bk.tabs.things.v.find(r => r[0] === 'F1')[6]); if (f1.meals !== '1' || 'cycles' in f1) out.push('a food row\'s cycles is not its meals: ' + JSON.stringify(f1));
  const la = JSON.parse(x.bk.tabs.things.v.find(r => r[0] === 'L-A')[5]); if (la.hours !== 168 || 'every' in la) out.push('a lesson\'s every 21 parts is not 168 hours: ' + JSON.stringify(la));
  const rr = $('clearCache(); return JSON.stringify((allLessons_().find(l => l.ls.id === "L-A") || {}).ls.rrule);'); if (rr !== '"FREQ=WEEKLY"') out.push('the lesson does not read as weekly: ' + rr);
  if ($('return proofDayParts_();') !== '') out.push('the proof does not hold: ' + $('return proofDayParts_();'));
  /* THE MEAL IS WHICH OF THE DAY'S OCCURRENCES */
  const nth = JSON.parse($('const m = { every: 8, unit: "hour" }; return JSON.stringify(["00:30", "08:30", "16:30", "23:59"].map(t => tickNth_(m, "2026-12-09 " + t).n));'));
  if (JSON.stringify(nth) !== '[1,2,3,3]') out.push('the day\'s occurrences of an 8-hourly meal are ' + JSON.stringify(nth) + ', not 1, 2, 3, 3');
  return out;
}
module.exports = { fail: 'a part of the day is still kept, or the job changed a period', pass: 'no parts of the day: only exact times and repeats; the job keeps every period in hours, backup first',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a day-part reader back', file: ['js/shared-time.js', 'const TICK_CYCLE = ["00:00", "08:00", "16:00"];'] },
    { what: 'the job losing a period', code: 'const __d = dayPartsItem_; dayPartsItem_ = (it, L) => __d(it, 1);' },
    { what: 'the job without a backup', code: 'MIGRATIONS.find(m => m.id === "day-parts-gone-9dec").backups = []; MIGRATIONS.find(m => m.id === "day-parts-gone-9dec").run = () => migrate_(Object.assign({ id: "day-parts-gone-9dec", backup: "backup_elsewhere" }, dayPartsJob_()));' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('day-parts-gone: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) console.error('day-parts-gone: break not caught: ' + b.what); });
  console.log('day-parts-gone: ' + (f.length ? 'FAIL' : 'ok')); process.exit(f.length ? 1 : 0); }
