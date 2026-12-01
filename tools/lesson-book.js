#!/usr/bin/env node
/* @step — booking without payments (rule 1.39, 1.75, owner 27-28 Nov): make-it-a-lesson keeps one item, payer and learner see it, a child no price, a guest's request reaches the owner, bank and school holidays skipped, the paid tick admin-only, no payment path for a lesson, the Join button shows the Meet link, a weekly lesson with no end date runs until stopped (owner 29 Nov); booked at once inside the tutor's free time, live bookings moved (backup first, re-run a no-op); --prove; fails the build */
/* @family. — tools/lesson-book.js BOOKING WITHOUT PAYMENTS (rule 1.39, 1.75; owner 27 Nov: BOOKING IS ADDING TO THE ONE LIST, NO ACCEPT/DECLINE;
   28 Nov: booking without payments, regular clients and bank holidays, guests). backend/post-booking.gs addLesson / makeLesson / lessons /
   lessonPaid and backend/access.gs bookingsToLessons27NovRun_ in the backend vm, on made-up people (a parent, her child, a tutor free Monday and
   Wednesday evenings, a stranger, an admin), the clock 20 Nov 2026; js/map.js dkLessonLine_ for what each copy draws. One check per thing a
   person notices:
   make-it-a-lesson keeps one item (the Docket event becomes the lesson, same id, held once); the payer and the learner see it (the same record);
   a child sees no price; a guest is asked to sign in to book (owner, 30 Nov); lessons run every week from the
   start date to the end date, a bank holiday and a half-term not skipped (owner, 28 Nov), and a weekly lesson with no end date runs until stopped (owner, 29 Nov: its dates go on a year ahead, no end kept); the paid tick is the admin's alone; there is no payment code path for a lesson; the Join button shows the
   Meet link on every copy. And kept from before: booked at once inside the tutor's free time, refused outside it or on a clash, a child or a
   stranger cannot book, live bookings moved (backup first, re-run a no-op). Each rule proved by breaking the result (--prove prints it).
   No real names or text, by design. Run by tools/build.js. because: derived */
'use strict';
const vm = require('vm');
const { report, main, text, COMMENT_RE } = require('./lib/gen.js');
const { load, book } = require('./lib/backend-vm.js');

