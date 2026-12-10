/* @family. — tools/checks/content-things.js THE TEXTBOOKS' PRIVATE HALF INTO THINGS, PROVEN ON A BOOK() FIRST (owner, 9 Dec; step 3a, the
   content fold; copied from textbooks-things.js; ids hold `#`, book#chapter): backend/access-job-textbooksThings10Dec.gs through migrate_ on an in-memory Ledger with a
   made-up lib_content tab of three textbooks and a person's Docket task. Backup first (each row whole); one things row of kind task with
   activity content per chapter; the library then serves each one's words from things (libContent_), exports them, and the one importer replaces one and adds one there (read back); the one read
   of tasks never carries a library row; a re-run is "nothing to do"; the proof holds. Planted: a chapter whose checksum is broken written
   anyway (the job must stop, nothing changed), and the read of tasks carrying the library's rows. because: should.safe+should.private */
'use strict';
const LIB_SKIP = require('../lib/lib-files.js').libFiles().textbooks.skip;
const V = () => require('../lib/backend-vm.js');
const TEXTS = { 'TB-A#1': 'Made-up idea one.\nIts second line "quoted".', 'TB-A#2': 'Made-up idea two.', 'TB-C#1': 'Made-up idea three, a little longer. '.repeat(40) };
function faults(plant) {
  const out = [], L = require('../lib/docket-rows.js'), x = L.book({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk' }] }] }), $ = x.$;
  { const f = L.on($); if (f) return [f]; }
  /* the book has no Utilities digest: a checksum of the same use (any change to the text changes it) */
  $('libSum_ = t => { let h = 0x811c9dc5; const s = String(t); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return "f" + s.length + "-" + h; };');
  const row = id => JSON.parse($('const j = JSON.stringify({ idea: ' + JSON.stringify(TEXTS[id]) + ' }); return JSON.stringify(libRowOut_({ id: ' + JSON.stringify(id) + ', json: j, sum: libSum_(j) }));'));
  const HEAD = require('./inserts-things.js').LIB_HEAD;
  x.mk('lib_content', [HEAD].concat(Object.keys(TEXTS).map(row)));
  if (plant && plant.sum) x.bk.tabs.lib_content.v[2][1] = '~broken';
  if (plant && plant.code) $(plant.code);
  const tabBefore = JSON.stringify(x.bk.tabs.lib_content.v), thingsBefore = x.bk.tabs.things.v.length;
  const run = () => $('return migrate_(Object.assign({ id: "content-things-10dec", backup: "backup_content_things_10dec" }, contentThingsJob_()));');
  const said = run();
  if (plant && plant.sum) { if (!/threw/.test(String(said)) || x.bk.tabs.things.v.length !== thingsBefore) out.push('a broken checksum did not stop the job with nothing changed: ' + said); return out; }
  if (/threw/.test(String(said))) return ['the job stopped: ' + said];
  if (JSON.stringify(x.bk.tabs.lib_content.v) !== tabBefore) out.push('the lib_content tab changed');
  const rows = x.bk.tabs.things.v.filter(r => /^ct:/.test(String(r[0])));
  if (rows.length !== 3) out.push(rows.length + ' things rows for the textbooks, not 3');
  rows.forEach(r => { let f = {}; try { f = JSON.parse(String(r[6])); } catch (e) { f = {}; }
    if (r[1] !== 'task' || f.activity !== 'content' || !f.content || f.content.idea !== TEXTS[String(r[0]).slice(3)]) out.push('the row ' + r[0] + ' is not a task with activity content holding its words'); });
  const bkp = x.bk.tabs.backup_content_things_10dec;
  if (!bkp || bkp.v.length !== 4 || !bkp.v.slice(1).every(r => String(r[3]).includes('Made-up idea'))) out.push('the backup does not hold each row whole');
  const served = JSON.parse($('clearCache(); return JSON.stringify(libContent_(["ct:TB-A#1", "ct:TB-A#2", "ct:TB-Z#9"], true));'));
  if ((served.items['ct:TB-A#1'] || {}).idea !== TEXTS['TB-A#1'] || (served.items['ct:TB-A#2'] || {}).idea !== TEXTS['TB-A#2']) out.push('libContent_ does not serve the words from things: ' + JSON.stringify(served).slice(0, 200));
  if (JSON.stringify(served.missing) !== '["ct:TB-Z#9"]') out.push('an unknown chapter is not missing: ' + JSON.stringify(served.missing));
  const ex = JSON.parse($('clearCache(); return JSON.stringify(libExport_("textbooks", 0, 10));'));
  if (ex.total !== 3 || ex.rows.map(r => r.id).join() !== 'TB-A#1,TB-A#2,TB-C#1') out.push('the export does not read things: ' + JSON.stringify(ex).slice(0, 200));
  const tasks = $('clearCache(); return JSON.stringify(storeRead_("tasks", ["task"]).rows.map(r => r._item.id));');
  if (/TB-/.test(String(tasks))) out.push('the read of tasks carries the library\'s rows: ' + String(tasks).slice(0, 200));
  const imp = JSON.parse($('clearCache(); const p = libPackCheck_({ version: 1, files: { textbooks: [{ id: "TB-A#2", idea: "Aim two, again." }, { id: "TB-D#1", idea: "A new one." }] }, cards: { textbooks: [{ book_id: "TB-D", chapter: 1 }] } });'
    + ' if (p.error) return JSON.stringify(p); return JSON.stringify(libPackApply_(p, { "data/textbooks.json": { "TB-A#1": 1, "TB-A#2": 1, "TB-C#1": 1, "TB-D#1": 1 } }));'));
  if (imp.error || !imp.counts || imp.counts.textbooks.replaced !== 1 || imp.counts.textbooks.added !== 1) out.push('the importer into things: ' + JSON.stringify(imp).slice(0, 300));
  const after = JSON.parse($('clearCache(); return JSON.stringify(libContent_(["ct:TB-A#2", "ct:TB-D#1"], true));'));
  if ((after.items['ct:TB-A#2'] || {}).idea !== 'Aim two, again.' || (after.items['ct:TB-D#1'] || {}).idea !== 'A new one.') out.push('the imported words do not read back from things');
  if (x.bk.tabs.things.v.filter(r => /^ct:/.test(String(r[0]))).length !== 4) out.push('the import did not replace in place');
  /* skip: 'anim' was the copy's (libPrivateOf_): a file in things is never copied, so an animation row never reaches its rows. */
  if (JSON.parse($('return JSON.stringify(libCopyKeys_());')).indexOf('textbooks') !== -1) out.push('the copy still fills textbooks, past its things rows');
  if (LIB_SKIP !== 'anim') out.push('textbooks lost its skip: ' + LIB_SKIP);
  const proof = $('clearCache(); return proofContentThings_();');
  if (!/TB-A#2 reads back differently/.test(String(proof))) out.push('the proof does not see a chapter that differs from its tab: ' + proof);
  $('clearCache(); const p = libPackCheck_({ version: 1, files: { textbooks: [{ id: "TB-A#2", idea: ' + JSON.stringify(TEXTS['TB-A#2']) + ' }] } }); libPackApply_(p, { "data/textbooks.json": { "TB-A#1": 1, "TB-A#2": 1, "TB-C#1": 1, "TB-D#1": 1 } });');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('clearCache(); return proofContentThings_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { fail: 'the textbooks\' private half must move into things (tasks with activity content), backup first, and the library read and write it there',
  pass: 'lib_content into things on a book(): backup first, one task with activity content per chapter, served, exported and imported from things, never in the read of tasks, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a chapter whose checksum is broken written anyway', sum: true, code: 'const __n = libThingsNeedPure_; libThingsNeedPure_ = (d, tab, rows, h) => __n(d, tab, rows.map(r => Object.assign({}, r, { sum: libSum_(r.json) })), h);' }, { what: 'the read of tasks carrying the library\'s rows', code: 'storeParts_ = () => ({});' }] };
if (require.main === module) { const f = faults(); f.forEach(y => console.error('content-things: ' + y)); console.log('content-things: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
