#!/usr/bin/env node
/* @family. — tools/docket-shared.js A LESSON IS A SHARED TASK ON THE KEEPER'S DOCKET (owner, 3 Dec): a lesson is kept once, on the learner's own
   record (booking.gs allLessons_), and the keeper is in every set (data/settings/roles.js inSet_), so it is planned on his Docket wherever it is
   read: the page (postLessons_, as `admin`) and his private address (post-account.gs docketAddress_, docketSharedOf_), never copied into his
   cell. Made-up people in the backend vm: the keeper's roles listed as relations (keeper first, also a carer and a child), the learner a child
   with a tutor and a payer. `--prove` drops the shared lessons and fails unless caught.
   because: should.once+should.private (shown only to those who look after or teach the person, and the keeper) */
'use strict';
const { load, book } = require('./lib/backend-vm.js');
const { main } = require('./lib/gen.js');

function run(broken) {
  const props = { DOCKET_TOKEN: 'tok' }, said = [];
  const PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) };
  const ContentService = { createTextOutput: s => { said.push(String(s)); return { setMimeType: () => null, getContent: () => String(s) }; }, MimeType: { TEXT: 'text' } };
  const ctx = load({ at: true, console: { log() {}, warn() {}, error() {} }, google: { PropertiesService, ContentService, Utilities: { formatDate: (d, tz, f) => (f === 'yyyy-MM-dd HH:mm' ? '2026-11-20 10:00' : f === 'yyyy-MM-dd' ? '2026-11-20' : '10:00'), getUuid: () => 'u' } } }), B = book();
  const ls = { id: 'L-1', start: '2026-11-20T18:00', rrule: '', kind: 'lesson', minutes: 120, dates: ['2026-11-20T18:00'], from: '2026-11-20', end: '2026-11-20',
    tutorId: 'P-T', learnerId: 'P-L', learners: ['P-L'], payerId: 'P-C', through: '@family', subject: 'Maths', title: 'Lesson Maths',
    agreement: { set: ['P-C', 'P-T'], totalPence: 3000, perLessonPence: 3000, tutorPayPence: 1400 } };
  const people = [
    ['tutor', { person_id: 'P-K', first_name: 'Kee', last_name: 'Per', role: 'keeper, teacher, carer, child', todo: JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [] }] }) }],
    ['tutor', { person_id: 'P-T', first_name: 'Tu', last_name: 'Tor', role: 'teacher' }],
    ['person', { person_id: 'P-C', first_name: 'Ca', last_name: 'Rer', role: 'carer' }],
    ['person', { person_id: 'P-L', first_name: 'Lea', last_name: 'Rner', role: 'child', lessons: JSON.stringify({ v: 1, lessons: [ls] }) }]];
  B.tabs.items = B.sheet('items', [['id', 'kind', 'data_1']].concat(people.map(([k, p]) => [p.person_id, k, JSON.stringify(p)])));
  B.tabs.items.getParent = () => B.ss;
  B.tabs.things = B.sheet('things', B.tabs.items.v.map((r, i) => (i ? [r[0], r[1], '', '', '', '', r[2]] : ['id', 'kind', 'words', 'goal', 'set', 'time', 'fields']))); /* the store reads things only (4 Dec) */
  B.tabs.things.getParent = () => B.ss;
  /* THE LESSON IS A THING (owner, 4 Dec): its lesson and agreement rows, as the store writes them. */
  ctx.lessonThingsPure_(ls, ['P-T', 'P-L', 'P-C', 'P-K']).forEach(c => B.tabs.things.v.push(['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'].map(h => c[h])));
  ctx.findSheet_ = at => B.tabs[at.names[0]] || null;
  ctx.jsonOut = o => o;
  ctx.isOwner_ = r => !!r && String(r.person_id) === 'P-K';
  ctx.docketLeads_ = () => ({});
  ctx.postSavePerson_ = (b, col, cell) => { ctx.saved = cell; return { getContent: () => '{"success":true}' }; };
  if (broken) ctx.docketSharedOf_ = () => [];
  const fail = [];
  let page = null; try { page = ctx.postLessons_({ personId: 'P-K' }, 'lessons', 0); } catch (e) { page = null; }
  if (!page || !(page.lessons || []).some(o => o.id === 'L-1' && o.as === 'admin')) fail.push('the keeper\'s page was not sent the lesson on the learner\'s record');
  ctx.docketAddress_({ docket: 'tok' });
  if (!/Maths/.test(said.join(' '))) fail.push('the keeper\'s Docket address did not plan the lesson on the learner\'s record: ' + said.join(' | '));
  said.length = 0;
  ctx.docketAddress_({ docket: 'tok', do: 'add', what: 'Own thing' });
  if (/L-1/.test(String(ctx.saved || '')) || !/Own thing/.test(String(ctx.saved || ''))) fail.push('a shared lesson was copied into the keeper\'s cell, or his own add was lost');
  return fail;
}
main(module, () => {
  const fail = run(false);
  if (process.argv.indexOf('--prove') !== -1 && !run(true).length) { console.error('docket-shared --prove: the lessons dropped from his Docket were not caught'); process.exit(1); }
  if (fail.length) { console.error('docket-shared: FAIL\n  ' + fail.join('\n  ')); process.exit(1); }
  console.log('docket-shared: ok (a lesson on the learner\'s record is planned on the keeper\'s Docket, page and address, never copied into his cell)');
});
// @check --prove (tools/check.js runs it in CI)
