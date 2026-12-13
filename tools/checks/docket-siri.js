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
   the owner's Docket for anyone. SIRI'S THREE (owner, 13 Dec): read is the next three in the site's order (tickSiteOrder_, which
   js/learn.js listRows_ draws by) and how long what is due now takes; a POST `do=tick` ticks the top one by postSubmitAnswer_ (the site's
   done path) and it is then no longer next; `do=add&words=` saves a one-off made by and shared with its person; an open (GET) that asks to
   write, or a wrong token, changes nothing. Planted: stored order, a tick beside the done path, a GET that writes, the site sorting apart. because: should.once+persons */
'use strict';
const NOW = '2026-11-20 10:00';
const ITEMS = () => [
  { id: 'T1', title: 'Mend the gate' },
  { id: 'T2', title: 'Call  Mum' }, { id: 'T3', title: 'call mum' },
  { id: 'T4', title: 'Pray\nOur Father\nAmen' },
  { id: 'L9', title: 'Lesson Maths', learners: ['P-E1'], tutorId: 'P002', when: { start: '2026-11-13T16:00', dates: ['2026-11-13T16:00', '2026-11-20T16:00'] }, minutes: 60, subject: 'Maths', rrule: 'FREQ=WEEKLY' },
  { id: 'R1', title: 'Read: Bible', every: 1, minutes: 5 }, { id: 'R2', title: 'Read: Short', every: 1 }];
