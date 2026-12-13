/* @family. — tools/checks/item-write-id.js A NEW ROW CARRIES ITS ID (live, 13 Dec: live-check's task was refused "The item needs its task_id"):
   the backend's one write (items.gs itemWrite_) finds a row by its kind's id column; that column is the schema's (ids.suffix, laid on by
   tools/lib/schema.js idInto: task_id), and every writer of a new row sends it, live-check's test task included (newId_ on the kind's
   sheet.id). Planted: the id rule not laid on; live-check's task sent with no id. because: should.true */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let src = read('tools/lib/kinds-src.js'), lc = read('tools/live-check.js');
  if (p === 'noid') src = src.replace(" require('./schema.js').idInto(j, S);", '');
  if (p === 'lcbare') lc = lc.replace('item: { [[].concat(K.sheet.id)[0]]: newId_((K.new || {}).idPrefix || ""), title:', 'item: { title:');
  if (!/require\('\.\/schema\.js'\)\.idInto\(j, S\)/.test(src)) out.push('tools/lib/kinds-src.js does not lay the schema\'s id column on (a task has no task_id to be found by)');
  else { const K = require('../lib/kinds-src.js').kindsJson(); if ([].concat(((K.kinds.task || {}).sheet || {}).id || [])[0] !== 'task_id') out.push('the task kind\'s id column is not task_id as read'); }
  if (!/item: \{ \[\[\]\.concat\(K\.sheet\.id\)\[0\]\]: newId_\(/.test(lc)) out.push('tools/live-check.js makes its task with no id: the backend refuses it ("The item needs its task_id")');
  return out;
}
module.exports = { run, fail: 'a new row is written without the id the backend finds it by', pass: 'the task\'s id column is the schema\'s task_id and every new row (live-check\'s too) carries it',
  breaks: [{ what: 'the id rule not laid on', p: 'noid' }, { what: 'live-check\'s task with no id', p: 'lcbare' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('item-write-id: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('item-write-id: planted break not caught: ' + missed.join(', '));
  console.log('item-write-id: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
