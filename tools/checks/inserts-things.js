/* @family. — tools/checks/inserts-things.js THE INSERTS' PRIVATE HALF INTO THINGS, PROVEN ON A BOOK() FIRST (owner, 9 Dec; step 3a, the insert
   fold): backend/access-job-insertsThings9Dec.gs through migrate_ on an in-memory Ledger with a made-up lib_inserts tab of three booklets and a
   person's Docket task. Backup first (each row whole); one things row of kind task with activity insert per booklet; the library then serves
   each booklet's words from things (libContent_), exports them, and the one importer replaces one and adds one there (read back); the one read
   of tasks never carries a library row; a re-run is "nothing to do"; the proof holds. Planted: a booklet whose checksum is broken written
   anyway (the job must stop, nothing changed), and the read of tasks carrying the library's rows. because: should.safe+should.private */
'use strict';
const V = () => require('../lib/backend-vm.js');
/* A lib_ tab's header (backend/library.gs libRowOut_: id, checksum, parts and the content cells). */
const LIB_HEAD = ['id', 'checksum', 'parts', 'content_1', 'content_2', 'content_3', 'content_4', 'content_5', 'content_6'];
const TEXTS = { 'INS-A': 'Made-up booklet one.\nIts second line "quoted".', 'INS-B': 'Made-up booklet two.', 'INS-C': 'Made-up booklet three, a little longer. '.repeat(40) };
function faults(plant) {
  const out = [], L = require('../lib/docket-rows.js'), x = L.book({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk' }] }] }), $ = x.$;
  { const f = L.on($); if (f) return [f]; }
  /* the book has no Utilities digest: a checksum of the same use (any change to the text changes it) */
  $('libSum_ = t => { let h = 0x811c9dc5; const s = String(t); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return "f" + s.length + "-" + h; };');
  const row = id => JSON.parse($('const j = JSON.stringify({ source_text: ' + JSON.stringify(TEXTS[id]) + ' }); return JSON.stringify(libRowOut_({ id: ' + JSON.stringify(id) + ', json: j, sum: libSum_(j) }));'));
  const HEAD = LIB_HEAD;
  x.mk('lib_inserts', [HEAD].concat(Object.keys(TEXTS).map(row)));
  if (plant && plant.sum) x.bk.tabs.lib_inserts.v[2][1] = '~broken';
  if (plant && plant.code) $(plant.code);
  const tabBefore = JSON.stringify(x.bk.tabs.lib_inserts.v), thingsBefore = x.bk.tabs.things.v.length;
  const run = () => $('return migrate_(Object.assign({ id: "inserts-things-9dec", backup: "backup_inserts_things_9dec" }, insertsThingsJob_()));');
  const said = run();
  if (plant && plant.sum) { if (!/threw/.test(String(said)) || x.bk.tabs.things.v.length !== thingsBefore) out.push('a broken checksum did not stop the job with nothing changed: ' + said); return out; }
  if (/threw/.test(String(said))) return ['the job stopped: ' + said];
  if (JSON.stringify(x.bk.tabs.lib_inserts.v) !== tabBefore) out.push('the lib_inserts tab changed');
  const rows = x.bk.tabs.things.v.filter(r => /^in:/.test(String(r[0])));
  if (rows.length !== 3) out.push(rows.length + ' things rows for the inserts, not 3');
  rows.forEach(r => { let f = {}; try { f = JSON.parse(String(r[6])); } catch (e) { f = {}; }
    if (r[1] !== 'task' || f.activity !== 'insert' || !f.content || f.content.source_text !== TEXTS[String(r[0]).slice(3)]) out.push('the row ' + r[0] + ' is not a task with activity insert holding its words'); });
  const bkp = x.bk.tabs.backup_inserts_things_9dec;
  if (!bkp || bkp.v.length !== 4 || !bkp.v.slice(1).every(r => String(r[3]).includes('Made-up booklet'))) out.push('the backup does not hold each row whole');
  const served = JSON.parse($('clearCache(); return JSON.stringify(libContent_(["in:INS-A", "in:INS-B", "in:INS-Z"], true));'));
  if ((served.items['in:INS-A'] || {}).source_text !== TEXTS['INS-A'] || (served.items['in:INS-B'] || {}).source_text !== TEXTS['INS-B']) out.push('libContent_ does not serve the words from things: ' + JSON.stringify(served).slice(0, 200));
  if (JSON.stringify(served.missing) !== '["in:INS-Z"]') out.push('an unknown insert is not missing: ' + JSON.stringify(served.missing));
  const ex = JSON.parse($('clearCache(); return JSON.stringify(libExport_("inserts", 0, 10));'));
  if (ex.total !== 3 || ex.rows.map(r => r.id).join() !== 'INS-A,INS-B,INS-C') out.push('the export does not read things: ' + JSON.stringify(ex).slice(0, 200));
  const tasks = $('clearCache(); return JSON.stringify(storeRead_("tasks", ["task"]).rows.map(r => r._item.id));');
  if (/INS-/.test(String(tasks))) out.push('the read of tasks carries the library\'s rows: ' + String(tasks).slice(0, 200));
  const imp = JSON.parse($('clearCache(); const p = libPackCheck_({ version: 1, files: { inserts: [{ id: "INS-B", source_text: "Booklet two, again." }, { id: "INS-D", source_text: "A new one." }] }, cards: { inserts: [{ insert_id: "INS-D" }] } });'
    + ' if (p.error) return JSON.stringify(p); return JSON.stringify(libPackApply_(p, { "data/inserts.json": { "INS-A": 1, "INS-B": 1, "INS-C": 1, "INS-D": 1 } }));'));
  if (imp.error || !imp.counts || imp.counts.inserts.replaced !== 1 || imp.counts.inserts.added !== 1) out.push('the importer into things: ' + JSON.stringify(imp).slice(0, 300));
  const after = JSON.parse($('clearCache(); return JSON.stringify(libContent_(["in:INS-B", "in:INS-D"], true));'));
  if ((after.items['in:INS-B'] || {}).source_text !== 'Booklet two, again.' || (after.items['in:INS-D'] || {}).source_text !== 'A new one.') out.push('the imported words do not read back from things');
  if (x.bk.tabs.things.v.filter(r => /^in:/.test(String(r[0]))).length !== 4) out.push('the import did not replace in place');
  const proof = $('clearCache(); return proofInsertsThings_();');
  if (!/INS-B reads back differently/.test(String(proof))) out.push('the proof does not see a booklet that differs from its tab: ' + proof);
  $('clearCache(); const p = libPackCheck_({ version: 1, files: { inserts: [{ id: "INS-B", source_text: ' + JSON.stringify(TEXTS['INS-B']) + ' }] } }); libPackApply_(p, { "data/inserts.json": { "INS-A": 1, "INS-B": 1, "INS-C": 1, "INS-D": 1 } });');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('clearCache(); return proofInsertsThings_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { LIB_HEAD, fail: 'the inserts\' private half must move into things (tasks with activity insert), backup first, and the library read and write it there',
  pass: 'lib_inserts into things on a book(): backup first, one task with activity insert per booklet, served, exported and imported from things, never in the read of tasks, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a booklet whose checksum is broken written anyway', sum: true, code: 'const __n = libThingsNeedPure_; libThingsNeedPure_ = (d, tab, rows, h) => __n(d, tab, rows.map(r => Object.assign({}, r, { sum: libSum_(r.json) })), h);' }, { what: 'the read of tasks carrying the library\'s rows', code: 'storeParts_ = () => ({});' }] };
if (require.main === module) { const f = faults(); f.forEach(y => console.error('inserts-things: ' + y)); console.log('inserts-things: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
