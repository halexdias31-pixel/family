/* @family. — tools/checks/docket-ask.js ONE SHORTCUT, PLAIN WORDS (owner, 13 Dec; backend/docket-ask.gs, docs/siri.md): the private address's
   `do=ask&words=` run as doPost runs it (tools/lib/backend-vm.js, made-up tasks and accounts only). Each command does the site's own thing:
   what's next is the site's order; what's left is the repeating tasks due now and their length; one-offs are the undated, unticked ones; add
   saves the task standard; "mark … done" ticks by the one done path (postSubmitAnswer_) and "done" the top one; delete marks the one `deleted`
   detail (a cell item by the Docket's save, a stored row by taskWrite_); share goes through taskSet_ with an existing account; show answers the
   top task's card address first; anything else says what it can do. Two tasks a name fits are said back and nothing changes; an unknown
   account shares nothing; a GET never writes; a wrong token is refused. Planted: the first of two names taken, a delete with no match taken
   anyway, a GET that asks, share to anyone typed, show with no address, what's left counting every task, a rule table that matches nothing.
   because: should.once+persons */
'use strict';
const TASKS = [
  { id: 'a1', title: 'Water the plants', when: '2026-12-11', length: 5 },
  { id: 'a2', title: 'Pray\nOur Father\nAmen', repeat: { every: 8, unit: 'hour' }, start: '2026-12-01T00:00', length: 10 },
  { id: 'a3', title: 'Stretch', repeat: { every: 8, unit: 'hour' }, start: '2026-12-01T00:00', length: 15 },
  { id: 'a4', title: 'Call the bank' }, { id: 'a5', title: 'Call the vet' },
  { id: 'a6', title: 'Book the boiler', when: '2026-12-19' }, { id: 'a7', title: 'Sort the shed' },
  { id: 'e1', title: 'Push', notes: 'Press-ups\nDips\nPike press' }, { id: 'e2', title: 'Core', notes: 'Plank' },
  { id: 'a8', title: 'Weekly review', repeat: { every: 1, unit: 'week', on: ['SA'] }, start: '2026-12-05T09:00', length: 30 }];
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 12, 10, 0) }), out = [];
  const re = (fn, a, b) => B.$(fn + " = eval('(' + String(" + fn + ").replace(" + JSON.stringify(a) + ", " + JSON.stringify(b) + ") + ')')");
  if (plant === 'first') re('docketAsk_', 'if (hit.length > 1) return which(hit);', '');
  if (plant === 'loose') re('docketAskMatch_', 'return [];\n}', 'return list.slice(0, 1);\n}');
  if (plant === 'get') B.$("DOCKET_WRITES_.splice(DOCKET_WRITES_.indexOf('ask'), 1)");
  if (plant === 'anyone') re('docketDo_', 'if (!same.length)', 'if (false)');
  if (plant === 'show') re('docketAsk_', 'docketCardLink_(nm(next[0])) + ', '');
  if (plant === 'left') re('docketAsk_', 'return R && (!h || R.hours === +h[1]);', 'return true;');
  if (plant === 'day') re('docketAsk_', "lines[((day % lines.length) + lines.length) % lines.length]", 'lines[0]');
  if (plant === 'table') B.$('DOCKET_ASK_RULES_.length = 0');
  if (plant === 'nodesc') re('docketAsk_', "desc(x) ? text_('dk-say-described', { title: nm(x), desc: desc(x) }) : nm(x)", 'nm(x)');
  if (plant === 'about') B.$("DOCKET_ASK_RULES_.find(x => x[0] === 'delete')[1] = /^(?:delete|remove)\\s+(?:the\\s+)?(?:task\\s+)?(.+)$/i");
  if (plant === 'this') re('docketAsk_', 'r.a = nm(next[0]);', '{}');
  B.$(`(() => {
    globalThis.__rows = [{ person_id: 'P088', handle: 'pip', todo: JSON.stringify({ v: 1, lists: [{ name: 'Docket', tasks: ${JSON.stringify(TASKS)} }] }) },
      { person_id: 'P077', handle: 'kit', todo: '' }, { person_id: 'P066', handle: 'dot', todo: '' }, { person_id: 'P067', handle: 'dot', todo: '' }];
    globalThis.__props = { 'DOCKET_TOKEN:P088': 'p88-token', 'PROVEN_docket-ids-7dec': '1' };
    globalThis.__ticks = []; globalThis.__shares = []; globalThis.__writes = []; globalThis.__via = 0;
    const sa = postSubmitAnswer_; postSubmitAnswer_ = (...a) => { __via++; return sa(...a); };
    holdsSite_ = () => false; readKind_ = () => ({ rows: __rows }); findPerson = (h, id) => __rows.find(r => r.person_id === id) || null;
    PropertiesService = { getScriptProperties: () => ({ getProperties: () => Object.assign({}, __props), getProperty: k => __props[k] || null, setProperty: () => {}, deleteProperty: () => {} }) };
    ContentService = { MimeType: {}, createTextOutput: s => ({ setMimeType: () => ({ text: s, getContent: () => s }) }) };
    Utilities = { getUuid: () => '0123-4567' }; tzNow_ = () => '2026-12-12 10:00';
    postSavePerson_ = (b, f, v) => { __rows.find(r => r.person_id === b.personId)[f] = v; return { getContent: () => '{"success":true}' }; };
    withWriteLock_ = f => { f(); return null; }; clearCache = () => {}; entrysTouched_ = () => {};
    requestFresh_ = () => {}; ledgerId_ = () => ''; SpreadsheetApp = { flush: () => {} }; printTicked_ = () => {};
    entrysAppend_ = (pid, rows) => { rows.forEach(r => __ticks.push(pid + ' ' + r.key)); return { wrote: rows.length }; };
    docketLeads_ = () => ({}); readKindCols_ = () => ({ rows: __ticks.map(k => ({ person_id: k.split(' ')[0], key: k.split(' ')[1] })) });
    docketSharedOf_ = () => [{ id: 'shared-T9', sharedId: 'T9', title: 'Fix the fence', made_by: 'P088' }, { id: 'shared-T8', sharedId: 'T8', title: 'Paint the hall', made_by: 'P077' }];
    taskSet_ = (b, v) => { __shares.push(v.id + ' ' + b.kind + ' ' + b.id + ' ' + b.who); return { ok: true }; };
    taskWrite_ = (b, v) => { __writes.push(v.id + ' ' + b.kind + ' ' + b.item.task_id + ' ' + (b.item.deleted ? 'deleted' : '')); return { ok: true }; };
  })()`);
  const cell = () => JSON.parse(B.$("__rows[0].todo")).lists[0].tasks;
  const st = () => B.$('JSON.stringify([__rows[0].todo, __ticks, __shares, __writes])');
  const call = (p, post) => { try { return post ? B.$('doPost(' + JSON.stringify({ parameter: p, postData: { contents: '' } }) + ').text') : B.$('docketAddress_(' + JSON.stringify(p) + ').text'); } catch (e) { return 'threw: ' + e.message; } };
  const ask = words => call({ docket: 'p88-token', do: 'ask', words }, true);
  const has = (t, id) => t.indexOf(TASKS.find(x => x.id === id).title) >= 0;
  let t, s0;
  t = ask("What's next?");
  if (!/^Next: Water the plants, then /.test(t)) out.push("what's next did not read the site's order: " + t);
  t = ask("What's left in my 8-hourly and how long?");
  if (!/^Left this round: /.test(t) || !/Pray/.test(t) || !/Stretch/.test(t) || /Water|Weekly/.test(t) || /minute/.test(t)) out.push("what's left was not the 8-hourly tasks due now, without a length total (owner, 22 Dec): " + t);
  t = ask('What one-off tasks do I have?');
  if (!has(t, 'a4') || !has(t, 'a7') || /Water|Boiler|boiler|Pray|Weekly/.test(t)) out.push('one-offs were not the undated, unrepeated ones: ' + t);
  t = ask('Show me the next task');
  if (t.split('\n')[0] !== B.$('SITE_URL') + '#taskName=Water%20the%20plants' || !/Water the plants/.test(t.split('\n')[1] || '')) out.push("show did not answer the top task's card address first: " + t);
  /* the owner's own words (22 Dec): current tasks with their descriptions; the task about …; this task; no length said anywhere */
  t = ask('What are my tasks?');
  if (!/^Next: Water the plants, then /.test(t) || /minute/.test(t)) out.push('what are my tasks did not read the next in the site\'s order: ' + t);
  s0 = st(); t = ask('Show me my current tasks');
  if (!/^Now: Water the plants, then Pray \(Our Father; Amen\)/.test(t) || /minute/.test(t) || st() !== s0) out.push('current tasks were not the next in order with their descriptions: ' + t);
  if (/how long/i.test(ask('Sing me a song'))) out.push('help still offers a length (no length totals, owner 22 Dec)');
  t = ask('Add Buy milk.');
  const mk = cell().find(x => x.title === 'Buy milk');
  if (!/^Added Buy milk/.test(t) || !mk || [].concat(mk.people || []).indexOf('P088') < 0 || mk.made_by !== 'P088' || !mk.id) out.push('add did not save the task standard: ' + t);
  s0 = st(); t = ask('Mark call done');
  if (!/Which one\?/.test(t) || !has(t, 'a4') || !has(t, 'a5') || st() !== s0) out.push('a name two tasks fit did not say both and change nothing: ' + t);
  s0 = st(); t = ask('Delete call');
  if (!/Which one\?/.test(t) || st() !== s0) out.push('a delete two tasks fit changed something: ' + t);
  s0 = st(); t = ask('Delete the kite');
  if (!/No task is called/.test(t) || st() !== s0) out.push('a delete with no match changed something: ' + t);
  const v0 = B.$('__via');
  t = ask('Mark the vet done');
  if (t !== 'Done: Call the vet.' || B.$('__ticks[__ticks.length - 1]') !== 'P088 habit:docket:a5@once' || B.$('__via') !== v0 + 1) out.push("mark … done did not tick by the site's done path: " + t + ' ' + B.$('__ticks.join("|")'));
  t = ask('Done');
  if (t !== 'Done: ' + TASKS[0].title + '.' || B.$('__ticks[__ticks.length - 1]') !== 'P088 habit:docket:a1@once') out.push('done did not tick the top task: ' + t);
  t = ask('Delete the task about the shed');
  if (t !== 'Deleted Sort the shed.' || !(cell().find(x => x.id === 'a7') || {}).deleted) out.push("delete did not mark the cell item's deleted detail: " + t);
  if (has(ask('What one-off tasks do I have'), 'a7')) out.push('a deleted task was still read');
  t = ask('Delete fix the fence');
  if (t !== 'Deleted Fix the fence.' || B.$('__writes.join("|")') !== 'P088 task T9 deleted') out.push("a stored row one made was not deleted by the one write: " + t + ' ' + B.$('__writes.join("|")'));
  s0 = st(); t = ask('Delete paint the hall');
  if (!/not yours/.test(t) || st() !== s0) out.push("a row someone else made was deleted: " + t);
  t = ask('Share book the boiler with Kit');
  if (t !== 'Shared Book the boiler with Kit.' || B.$('__shares.join("|")') !== 'P088 task a6 P077') out.push('share did not go through the one share with the account: ' + t + ' ' + B.$('__shares.join("|")'));
  t = ask('Share this task with Kit');
  if (!/^Shared Pray with Kit\.$/.test(t) || !/P088 task a2 P077/.test(B.$('__shares.join("|")'))) out.push('share this task did not share the top task: ' + t + ' ' + B.$('__shares.join("|")'));
  s0 = st(); t = ask('Share book the boiler with nobody');
  if (!/No account is called nobody/.test(t) || st() !== s0) out.push('an unknown account was shared with: ' + t);
  s0 = st(); t = ask('Share book the boiler with dot');
  if (!/Which one\?/.test(t) || st() !== s0) out.push('an account name two accounts share was not asked about: ' + t);
  /* the day's exercise: 12 Dec is day 20799 since 1970, 20799 % 3 = 0; the next day the next line */
  s0 = st(); const PUSH = 'Give me a push exercise';
  t = ask(PUSH);
  if (t !== 'Push: Press-ups.' || st() !== s0) out.push("a push exercise was not today's line of its notes: " + t);
  B.$("tzNow_ = () => '2026-12-13 10:00'"); t = ask(PUSH); B.$("tzNow_ = () => '2026-12-12 10:00'");
  if (t !== 'Push: Dips.') out.push("tomorrow's push exercise was not the next line: " + t);
  t = ask('Sing me a song');
  if (!/^I can tell you/.test(t)) out.push('an unknown ask did not say what it can do: ' + t);
  const DEL_B = 'Delete book the boiler';
  s0 = st(); t = call({ docket: 'p88-token', do: 'ask', words: DEL_B }) + call({ docket: 'p88-token', do: 'ask', words: 'Add sneak in' });
  if (!/POST/.test(t) || st() !== s0) out.push('an open of the address (GET) that asks changed something or was answered: ' + t);
  s0 = st(); t = call({ docket: 'nope', do: 'ask', words: DEL_B }, true);
  if (t !== B.$("text_('err-docket-token')") || st() !== s0) out.push('a wrong token was not refused: ' + t);
  return out.concat(reading(plant));
}
/* READING WITH ITS PLACE (owner, 14 Dec): the Bible and Writings tasks over a made-up index of the texts; each note an entry (verdict said). */
const TEXTS = { texts: [{ id: 'bible', lang: 'en', works: [{ name: 'Genesis', parts: [['Chapter 1', '1'], ['Chapter 2', '2'], ['Chapter 3', '3']] }, { name: 'Exodus', parts: [['Chapter 1', '1']] }] },
  { id: 'fathers-en', lang: 'en', works: [{ name: 'Ignatius to the Romans', parts: [['Salutation', ''], ['Chapter 1', '1']] }] }] };
