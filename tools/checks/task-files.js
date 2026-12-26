/* @family. — tools/checks/task-files.js TASKS HOLD FILES (owner, 13 Dec: infrastructure only). On a made-up child's page (jsdom,
   tools/lib/site-browser.js) a task of their own with two Drive files in `files` (schema.json) draws, through the one card_, one tag per file
   that opens it in Drive (no id said as words); the Uploadable property tag is not offered while settings.json taskCreate is off, and is
   offered on one's own task once it is on. The file door (backend/post-account.gs postTaskFile_) refuses while off and keeps the file once on.
   Planted: the file tags dropped; Uploadable offered while off; the door's switch skipped. because: should.once+should.private */
'use strict';
const vm = require('vm');
const PLANTS = {
  notags: t => t.replace('const fileTags_ = x =>', 'const fileTags_ = x => [] || '),
  always: t => t.replace("const switchOn_ = name =>", 'const switchOn_ = name => true ||'),
  door: t => t.replace("if (!(SHARED_SETTINGS.taskCreate || {}).on) return refuse_('err-not-authorised', 'off');", ''),
};
const ID1 = 'FILEaaaaaaaaaa01', ID2 = 'FILEbbbbbbbbbb02';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', js: PLANTS[plant], ready: () => typeof card_ === 'function' && typeof USER === 'object' && !!USER, timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(([a, b]) => {
    const x = { kind: 'task', id: 'made-files', title: 'Made-up', sharedId: 'sh-1', madeBy: USER.personId, files: [a, b] };
    SHARED_SETTINGS.taskCreate = { on: false }; const off = card_(x, null, false, [x], [x]);
    SHARED_SETTINGS.taskCreate = { on: true };
    const on = card_(x, null, false, [x], [x]), other = card_(Object.assign({}, x, { madeBy: 'P-someone-else' }), null, false, [x], [x]);
    return { off, on, other, word: sayRaw_({ w: 'upload' }) };
  }, [ID1, ID2]);
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'notags', 'always'];
function door(read, plant) {
  const out = [], made = [], P = PLANTS[plant] || (t => t), src = read('backend/post-account.gs');
  const fn = (src.match(/^function postTaskFile_\([\s\S]*?\n\}/m) || [''])[0] + '\n' + ((src.match(/^function taskFileHash_\([\s\S]*?\n\}/m) || [''])[0]);
  if (!fn) return ['no file door (backend/post-account.gs postTaskFile_)'];
  const box = { S: v => (v == null ? '' : String(v)), TAG_MAX: 200, TASK_FILE_MAX_B64: 1e6, pidOf_: r => r.person_id, FOLDERS_: {}, findPerson: (n, id) => (id === 'P1' ? { person_id: 'P1' } : null),
    refuse_: (k, why) => ({ error: k, why }), Utilities: { newBlob: (d, m, n) => ({ n }), base64Decode: s => [104, 105], DigestAlgorithm: { SHA_256: 1 }, computeDigest: () => [1, 2, 3] },
    propFolder_: () => ({ getFilesByName: () => ({ hasNext: () => false }), createFile: b => { made.push(b); return { getId: () => 'NEWFILE0000001' }; } }) };
  const run = on => { box.SHARED_SETTINGS = { taskCreate: { on } }; vm.runInNewContext(P(fn) + '\nthis.r = postTaskFile_({ personId: "P1", data: "aGk=", name: "a.txt", task: "t1" });', box); return box.r; };
  const off = run(false);
  if (!off || !off.error || made.length) out.push('the file door keeps a file while adding is switched off: ' + JSON.stringify(off));
  const on = run(true);
  if (!on || on.file !== 'NEWFILE0000001') out.push('the file door does not keep a file once switched on: ' + JSON.stringify(on));
  return out;
}
function faults(read, plant) {
  if (plant === 'door') return door(read, plant);
  const out = door(read, '');
  if ((JSON.parse(read('data/settings/settings.json')).taskCreate || {}).value.on !== true) out.push('adding files on the site is not switched on (settings.json taskCreate; owner, 26 Dec: posts with pictures)');
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return out.concat(['the page did not open: ' + ((g && g.error) || '')]);
  [ID1, ID2].forEach(id => { if (g.off.indexOf('/open?id=' + id + '"') === -1) out.push('a task\'s file ' + id + ' is not a tag that opens it'); });
  if (/>[^<]*FILE[ab]{10}0[12][^<]*</.test(g.off)) out.push('a file\'s id is said as words on the card');
  if (g.off.indexOf('>' + g.word + '<') !== -1) out.push('Uploadable is offered while adding is switched off');
  if (g.on.indexOf('>' + g.word + '<') === -1) out.push('Uploadable is not offered on one\'s own task once adding is on');
  if (g.other.indexOf('>' + g.word + '<') !== -1) out.push('Uploadable is offered on somebody else\'s task');
  return out;
}
module.exports = {
  fail: 'a task\'s files are not tags, or Uploadable is offered while adding is off',
  pass: 'a task\'s files are tags that open them; Uploadable is built, offered on one\'s own task only once adding is on; the file door refuses while off',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the file tags dropped', p: 'notags' }, { what: 'Uploadable offered while off', p: 'always' }, { what: 'the door\'s switch skipped', p: 'door' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('task-files: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('task-files: a planted break was not caught');
  console.log('task-files: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
