/* @family. — tools/checks/booking-readers.js EVERY READER OF BOOKINGS THROUGH ONE HELPER, AND A BOOKING SEEN ONLY BY THOSE ON IT (owner,
   10 Dec: a booking is a task with activity booking; its audience is its made_by and shared_with like any task). Read: no backend file but the
   one reader (booking.gs bookingTabs_) and the owner jobs asks the store for kind booking. Run on a book(): bookingRows_() hands back a booking
   task and a row still stored as kind booking; the item door's read of tasks gives a booking to its maker, its person and those it is shared
   with, never to another signed-in account (who still sees an ordinary task) or to a guest. Planted: a reader back on the store, and a
   booking seen by every signed-in account. because: should.once+should.private */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const ALLOWED = ['backend/access-job-bookingTask10Dec.gs'];
function faults(read, plant) {
  const out = [], R = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  fs.readdirSync(path.join(ROOT, 'backend')).filter(f => /\.gs$/.test(f) && f !== 'cards-gen.gs').map(f => 'backend/' + f).forEach(f => {
    let s = R(f);
    if (plant && plant.reader && f === 'backend/doget.gs') s = s.replace('bookingRows_()', "readKind_('booking').rows");
    if (ALLOWED.indexOf(f) < 0 && /readKind_\(\s*['"]booking['"]\s*\)|itemKind_\(\s*['"]booking['"]\s*\)/.test(s)) out.push(f + ' reads bookings past the one reader (booking.gs bookingTabs_)');
  });
  const L = require('../lib/docket-rows.js'), x = L.book(), $ = x.$, J = JSON.stringify, H = require('../lib/backend-vm.js').HEAD;
  x.mk('things', [H.things,
    ['PO', 'person', J('Olly'), 'own', J(['PO', '']), '', J({ role: 'admin', last_name: 'Made', handle: 'olly_calm2' })],
    ['PK', 'person', J('Kit'), 'own', J(['PK', 'PO']), '', J({ last_name: 'Made', handle: 'kit_kind3' })],
    ['PS', 'person', J('Sam'), 'own', J(['PS', 'PO']), '', J({ last_name: 'Made', handle: 'sam_calm4' })],
    ['PX', 'person', J('Rex'), 'own', J(['PX', 'PO']), '', J({ last_name: 'Made', handle: 'rex_bold5' })],
    ['J-1', 'task', J('Maths'), 'again', J(['PK']), '', J({ task_id: 'J-1', job_id: 'J-1', activity: 'booking', made_by: 'PO', shared_with: 'PS', tutor_pay: 40 })],
    ['T-1', 'task', J('Walk'), 'again', J(['PO']), '', J({ task_id: 'T-1', made_by: 'PO' })],
    ['J-0', 'booking', J('English'), 'teaching', J(['PK', null]), '', J({ job_id: 'J-0' })]]);
  if (plant && plant.code) $(plant.code);
  const rows = $('clearCache(); return bookingRows_().map(r => jobIdOf_(r)).sort().join(" ");');
  if (rows !== 'J-1') out.push('bookingRows_ does not hand back exactly the booking tasks: ' + rows);
  const lim = $('return bookingFields_().map(F => F.f + ":" + F.max).sort().join(" ");');
  if (lim !== 'level:80 room:80 venue:80') out.push('a booking\'s declared fields are not read from activities.booking: ' + lim);
  const sees = who => $('clearCache(); const v = ' + (who ? 'itemViewer_(readKind_("person").rows.find(r => r.person_id === "' + who + '"))' : 'itemViewer_(null)')
    + '; const r = itemRead_({ kind: "task" }, v); return r.items ? r.items.map(i => i.id).sort().join(" ") : JSON.stringify(r);');
  ['PO', 'PK', 'PS'].forEach(p => { const s = sees(p); if (!/J-1/.test(s)) out.push(p + ' (on the booking) does not see it among tasks: ' + s); });
  const rex = sees('PX');
  if (/J-1/.test(rex)) out.push('a signed-in account not on the booking sees it among tasks: ' + rex);
  if (!/T-1/.test(rex)) out.push('an ordinary task is no longer seen by a signed-in account: ' + rex);
  if (/J-1/.test(sees(''))) out.push('a guest sees a booking');
  const pay = $('clearCache(); const r = itemRead_({ kind: "task", ids: ["J-1"] }, itemViewer_(readKind_("person").rows.find(r => r.person_id === "PS"))); return String(((r.items || [])[0] || { data: {} }).data.tutor_pay);');
  if (pay !== '40') out.push('the money is not open to someone on the booking: ' + pay);
  return out;
}
module.exports = { fail: 'every booking reader goes through booking.gs bookingTabs_, and a booking is seen only by those on it',
  pass: 'one booking reader (bookingTabs_: the tasks with activity booking; no stored kind booking); a booking task seen by its maker, person and shared_with with its money, never by another account or a guest',
  run: (read, tracked, plant) => faults(read, plant),
  breaks: [{ what: 'a reader back on the store by kind', reader: true },
    { what: 'a booking seen by every signed-in account', code: 'ITEM_KIND_DETAILS.shared = [];' }] };
if (require.main === module) { const f = faults(); f.forEach(y => console.error('booking-readers: ' + y)); console.log('booking-readers: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
