/* @family. — tools/checks/birthday.js A BIRTHDAY EVERY YEAR, ON THE DAY (owner, 5 Dec): the backend's birthdayTasksPure_ and the one time
   model's FREQ=YEARLY (js/shared-time.js tickOccur_), run as the backend runs them (tools/lib/backend-vm.js), made-up people only: 29 February
   falls on 1 March in a common year and on itself in a leap year; an age only when the year is real (2000 the placeholder, 1 January 2000 no
   date); shown ahead under Later like any dated task (owner, 9 Dec), open on the day. because: word:time+persons */
'use strict';
let B;
function faults(plant) {
  B = B || require('../lib/backend-vm.js').load();
  const $ = n => B.$(n), M = $('tickMin_'), iso = $('tickIso_'), out = [];
  const occ = plant && plant.occur || $('tickOccur_');
  /* on rows: each made-up item first written to a person's Docket rows on a book() and read back (tools/lib/docket-rows.js). */
  const via = it => (plant && plant.rows ? require('../lib/docket-rows.js').trip(it) : it);
  const list = (it, a, b) => [...occ(via(it), M(a), M(b))].map(iso).join(' ');
  const leap = { title: 'L', when: '2012-02-29', rrule: 'FREQ=YEARLY', ahead: 0 };
  const got = list(leap, '2026-01-01', '2029-12-31');
  if (got !== '2026-03-01T00:00 2027-03-01T00:00 2028-02-29T00:00 2029-03-01T00:00') out.push('29 February every year: ' + got);
  const plain = list({ when: '2015-07-04', rrule: 'FREQ=YEARLY' }, '2026-01-01', '2027-12-31');
  if (plain !== '2026-07-04T00:00 2027-07-04T00:00') out.push('a yearly day: ' + plain);
  if (list({ when: '2030-07-04', rrule: 'FREQ=YEARLY' }, '2026-01-01', '2029-12-31')) out.push('a yearly day before its start');
  const mk = (plant && plant.items) || $('birthdayTasksPure_');
  const its = mk([{ id: 'P1', first: 'Ann', dob: '2012-02-29' }, { id: 'P2', first: 'Bo', dob: '2000-05-06' }, { id: 'P3', first: 'Cy', dob: '2000-01-01' }], '2026-12-05');
  const t = its.map(x => x.title).join(' | ');
  if (t !== "Ann's birthday (15) | Bo's birthday") out.push('titles and ages: ' + t);
  /* THE NEXT ONE, NEVER A PAST ONE (owner, 13 Dec: "Sat 4th Dec" shown on the 13th): read on 13 December, a 4 December birthday's first day is next year's. */
  const nx = mk([{ id: 'P4', first: 'Di', dob: '2010-12-04' }], '2026-12-13')[0], first = [...occ(via(nx), M('2026-01-01'), M('2028-12-31'))].map(iso)[0] || '';
  if (first.slice(0, 10) !== '2027-12-04') out.push('a birthday read after its day starts at ' + (first || 'nothing') + ', not next year\'s (2027-12-04)');
  /* WHOSE (owner, 5 Dec): the owner sees a made-up tutor with no family link, a child and a parent he teaches, and his links; another viewer
     only their own links; nobody themselves. */
  const who = (plant && plant.who) || $('birthdayPeoplePure_');
  const rows = [{ person_id: 'O', role: 'admin' }, { person_id: 'T', role: 'tutor' }, { person_id: 'K', role: 'student' },
    { person_id: 'C', role: 'client' }, { person_id: 'X', role: 'contact' }, { person_id: 'Y', role: 'contact' }];
  const links = [{ parent_id: 'O', child_id: 'X' }, { parent_id: 'C', child_id: 'K' }];
  const ids = (me, o) => who(rows, links, { person_id: me }, o).map(r => r.person_id).sort().join(',');
  if (ids('O', true) !== 'C,K,T,X,Y') out.push('the owner sees: ' + ids('O', true) + ' (want C,K,T,X,Y: every account, no role picks them)');
  if (ids('C', false) !== 'K') out.push('another viewer sees: ' + ids('C', false) + ' (want K, their link only)');
  const sort = (plant && plant.sort) || $('tickSort_'), now = '2027-03-01 09:00', g = sort(its, now, []), dayBefore = sort(its, '2027-02-28 09:00', []);
  if (g.open.indexOf(0) < 0) out.push('not shown on the day (1 March in a common year)');
  if (dayBefore.later.indexOf(0) < 0 || dayBefore.open.indexOf(0) >= 0) out.push('not shown ahead under Later the day before (owner, 9 Dec)');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)),
  fail: 'a birthday is not on its day every year',
  pass: 'birthdays yearly, 29 February on 1 March, an age only from a real year',
  breaks: [{ what: 'yearly read as once', occur: (it, a, b) => B.$('tickOccur_')(Object.assign({}, it, { rrule: '' }), a, b) },
    { what: 'a birthday from its birth date', items: (p, d) => B.$('birthdayTasksPure_')(p, d).map((x, i) => Object.assign({}, x, { start: p[i].dob, when: p[i].dob })) },
    { what: 'owner by links only', who: (r, l, m) => B.$('birthdayPeoplePure_')(r, l, m, false) },
    { what: 'hidden before its day', sort: (its, now, l) => { const g = B.$('tickSort_')(its, now, l); return Object.assign({}, g, { later: g.later.filter(i => +its[i].ahead !== 0) }); } },
    { what: 'placeholder year aged', items: (p, d) => B.$('birthdayTasksPure_')(p.map(x => Object.assign({}, x, { dob: x.dob.replace(/^2000-05/, '2001-05') })), d) }],
};
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('birthday: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0);
  console.log('birthday: ' + (f.length || !caught ? 'FAIL' : 'ok')); process.exit(f.length || !caught ? 1 : 0);
}
