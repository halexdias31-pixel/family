#!/usr/bin/env node
/* @family. — tools/place-lead.js GETTING THERE IS WORKED OUT, NEVER TYPED (rule 1.39, 1.75; owner 29 Nov). backend/booking.gs placeLeadsPure_ /
   placeLeads_ through backend/post-booking.gs lessons and placeSave and backend/post-account.gs docketImport (read) in the backend vm, with the
   Maps service made up (a table of made-up routes, each call counted), on made-up people and made-up addresses; js/map.js dkLessonLine_ for the
   "leave by" a Docket draws. One check per thing the owner notices:
   a lesson's "leave by" is its start minus the route's minutes by the owner's own travel mode (a typed `lead` is not offered, is ignored, and an
   old one is migrated away); the route starts at the place of the event just before it that day, else at home (a Docket event with a place
   counts too); an online lesson is 0 (no "leave by"), an unknown route 15; each route's minutes are kept and the Maps service is not asked again
   until an address changes. Each rule proved by breaking the result (--prove prints it). No real address anywhere, by design. Run by tools/build.js. */
'use strict';
const vm = require('vm');
const { report, main, text } = require('./lib/gen.js');
const { load, book } = require('./lib/backend-vm.js');

const P = (id, role, first, x) => Object.assign({ person_id: id, role, first_name: first, last_name: 'Madeup', email: id.toLowerCase() + '@example.test' }, x || {});
const MEET = 'https://meet.google.com/abc-defg-hij';
const HOME = '9 Madeup Lane, ZZ9 9ZZ', A = '1 Madeup Road, ZZ1 1ZZ', A2 = '3 Madeup Close, ZZ3 3ZZ', B = '2 Madeup Street, ZZ2 2ZZ';
const PEOPLE = () => [P('P-PAR', 'client', 'Pat'), P('P-K1', 'student', 'Kit', { date_of_birth: '2015-01-01' }), P('P-TUT', 'tutor', 'Tam', { availability: 'm14,m17,m18,m19,tu17,w16' }),
  P('P-ADM', 'admin', 'Ada', { address: '9 Madeup Lane', postcode: 'ZZ9 9ZZ', travel_mode: 'transit' })];
/* THE MADE-UP ROUTES (minutes): home to A 20, A to B 12, home to B 30, home to A2 22, A2 to B 14; anything else no route. */
const ROUTES = { [HOME + '>' + A]: 20, [A + '>' + B]: 12, [HOME + '>' + B]: 30, [HOME + '>' + A2]: 22, [A2 + '>' + B]: 14 };
const clock = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13), +s.slice(14, 16));

