/* @family. — tools/checks/meet-link.js ANY TASK CAN CARRY A LINK (owner, 9 Dec, data/settings/owner.json decisions): `link` is an ordinary
   detail of the one add-task form and the one save (kinds.json task list.fields and sheet.columns; backend listTidy_ keeps it), shown on the
   card as a tag that opens it (js/learn.js tickJoinPill_, in js/shell.js's tags); no `meet` field is read or written anywhere (a lesson's and a
   place's Meet link is its `link`), and the job meet-link-9dec moves the old ones on a book(): its backup first, each `meet` now `link`, a row
   whose link differs left exactly as it was, a re-run "nothing to do", the proof holds. Made-up rows only.
   Planted: no link on the form; a `meet` reader back; the job run without a backup. because: should.once+should.safe */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const L = () => require('../lib/docket-rows.js');
const { MEET_URL: MEET } = require('../lib/made-up.js');
const row = (id, kind, f) => [id, kind, '"Made up"', kind, '["PT"]', kind === 'lesson' ? JSON.stringify({ when: '2026-12-12T10:00', minutes: 60 }) : '', JSON.stringify(Object.assign({ id }, f))];
function faults(plant) {
  plant = plant || {};
  const out = [], K = plant.kinds || require('../lib/kinds-src.js').kindsJson(), T = K.kinds.task;
  /* THE ONE FORM AND THE ONE STORE */
  if (!((T.list || {}).fields || []).some(x => x.f === 'link')) out.push('the one add-task form does not ask link (kinds.json task list.fields)');
  if ((T.sheet.columns || []).indexOf('link') < 0) out.push('a task row has no link column (kinds.json task sheet.columns)');
  /* NO `meet` ANYWHERE (a field of no kind; no code reads it) */
  if (/"f":\s*"meet"/.test(JSON.stringify(K))) out.push('kinds.json still declares a `meet` field');
  const files = ['js/learn.js', 'backend/post-booking-shape.gs', 'backend/post-booking.gs', 'backend/booking-places.gs', 'backend/store-lessons.gs'];
  files.forEach(f => { const t = (plant.file && plant.file[0] === f ? plant.file[1] : rd(f)); const c = require('./kept-forever.js').code(t); if (/\.meet\b|\bmeet:/.test(c)) out.push(f + ' still reads or writes `meet`'); });
  /* THE TAG THAT OPENS IT, on every card */
  if (rd('js/shell.js').indexOf('tickJoinPill_(x)') < 0) out.push('the card does not show the link as a tag (js/shell.js tags)');
  const x = L().book({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Start' }] }] }), $ = x.$;
  const save = $('return JSON.stringify(listTidy_("task", [{ task_id: "t", title: "Read", link: "https://example.org/a" }], "as-is")[0]);');
  if (JSON.parse(save).link !== 'https://example.org/a') out.push('the one save drops a link: ' + save);
  if (!/const tickLinkOf_ = [\s\S]{0,600}\[x && x\.link/.test(rd('js/learn.js'))) out.push('the tag does not open the task\'s own link first (js/learn.js tickLinkOf_)');
  /* THE JOB, ON A BOOK() */
  x.bk.tabs.things.v.push(row('L-A', 'lesson', { meet: MEET }), row('L-B', 'lesson', { meet: MEET, link: 'https://example.org/other' }), row('P-A', 'place', { meet: MEET }), row('L-C', 'lesson', { link: 'https://example.org/c' }));
  if (plant.code) $(plant.code);
  const before = JSON.stringify(x.bk.tabs.things.v.find(r => r[0] === 'L-B'));
  const run = () => $('return MIGRATIONS.find(m => m.id === "meet-link-9dec").run();');
  const s = run(); if (/threw/.test(String(s)) || s === 'nothing to do') return out.concat('the job: ' + s);
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  const bk = x.bk.tabs.backup_meet_link_9dec; if (!bk || JSON.stringify(bk.v).indexOf(MEET) < 0) out.push('no backup holding the old Meet links (backup_meet_link_9dec)');
  const f = id => JSON.parse(x.bk.tabs.things.v.find(r => r[0] === id)[6]);
  ['L-A', 'P-A'].forEach(id => { if (f(id).link !== MEET || 'meet' in f(id)) out.push(id + ' did not move its meet to link: ' + JSON.stringify(f(id))); });
  if (JSON.stringify(x.bk.tabs.things.v.find(r => r[0] === 'L-B')) !== before) out.push('a row whose link differs was changed');
  if (f('L-C').link !== 'https://example.org/c') out.push('a plain link was changed');
  if ($('return proofMeetLink_();') !== '1 lesson(s) or place(s) still hold `meet`') out.push('the proof does not count the one left: ' + $('return proofMeetLink_();'));
  return out;
}
const kinds = () => require('../lib/kinds-src.js').kindsJson();
module.exports = { fail: 'a task cannot carry a link by the one form and save, or a `meet` field is still kept',
  pass: 'any task carries a link (one form, one save, one tag); every Meet link is its link; the job moves them, backup first',
  run: (t, tr, p) => faults(p),
  breaks: [
    { what: 'no link on the form', kinds: (() => { const k = kinds(); k.kinds.task.list.fields = k.kinds.task.list.fields.filter(f => f.f !== 'link'); return k; })() },
    { what: 'a meet reader back', file: ['js/learn.js', 'const back = x => x.meet;'] },
    { what: 'the job run without a backup', code: 'MIGRATIONS.find(m => m.id === "meet-link-9dec").backups = []; MIGRATIONS.find(m => m.id === "meet-link-9dec").run = () => migrate_(Object.assign({ id: "meet-link-9dec", backup: "backup_elsewhere" }, meetLinkJob_()));' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('meet-link: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) console.error('meet-link: break not caught: ' + b.what); });
  console.log('meet-link: ' + (f.length ? 'FAIL' : 'ok')); process.exit(f.length ? 1 : 0); }
