/* @family. — tools/checks/docket-siri.js DONE AND READ BY THE PLAIN-TEXT ADDRESS (owner, 7 Dec: Siri, one call each; backend/post-account.gs
   docketAnswer_, run as Apps Script runs it, tools/lib/backend-vm.js, made-up items only): do=done names its item by its spoken name, case and
   spaces aside, among those due now or today, and records the site's own tick key (js/shared-time.js tickKey_: a one-off @once, a lesson today's
   occurrence's minute); a name two items share is refused with both listed; an unknown one is said. do=read gives a task's own lines and a
   reading's passage (its selected row's chapters, placed by its ticks, read from the site's text file by the site's own reader,
   tickChapterLines_), a plan read to the end said with its task's title; with nothing named, what
   is due now. Planted: a lesson keyed by its rule, not today's occurrence; two of one name, the first taken. because: should.once+persons */
'use strict';
const NOW = '2026-11-20 10:00';
const ITEMS = () => [
  { id: 'T1', title: 'Mend the gate' },
  { id: 'T2', title: 'Call  Mum' }, { id: 'T3', title: 'call mum' },
  { id: 'T4', title: 'Pray\nOur Father\nAmen' },
  { id: 'L9', title: 'Lesson Maths', learners: ['P-E1'], tutorId: 'P002', when: { start: '2026-11-13T16:00', dates: ['2026-11-13T16:00', '2026-11-20T16:00'] }, minutes: 60, subject: 'Maths', rrule: 'FREQ=WEEKLY' },
  { id: 'R1', title: 'Read: Bible', every: 1, minutes: 5, tracks: ['9@00:00=bible'] }, { id: 'R2', title: 'Read: Short', every: 1, tracks: ['1@00:00=short'] }];
const CELL = { v: 1, plans: [{ id: 'bible', name: 'Bible', from: '2026-11-01', read: 2, parts: [['texts/made-up/book', 1, 50]] }, { id: 'short', name: 'Short', read: 2, parts: [['texts/made-up/book', 1, 2]] }] };
const TEXT = f => (f === 'data/texts/made-up/book.json' ? { work: 'Book', chapters: Array.from({ length: 50 }, (_, i) => ['Line of chapter ' + (i + 1)]) } : null);
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 10, 20, 10, 0) }), out = [];
  if (plant === 'rule') B.$("(() => { const k = tickKey_; tickKey_ = (x, kind, id, now, tried, listed, occ) => k(x, kind, id, now, tried, listed, null); })()");
  if (plant === 'first') B.$("docketAnswer_ = eval('(' + String(docketAnswer_).replace('else if (hit.length > 1)', 'else if (false)') + ')')");
  B.ctx = B; 
  /* THE READINGS AS ROWS (reading-rows-9dec): the plans made rows of kind reading by the job's own pure function, served as the Docket serves them */
  const R = JSON.parse(B.$('JSON.stringify(readingRowsPure_(' + JSON.stringify(Object.assign({ lists: [{ name: 'Docket', items: ITEMS() }] }, CELL)) + '))'));
  B.$('tickPoolsSet_(' + JSON.stringify({ reading: { rows: R.rows } }) + ')');
  const ask = (q, tried) => B.$('(q => { const r = docketAnswer_(' + JSON.stringify(R.cell.lists[0].items) + ', ' + JSON.stringify(NOW) + ', q, [], { tried: ' + JSON.stringify(tried || []) + ', text: ' + TEXT.toString() + ' }); return JSON.stringify({ say: r.say, done: r.done }); })(' + JSON.stringify(q) + ')');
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
  r = say({ do: 'read', what: 'read: bible' });
  if (!/Line of chapter 3\b/.test(r.say)) out.push("read did not give the reading plan's passage (chapter 3): " + JSON.stringify(r));
  r = sayT({ do: 'read', what: 'read: bible' }, ['habit:docket:R1@2026-11-18', 'habit:docket:R1@2026-11-19']);
  if (!/Line of chapter 5\b/.test(r.say)) out.push('read after two ticks did not give chapter 5: ' + JSON.stringify(r));
  r = say({ do: 'read', what: 'read: short' });
  if (!/Read: Short is read to the end/.test(r.say)) out.push('a plan read to the end did not say so with its task\'s title: ' + JSON.stringify(r));
  r = say({ do: 'read' });
  if (!r.say || r.done || /threw/.test(r.say)) out.push('read with nothing named did not read what is due now: ' + JSON.stringify(r));
  return out;
}
module.exports = {
  fail: 'the address\'s done or read does not do the site\'s own thing', pass: 'done records the site\'s tick by a spoken name (a lesson today\'s occurrence), refuses a shared name; read gives the words and the passage',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a lesson keyed by its rule', p: 'rule' }, { what: 'two of one name, the first taken', p: 'first' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-siri: ' + x));
  const caught = module.exports.breaks.every(b => faults(b.p).length > 0); if (!caught) console.error('docket-siri: a planted break was not caught');
  console.log('docket-siri: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
