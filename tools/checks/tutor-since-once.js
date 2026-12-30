/* @family. — tools/checks/tutor-since-once.js A TUTOR'S FIRST LESSON, FOUND ONCE A REQUEST (coordinator, 30 Dec: [get people] 210 ms warm live;
   backend/get-people.gs tutorSince_): on a backend-vm with three tutors and many bookings, every tutor's year reads the bookings once and looks
   no person up one by one (findPerson), and a tutor whose first lesson is the earliest year known says so, by lesson. Planted: the bookings
   read again per tutor; the lesson looked up by display name. because: should.now */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), B = V.load({ at: true }), out = [];
  const $ = c => B.$('(() => {' + c + '})()');
  $(`globalThis.__n = { rows: 0, find: 0 };
    const people = [0, 1, 2].map(i => ({ person_id: 'T' + i, first_name: 'Tee' + i, last_name: 'Kay', listed: 'yes' })).concat([{ person_id: 'C0', first_name: 'See', last_name: 'Oh' }]);
    const jobs = []; for (let i = 0; i < 30; i++) jobs.push({ job_id: 'J' + i, activity: BOOKING_ACTIVITY, made_by: 'C0', people: JSON.stringify(['T' + (i % 3)]), lesson_dates: '', _row: i + 2 });
    readKind_ = k => ({ rows: k === 'person' ? people : [], sheet: {} });
    bookingTabs_ = () => { __n.rows++; return [{ rows: jobs }]; };
    whenRead_ = j => ({ dates: [(2015 + Number(j.job_id.slice(1)) % 7) + '-01-05'] });
    const fp = findPerson; findPerson = function () { __n.find++; return fp.apply(this, arguments); };
    holdsSite_ = () => false; relationsOf_ = r => ({ teaches: r.listed === 'yes' }); FIRST_LESSONS_ = null;`);
  if (plant && plant.code) $(plant.code);
  const got = $('return JSON.stringify([0, 1, 2].map(i => tutorSince_({ person_id: "T" + i, first_name: "Tee" + i, last_name: "Kay", listed: "yes" }, []))) + "|" + __n.rows + "|" + __n.find;');
  const [years, rows, find] = String(got).split('|');
  if (Number(rows) !== 1) out.push("three tutors' years read the bookings " + rows + ' times (once)');
  if (Number(find) !== 0) out.push("three tutors' years looked " + find + ' people up one by one (none)');
  const y = JSON.parse(years || '[]');
  if (!(y[0] && y[0].year === '2015' && y[0].from === 'lesson')) out.push('a tutor first taught in 2015 was given ' + JSON.stringify(y[0]));
  return out;
}
module.exports = { fail: "a tutor's first lesson is not found once a request", pass: "every tutor's first lesson is found from one read of the bookings, by id",
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the bookings read again per tutor', code: "const ts0 = tutorSince_; tutorSince_ = function (r, q) { FIRST_LESSONS_ = null; return ts0(r, q); };" },
    { what: 'the lesson looked up by display name', code: "const ts1 = tutorSince_; tutorSince_ = function (r, q) { return ts1(Object.assign({}, r, { person_id: personDisplayName(r) }), q); };" }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('tutor-since-once: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('tutor-since-once: a planted break was not caught: ' + b.what));
  console.log('tutor-since-once: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
