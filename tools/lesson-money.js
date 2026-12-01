#!/usr/bin/env node
/* @step — through, places, siblings and money from lessons (rule 1.39, 1.75, owner 28 Nov): another company's lesson shows no price and makes no invoice or pay; a place is one private record (address and leave-by to those it is shared with); Online's Meet link the Join button; siblings share one lesson, one date swaps a learner; the invoice on the booking's first day, the tutor's pay from lessons taught, a cancelled lesson on the next invoice, an open-ended @family lesson (no end date, owner 29 Nov) asks for an end date instead of an invoice, nothing stored; --prove breaks each; fails the build */
/* @family. — tools/lesson-money.js THROUGH, PLACES, SIBLINGS AND MONEY FROM LESSONS (rule 1.39, 1.75; owner 28 Nov). backend/post-booking.gs
   addLesson / lessons / lessonPaid / lessonSwap / placeSave and backend/booking.gs lessonMoneyPure_ in the backend vm, on made-up people (a
   parent with two children, a tutor, a stranger, the owner), at three clocks; js/map.js dkLessonLine_ / dkLessonBlocks_ for what a Docket
   draws. One check per thing a person notices:
   a lesson booked through another company shows nobody a price and makes no invoice or pay; a lesson's place (one private record) shows its
   address and when to leave to those it is shared with, never to a stranger, and is not on the public venues list; Online is a place whose
   Meet link is the Join button; siblings share one lesson, and one date can swap a learner for that date only (the payer or the owner, never
   a stranger); on the booking's first day (not before) the owner's Docket shows "Invoice <family> — £X (N lessons)", the one price times the
   lessons from start to end; "Pay <tutor> — £Y (N lessons)" counts only lessons actually taught, and its tick marks them paid; a lesson
   cancelled after the invoice lands on the family's next invoice; a weekly lesson with no end date (owner, 29 Nov: open-ended) makes no
   invoice but "<family>: set an end date to invoice" on the owner's Docket, and another company's open-ended lesson none; the money is never stored (no invoice or pay record anywhere); only the
   owner sees it. Each rule proved by breaking the result (--prove prints it). No real names or text, by design. Run by tools/build.js. because: pays */
'use strict';
const vm = require('vm');
const { report, main, text } = require('./lib/gen.js');
const { load, book } = require('./lib/backend-vm.js');

const P = (id, role, first, x) => Object.assign({ person_id: id, role, first_name: first, last_name: 'Madeup', email: id.toLowerCase() + '@example.test' }, x || {});
const MEET = 'https://meet.google.com/abc-defg-hij';
const PEOPLE = () => [P('P-PAR', 'client', 'Pat'), P('P-K1', 'student', 'Kit', { date_of_birth: '2015-01-01' }), P('P-K2', 'student', 'Kai', { date_of_birth: '2016-01-01' }),
  P('P-K3', 'student', 'Kim', { date_of_birth: '2017-01-01' }), P('P-TUT', 'tutor', 'Tam', { availability: 'm17,m18,tu17,tu18,w17,w18,sa14' }), P('P-STR', 'client', 'Sam'), P('P-ADM', 'admin', 'Ada', { address: '9 Madeup Lane', postcode: 'ZZ9 9ZZ' })];
const PENCE = 2500, TPAY = 1500;
const clock = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13), +s.slice(14, 16));

