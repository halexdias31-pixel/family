/* @family. — tools/checks/meet-link.js ANY TASK CAN CARRY A LINK (owner, 9 Dec, data/settings/owner.json decisions): `link` is an ordinary
   detail of the one add-task form and the one save (kinds.json task list.details and sheet.columns; backend listTidy_ keeps it), shown on the
   card as a tag that opens it (js/learn.js tickJoinPill_, in js/shell.js's tags); no `meet` field is read or written anywhere (a lesson's and a
   place's Meet link is its `link`). Made-up rows only.
   Planted: no link on the form; a `meet` reader back. because: should.once+should.safe */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const L = () => require('../lib/docket-rows.js');
function faults(plant) {
  plant = plant || {};
  const out = [], K = plant.kinds || require('../lib/kinds-src.js').kindsJson(), T = K.kinds.task;
  /* THE ONE FORM AND THE ONE STORE */
  if (!((T.list || {}).details || []).some(x => x.f === 'link')) out.push('the one add-task form does not ask link (kinds.json task list.details)');
  if ((T.sheet.columns || []).indexOf('link') < 0) out.push('a task row has no link column (kinds.json task sheet.columns)');
  /* NO `meet` ANYWHERE (a field of no kind; no code reads it) */
  if (/"f":\s*"meet"/.test(JSON.stringify(K))) out.push('kinds.json still declares a `meet` field');
  const files = ['js/learn.js', 'backend/post-booking.gs', 'backend/booking-places.gs', 'backend/store-places.gs'];
  files.forEach(f => { const t = (plant.file && plant.file[0] === f ? plant.file[1] : rd(f)); const c = require('./kept-forever.js').code(t); if (/\.meet\b|\bmeet:/.test(c)) out.push(f + ' still reads or writes `meet`'); });
  /* THE TAG THAT OPENS IT, on every card */
  if (rd('js/shell.js').indexOf('tickJoinPill_(x)') < 0) out.push('the card does not show the link as a tag (js/shell.js tags)');
  const x = L().book({ v: 1, lists: [{ name: 'Docket', tasks: [{ title: 'Start' }] }] }), $ = x.$;
  const save = $('return JSON.stringify(listTidy_("task", [{ task_id: "t", title: "Read", link: "https://example.org/a" }], "as-is")[0]);');
  if (JSON.parse(save).link !== 'https://example.org/a') out.push('the one save drops a link: ' + save);
  if (!/const tickLinkOf_ = [\s\S]{0,600}\[x && x\.link/.test(rd('js/learn.js'))) out.push('the tag does not open the task\'s own link first (js/learn.js tickLinkOf_)');
  return out;
}
const kinds = () => require('../lib/kinds-src.js').kindsJson();
module.exports = { fail: 'a task cannot carry a link by the one form and save, or a `meet` field is still kept',
  pass: 'any task carries a link (one form, one save, one tag); every Meet link is its link',
  run: (t, tr, p) => faults(p),
  breaks: [
    { what: 'no link on the form', kinds: (() => { const k = kinds(); k.kinds.task.list.details = k.kinds.task.list.details.filter(f => f.f !== 'link'); return k; })() },
    { what: 'a meet reader back', file: ['js/learn.js', 'const back = x => x.meet;'] }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('meet-link: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) console.error('meet-link: break not caught: ' + b.what); });
  console.log('meet-link: ' + (f.length ? 'FAIL' : 'ok')); process.exit(f.length ? 1 : 0); }
