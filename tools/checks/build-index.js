/* @family. — tools/checks/build-index.js THE BUILD'S INDEXES (coordinator, 30 Dec: live, tutorsIn 27x and bookedCircles_ found each booking
   among every booking and each of its people among every person; backend/booking-tutors.gs buildIndex_): on a backend-vm with 20 bookings,
   every booking's people asked inside one build scope read the bookings once and search the people never, and answer as outside it; a store
   write inside the scope drops the indexes, so a booking added then is found. Planted: no index; the index kept past a write. because: should.now */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), B = V.load({ at: true }), out = [];
  const $ = c => B.$('(() => {' + c + '})()');
  $(`globalThis.__b = 0; globalThis.__f = 0;
    const people = [0, 1, 2, 3].map(i => ({ person_id: 'P' + i, first_name: 'Pe' + i, last_name: 'Ar', listed: i < 2 ? 'yes' : '' }));
    people.find = function () { __f++; return Array.prototype.find.apply(this, arguments); };
    globalThis.__jobs = []; for (let i = 0; i < 20; i++) __jobs.push({ job_id: 'J' + i, made_by: 'P' + (2 + i % 2), people: ['P' + (i % 2)], _row: i + 2 });
    readKind_ = k => ({ rows: k === 'person' ? people : [], sheet: {} });
    bookingTabs_ = () => { __b++; return [{ rows: __jobs.slice() }]; };
    relationsOf_ = r => ({ teaches: r.listed === 'yes' }); holdsSite_ = () => false;`);
  if (plant && plant.code) $(plant.code);
  const ask = 'JSON.stringify(__jobs.map(j => participantsOf(j.job_id)))';
  const one = $('return ' + ask + ';');
  const got = $('__b = 0; __f = 0; return tasksWithAll_(() => ' + ask + ') + "#" + __b + "#" + __f;');
  const [all, b, f] = String(got).split('#');
  if (all !== one) out.push("a booking's people inside the build differ from those asked outside it");
  if (Number(b) > 2) out.push("every booking's people inside one build read the bookings " + b + ' times (once, and once for the timed tasks)');
  if (Number(f) !== 0) out.push("every booking's people inside one build searched the people " + f + ' times (never: by the index)');
  if (!/tutor/.test(one)) out.push('the fixture has no tutor');
  const late = $('return tasksWithAll_(() => { participantsOf("J0"); __jobs.push({ job_id: "JX", made_by: "P2", people: ["P1"], _row: 99 }); storeUnlocked_({ getName: () => TAB.tasks }); return JSON.stringify(participantsOf("JX")); });');
  if (!/P1/.test(String(late))) out.push('a booking added by a store write inside the build was not found (' + late + ')');
  return out;
}
module.exports = { fail: "a build's bookings or people are searched again for every ask, or an index outlives a write", pass: "inside a build each booking and person is found by one index, dropped at any store write",
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'no index', code: "buildIndex_ = () => null;" },
    { what: 'the index kept past a write', code: "buildIndexDrop_ = () => { TASKS_WITH_BY_ = null; QUAL_FACTS_BY_ = null; };" }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('build-index: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('build-index: a planted break was not caught: ' + b.what));
  console.log('build-index: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