/* ONE MADE-UP SPREADSHEET, read and written at any clock (`at`, 'yyyy-mm-ddThh:mm'). */
function sheet() {
  const B = book();
  B.tabs.items = B.sheet('items', [['id', 'kind', 'data_1']].concat(PEOPLE().map(p => [p.person_id, 'person', JSON.stringify(p)])));
  B.tabs.items.getParent = () => B.ss;
  return B;
}
function at(B, when) {
  const ctx = load({ at: clock(when), console: { log() {}, warn() {}, error() {} } });
  ctx.findSheet_ = a => B.tabs[a.names[0]] || null;
  Object.assign(ctx, { jsonOut: o => o, deliver_: () => ({}), notify: () => {}, ownerEmail_: () => 'owner@example.test', isChild_: p => !!p && String(p.role) === 'student',
    acceptedLinks: () => ['P-K1', 'P-K2', 'P-K3'].map(c => ({ parent_id: 'P-PAR', child_id: c, state: 'accepted' })),
    lessonPrice_: (b, t, dates) => (dates.length ? { totalPence: PENCE * dates.length, perLessonPence: PENCE, tutorPayPence: TPAY * dates.length } : null) });
  /* THE MAPS SERVICE, made up: every route 25 minutes (tools/place-lead.js checks the route itself). */
  const finder = { setOrigin() { return finder; }, setDestination() { return finder; }, setMode() { return finder; }, getDirections: () => ({ routes: [{ legs: [{ duration: { value: 1500 } }] }] }) };
  ctx.Maps = { DirectionFinder: { Mode: { DRIVING: 'driving', WALKING: 'walking', BICYCLING: 'bicycling', TRANSIT: 'transit' } }, newDirectionFinder: () => finder };
  const call = (fn, body) => { ctx.clearCache(); let o; try { o = ctx[fn](body, '', Date.now()); } catch (e) { o = { threw: String(e && e.stack || e) }; } return o; };
  const seen = id => { const r = call('postLessons_', { personId: id }); return (r && r.lessons) || []; };
  return { ctx, call, seen };
}
/* WHAT A DOCKET DRAWS: js/map.js's lesson lines and money block, and the one tile maker, in a vm. */
function drawn() {
  const map = text('js/map.js'), tiles = text('js/tiles.js');
  const grab = (src, re) => { const m = re.exec(src); if (!m) throw new Error('lesson-money: no ' + re); return m[0]; };
  /* THE ONE MONEY FORMATTER the line calls (js/core.js), with the site's currency and country. */
  const core = text('js/shared.js'), money = grab(core, /\nconst ISO_DAY_LEN = [^\n]*\n/) + grab(core, /\nconst locale_ = [^\n]*\n/) + grab(core, /\nfunction minorUnit_\([^)]*\) \{[\s\S]*?\n\}\n/)
    + grab(core, /\nfunction money_\([^\n]*\n/) + grab(core, /\nfunction fmtMoney_\([^)]*\) \{[\s\S]*?\n\}\n/);
  const code = money + grab(map, /\nconst dkPounds_ = [^\n]*\n/) + grab(map, /\nfunction dkLessonLine_\([^)]*\) \{[\s\S]*?\n\}\n/) + grab(map, /\nfunction dkCameTiles_\([^)]*\) \{[\s\S]*?\n\}\n/) + grab(map, /\nfunction dkLeave_\([^)]*\) \{[\s\S]*?\n\}\n/)
    + grab(map, /\nfunction dkMoneyLines_\(\) \{[\s\S]*?\n\}\n/) + grab(map, /\nfunction dkLessonBlocks_\([^)]*\) \{[\s\S]*?\n\}\n/) + grab(tiles, /\nfunction tile_\(o\) \{[\s\S]*?\n\}\n/);
  const c = { SHARED_SETTINGS: { currency: 'GBP', schoolYear: { country: 'GB' } }, Intl, DK: { lessons: [] }, esc: s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), tileIcon_: () => '<svg></svg>',
    cardFold_: (key, head, blocks) => ({ key, head, blocks: blocks.filter(Boolean) }), dkRow_: (key, head, blocks, look, tools) => ({ key, head, blocks: [].concat(blocks || [], tools || []).filter(Boolean) }) };
  vm.createContext(c); vm.runInContext(code + '\nthis.blocks = dkLessonBlocks_; this.tile = tile_;', c);
  const flat = b => [b.head && b.head.text, b.text, b.tiles ? c.tile(b.tiles) : ''].concat((b.blocks || []).map(flat)).filter(Boolean).join(' | ');
  return (lessons, now) => { c.DK.lessons = JSON.parse(JSON.stringify(lessons)); return c.blocks(now).map(flat).join(' || '); };
}
const rowOf = (B, id) => JSON.parse(B.tabs.items.v.find(x => x[0] === id)[2]);
const money = L => [].concat(...L.map(l => l.money || []));

