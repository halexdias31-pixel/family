/* @family. — tools/checks/docket-siri.js DONE AND READ BY THE PLAIN-TEXT ADDRESS (owner, 7 Dec: Siri, one call each; backend/post-account.gs
   docketAnswer_, run as Apps Script runs it, tools/lib/backend-vm.js, made-up items only): do=done names its item by its spoken name, case and
   spaces aside, among those due now or today, and records the site's own tick key (js/shared-time.js tickKey_: a one-off @once, a lesson today's
   occurrence's minute); a name two items share is refused with both listed; an unknown one is said. do=read gives a task's own lines (no
   reading passage: reading stops cycling, owner 11 Dec); with nothing named, what
   is due now. END TO END (owner, 12 Dec: Siri, docs/siri.md), doGet's docketAddress_ itself over the anonymised Docket in today's shape
   (tools/fixtures/owner-docket.js brought to the one task standard, a reading task with its notes, owner 11 Dec): each person's own token opens
   their own Docket only (a wrong one, or none, is refused); add saves the task standard (made_by, category from the prefix, an id) through the
   one tidy; done writes the site's tick; read says a task's notes; the address a signed-in person is shown (postDocketAddressOf_) is their own.
   Planted: a lesson keyed by its rule, not today's occurrence; two of one name, the first taken; an add saved as raw words; one token opening
   the owner's Docket for anyone. because: should.once+persons */
'use strict';
const NOW = '2026-11-20 10:00';
const ITEMS = () => [
  { id: 'T1', title: 'Mend the gate' },
  { id: 'T2', title: 'Call  Mum' }, { id: 'T3', title: 'call mum' },
  { id: 'T4', title: 'Pray\nOur Father\nAmen' },
  { id: 'L9', title: 'Lesson Maths', learners: ['P-E1'], tutorId: 'P002', when: { start: '2026-11-13T16:00', dates: ['2026-11-13T16:00', '2026-11-20T16:00'] }, minutes: 60, subject: 'Maths', rrule: 'FREQ=WEEKLY' },
  { id: 'R1', title: 'Read: Bible', every: 1, minutes: 5, tracks: ['9@00:00=bible'] }, { id: 'R2', title: 'Read: Short', every: 1, tracks: ['1@00:00=short'] }];