const P = (id, role, first, x) => Object.assign({ person_id: id, role, first_name: first, last_name: 'Madeup', email: id.toLowerCase() + '@example.test' }, x || {});
const MEET = 'https://meet.google.com/abc-defg-hij';
/* MONDAYS AND WEDNESDAYS 17:00-19:00, Saturday 14:00-15:00. */
const PEOPLE = todo => [P('P-PAR', 'client', 'Pat', { todo: todo || '' }), P('P-KID', 'student', 'Kit', { date_of_birth: '2015-01-01' }),
  P('P-TUT', 'tutor', 'Tam', { availability: 'm17,m18,w17,w18,sa14',
    /* HER FREE TIME IS THE GAPS IN HER DOCKET (owner, 29 Nov: tutorBusyPure_, per actual date): Thursdays 17:00–19:00 are taken. */
    todo: JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Made-up class', start: '2026-11-26T17:00', minutes: 120, rrule: 'FREQ=WEEKLY' }] }] }) }), P('P-STR', 'client', 'Sam'), P('P-ADM', 'admin', 'Ada'), P('P-T2', 'tutor', 'Tia', { availability: 'm17,m18,w17,w18' })];
const PENCE = 2500;
const EVENT = { id: 'E-MADEUP-1', title: 'Made-up maths', start: '2026-10-21T17:00', rrule: 'FREQ=WEEKLY', minutes: 60 };
const TODO = JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Made-up task' }, EVENT] }] });

function world(jobs, todo) {
  const ctx = load({ at: true, console: { log() {}, warn() {}, error() {} } }), B = book(), told = [];
  const J = jobs ? jobs.slice(1).map(r => Object.fromEntries(jobs[0].map((h, i) => [h, r[i]]))) : [];
  B.tabs.items = B.sheet('items', [['id', 'kind', 'data_1']].concat(PEOPLE(todo).map(p => [p.person_id, 'person', JSON.stringify(p)]), J.map(j => [j.job_id, 'booking', JSON.stringify(j)])));
  B.tabs.items.getParent = () => B.ss;
  ctx.findSheet_ = at => B.tabs[at.names[0]] || null;
  Object.assign(ctx, {
    jsonOut: o => o, deliver_: (to, kind, m) => { told.push({ to: String(to && to.person_id || to), kind, m }); return {}; },
    notify: (to, subj, body) => { told.push({ to: String(to), subj, body: String(body || ''), mail: true }); },
    ownerEmail_: () => 'owner@example.test', isChild_: p => !!p && String(p.role) === 'student',
    acceptedLinks: () => [{ parent_id: 'P-PAR', child_id: 'P-KID', state: 'accepted' }],
    lessonPrice_: (b, t, dates) => (dates.length ? { totalPence: PENCE * dates.length, perLessonPence: PENCE, tutorPayPence: 1500 * dates.length } : null),
  });
  const row = id => JSON.parse(B.tabs.items.v.find(x => x[0] === id)[2]);
  const cell = id => row(id).lessons || '';
  const call = (fn, body) => { ctx.clearCache(); let o; try { o = ctx[fn](body, '', Date.now()); } catch (e) { o = { threw: String(e && e.stack || e) }; } return o; };
  return { ctx, B, told, cell, row, call };
}
const lessonsIn = (w, id) => { const c = w.cell(id); return c ? JSON.parse(c).lessons : []; };
const seenBy = (w, ids) => { const o = {}; ids.forEach(id => { const r = w.call('postLessons_', { personId: id }); o[id] = (r && r.lessons) || []; }); return o; };

/* WHAT A COPY DRAWS ON A DOCKET: js/map.js dkLessonLine_ and the one tile maker (js/tiles.js tile_), in a vm. */
function drawn() {
  const map = text('js/map.js'), tiles = text('js/tiles.js');
  const grab = (src, re) => { const m = re.exec(src); if (!m) throw new Error('lesson-book: no ' + re); return m[0]; };
  /* THE ONE MONEY FORMATTER the line calls (js/core.js), with the site's currency and country. */
  const core = text('js/shared.js'), money = grab(core, /\nconst ISO_DAY_LEN = [^\n]*\n/) + grab(core, /\nconst locale_ = [^\n]*\n/) + grab(core, /\nfunction minorUnit_\([^)]*\) \{[\s\S]*?\n\}\n/)
    + grab(core, /\nfunction money_\([^\n]*\n/) + grab(core, /\nfunction fmtMoney_\([^)]*\) \{[\s\S]*?\n\}\n/);
  const code = money + grab(map, /\nconst dkPounds_ = [^\n]*\n/) + grab(map, /\nfunction dkLessonLine_\([^)]*\) \{[\s\S]*?\n\}\n/) + grab(map, /\nfunction dkCameTiles_\([^)]*\) \{[\s\S]*?\n\}\n/) + grab(tiles, /\nfunction tile_\(o\) \{[\s\S]*?\n\}\n/);
  const c = { SHARED_SETTINGS: { currency: 'GBP', schoolYear: { country: 'GB' } }, Intl, esc: s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), tileIcon_: () => '<svg></svg>',
    cardFold_: (key, head, blocks) => ({ key, head, blocks: blocks.filter(Boolean) }), dkRow_: (key, head, blocks, look, tools) => ({ key, head, blocks: [].concat(blocks || [], tools || []).filter(Boolean) }) };
  vm.createContext(c); vm.runInContext(code + '\nthis.line = dkLessonLine_; this.tile = tile_;', c);
  return ls => { const f = c.line(ls, '2026-11-20 10:00'); const t = f.blocks.filter(b => b.type === 'tiles').map(b => c.tile(b.tiles)).join('');
    return { text: [f.head.text].concat(f.blocks.filter(b => b.text).map(b => b.text)).join(' | '), tiles: t }; };
}

