/* @family. — tools/checks/guest-lessons.js AN OPEN CLASS, SIGNED OUT, IS ITS PUBLIC FACTS ONLY (owner, 26 Dec: private unless made public, for
   everyone). Run in the backend as it runs (tools/lib/backend-vm.js): a full lesson card, every key the site's own card holds, through
   get-shop.gs jobGuest_ keeps no client, seat, chat, pay or address; its place is a public venue's name or Online, never a home; its tutor by
   their public name (a first name unless known adult); and getJobs_ sends a signed-out viewer only that, in the one list `jobs`. Planted: a
   client field reaching a guest; a guest sent the whole card; a home address as the place. because: should.private */
'use strict';
const CARD = { id: 'J-1', type: 'job', kind: '', openToOthers: true, seatsGoing: 2, status: 'active', subject: 'Maths', level: 'GCSE', title: 'GCSE Maths',
  subtitle: 'Monday @ 13:00', day: 'Monday', time: '13:00', price: 12, spotsLeft: 2, maxKids: 4, capacity: '2/4 in', dates: '07/09/26', location: '9 Secret Lane',
  forChildren: ['Kidname'], client: 'Payername', requestedTutor: 'P-T', tutorStatus: 'Confirmed', clientHosts: false, splitEmails: 'a@example.invalid',
  slots: [{ n: 1, client: 'Payername', chat: 'hello' }], tutorSlots: [{ key: 'a', name: 'P-T', chats: {} }], tutorPay: 5, adminKeeps: 3, feesKept: 1, events: [{ who: 'Payername' }], image2: 'x' };
const LEAKS = ['Secret Lane', 'Kidname', 'Payername', 'example.invalid', 'hello', 'Tutorsurname', 'P-T'];
const ALLOWED = ['id', 'type', 'kind', 'openToOthers', 'seatsGoing', 'status', 'subject', 'level', 'service', 'title', 'subtitle', 'day', 'time', 'term', 'capacity',
  'maxKids', 'spotsLeft', 'isFull', 'weeks', 'dates', 'hours', 'startDate', 'endDate', 'price', 'location', 'tutor'];
function faults(src) {
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {} }), out = [];
  B.$('findPerson = n => (n === "T" ? { person_id: "P-T", first_name: "Tutorfirst", last_name: "Tutorsurname" } : null)');
  const g = B.$('jobGuest_')(Object.assign({}, CARD), { confirmedTutor: { name: 'T' } }, [{ name: 'Colliers Wood Library' }]);
  const extra = Object.keys(g).filter(k => ALLOWED.indexOf(k) === -1); if (extra.length) out.push('a guest\'s lesson carries ' + extra.join(', '));
  const said = JSON.stringify(g); LEAKS.forEach(s => { if (said.indexOf(s) !== -1) out.push('a private fact reaches a guest on a lesson ("' + s + '")'); });
  ['id', 'subject', 'level', 'title', 'day', 'time', 'price', 'spotsLeft'].forEach(k => { if (g[k] === undefined) out.push('a guest\'s lesson lacks its ' + k + ' (the class cannot be seen)'); });
  if (g.tutor !== 'Tutorfirst') out.push('a lesson\'s tutor reaches a guest as "' + g.tutor + '", not their public name');
  const v = B.$('jobGuest_')(Object.assign({}, CARD, { location: 'Colliers Wood Library' }), {}, [{ name: 'Colliers Wood Library' }]);
  if (v.location !== 'Colliers Wood Library') out.push('a public venue is not said as a guest\'s lesson place');
  const gs = (src && src['get-shop.gs']) || GS();
  if (!/payload\.jobs\.push\(meAskedName \? card : jobGuest_\(card, x, placesTab\)\)/.test(gs)) out.push('getJobs_ does not send a signed-out viewer the guest card');
  if (/payload\.(liveJobs|clientClasses)\b/.test(gs)) out.push('the lessons go out under more than one name');
  return out;
}
const GS = () => require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'backend', 'get-shop.gs'), 'utf8');
const plant = (a, b) => ({ 'get-shop.gs': GS().replace(a, b) });
const BREAKS = [
  { what: 'a client field reaches a guest', src: () => plant('[].concat(SHARED_SETTINGS.jobGuest)', "[].concat(SHARED_SETTINGS.jobGuest, 'client')") },
  { what: 'the kept keys read wrongly (none kept)', src: () => plant('[].concat(SHARED_SETTINGS.jobGuest)', '[].concat(SHARED_SETTINGS.jobGuest.value)') },
  { what: 'a guest sent the whole card', src: () => plant('payload.jobs.push(meAskedName ? card : jobGuest_(card, x, placesTab))', 'payload.jobs.push(card)') },
  { what: 'a home address as the place', src: () => plant("o.location = venue ? S(venue.name) :", "o.location = venue ? S(venue.name) : loc ||") }];
module.exports = { fail: 'a signed-out viewer is sent a lesson\'s private facts', pass: 'a signed-out viewer sees an open class by its public facts only, in one list',
  run: (t, tr, p) => faults(p && p.src ? p.src() : null), breaks: BREAKS };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('guest-lessons: ' + x));
  const missed = BREAKS.filter(b => !faults(b.src()).length); missed.forEach(b => console.error('guest-lessons: planted break not caught: ' + b.what));
  console.log('guest-lessons: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0);
}