const CELL = { v: 1, plans: [{ id: 'bible', name: 'Bible', from: '2026-11-01', read: 2, parts: [['texts/made-up/book', 1, 50]] }, { id: 'short', name: 'Short', read: 2, parts: [['texts/made-up/book', 1, 2]] }] };
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 10, 20, 10, 0) }), out = [];
  if (plant === 'rule') B.$("(() => { const k = tickKey_; tickKey_ = (x, kind, id, now, tried, listed, occ) => k(x, kind, id, now, tried, listed, null); })()");
  if (plant === 'first') B.$("docketAnswer_ = eval('(' + String(docketAnswer_).replace('else if (hit.length > 1)', 'else if (false)') + ')')");
  B.ctx = B; 
  /* THE READINGS AS ROWS (reading-rows-9dec): the plans made rows of kind reading by the job's own pure function, served as the Docket serves them */
  const R = JSON.parse(B.$('JSON.stringify(readingRowsPure_(' + JSON.stringify(Object.assign({ lists: [{ name: 'Docket', items: ITEMS() }] }, CELL)) + '))'));
  B.$('tickRowsSet_(' + JSON.stringify({ reading: { rows: R.rows } }) + ')');
  const ask = (q, tried) => B.$('(q => { const r = docketAnswer_(' + JSON.stringify(R.cell.lists[0].items) + ', ' + JSON.stringify(NOW) + ', q, [], { tried: ' + JSON.stringify(tried || []) + ' }); return JSON.stringify({ say: r.say, done: r.done }); })(' + JSON.stringify(q) + ')');
  const sayT = (q, tried) => { try { return JSON.parse(ask(q, tried)); } catch (e) { return { say: 'threw: ' + e.message, done: null }; } };
  const say = q => { try { return JSON.parse(ask(q)); } catch (e) { return { say: 'threw: ' + e.message, done: null }; } };
  let r = say({ do: 'done', what: 'mend THE  gate' });
  if (!r.done || r.done.key !== 'habit:docket:T1@once') out.push('done by a spoken name did not record the one-off\'s tick (@once): ' + JSON.stringify(r));
  r = say({ do: 'done', what: 'lesson maths' });
  if (!r.done || r.done.key !== 'habit:docket:L9@2026-11-20T16:00') out.push("done on a lesson did not record today's occurrence: " + JSON.stringify(r));
  r = say({ do: 'done', what: 'call mum' });
  if (r.done || !/Call {1,2}Mum/.test(r.say) || !/call mum/.test(r.say)) out.push('a name two items share was not refused with both listed: ' + JSON.stringify(r));
  r = say({ do: 'done', what: 'feed the cat' });
  if (r.done || !/feed the cat/.test(r.say)) out.push('an unknown name was not said: ' + JSON.stringify(r));
  r = say({ do: 'read', what: 'pray' });
  if (!/Our Father/.test(r.say) || !/Amen/.test(r.say) || r.done) out.push("read did not give a task's own lines: " + JSON.stringify(r));
  r = say({ do: 'read' });
  if (!r.say || r.done || /threw/.test(r.say)) out.push('read with nothing named did not read what is due now: ' + JSON.stringify(r));
  return out.concat(whole(plant));
}
/* THE ADDRESS AS doGet RUNS IT: Google's services and the Ledger stood in for, the backend's own code between. */
function whole(plant) {
  const F = require('../fixtures/owner-docket.js'), B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 12, 10, 0) }), out = [];
  if (plant === 'raw') B.$("taskStd_ = it => ({ task: it })");
  if (plant === 'anyone') B.$("docketTokenRow_ = eval('(' + String(docketTokenRow_).replace('return pid ?', 'return pid || legacy ? rows.find(r => holdsSite_(r)) : null; return pid ?') + ')')");
  const cell = F.CELL(); cell.lists[0].items = cell.lists[0].items.filter(x => !x.tracks)
    .concat([{ id: 'wisdom', title: 'Wisdom', repeat: { every: 8, unit: 'hour' }, start: '2026-12-01T00:00', notes: 'Book one\nBook two' }]);
  B.$(`(() => {
    const cell = ${JSON.stringify(JSON.stringify(cell))}, std = JSON.parse(cell); std.lists[0].items = std.lists[0].items.map(x => taskStd_(x, { home: 'P001' }).task);
    globalThis.__rows = [{ person_id: 'P001', todo: taskTidy_(JSON.stringify(std)), owner: true }, { person_id: 'P077', todo: JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ id: 'kite', title: 'Fly the kite' }] }] }) }];
    globalThis.__props = { DOCKET_TOKEN: 'old-owner-token', 'DOCKET_TOKEN:P077': 'p77-token' }; globalThis.__ticks = [];
    holdsSite_ = r => !!(r && r.owner); readKind_ = () => ({ rows: __rows }); findPerson = (h, id) => __rows.find(r => r.person_id === id) || null;
    PropertiesService = { getScriptProperties: () => ({ getProperties: () => Object.assign({}, __props), getProperty: k => __props[k] || null,
      setProperty: (k, v) => { __props[k] = v; }, deleteProperty: k => { delete __props[k]; } }) };
    ContentService = { MimeType: {}, createTextOutput: s => ({ setMimeType: () => ({ text: s }) }) };
    Utilities = { getUuid: () => '0123-4567' }; tzNow_ = () => '2026-12-12 10:00'; webAppUrl_ = () => 'https://script.example/exec';
    postSavePerson_ = (b, f, v) => { __rows.find(r => r.person_id === b.personId)[f] = v; return { getContent: () => '{"success":true}' }; };
    withWriteLock_ = f => { f(); return null; }; clearCache = () => {}; submissionsTouched_ = () => {};
    submissionsAppend_ = (pid, rows) => { rows.forEach(r => __ticks.push(pid + ' ' + r.key)); return { wrote: rows.length }; };
    docketSharedOf_ = () => []; readKindCols_ = () => ({ rows: [] }); docketLeads_ = () => ({}); docketRows_ = () => ({});
  })()`);
  const get = p => { try { return B.$('docketAddress_(' + JSON.stringify(p) + ').text'); } catch (e) { return 'threw: ' + e.message; } };
  const cellOf = id => JSON.parse(B.$('__rows.find(r => r.person_id === ' + JSON.stringify(id) + ').todo')).lists[0].items;
  if (!/not your docket/i.test(get({ docket: 'nope' })) || !/not your docket/i.test(get({ docket: '' }))) out.push('a wrong or empty token was not refused');
  let t = get({ docket: 'old-owner-token' });
  if (/threw|not your/i.test(t) || !t.trim()) out.push("the owner's token did not read his Docket in today's shape: " + t);
  t = get({ docket: 'p77-token', do: 'read' });
  if (!/kite/i.test(t) || /Book one/.test(t)) out.push("a person's own token did not open their own Docket alone: " + t);
  t = get({ docket: 'old-owner-token', do: 'add', what: 'Car: wash it' });
  const added = cellOf('P001').find(x => /wash it/.test(x.title));
  if (!added || added.title !== 'wash it' || added.category !== 'car' || added.made_by !== 'P001' || !added.id) out.push('add did not save the task standard: ' + JSON.stringify(added) + ' ' + t);
  if (cellOf('P077').some(x => /wash/.test(x.title))) out.push("an add reached another person's Docket");
  t = get({ docket: 'old-owner-token', do: 'read', what: 'wisdom' });
  if (!/Book one/.test(t) || !/Book two/.test(t)) out.push("read did not say a reading task's notes: " + t);
  t = get({ docket: 'p77-token', do: 'done', what: 'fly the kite' });
  if (B.$('__ticks.join("|")') !== 'P077 habit:docket:kite@once') out.push('done did not write the site\'s tick for its own person: ' + B.$('__ticks.join("|")') + ' ' + t);
  const addr = id => { try { return JSON.stringify(B.$('postDocketAddressOf_({ personId: ' + JSON.stringify(id) + ' })')); } catch (e) { return 'threw: ' + e.message; } };
  if (!/\?docket=p77-token"/.test(addr('P077'))) out.push("a person was not shown their own address: " + addr('P077'));
  const own = addr('P001');
  if (!/\?docket=old-owner-token"/.test(own)) out.push("the owner was not shown the address he already uses: " + own);
  return out;
}
module.exports = {
  fail: 'the address\'s done or read does not do the site\'s own thing', pass: 'done records the site\'s tick by a spoken name (a lesson today\'s occurrence), refuses a shared name; read gives the words',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a lesson keyed by its rule', p: 'rule' }, { what: 'two of one name, the first taken', p: 'first' },
    { what: 'an add saved as raw words', p: 'raw' }, { what: "one token opening the owner's Docket for anyone", p: 'anyone' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-siri: ' + x));
  const caught = module.exports.breaks.every(b => faults(b.p).length > 0); if (!caught) console.error('docket-siri: a planted break was not caught');
  console.log('docket-siri: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
