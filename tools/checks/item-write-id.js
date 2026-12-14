/* @family. — tools/checks/item-write-id.js A NEW ROW CARRIES ITS ID (live, 13 Dec: live-check's task was refused "The item needs its task_id"):
   the backend's one write (items.gs itemWrite_) finds a row by its kind's id column; that column is the schema's (ids.suffix, laid on by
   tools/lib/schema.js idInto: task_id), and every writer of a new row sends it, live-check's test task included (newId_ on the kind's
   sheet.id). Planted: the id rule not laid on; live-check's task sent with no id. because: should.true */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let lc = read('tools/live-check.js');
  if (p === 'lcbare') lc = lc.replace('item: { [[].concat(K.sheet.id)[0]]: newId_((K.new || {}).idPrefix || ""), title:', 'item: { title:');
  /* the task as every tool reads it (the schema's id laid on); planted: as written, with nothing laid on */
  const KS = require('../lib/kinds-src.js'), K = p === 'noid' ? KS.kindsRaw() : KS.kindsJson();
  if ([].concat(((K.kinds.task || {}).sheet || {}).id || [])[0] !== 'task_id') out.push('the task kind has no task_id to be found by, as read (the schema\'s id rule not laid on)');
  if (!/item: \{ \[\[\]\.concat\(K\.sheet\.id\)\[0\]\]: newId_\(/.test(lc)) out.push('tools/live-check.js makes its task with no id: the backend refuses it ("The item needs its task_id")');
  /* live-check's own task (ownTask) runs whole: every name it uses is its own (live, 13 Dec: "f0 is not defined" after the write) */
  const ot = (/^async function ownTask\(w\) \{[\s\S]*?\n\}\n/m.exec(p === 'nof0' ? lc.replace('const f0 = w.fetch, gone = [];', 'const gone = [];') : lc) || [''])[0];
  if (/\bf0\(/.test(ot) && !/const f0 = /.test(ot)) out.push('tools/live-check.js ownTask uses f0 without its own (a ReferenceError live)');
  /* after the write the page asks its kinds again, so the task made comes back (live, 14 Dec: made, then not found) */
  if (!/kindAsks_\(\); return r; \}\)\)\(KINDS_\(\)\.task\)/.test(p === 'noask' ? lc.replace('if (typeof kindAsks_ === "function") kindAsks_(); ', '') : lc)) out.push('tools/live-check.js does not ask the kinds again after its write: the task made is never seen');
  /* nothing is deleted on the site (owner, 13 Dec): live-check deletes its task by the one write, never a card's Delete tag */
  if (/data-t="delete"/.test(p === 'deltag' ? lc + 'data-t="delete"' : lc)) out.push('tools/live-check.js looks for a Delete tag on a card (there is none)');
  return out;
}
module.exports = { run, fail: 'a new row is written without the id the backend finds it by', pass: 'the task\'s id column is the schema\'s task_id and every new row (live-check\'s too) carries it',
  breaks: [{ what: 'the id rule not laid on', p: 'noid' }, { what: 'live-check\'s task with no id', p: 'lcbare' }, { what: 'ownTask without its f0', p: 'nof0' }, { what: 'no refetch after the write', p: 'noask' }, { what: 'a Delete tag looked for', p: 'deltag' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('item-write-id: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('item-write-id: planted break not caught: ' + missed.join(', '));
  console.log('item-write-id: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