function scene() {
  const m = {};
  /* (1) BOOKED AT ONCE, ONLINE: Wednesdays 17:30 for an hour, from 25 Nov, for her child. */
  const w = world();
  m.add = w.call('postAddLesson_', { personId: 'P-PAR', learnerId: 'P-KID', tutorId: 'P-TUT', start: '2026-11-25T17:30', minutes: 60, rrule: 'FREQ=WEEKLY', end: '2026-12-16', subject: 'Maths', meet: MEET });
  m.kidCell = lessonsIn(w, 'P-KID');
  m.toldTutor = w.told.filter(t => t.to === 'P-TUT' || /Tam/.test(String(t.to)));
  m.outside = w.call('postAddLesson_', { personId: 'P-PAR', learnerId: 'P-KID', tutorId: 'P-TUT', start: '2026-11-26T17:30', minutes: 60, rrule: 'FREQ=WEEKLY', end: '2026-12-17' });
  m.clash = w.call('postAddLesson_', { personId: 'P-PAR', learnerId: 'P-KID', tutorId: 'P-T2', start: '2026-11-25T18:00', minutes: 60, rrule: 'FREQ=WEEKLY', end: '2026-12-16' });
  m.child = w.call('postAddLesson_', { personId: 'P-KID', tutorId: 'P-T2', start: '2026-11-25T17:00', minutes: 30 });
  m.stranger = w.call('postAddLesson_', { personId: 'P-STR', learnerId: 'P-KID', tutorId: 'P-T2', start: '2026-11-25T17:00', minutes: 30 });
  m.seen = seenBy(w, ['P-PAR', 'P-KID', 'P-TUT', 'P-STR', 'P-ADM']);
  /* (2) THE PAID TICK: the parent cannot tick it; the admin can; only the admin's copy carries it. */
  const id = m.kidCell[0] && m.kidCell[0].id, term = m.kidCell[0] && m.kidCell[0].term;
  m.paidByPar = w.call('postLessonPaid_', { personId: 'P-PAR', lessonId: id, term, paid: '1' });
  m.paidByAdm = w.call('postLessonPaid_', { personId: 'P-ADM', lessonId: id, term, paid: '1' });
  m.seenPaid = seenBy(w, ['P-PAR', 'P-KID', 'P-TUT', 'P-ADM']);
  /* (3) NO PAYMENT PATH: a lesson's checkout is refused. */
  /* (4) MAKE IT A LESSON: the parent's own Docket event (weekly from 21 Oct) made her child's lesson on 20 Nov. */
  const v = world(null, TODO);
  m.make = v.call('postMakeLesson_', { personId: 'P-PAR', itemId: EVENT.id, learnerId: 'P-KID', tutorId: 'P-TUT', meet: MEET, subject: 'Maths', end: '2026-12-16' });
  m.parTodo = JSON.parse(v.row('P-PAR').todo || '{"lists":[]}');
  m.made = lessonsIn(v, 'P-KID');
  m.everywhere = v.B.tabs.items.v.slice(1).map(r => r[2]).join('\n').split(EVENT.id).length - 1;
  m.madeSeen = seenBy(v, ['P-PAR', 'P-KID', 'P-TUT', 'P-STR']);
  m.makeAgain = v.call('postMakeLesson_', { personId: 'P-PAR', itemId: EVENT.id, learnerId: 'P-KID', tutorId: 'P-TUT', end: '2026-12-16' });
  /* (5) EVERY WEEK, START TO END (owner, 28 Nov): the bank holiday (the formula: Early May, Monday 3 May 2027) and the May half-term (31 May) taught. */
  m.bank = w.ctx.lessonPlanPure_({ start: '2027-04-26T17:00', rrule: 'FREQ=WEEKLY' }, '2027-06-07');
  m.bankList = w.ctx.$('tdBankHolidays_')(2027).filter(h => h[0] === '2027-05-03').map(h => h[1]);
  m.bankShared = w.ctx.$('bankHolidays')(2027).some(h => h.name === 'Early May bank holiday' && h.date.getMonth() === 4 && h.date.getDate() === 3);
  m.bankBooked = w.call('postAddLesson_', { personId: 'P-PAR', learnerId: 'P-KID', tutorId: 'P-TUT', start: '2027-04-26T17:00', minutes: 60, rrule: 'FREQ=WEEKLY', end: '2027-06-07' });
  /* NO END DATE (owner, 29 Nov): weekly from 23 Nov, runs until stopped (its own sheet). */
  m.noEnd = world().call('postAddLesson_', { personId: 'P-PAR', learnerId: 'P-KID', tutorId: 'P-T2', start: '2026-11-23T17:00', minutes: 60, rrule: 'FREQ=WEEKLY' });
  /* (6) A GUEST: refused, asked to sign in (owner, 30 Nov); nothing written, nothing mailed. */
  m.hasCheckout = typeof w.ctx.postCreateCheckout_ === 'function' || typeof w.ctx.postFinalizePayment_ === 'function';
  const g = world(), before = JSON.stringify(g.B.tabs.items.v);
  m.guest = g.call('postAddLesson_', { guestName: 'Gil Madeup', guestContact: 'gil@example.test', subject: 'Maths', tutor: 'Tam Madeup', start: '2026-11-25T17:00', rrule: 'FREQ=WEEKLY' });
  m.guestMail = g.told.filter(t => t.mail && t.to === 'owner@example.test');
  m.guestWrote = JSON.stringify(g.B.tabs.items.v) !== before;
  /* (7) THE MOVE: two live bookings (one paid, for the child; one awaiting a tutor's answer, for the parent), one cancelled, one past. */
  const H = ['job_id', 'kind', 'subject', 'level', 'start_time', 'session_dates', 'hours_per_session', 'venue', 'price_total', 'tutor_pay', 'for_children', 'term_name'];
  const J = [H, ['J1', '', 'Made-up A', 'GCSE', '17:00', '02/12/2026, 09/12/2026', 1, 'Room Z', 60, 30, 'Kit', 'Autumn 2'],
    ['J2', '', 'Made-up B', '', '18:00', '03/12/2026', 1.5, '', 40, 20, '', 'Autumn 2'],
    ['J3', '', 'Made-up C', '', '18:00', '03/12/2026', 1, '', 40, 20, '', ''], ['J4', '', 'Made-up D', '', '18:00', '01/10/2026', 1, '', 40, 20, '', '']];
  const x = world(J);
  const parts = { J1: [{ name: 'Pat Madeup', role: 'client', status: 'Booked' }, { name: 'Tam Madeup', role: 'tutor', status: 'Booked' }],
    J2: [{ name: 'Pat Madeup', role: 'client', status: 'Waiting' }, { name: 'Tia Madeup', role: 'tutor', status: 'Waiting' }], J3: [], J4: [{ name: 'Pat Madeup', role: 'client', status: 'Booked' }, { name: 'Tam Madeup', role: 'tutor', status: 'Booked' }] };
  x.ctx.participantsOf = jid => parts[jid] || [];
  const run = () => { x.ctx.clearCache(); try { return x.ctx.bookingsToLessons27NovRun_(); } catch (e) { return 'threw ' + e.stack; } };
  m.moveSaid = run(); m.movedKid = lessonsIn(x, 'P-KID'); m.movedPar = lessonsIn(x, 'P-PAR'); m.backup = x.B.tabs.backup_bookings_lessons_27nov;
  m.backupN = m.backup ? m.backup.v.length : 0;
  m.again = run(); m.movedKidAgain = lessonsIn(x, 'P-KID'); m.backupAgain = m.backup ? m.backup.v.length : 0;
  /* (8) WHAT EACH COPY DRAWS. */
  const draw = drawn();
  m.drawn = {}; ['P-PAR', 'P-KID', 'P-TUT', 'P-ADM'].forEach(k => { const c = m.seenPaid[k][0]; m.drawn[k] = c ? draw(c) : { text: '', tiles: '' }; });
  return m;
}
const err = o => !!(o && (o.error || o.threw));
const MONEY = ['totalPence', 'perLessonPence', 'paid', 'tutorPayPence'];
const onlyAdminPaid = s => !!s['P-ADM'][0] && typeof s['P-ADM'][0].paid === 'object' && ['P-PAR', 'P-KID', 'P-TUT'].every(k => !!s[k][0] && !('paid' in s[k][0]));
const RULES = [
  ['make it a lesson keeps one item: the Docket event becomes the lesson (same id, title, start and repeat), off the Docket, held once', m => m.make && m.make.success === true
    && m.made.length === 1 && m.made[0].id === EVENT.id && m.made[0].title === EVENT.title && m.made[0].start === EVENT.start && m.made[0].rrule === EVENT.rrule
    && !JSON.stringify(m.parTodo).includes(EVENT.id) && JSON.stringify(m.parTodo).includes('Made-up task') && m.everywhere === 1 && err(m.makeAgain)],
  ['made a lesson, its money counts only from that day to the end date', m => m.made[0].from === '2026-11-20' && m.made[0].dates.length === 4 && m.made[0].dates.every(d => d >= '2026-11-20' && d <= '2026-12-16T23:59')
    && m.made[0].totalPence === PENCE * m.made[0].dates.length],
  ['the payer and the learner see it on their Dockets: the same record', m => m.madeSeen['P-PAR'].length === 1 && m.madeSeen['P-KID'].length === 1 && m.madeSeen['P-PAR'][0].id === EVENT.id
    && m.madeSeen['P-KID'][0].id === EVENT.id && m.madeSeen['P-TUT'].length === 1 && m.madeSeen['P-STR'].length === 0],
  ['a child sees no price: not in her copy, not on her Docket line', m => MONEY.every(k => !(k in m.seen['P-KID'][0])) && !/Pence|"paid"/.test(JSON.stringify(m.seen['P-KID']))
    && !/£/.test(m.drawn['P-KID'].text) && /£/.test(m.drawn['P-PAR'].text) && m.seen['P-PAR'][0].perLessonPence === PENCE],
  ['a guest\'s booking is refused (sign in first), nothing written, nothing mailed', m => err(m.guest) && m.guestMail.length === 0 && !m.guestWrote],
  ['every week from the start date to the end date: a bank holiday (the one formula) is not skipped', m => m.bankList.length === 1 && m.bankShared && m.bank.dates.indexOf('2027-05-03T17:00') >= 0
    && m.bank.dates.length === 7 && m.bankBooked && m.bankBooked.success && m.bankBooked.lesson.dates.indexOf('2027-05-03T17:00') >= 0 && m.bankBooked.lesson.exdate.length === 0
    && m.bankBooked.lesson.dates.slice(-1)[0] === '2027-06-07T17:00'],
  ['a half-term is not skipped, and a weekly lesson with no end date runs until stopped', m => m.bank.dates.indexOf('2027-05-31T17:00') >= 0 && m.bankBooked.lesson.dates.indexOf('2027-05-31T17:00') >= 0
    && m.noEnd && m.noEnd.success === true && m.noEnd.lesson.end === '' && m.noEnd.lesson.dates.slice(-1)[0] >= '2027-11-15' && m.kidCell[0].dates.length === 4],
  ['the paid tick is the admin\'s alone: only they may tick it and only their copy shows it', m => err(m.paidByPar) && m.paidByAdm && m.paidByAdm.success && onlyAdminPaid(m.seenPaid)
    && Object.keys(m.seenPaid['P-ADM'][0].paid).length === 1 && /Paid/.test(m.drawn['P-ADM'].tiles) && !/Paid|Not paid/.test(m.drawn['P-PAR'].tiles + m.drawn['P-KID'].tiles + m.drawn['P-TUT'].tiles)],
  ['there is no payment path: no checkout handler', m => !m.hasCheckout],
  ['the Join button shows the Meet link on every copy', m => ['P-PAR', 'P-KID', 'P-TUT', 'P-ADM'].every(k => m.drawn[k].tiles.includes('href="' + MEET + '"') && /target="_blank"/.test(m.drawn[k].tiles))
    && m.kidCell[0].meet === MEET],
  ['inside the tutor\'s free time a lesson is booked at once, the tutor told, nobody asked', m => m.add && m.add.success === true && m.kidCell.length === 1 && m.kidCell[0].payerId === 'P-PAR'
    && m.toldTutor.length >= 1 && !m.toldTutor.some(t => /accept|decline/i.test(JSON.stringify(t)))],
  ['outside the free time, or clashing, it is refused; a child or a stranger cannot book', m => err(m.outside) && /not free/.test(m.outside.error || '') && err(m.clash) && /clash/.test(m.clash.error || '')
    && err(m.child) && err(m.stranger)],
  ['every live booking is a lesson for its learners from today: paid ones ticked for their term, the cancelled and past left, backup first, a re-run a no-op', m => m.movedKid.length === 1
    && m.movedKid[0].paid['Autumn 2'] && m.movedKid[0].totalPence === 6000 && m.movedPar.length === 1 && Object.keys(m.movedPar[0].paid).length === 0 && m.movedPar[0].minutes === 90
    && !m.movedPar.concat(m.movedKid).some(l => /J3|J4/.test(l.fromJob)) && m.backupN === 2 && /nothing to do/.test(m.again) && m.movedKidAgain.length === 1 && m.backupAgain === 2],
];
function prove(m) {
  const cp = o => JSON.parse(JSON.stringify(o));
  const breaks = [x => { x.made.push(cp(x.made[0])); }, x => { x.everywhere = 2; }, x => { x.parTodo.lists[0].items.push({ id: EVENT.id }); }, x => { x.made[0].id = 'other'; },
    x => { x.made[0].dates.unshift('2026-11-18T17:00'); }, x => { x.madeSeen['P-KID'] = []; }, x => { x.madeSeen['P-PAR'][0].id = 'copy'; },
    x => { x.seen['P-KID'][0].perLessonPence = 1; }, x => { x.drawn['P-KID'].text += ' £25.00'; }, x => { x.guestMail = [{}]; }, x => { x.guestWrote = true; }, x => { x.guest = { success: true }; },
    x => { x.bank.dates.splice(x.bank.dates.indexOf('2027-05-03T17:00'), 1); }, x => { x.bankShared = false; }, x => { x.bankBooked.lesson.exdate.push('2027-05-03T17:00'); }, x => { x.bank.dates.splice(x.bank.dates.indexOf('2027-05-31T17:00'), 1); }, x => { x.noEnd = { error: 'When is the last lesson?' }; }, x => { x.noEnd.lesson.dates = x.noEnd.lesson.dates.slice(0, 4); }, x => { x.made[0].dates.push('2026-12-23T17:00'); },
    x => { x.paidByPar = { success: true }; }, x => { x.seenPaid['P-PAR'][0].paid = {}; }, x => { x.drawn['P-KID'].tiles += 'Paid'; }, x => { x.hasCheckout = true; },
    x => { x.drawn['P-KID'].tiles = ''; }, x => { x.kidCell[0].meet = ''; }, x => { x.outside = { success: true }; }, x => { x.toldTutor = [{ m: 'please accept' }]; },
    x => { x.movedKid[0].paid = {}; }, x => { x.movedKidAgain.push({}); }];
  return breaks.map((b, i) => { const x = cp(m); x.backup = m.backup; b(x);
    return RULES.some(([, r]) => { try { return !r(x); } catch (e) { return true; } }) ? -1 : i; }).filter(i => i >= 0);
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
  /* NO PAYMENT CODE PATH FOR LESSONS, in the source: no lesson checkout, return, refund or early-start tick anywhere; the booking form sends no checkout. */
  const pb = require('./lib/gs-src.js').gsSrc('post-booking'), rec = text('js/receipt.js'), map = text('js/map.js'), acc = require('./lib/gs-src.js').gsSrc('access');
  const sec = pb.slice(pb.indexOf('/* --- A LESSON (owner'), pb.indexOf("/* THE PAYER'S RECEIPT")).replace(COMMENT_RE, '');
  const gs = require('./lib/gen.js').srcFiles('backend', /\.gs$/).map(f => text(f)).join('\n'), words = JSON.parse(text('data/settings/words.json')).words;
  checks.push(['no payment code for lessons: no lesson checkout, Stripe call, refund, payment link or early-start tick', () => sec.length > 1000 && !/stripe|checkout|refund|payIntent|earlyStart|UrlFetchApp/i.test(sec)
    && !/lessonCheckout_|lessonPaid_\(|earlyStart|lessonStripeRefund_|refundedPence/.test(gs + rec + map) && !/createCheckout', lessonId/.test(rec) && !words['lesson-early-start'] && !words['err-tick-early-start']]);
  const perms = JSON.parse(text('data/settings/permissions.json')), allow = (role, a) => (perms.find(p => p.kind === 'action' && p.role === role && p.action === a) || {}).allow;
  checks.push(['a guest may not add, make or tick a lesson; the form sends no guest request', () => allow('anyone', 'addLesson') === false && allow('anyone', 'makeLesson') === false
    && allow('anyone', 'lessonPaid') === false && !/book-guest-|guestName/.test(rec)]);
  checks.push(['the move ran and was cut: MIGRATIONS keeps its id spent (owner, 29 Nov)', () => /Every job before 29 Nov ran and was cut[^*]*\bbookings-lessons-27nov\b/.test(acc) && !/id: 'bookings-lessons-27nov'/.test(acc)]);
  checks.push(['the Docket draws the shared lessons and offers Make it a lesson on an event', () => /dkLessonBlocks_\(now\)/.test(map) && /act: 'dk-mk'/.test(map) && /action: 'makeLesson'/.test(map)]);
  checks.forEach(([name, f]) => { let ok = false; try { ok = f(); } catch (x) { ok = false; } if (!ok) bad.push(name); });
  console.log('lesson-book: ' + checks.length + ' rules' + (m ? ' (move: ' + String(m.moveSaid).slice(0, 120) + ')' : '') + '; ' + bad.length + ' broken' + (bad.length ? ': ' + bad.join(' | ') : ''));
  if (bad.length && m && process.argv.includes('--why')) console.log(JSON.stringify(Object.assign({}, m, { backup: undefined }), null, 1).slice(0, 12000));
  report('lesson-book', bad, 'lesson booking rule(s) broken');
  return { n: checks.length, bad: bad.length };
}
module.exports = { run };
main(module, run);