function sheet() {
  const Bk = book();
  Bk.tabs.items = Bk.sheet('items', [['id', 'kind', 'data_1']].concat(PEOPLE().map(p => [p.person_id, 'person', JSON.stringify(p)])));
  Bk.tabs.items.getParent = () => Bk.ss;
  return Bk;
}
function at(Bk, when, asked) {
  const ctx = load({ at: clock(when), console: { log() {}, warn() {}, error() {} } });
  ctx.findSheet_ = a => Bk.tabs[a.names[0]] || null;
  Object.assign(ctx, { jsonOut: o => o, deliver_: () => ({}), notify: () => {}, ownerEmail_: () => 'p-adm@example.test', isChild_: p => !!p && String(p.role) === 'student',
    acceptedLinks: () => [{ parent_id: 'P-PAR', child_id: 'P-K1', state: 'accepted' }], lessonPrice_: () => null });
  const f = { o: '', d: '', m: '' };
  const finder = { setOrigin(x) { f.o = x; return finder; }, setDestination(x) { f.d = x; return finder; }, setMode(x) { f.m = x; return finder; },
    getDirections() { asked.push(f.m + ':' + f.o + '>' + f.d); const n = ROUTES[f.o + '>' + f.d]; if (n == null) throw new Error('NOT_FOUND'); return { routes: [{ legs: [{ duration: { value: n * 60 - 30 } }] }] }; } };
  ctx.Maps = { DirectionFinder: { Mode: { DRIVING: 'DRIVING', WALKING: 'WALKING', BICYCLING: 'BICYCLING', TRANSIT: 'TRANSIT' } }, newDirectionFinder: () => finder };
  const call = (fn, body) => { ctx.clearCache(); let o; try { o = ctx[fn](body, '', Date.now()); } catch (e) { o = { threw: String(e && e.stack || e) }; } return o; };
  const seen = id => { const r = call('postLessons_', { personId: id }); return (r && r.lessons) || []; };
  return { ctx, call, seen };
}
function drawn() {
  const map = text('js/map.js'), tiles = text('js/tiles.js');
  const grab = (src, re) => { const m = re.exec(src); if (!m) throw new Error('place-lead: no ' + re); return m[0]; };
  const code = grab(map, /\nconst dkPounds_ = [^\n]*\n/) + grab(map, /\nfunction dkLessonLine_\([^)]*\) \{[\s\S]*?\n\}\n/) + grab(map, /\nfunction dkLeave_\([^)]*\) \{[\s\S]*?\n\}\n/)
    + grab(tiles, /\nfunction tile_\(o\) \{[\s\S]*?\n\}\n/);
  const c = { esc: s => String(s), tileIcon_: () => '', cardFold_: (key, head, blocks) => ({ key, head, blocks: blocks.filter(Boolean) }) };
  vm.createContext(c); vm.runInContext(code + '\nthis.line = dkLessonLine_;', c);
  const flat = b => [b.head && b.head.text, b.text].concat((b.blocks || []).map(flat)).filter(Boolean).join(' | ');
  return (ls, now) => flat(c.line(JSON.parse(JSON.stringify(ls)), now));
}
const cellOf = (Bk, id) => JSON.parse(JSON.parse(Bk.tabs.items.v.find(x => x[0] === id)[2]).lessons || '{}');
const setCell = (Bk, id, fn) => { const r = Bk.tabs.items.v.find(x => x[0] === id), p = JSON.parse(r[2]); fn(p); r[2] = JSON.stringify(p); };