function scene() {
  const m = {}, B = sheet(), draw = drawn();
  /* THE OWNER'S PLACES on 20 Nov: a made-up place (the made-up route 25 minutes from the owner's made-up home), and Online. */
  const a = at(B, '2026-11-20T10:00');
  m.home = a.call('postPlaceSave_', { personId: 'P-ADM', name: 'Madeup home', address: '1 Madeup Road', postcode: 'zz1 1zz' });
  m.online = a.call('postPlaceSave_', { personId: 'P-ADM', name: 'Online', meet: MEET });
  m.placeByPar = a.call('postPlaceSave_', { personId: 'P-PAR', name: 'Mine', address: 'x' });
  /* (1) THROUGH ANOTHER COMPANY: Tuesdays 17:00, to 15 Dec, for Kit, at home. */
  m.other = a.call('postAddLesson_', { personId: 'P-ADM', learnerId: 'P-K1', payerId: 'P-PAR', tutorId: 'P-TUT', start: '2026-11-24T17:00', minutes: 60, rrule: 'FREQ=WEEKLY', end: '2026-12-15', subject: 'Maths', through: 'Madeup Tutors Ltd', placeId: m.home.place && m.home.place.id });
  /* (2) @FAMILY, SIBLINGS: Mondays 17:00, 23 Nov to 14 Dec, Kit and Kai together, online; then booking two, 4 Jan to 25 Jan. */
  m.ours = a.call('postAddLesson_', { personId: 'P-PAR', learnerId: 'P-K1', learnerIds: ['P-K2'], tutorId: 'P-TUT', start: '2026-11-23T17:00', minutes: 60, rrule: 'FREQ=WEEKLY', end: '2026-12-14', subject: 'Maths', place: 'Online' });
  /* BOOKING TWO, made on 20 Nov: booking one's Mondays end 14 Dec, so 4 Jan is free (busy is per actual date, tutorBusyPure_). */
  m.next = a.call('postAddLesson_', { personId: 'P-PAR', learnerId: 'P-K1', tutorId: 'P-TUT', start: '2027-01-04T17:00', minutes: 60, rrule: 'FREQ=WEEKLY', end: '2027-01-25', subject: 'Maths', placeId: m.home.place && m.home.place.id });
  const id = m.ours.lesson && m.ours.lesson.id, nid = m.next.lesson && m.next.lesson.id;
  /* (3) A SWAP for 30 Nov only: Kim instead of Kai (by the parent); a stranger's swap refused. */
  m.swap = a.call('postLessonSwap_', { personId: 'P-PAR', lessonId: id, date: '2026-11-30T17:00', out: 'P-K2', in: 'P-K3' });
  m.swapStr = a.call('postLessonSwap_', { personId: 'P-STR', lessonId: id, date: '2026-12-07T17:00', out: 'P-K2', in: 'P-K3' });
  m.who = ['2026-11-23T17:00', '2026-11-30T17:00', '2026-12-07T17:00'].map(d => a.ctx.lessonWhoPure_(JSON.parse(rowOf(B, 'P-K1').lessons).lessons.find(l => l.id === id), d));
  m.k3sees = a.seen('P-K3').map(l => l.id);
  /* (4) WHO SEES WHAT, before the first day (22 Nov) and on it (23 Nov 18:30, one lesson taught). */
  const b = at(B, '2026-11-22T09:00'), c = at(B, '2026-11-23T18:30');
  m.before = money(b.seen('P-ADM'));
  m.first = c.seen('P-ADM'); m.firstPar = c.seen('P-PAR'); m.firstTut = c.seen('P-TUT'); m.firstStr = c.seen('P-STR'); m.firstKid = c.seen('P-K1');
  m.firstMoney = money(m.first);
  m.drawAdm = draw(m.first, '2026-11-23 18:30'); m.drawPar = draw(m.firstPar, '2026-11-23 18:30'); m.drawKid = draw(m.firstKid, '2026-11-23 18:30');
  m.drawTut = draw(m.firstTut, '2026-11-23 10:00');
  /* (5) THE TUTOR'S PAY: cancel 7 Dec after the invoice; on 15 Dec 09:00 three were taught (23, 30 Nov, 14 Dec); tick it; then booking two. */
  m.ex = (() => { const r = B.tabs.items.v.find(x => x[0] === 'P-K1'), p = JSON.parse(r[2]), L = JSON.parse(p.lessons);
    L.lessons.find(l => l.id === id).exdate = ['2026-12-07T17:00']; p.lessons = JSON.stringify(L); r[2] = JSON.stringify(p); return true; })();
  const d = at(B, '2026-12-15T09:00');
  m.dec = money(d.seen('P-ADM')).filter(x => x.lessonId === id);
  const pay = m.dec.find(x => x.kind === 'pay');
  m.payByTut = d.call('postLessonPaid_', { personId: 'P-TUT', lessonId: id, term: pay && pay.term, paid: '1' });
  m.paid = d.call('postLessonPaid_', { personId: 'P-ADM', lessonId: id, term: pay && pay.term, paid: '1' });
  m.inv = d.call('postLessonPaid_', { personId: 'P-ADM', lessonId: id, term: 'invoice', paid: '1' });
  m.afterTick = money(d.seen('P-ADM')).filter(x => x.lessonId === id);
  /* (6) NO END DATE (owner, 29 Nov): Saturdays 14:00 for Kai, @family and through another company, both open-ended. */
  const f = at(B, '2026-11-20T10:00');
  m.openOurs = f.call('postAddLesson_', { personId: 'P-PAR', learnerId: 'P-K2', tutorId: 'P-TUT', start: '2026-11-28T14:00', minutes: 60, rrule: 'FREQ=WEEKLY', subject: 'Maths', place: 'Online' });
  m.openTheirs = f.call('postAddLesson_', { personId: 'P-ADM', learnerId: 'P-K3', payerId: 'P-PAR', tutorId: 'P-TUT', start: '2026-11-24T18:00', minutes: 60, rrule: 'FREQ=WEEKLY', subject: 'Maths', through: 'Madeup Tutors Ltd' });
  const g = at(B, '2026-12-15T09:00'), gs = g.seen('P-ADM');
  m.openMoney = money(gs).filter(x => x.lessonId === (m.openOurs.lesson && m.openOurs.lesson.id));
  m.openTheirsMoney = money(gs).filter(x => x.lessonId === (m.openTheirs.lesson && m.openTheirs.lesson.id));
  m.drawOpen = draw(gs, '2026-12-15 09:00');
  const e = at(B, '2027-01-04T09:00');
  m.jan = money(e.seen('P-ADM')).filter(x => x.lessonId === nid);
  m.otherMoney = money(e.seen('P-ADM')).filter(x => x.lessonId === (m.other.lesson && m.other.lesson.id));
  m.cells = B.tabs.items.v.slice(1).map(r => String(r[2])).join('\n');
  m.venues = text('data/settings/venues.json');
  return m;
}
const err = o => !!(o && (o.error || o.threw));
const MONEY = ['totalPence', 'perLessonPence', 'tutorPayPence'];
const one = (L, k) => L.filter(x => x.kind === k);
const RULES = [
  ['booked through another company: nobody is shown a price, and it makes no invoice or pay', m => m.other && m.other.success === true && m.other.lesson.through === 'Madeup Tutors Ltd'
    && m.firstPar.concat(m.first).filter(l => l.through === 'Madeup Tutors Ltd').length === 2 && m.firstPar.concat(m.first).filter(l => l.through === 'Madeup Tutors Ltd').every(l => MONEY.every(k => !(k in l)))
    && m.otherMoney.length === 0 && /through Madeup Tutors Ltd/.test(m.drawPar) && /£25\.00 a lesson/.test(m.drawPar) && (m.drawPar.match(/a lesson ·/g) || []).length === 2],
  ['a lesson\'s place is one private record: its address and when to leave show to those it is shared with, never a stranger, never the venues list', m => m.home.success && m.home.place.postcode === 'ZZ1 1ZZ'
    && err(m.placeByPar) && /1 Madeup Road/.test(m.drawTut) && /leave by 16:35/.test(m.drawTut) && m.firstStr.length === 0 && !/Madeup Road/.test(m.venues)],
  ['Online is a place: its Meet link is the Join button', m => m.online.success && m.ours.lesson.meet === MEET && m.ours.lesson.placeId === m.online.place.id && m.drawKid.includes('href="' + MEET + '"')],
  ['siblings share one lesson; one date swaps a learner for that date only (the payer or the owner, never a stranger)', m => m.ours.success && m.ours.lesson.learners.join() === 'P-K1,P-K2'
    && m.swap && m.swap.success && m.who[0].join() === 'P-K1,P-K2' && m.who[1].join() === 'P-K1,P-K3' && m.who[2].join() === 'P-K1,P-K2' && err(m.swapStr) && m.k3sees.indexOf(m.ours.lesson.id) >= 0
    && m.ours.lesson.totalPence === PENCE * 4],
  ['on the booking\'s first day, not before, the owner\'s Docket shows "Invoice <family> — £X (N lessons)": the one price times the lessons start to end', m => m.before.filter(x => x.kind === 'invoice').length === 0
    && one(m.firstMoney, 'invoice').some(x => /^Invoice Pat\b.* — £100\.00 \(4 lessons\)(, due [\d/]+)?$/.test(x.title))
    && /Invoice Pat[^|]*£100\.00 \(4 lessons\)/.test(m.drawAdm)],
  ['"Pay <tutor> — £Y (N lessons)" counts the lessons actually taught, and its tick marks them paid (the owner\'s alone)', m => one(m.firstMoney, 'pay').some(x => /^Pay Tam\b.* — £15\.00 \(1 lesson\)$/.test(x.title))
    && one(m.dec, 'pay').length === 1 && /£45\.00 \(3 lessons\)$/.test(one(m.dec, 'pay')[0].title) && err(m.payByTut) && m.paid.success && one(m.afterTick, 'pay').length === 0
    && one(m.afterTick, 'invoice')[0].done === true],
  ['a lesson cancelled after the invoice lands on the family\'s next invoice', m => m.ex && one(m.jan, 'invoice').length === 1 && /£75\.00 \(3 lessons\)(, due [\d/]+)?$/.test(one(m.jan, 'invoice')[0].title) && m.next.lesson.dates.length === 4],
  ['a weekly lesson with no end date runs until stopped: @family makes no invoice but "<family>: set an end date to invoice", another company\'s nothing', m => m.openOurs && m.openOurs.success === true && m.openOurs.lesson.end === ''
    && m.openTheirs && m.openTheirs.success === true && one(m.openMoney, 'invoice').length === 0 && one(m.openMoney, 'end-date').length === 1
    && /^Pat\b.*: set an end date to invoice$/.test(one(m.openMoney, 'end-date')[0].title) && /Pat[^|]*: set an end date to invoice/.test(m.drawOpen) && m.openTheirsMoney.length === 0],
  ['the money is never stored, and only the owner sees it', m => !/INV-|PAY-|Invoice |"money"/.test(m.cells) && m.firstPar.concat(m.firstTut, m.firstKid).every(l => !('money' in l))
    && !/Invoice|Pay Tam/.test(m.drawPar + m.drawKid + m.drawTut) && !MONEY.some(k => m.firstKid.some(l => k in l))],
];
function prove(m) {
  const cp = o => JSON.parse(JSON.stringify(o));
  const breaks = [x => { x.firstPar.find(l => l.through === 'Madeup Tutors Ltd').perLessonPence = 1; }, x => { x.otherMoney.push({}); }, x => { x.drawPar = x.drawPar.replace(/through Madeup/g, ''); },
    x => { x.firstStr.push({}); }, x => { x.drawTut = x.drawTut.replace(/leave by 16:35/g, 'leave by 17:00'); }, x => { x.placeByPar = { success: true }; }, x => { x.venues += '1 Madeup Road'; },
    x => { x.drawKid = ''; }, x => { x.who[2] = ['P-K1', 'P-K3']; }, x => { x.who[1] = ['P-K1', 'P-K2']; }, x => { x.swapStr = { success: true }; },
    x => { x.before.push({ kind: 'invoice' }); }, x => { x.firstMoney = x.firstMoney.filter(y => y.kind !== 'invoice'); }, x => { one(x.firstMoney, 'invoice').forEach(y => { y.title = y.title.replace('4 lessons', '3 lessons'); }); },
    x => { one(x.dec, 'pay')[0].title = 'Pay Tam — £60.00 (4 lessons)'; }, x => { x.payByTut = { success: true }; }, x => { x.afterTick.push({ kind: 'pay' }); },
    x => { one(x.jan, 'invoice')[0].title = 'Invoice Pat — £100.00 (4 lessons)'; }, x => { x.cells += 'INV-'; }, x => { x.firstPar[0].money = []; }, x => { x.drawKid += 'Invoice'; },
    x => { x.openOurs = { error: 'When is the last lesson?' }; }, x => { x.openMoney.push({ kind: 'invoice' }); }, x => { x.openMoney = x.openMoney.filter(y => y.kind !== 'end-date'); }, x => { x.openTheirsMoney.push({ kind: 'end-date' }); }, x => { x.drawOpen = ''; }];
  return breaks.map((b, i) => { const x = cp(m); b(x); return RULES.some(([, r]) => { try { return !r(x); } catch (e) { return true; } }) ? -1 : i; }).filter(i => i >= 0);
}
function run() {
  const bad = [], checks = [];
  let m = null; try { m = scene(); } catch (e) { console.log(e.stack); }
  if (!m) checks.push(['the lesson actions ran', () => false]);
  else {
    RULES.forEach(([n, f]) => checks.push([n, () => f(m)]));
    checks.push(['every break of the result caught', () => { const missed = prove(m);
      if (missed.length || process.argv.includes('--prove')) console.log('  --prove: ' + (missed.length ? 'break(s) missed: ' + missed.join(',') : 'every break caught'));
      return !missed.length; }]);
  }
  checks.forEach(([name, f]) => { let ok = false; try { ok = f(); } catch (x) { ok = false; } if (!ok) bad.push(name); });
  console.log('lesson-money: ' + checks.length + ' rules; ' + bad.length + ' broken' + (bad.length ? ': ' + bad.join(' | ') : ''));
  if (bad.length && m && process.argv.includes('--why')) console.log(JSON.stringify(Object.assign({}, m, { venues: undefined, cells: undefined }), null, 1).slice(0, 15000));
  report('lesson-money', bad, 'lesson money rule(s) broken');
  return { n: checks.length, bad: bad.length };
}
module.exports = { run };
main(module, run);