function reading(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 12, 10, 0) }), out = [];
  const re = (fn, a, b) => B.$(fn + " = eval('(' + String(" + fn + ").replace(" + JSON.stringify(a) + ", " + JSON.stringify(b) + ") + ')')");
  if (plant === 'place') re('docketReadState_', 'return { place: p.i,', 'return { place: -1,');
  if (plant === 'untick') re('docketAsk_', 'done: { key: keyOf(o.x), label: nm(o.x) } });', 'done: null });');
  if (plant === 'nolink') re('docketAsk_', "(p.card ? SITE_URL + '#name=' + encodeURIComponent(p.label) + '\\n' : '') + ", '');
  B.$(`(() => {
    globalThis.__rows = [{ person_id: 'P088', handle: 'pip', todo: JSON.stringify({ v: 1, lists: [{ name: 'Docket', tasks: [
      { id: 'r1', title: 'Bible reading', repeat: { every: 8, unit: 'hour' }, start: '2026-12-01T00:00' },
      { id: 'r2', title: 'Writings', notes: 'Ignatius to the Romans\\nA lost work', repeat: { every: 8, unit: 'hour' }, start: '2026-12-01T00:00' }] }] }) }];
    globalThis.__props = { 'DOCKET_TOKEN:P088': 'p88-token', 'PROVEN_docket-ids-7dec': '1' }; globalThis.__att = []; let clock = 0;
    holdsSite_ = () => false; readKind_ = () => ({ rows: __rows }); findPerson = (h, id) => __rows.find(r => r.person_id === id) || null;
    PropertiesService = { getScriptProperties: () => ({ getProperties: () => Object.assign({}, __props), getProperty: k => __props[k] || null, setProperty: () => {}, deleteProperty: () => {} }) };
    ContentService = { MimeType: {}, createTextOutput: s => ({ setMimeType: () => ({ text: s, getContent: () => s }) }) };
    Utilities = { getUuid: () => '0123-4567' }; tzNow_ = () => '2026-12-12 10:00';
    postSavePerson_ = (b, f, v) => { __rows[0][f] = v; return { getContent: () => '{"success":true}' }; };
    withWriteLock_ = f => { f(); return null; }; clearCache = () => {}; entrysTouched_ = () => {};
    requestFresh_ = () => {}; ledgerId_ = () => ''; SpreadsheetApp = { flush: () => {} }; printTicked_ = () => {};
    entrysAppend_ = (pid, rows) => { rows.forEach(r => __att.push({ key: r.key, typed: r.answer, got: r.verdict, when: ++clock })); return { wrote: rows.length }; };
    readKindCols_ = (k, cols) => ({ rows: __att.map(a => ({ person_id: 'P088', key: a.key, answer: a.typed, verdict: ${plant === 'note'} && cols.length < 4 ? 'right' : a.got, [colName_('pressedAt')]: Date.UTC(2026, 11, 12, 9, 0) + a.when * 1000 })) });
    docketLeads_ = () => ({}); docketSharedOf_ = () => []; fetchSiteThenRaw_ = () => ({ got: ${JSON.stringify(TEXTS)} });
  })()`);
  const st = () => B.$('JSON.stringify(__att)'), ticks = () => +B.$("__att.filter(a => a.got === 'right').length");
  const ask = words => { try { return B.$('doPost(' + JSON.stringify({ parameter: { docket: 'p88-token', do: 'ask', words }, postData: { contents: '' } }) + ').text'); } catch (e) { return 'threw: ' + e.message; } };
  const link = p => B.$('SITE_URL') + '#name=' + encodeURIComponent(p) + '\n';
  const BIBLE = 'Give me my Bible reading', gave = (t, p) => (t.split('\n')[1] || '').indexOf(p + '. ') === 0;
  let t = ask(BIBLE);
  if (t !== link('Genesis 1') + 'Genesis 1. Say done when finished.' || ticks()) out.push('the first Bible reading was not Genesis 1 by its address, untouched: ' + JSON.stringify(t));
  if (!/^Next: Bible reading/.test(ask("What's next"))) out.push('a reading given (a note) counted as its round done');
  t = ask('Done');
  if (!/^Done: Genesis 1/.test(t) || ticks() !== 1 || !/Place: Genesis 1/.test(st())) out.push('done after a reading did not keep its place and tick the round: ' + t);
  t = ask(BIBLE);
  if (!gave(t, 'Genesis 2')) out.push('the next Bible reading was not after the place: ' + JSON.stringify(t));
  t = ask('Skip');
  if (!/Skipped Genesis 2/.test(t) || ticks() !== 1) out.push('skip did not move the place without a tick: ' + t);
  t = ask('I already did that, give me the next one');
  if (t !== link('Exodus 1') + 'Skipped Genesis 3. Your place is after it. Exodus 1. Say done when finished.' || ticks() !== 1) out.push('I already did that, give me the next one did not skip and give the next: ' + JSON.stringify(t));
  t = ask(BIBLE);
  if (!gave(t, 'Exodus 1')) out.push('after the next one was given, the reading did not stay on it: ' + JSON.stringify(t));
  ask('Go back'); ask('Go back'); t = ask(BIBLE);
  if (!gave(t, 'Genesis 2')) out.push('go back did not step the place one back: ' + JSON.stringify(t));
  t = ask('Give me Exodus 1');
  if (t.split('\n')[0] + '\n' !== link('Exodus 1')) out.push('a chapter by its name was not given: ' + JSON.stringify(t));
  t = ask('Give me the Fathers');
  if (t !== 'Ignatius to the Romans, Salutation. Say done when finished.') out.push("the Writings did not give the first part of its notes' first work: " + JSON.stringify(t));
  t = ask('Give me Ignatius to the Romans');
  if (!/^Ignatius to the Romans, Salutation\./.test(t)) out.push('a work by its name was not given: ' + JSON.stringify(t));
  return out;
}
module.exports = {
  fail: 'the one Siri shortcut does not do the site\'s own thing for each thing said', pass: "each plain ask does the site's own thing; two matches or none change nothing; GET never writes",
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the first of two names taken', p: 'first' }, { what: 'a delete with no match taken anyway', p: 'loose' },
    { what: 'a GET that asks', p: 'get' }, { what: 'share to anyone typed', p: 'anyone' }, { what: 'show with no card address', p: 'show' },
    { what: "what's left counting every task", p: 'left' }, { what: 'a rule table that matches nothing', p: 'table' }, { what: 'the same exercise every day', p: 'day' },
    { what: 'a reading forgetting its place', p: 'place' }, { what: 'done after a reading not ticking', p: 'untick' }, { what: 'a chapter with no address', p: 'nolink' },
    { what: 'a note counted as a done', p: 'note' }, { what: 'current tasks without their descriptions', p: 'nodesc' },
    { what: '"the task about" taken as part of the name', p: 'about' }, { what: '"this task" looked for by name', p: 'this' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-ask: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b.p).length); miss.forEach(b => console.error('docket-ask: planted break not caught: ' + b.what));
  console.log('docket-ask: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
