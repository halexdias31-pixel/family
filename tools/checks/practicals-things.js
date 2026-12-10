/* @family. — tools/checks/practicals-things.js THE PRACTICALS' PRIVATE HALF INTO THINGS, PROVEN ON A BOOK() FIRST (owner, 9 Dec; step 3a, the
   practical fold; copied from inserts-things.js): backend/access-job-practicalsThings10Dec.gs through migrate_ on an in-memory Ledger with a
   made-up lib_practicals tab of three practicals and a person's Docket task. Backup first (each row whole); one things row of kind task with
   activity practical per practical; the library then serves each one's words from things (libContent_), exports them, and the one importer replaces one and adds one there (read back); the one read
   of tasks never carries a library row; a re-run is "nothing to do"; the proof holds. Planted: a practical whose checksum is broken written
   anyway (the job must stop, nothing changed), and the read of tasks carrying the library's rows. because: should.safe+should.private */
'use strict';
const V = () => require('../lib/backend-vm.js');
const TEXTS = { 'PR-A': 'Made-up aim one.\nIts second line "quoted".', 'PR-B': 'Made-up aim two.', 'PR-C': 'Made-up aim three, a little longer. '.repeat(40) };
function faults(plant) {
  const out = [], L = require('../lib/docket-rows.js'), x = L.book({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk' }] }] }), $ = x.$;
  { const f = L.on($); if (f) return [f]; }
  /* the book has no Utilities digest: a checksum of the same use (any change to the text changes it) */
  $('libSum_ = t => { let h = 0x811c9dc5; const s = String(t); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return "f" + s.length + "-" + h; };');
  const row = id => JSON.parse($('const j = JSON.stringify({ aim: ' + JSON.stringify(TEXTS[id]) + ' }); return JSON.stringify(libRowOut_({ id: ' + JSON.stringify(id) + ', json: j, sum: libSum_(j) }));'));
  const HEAD = ['id', 'checksum', 'parts', 'content_1', 'content_2', 'content_3', 'content_4', 'content_5', 'content_6'];
  x.mk('lib_practicals', [HEAD].concat(Object.keys(TEXTS).map(row)));
  if (plant && plant.sum) x.bk.tabs.lib_practicals.v[2][1] = '~broken';
  if (plant && plant.code) $(plant.code);
  const tabBefore = JSON.stringify(x.bk.tabs.lib_practicals.v), thingsBefore = x.bk.tabs.things.v.length;
  const run = () => $('return migrate_(Object.assign({ id: "practicals-things-10dec", backup: "backup_practicals_things_10dec" }, practicalsThingsJob_()));');
  const said = run();
  if (plant && plant.sum) { if (!/threw/.test(String(said)) || x.bk.tabs.things.v.length !== thingsBefore) out.push('a broken checksum did not stop the job with nothing changed: ' + said); return out; }
  if (/threw/.test(String(said))) return ['the job stopped: ' + said];
  if (JSON.stringify(x.bk.tabs.lib_practicals.v) !== tabBefore) out.push('the lib_practicals tab changed');
  const rows = x.bk.tabs.things.v.filter(r => /^pr:/.test(String(r[0])));
  if (rows.length !== 3) out.push(rows.length + ' things rows for the practicals, not 3');
  rows.forEach(r => { let f = {}; try { f = JSON.parse(String(r[6])); } catch (e) { f = {}; }
    if (r[1] !== 'task' || f.activity !== 'practical' || !f.content || f.content.aim !== TEXTS[String(r[0]).slice(3)]) out.push('the row ' + r[0] + ' is not a task with activity practical holding its words'); });
  const bkp = x.bk.tabs.backup_practicals_things_10dec;
  if (!bkp || bkp.v.length !== 4 || !bkp.v.slice(1).every(r => String(r[3]).includes('Made-up aim'))) out.push('the backup does not hold each row whole');
  const served = JSON.parse($('clearCache(); return JSON.stringify(libContent_(["pr:PR-A", "pr:PR-B", "pr:PR-Z"], true));'));
  if ((served.items['pr:PR-A'] || {}).aim !== TEXTS['PR-A'] || (served.items['pr:PR-B'] || {}).aim !== TEXTS['PR-B']) out.push('libContent_ does not serve the words from things: ' + JSON.stringify(served).slice(0, 200));
  if (JSON.stringify(served.missing) !== '["pr:PR-Z"]') out.push('an unknown practical is not missing: ' + JSON.stringify(served.missing));
  const ex = JSON.parse($('clearCache(); return JSON.stringify(libExport_("practicals", 0, 10));'));
  if (ex.total !== 3 || ex.rows.map(r => r.id).join() !== 'PR-A,PR-B,PR-C') out.push('the export does not read things: ' + JSON.stringify(ex).slice(0, 200));
  const tasks = $('clearCache(); return JSON.stringify(storeRead_("tasks", ["task"]).rows.map(r => r._item.id));');
  if (/PR-/.test(String(tasks))) out.push('the read of tasks carries the library\'s rows: ' + String(tasks).slice(0, 200));
  const imp = JSON.parse($('clearCache(); const p = libPackCheck_({ version: 1, files: { practicals: [{ id: "PR-B", aim: "Aim two, again." }, { id: "PR-D", aim: "A new one." }] }, cards: { practicals: [{ practical_id: "PR-D" }] } });'
    + ' if (p.error) return JSON.stringify(p); return JSON.stringify(libPackApply_(p, { "data/practicals.json": { "PR-A": 1, "PR-B": 1, "PR-C": 1, "PR-D": 1 } }));'));
  if (imp.error || !imp.counts || imp.counts.practicals.replaced !== 1 || imp.counts.practicals.added !== 1) out.push('the importer into things: ' + JSON.stringify(imp).slice(0, 300));
  const after = JSON.parse($('clearCache(); return JSON.stringify(libContent_(["pr:PR-B", "pr:PR-D"], true));'));
  if ((after.items['pr:PR-B'] || {}).aim !== 'Aim two, again.' || (after.items['pr:PR-D'] || {}).aim !== 'A new one.') out.push('the imported words do not read back from things');
  if (x.bk.tabs.things.v.filter(r => /^pr:/.test(String(r[0]))).length !== 4) out.push('the import did not replace in place');
  const proof = $('clearCache(); return proofPracticalsThings_();');
  if (!/PR-B reads back differently/.test(String(proof))) out.push('the proof does not see a practical that differs from its tab: ' + proof);
  $('clearCache(); const p = libPackCheck_({ version: 1, files: { practicals: [{ id: "PR-B", aim: ' + JSON.stringify(TEXTS['PR-B']) + ' }] } }); libPackApply_(p, { "data/practicals.json": { "PR-A": 1, "PR-B": 1, "PR-C": 1, "PR-D": 1 } });');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('clearCache(); return proofPracticalsThings_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { fail: 'the practicals\' private half must move into things (tasks with activity practical), backup first, and the library read and write it there',
  pass: 'lib_practicals into things on a book(): backup first, one task with activity practical per practical, served, exported and imported from things, never in the read of tasks, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a practical whose checksum is broken written anyway', sum: true, code: 'const __n = libThingsNeedPure_; libThingsNeedPure_ = (d, tab, rows, h) => __n(d, tab, rows.map(r => Object.assign({}, r, { sum: libSum_(r.json) })), h);' }, { what: 'the read of tasks carrying the library\'s rows', code: 'storeParts_ = () => ({});' }] };
if (require.main === module) { const f = faults(); f.forEach(y => console.error('practicals-things: ' + y)); console.log('practicals-things: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