/* A MADE-UP PERSON'S TASKS ON 12 DEC 10:00, in an order that is not the site's */
const SIRI = [{ id: 's3', title: 'Post the parcel', when: '2026-12-12', time: '15:00', minutes: 10 }, { id: 's5', title: 'Sort the shed' },
  { id: 's2', title: 'Pay the cleaner', when: '2026-12-12', time: '11:00', minutes: 20 }, { id: 's1', title: 'Water the plants', when: '2026-12-11', minutes: 5 },
  { id: 's4', title: 'Book the boiler', when: '2026-12-19' }];
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 10, 20, 10, 0) }), out = [];
  if (plant === 'rule') B.$("(() => { const k = tickKey_; tickKey_ = (x, kind, id, now, tried, listed, occ) => k(x, kind, id, now, tried, listed, null); })()");
  if (plant === 'first') B.$("docketAnswer_ = eval('(' + String(docketAnswer_).replace('else if (hit.length > 1)', 'else if (false)') + ')')");
  B.ctx = B; 
  const ask = (q, tried) => B.$('(q => { const r = docketAnswer_(' + JSON.stringify(ITEMS()) + ', ' + JSON.stringify(NOW) + ', q, [], { tried: ' + JSON.stringify(tried || []) + ' }); return JSON.stringify({ say: r.say, done: r.done }); })(' + JSON.stringify(q) + ')');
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
  const re = (fn, a, b) => B.$(fn + " = eval('(' + String(" + fn + ").replace(" + JSON.stringify(a) + ", " + JSON.stringify(b) + ") + ')')");
  if (plant === 'order') re('docketNext_', 'tickSiteOrder_(items, iso).map(i => items[i])', 'items.slice()');
  if (plant === 'path') re('docketAddress_', 'postSubmitAnswer_(', "(b => { submissionsAppend_(b.personId, b.items, b.sent); return { getContent: () => '{\"success\":true}' }; })(");
  if (plant === 'get') re('docketAddress_', '&& !post) return', '&& false) return');
  if (plant === 'anyone') B.$("docketTokenRow_ = eval('(' + String(docketTokenRow_).replace('return pid ?', 'return pid || legacy ? rows.find(r => holdsSite_(r)) : null; return pid ?') + ')')");
  const cell = F.CELL(); cell.lists[0].items = cell.lists[0].items.filter(x => !x.tracks)
    .concat([{ id: 'wisdom', title: 'Wisdom', repeat: { every: 8, unit: 'hour' }, start: '2026-12-01T00:00', notes: 'Book one\nBook two' }]);
  B.$(`(() => {
    const cell = ${JSON.stringify(JSON.stringify(cell))}, std = JSON.parse(cell); std.lists[0].items = std.lists[0].items.map(x => taskStd_(x, { home: 'P001' }).task);
    globalThis.__rows = [{ person_id: 'P001', todo: taskTidy_(JSON.stringify(std)), owner: true }, { person_id: 'P077', todo: JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ id: 'kite', title: 'Fly the kite' }] }] }) }];
    globalThis.__props = { DOCKET_TOKEN: 'old-owner-token', 'DOCKET_TOKEN:P077': 'p77-token', 'DOCKET_TOKEN:P088': 'p88-token' };
    __rows.push({ person_id: 'P088', todo: JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: ${JSON.stringify(SIRI)} }] }) });
    globalThis.__via = 0; const sa = postSubmitAnswer_; postSubmitAnswer_ = (...a) => { __via++; return sa(...a); }; globalThis.__ticks = [];
    holdsSite_ = r => !!(r && r.owner); readKind_ = () => ({ rows: __rows }); findPerson = (h, id) => __rows.find(r => r.person_id === id) || null;
    PropertiesService = { getScriptProperties: () => ({ getProperties: () => Object.assign({}, __props), getProperty: k => __props[k] || null,
      setProperty: (k, v) => { __props[k] = v; }, deleteProperty: k => { delete __props[k]; } }) };
    ContentService = { MimeType: {}, createTextOutput: s => ({ setMimeType: () => ({ text: s, getContent: () => s }) }) };
    Utilities = { getUuid: () => '0123-4567' }; tzNow_ = () => '2026-12-12 10:00'; webAppUrl_ = () => 'https://script.example/exec';
    postSavePerson_ = (b, f, v) => { __rows.find(r => r.person_id === b.personId)[f] = v; return { getContent: () => '{"success":true}' }; };
    withWriteLock_ = f => { f(); return null; }; clearCache = () => {}; submissionsTouched_ = () => {};
    requestFresh_ = () => {}; ledgerId_ = () => ''; SpreadsheetApp = { flush: () => {} }; printTicked_ = () => {};
    submissionsAppend_ = (pid, rows) => { rows.forEach(r => __ticks.push(pid + ' ' + r.key)); return { wrote: rows.length }; };
    docketSharedOf_ = () => []; docketLeads_ = () => ({});
    readKindCols_ = () => ({ rows: __ticks.map(k => ({ person_id: k.split(' ')[0], key: k.split(' ')[1] })) }); /* their kept keys: the ticks written */
  })()`);
  const get = p => { try { return B.$('docketAddress_(' + JSON.stringify(p) + ').text'); } catch (e) { return 'threw: ' + e.message; } };
  /* a POST as doPost hands it over (backend/dopost.gs: a form body with `docket`) */
  const post = p => { try { return B.$('doPost(' + JSON.stringify({ parameter: p, postData: { contents: '' } }) + ').text'); } catch (e) { return 'threw: ' + e.message; } };
  const cellOf = id => JSON.parse(B.$('__rows.find(r => r.person_id === ' + JSON.stringify(id) + ').todo')).lists[0].items;
  const REFUSED = /not your docket/i;
  if (!REFUSED.test(get({ docket: 'nope' })) || !REFUSED.test(get({ docket: '' }))) out.push('a wrong or empty token was not refused');
  let t = get({ docket: 'old-owner-token' });
  if (/threw|not your/i.test(t) || !t.trim()) out.push("the owner's token did not read his Docket in today's shape: " + t);
  t = get({ docket: 'p77-token', do: 'read' });
  if (!/kite/i.test(t) || /Book one/.test(t)) out.push("a person's own token did not open their own Docket alone: " + t);
  t = post({ docket: 'old-owner-token', do: 'add', what: 'Car: wash it' });
  const added = cellOf('P001').find(x => /wash it/.test(x.title));
  if (!added || added.title !== 'wash it' || added.category !== 'car' || added.made_by !== 'P001' || !added.id) out.push('add did not save the task standard: ' + JSON.stringify(added) + ' ' + t);
  if (cellOf('P077').some(x => /wash/.test(x.title))) out.push("an add reached another person's Docket");
  t = get({ docket: 'old-owner-token', do: 'read', what: 'wisdom' });
  if (!/Book one/.test(t) || !/Book two/.test(t)) out.push("read did not say a reading task's notes: " + t);
  t = post({ docket: 'p77-token', do: 'done', what: 'fly the kite' });
  if (B.$('__ticks.join("|")') !== 'P077 habit:docket:kite@once') out.push('done did not write the site\'s tick for its own person: ' + B.$('__ticks.join("|")') + ' ' + t);
  /* SIRI'S THREE (owner, 13 Dec): read is the site's order (tickSiteOrder_, listRows_'s), the next three and how long what is due now takes */
  const want = 'Next: Water the plants, then Pay the cleaner, then Post the parcel. All 3 due now take about 35 minutes.';
  t = get({ docket: 'p88-token' });
  if (t !== want) out.push('read is not the next three in the site\'s order with their length: ' + t);
  const site = B.$('JSON.stringify(tickSiteOrder_(' + JSON.stringify(SIRI) + ', "2026-12-12T10:00"))');
  if (site !== '[3,2,0,4,1]') out.push('the site\'s own order is not today, then later, then undated: ' + site);
  const n0 = B.$('__ticks.length'), c0 = JSON.stringify(cellOf('P088'));
  t = get({ docket: 'p88-token', do: 'tick' }) + get({ docket: 'p88-token', do: 'add', words: 'Sneak in' });
  if (!/POST/.test(t) || B.$('__ticks.length') !== n0 || JSON.stringify(cellOf('P088')) !== c0) out.push('an open of the address (GET) ticked or added: ' + t);
  t = post({ docket: 'nope', do: 'tick' }) + post({ docket: '', do: 'add', words: 'Sneak in' });
  if (!REFUSED.test(t) || B.$('__ticks.length') !== n0 || JSON.stringify(cellOf('P088')) !== c0) out.push('a wrong token changed something: ' + t);
  const v0 = B.$('__via');
  t = post({ docket: 'p88-token', do: 'tick' });
  if (t !== 'Done: Water the plants.' || B.$('__ticks[__ticks.length - 1]') !== 'P088 habit:docket:s1@once') out.push('tick did not tick the top task: ' + t + ' ' + B.$('__ticks.join("|")'));
  if (B.$('__via') !== v0 + 1) out.push("tick did not go through the site's done path (postSubmitAnswer_)");
  t = get({ docket: 'p88-token' });
  if (!/^Next: Pay the cleaner, then Post the parcel\./.test(t)) out.push('a ticked task was still read as next: ' + t);
  t = post({ docket: 'p88-token', do: 'add', words: 'Buy milk' });
  const mk = cellOf('P088').find(x => x.title === 'Buy milk');
  if (!/Added Buy milk/.test(t) || !mk || mk.made_by !== 'P088' || !mk.id || mk.when || [].concat(mk.people || []).indexOf('P088') < 0) out.push('add did not save a one-off made by and shared with its person: ' + t + ' ' + JSON.stringify(mk));
  /* the site draws by the same order: js/learn.js listRows_ takes the plan and the sort from js/shared-time.js */
  let ln = require('fs').readFileSync(require('path').join(__dirname, '../../js/learn.js'), 'utf8');
  if (plant === 'learn') ln = ln.replace('.sort(tickRowCmp_(d0))', '.sort((a, b) => a[1] - b[1])');
  if (!/tickPlanIdx_\(items, now\)/.test(ln) || !/\.sort\(tickRowCmp_\(d0\)\)/.test(ln)) out.push('js/learn.js listRows_ orders apart from tickSiteOrder_ (tickPlanIdx_, tickRowCmp_)');
  const addr = id => { try { return JSON.stringify(B.$('postDocketAddressOf_({ personId: ' + JSON.stringify(id) + ' })')); } catch (e) { return 'threw: ' + e.message; } };
  if (!/\?docket=p77-token"/.test(addr('P077'))) out.push("a person was not shown their own address: " + addr('P077'));
  const own = addr('P001');
  if (!/\?docket=old-owner-token"/.test(own)) out.push("the owner was not shown the address he already uses: " + own);
  return out;
}
module.exports = {
  fail: 'the address\'s done or read does not do the site\'s own thing', pass: 'done records the site\'s tick by a spoken name (a lesson today\'s occurrence), refuses a shared name; read gives the words',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a lesson keyed by its rule', p: 'rule' }, { what: 'two of one name, the first taken', p: 'first' },
    { what: 'an add saved as raw words', p: 'raw' }, { what: "one token opening the owner's Docket for anyone", p: 'anyone' },
    { what: 'read in stored order, not the site\'s', p: 'order' }, { what: 'tick written beside the site\'s done path', p: 'path' },
    { what: 'a GET that writes', p: 'get' }, { what: 'the site sorting its own way', p: 'learn' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-siri: ' + x));
  const caught = module.exports.breaks.every(b => faults(b.p).length > 0); if (!caught) console.error('docket-siri: a planted break was not caught');
  console.log('docket-siri: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