function scene() {
  const m = {}, Bk = sheet(), draw = drawn(), asked = [];
  const a = at(Bk, '2026-11-20T10:00', asked);
  m.pa = a.call('postPlaceSave_', { personId: 'P-ADM', name: 'Madeup A', address: '1 Madeup Road', postcode: 'ZZ1 1ZZ', lead: 99 });
  m.pb = a.call('postPlaceSave_', { personId: 'P-ADM', name: 'Madeup B', address: '2 Madeup Street', postcode: 'ZZ2 2ZZ' });
  m.pn = a.call('postPlaceSave_', { personId: 'P-ADM', name: 'Online', meet: MEET });
  m.pz = a.call('postPlaceSave_', { personId: 'P-ADM', name: 'Madeup Far', address: '8 Nowhere Row', postcode: 'ZZ8 8ZZ' });
  const pid = x => x.place && x.place.id;
  /* Monday 23 Nov: 14:00 at A, 17:00 at B, 18:30 online; Tuesday 24 Nov 17:00 at B (the first that day); Wednesday 25 Nov 16:00 at Far (no route). */
  const add = (start, place, rrule) => a.call('postAddLesson_', { personId: 'P-ADM', learnerId: 'P-K1', payerId: 'P-PAR', tutorId: 'P-TUT', start, minutes: 60, subject: 'Maths', through: 'Madeup Tutors Ltd', placeId: place, rrule: rrule || '', end: start.slice(0, 10) });
  m.l1 = add('2026-11-23T14:00', pid(m.pa)); m.l2 = add('2026-11-23T17:00', pid(m.pb)); m.l3 = add('2026-11-23T18:30', pid(m.pn));
  m.l4 = add('2026-11-24T17:00', pid(m.pb)); m.l5 = add('2026-11-25T16:00', pid(m.pz));
  /* AN OLD TYPED LEAD in the cell, from before: migrated away on the next save. */
  setCell(Bk, 'P-ADM', p => { const c = JSON.parse(p.lessons); c.places.forEach(x => { x.lead = 45; }); p.lessons = JSON.stringify(c); });
  /* THE OWNER'S DOCKET: an event on Monday at 20:00 at A, just after the online lesson (so from home). */
  setCell(Bk, 'P-ADM', p => { p.todo = JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Made-up drop-off', start: '2026-11-23T20:00', placeId: pid(m.pa) }] }] }); });
  const b = at(Bk, '2026-11-23T09:00', asked);
  const id = x => x.lesson && x.lesson.id, find = (L, x) => L.find(l => l.id === id(x)) || {};
  m.first = b.seen('P-ADM'); m.askedFirst = asked.slice();
  m.leads = [m.l1, m.l2, m.l3, m.l4, m.l5].map(x => find(m.first, x).place && find(m.first, x).place.lead);
  m.draw1 = draw(find(m.first, m.l1), '2026-11-23 09:00'); m.draw2 = draw(find(m.first, m.l2), '2026-11-23 09:00'); m.draw3 = draw(find(m.first, m.l3), '2026-11-23 09:00');
  m.par = b.seen('P-PAR'); m.drawPar = draw(find(m.par, m.l2), '2026-11-23 09:00');
  m.dk = b.call('postDocketImport_', { personId: 'P-ADM', read: true });
  m.cell = cellOf(Bk, 'P-ADM');
  /* AGAIN, nothing changed: nothing asked. */
  const n0 = asked.length; b.seen('P-ADM'); b.seen('P-PAR'); b.call('postDocketImport_', { personId: 'P-ADM', read: true }); m.againAsked = asked.length - n0;
  /* A's ADDRESS CHANGES: only the routes to and from it are asked again. */
  a.call('postPlaceSave_', { personId: 'P-ADM', id: pid(m.pa), name: 'Madeup A', address: '3 Madeup Close', postcode: 'ZZ3 3ZZ' });
  const n1 = asked.length; m.moved = b.seen('P-ADM'); m.movedAsked = asked.slice(n1);
  m.movedLeads = [m.l1, m.l2].map(x => find(m.moved, x).place && find(m.moved, x).place.lead);
  /* THE JOB: old typed leads (a place's, a Docket item's) removed, backup first; a re-run a no-op. */
  setCell(Bk, 'P-ADM', p => { const c = JSON.parse(p.lessons); c.places[0].lead = 45; p.lessons = JSON.stringify(c);
    const d = JSON.parse(p.todo); d.lists[0].items[0].lead = 10; p.todo = JSON.stringify(d); });
  b.ctx.clearCache(); m.job = b.ctx.placeLead29NovRun_(); b.ctx.clearCache(); m.job2 = b.ctx.placeLead29NovRun_();
  m.jobCell = JSON.stringify(cellOf(Bk, 'P-ADM')) + JSON.parse(Bk.tabs.items.v.find(x => x[0] === 'P-ADM')[2]).todo;
  m.backup = !!Bk.tabs.backup_place_lead_29nov;
  m.kinds = text('data/settings/kinds.json'); m.mapSrc = text('js/map.js');
  return m;
}
const err = o => !!(o && (o.error || o.threw));
const RULES = [
  ['a lesson\'s "leave by" is its start minus the route\'s minutes by the owner\'s travel mode; a typed lead is not offered, is ignored, and an old one migrated away', m => m.pa.success
    && m.leads[0] === 20 && /leave by 13:40/.test(m.draw1) && m.askedFirst.length > 0 && m.askedFirst.every(x => /^TRANSIT:/.test(x)) && !('lead' in m.pa.place)
    && m.cell.places.every(p => !('lead' in p)) && !/"f": "lead"/.test(m.kinds) && /leave by 16:48/.test(m.drawPar)
    && /^2 cell/.test(String(m.job)) && m.job2 === 'nothing to do' && !/"lead"/.test(m.jobCell) && m.backup],
  ['the route starts at the place of the event just before it that day, else at home (a Docket event with a place counts too)', m => m.leads[1] === 12 && m.leads[3] === 30
    && /leave by 16:48/.test(m.draw2) && m.dk && m.dk.success && m.dk.leads && m.dk.leads['0'] === 20 && m.askedFirst.indexOf('TRANSIT:' + A + '>' + B) >= 0],
  ['an online lesson takes 0 minutes to get to (no "leave by"); an unknown route 15', m => m.leads[2] === 0 && !/leave by/.test(m.draw3) && m.leads[4] === 15],
  ['each route\'s minutes are kept, and the Maps service is not asked again until an address changes', m => m.cell.routes && Object.keys(m.cell.routes).length >= 3 && m.againAsked === 0
    && m.movedAsked.length === 2 && m.movedAsked.indexOf('TRANSIT:' + HOME + '>' + A2) >= 0 && m.movedAsked.indexOf('TRANSIT:' + A2 + '>' + B) >= 0 && m.movedLeads[0] === 22 && m.movedLeads[1] === 14],
];
function prove(m) {
  const cp = o => JSON.parse(JSON.stringify(o));
  const breaks = [x => { x.leads[0] = 45; }, x => { x.draw1 = x.draw1.replace('13:40', '13:45'); }, x => { x.askedFirst[0] = 'DRIVING:' + HOME + '>' + A; }, x => { x.pa.place.lead = 99; },
    x => { x.cell.places[0].lead = 45; }, x => { x.kinds += '"f": "lead"'; }, x => { x.job2 = '1 cell(s)'; }, x => { x.jobCell += '"lead":10'; }, x => { x.backup = false; },
    x => { x.leads[1] = 30; }, x => { x.leads[3] = 12; }, x => { x.dk.leads['0'] = 15; }, x => { x.draw2 = x.draw2.replace('16:48', '16:30'); },
    x => { x.leads[2] = 15; }, x => { x.draw3 += ' leave by 18:15'; }, x => { x.leads[4] = 0; },
    x => { x.againAsked = 1; }, x => { x.movedAsked.push('x'); }, x => { x.movedLeads[0] = 20; }, x => { delete x.cell.routes; }];
  return breaks.map((b, i) => { const x = cp(m); b(x); return RULES.some(([, r]) => { try { return !r(x); } catch (e) { return true; } }) ? -1 : i; }).filter(i => i >= 0);
}
function run() {
  const bad = [], checks = [];
  let m = null; try { m = scene(); } catch (e) { console.log(e.stack); }
  if (!m) checks.push(['the place actions ran', () => false]);
  else {
    RULES.forEach(([n, f]) => checks.push([n, () => f(m)]));
    checks.push(['every break of the result caught', () => { const missed = prove(m);
      if (missed.length || process.argv.includes('--prove')) console.log('  --prove: ' + (missed.length ? 'break(s) missed: ' + missed.join(',') : 'every break caught'));
      return !missed.length; }]);
  }
  checks.forEach(([name, f]) => { let ok = false; try { ok = f(); } catch (x) { ok = false; } if (!ok) bad.push(name); });
  console.log('place-lead: ' + checks.length + ' rules; ' + bad.length + ' broken' + (bad.length ? ': ' + bad.join(' | ') : ''));
  if (bad.length && m && process.argv.includes('--why')) console.log(JSON.stringify(['askedFirst', 'leads', 'draw1', 'draw2', 'draw3', 'drawPar', 'againAsked', 'movedAsked', 'movedLeads', 'cell', 'job', 'job2', 'jobCell'].map(k => [k, m[k]]).concat([['dk', m.dk && m.dk.leads]])));
  report('place-lead', bad, 'place lead rule(s) broken');
  return { n: checks.length, bad: bad.length };
}
module.exports = { run };
main(module, run);
