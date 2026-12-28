/* @family. — tools/checks/drive-tidy.js THE OWNER'S DRIVE TIDIED (owner, 28 Dec). backend/access-job-driveTidy28Dec.gs run in the backend, Drive
   stood in with made-up ids: a folder is made once in the root; each listed item moved and renamed; a keep-list id and an "@family" item refused;
   nothing but the plan file trashed; a second run changes nothing; the return holds counts, never a title. Planted: a keep-list id is moved;
   something other than the plan file is trashed. because: owner+should.private */
'use strict';
function faults(read, plant) {
  const out = [], props = {};
  const items = {}, mk = (id, name, kind) => (items[id] = { id, name, kind, parent: 'ROOT', trashed: false, text: '' });
  mk('ROOT', 'My Drive', 'folder');
  ['A1', 'A2', 'K1', 'S1', 'R1'].forEach(id => mk(id, id === 'S1' ? '@family. Made' : 'Made ' + id, 'file'));
  const plan = mk('PLAN', 'family-drive-plan.json', 'file');
  plan.text = JSON.stringify({ keep: [{ id: 'K1' }], folders: [{ name: 'Made folder', moves: [{ id: 'A1' }, { id: 'A2' }, { id: 'K1' }, { id: 'S1' }, { id: 'GONE' }] }],
    renames: [{ id: 'R1', newTitle: 'Made new title' }, { id: 'K1', newTitle: 'Nope' }] });
  let n = 0;
  const iter = l => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; };
  const wrap = it => !it ? null : ({ getId: () => it.id, getName: () => it.name, setName: v => { it.name = v; }, isTrashed: () => it.trashed,
    setTrashed: b => { it.trashed = !!b; }, getBlob: () => ({ getDataAsString: () => it.text }), moveTo: f => { it.parent = f.getId(); },
    getParents: () => iter([wrap(items[it.parent])]),
    getFoldersByName: nm => iter(Object.values(items).filter(x => x.kind === 'folder' && x.parent === it.id && x.name === nm).map(wrap)),
    createFolder: nm => { const id = 'F' + (++n); const f = mk(id, nm, 'folder'); f.parent = it.id; return wrap(f); } });
  const get = kind => id => { const it = items[id]; if (!it || (kind && it.kind !== kind)) throw new Error('not found'); return wrap(it); };
  const google = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    DriveApp: { getRootFolder: () => wrap(items.ROOT), getFileById: get('file'), getFolderById: get('folder'),
      getFilesByName: nm => iter(Object.values(items).filter(x => x.kind === 'file' && x.name === nm).map(wrap)) } };
  const B = require('../lib/backend-vm.js').load({ at: true, google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.code) $(plant.code);
  if ($('return proofDriveTidy_();') === '') out.push('the proof holds before the job ran');
  const r = String($('return dtRun_();'));
  const folders = Object.values(items).filter(x => x.kind === 'folder' && x.name === 'Made folder');
  if (folders.length !== 1 || folders[0].parent !== 'ROOT') out.push('the folder was not made once in the root');
  const F = folders[0] && folders[0].id;
  if (items.A1.parent !== F || items.A2.parent !== F) out.push('a listed item was not moved into its folder');
  if (items.K1.parent !== 'ROOT' || items.K1.name !== 'Made K1') out.push('a keep-list id was moved or renamed');
  if (items.S1.parent !== 'ROOT') out.push('an @family item was moved');
  if (items.R1.name !== 'Made new title') out.push('a rename was not applied');
  const binned = Object.values(items).filter(x => x.trashed).map(x => x.id);
  if (binned.join() !== 'PLAN') out.push('something other than the plan file was trashed: ' + binned.join());
  if (/Made|family-drive/.test(r) || !/moved: 2/.test(r) || !/refused: 3/.test(r) || !/failed: 1/.test(r)) out.push('the return is not counts only, or the counts are wrong: ' + r);
  if ($('return proofDriveTidy_();') !== '') out.push('the proof does not hold after the job ran');
  plan.trashed = false; const before = JSON.stringify(items);
  const r2 = String($('return dtRun_();'));
  items.PLAN.trashed = false; const after = JSON.stringify(items);
  if (before !== after || !/moved: 0/.test(r2) || !/folders: 0/.test(r2)) out.push('a second run changed something: ' + r2);
  return out;
}
module.exports = { run: (read, tracked, plant) => faults(read, plant),
  fail: 'the Drive tidy moves a kept item, trashes something, or says a name', pass: 'the Drive tidy moves and renames the listed items only, trashes only its plan, says counts only',
  breaks: [{ what: 'a keep-list id is moved', code: 'dtRun_ = (function (run) { return function () { const k = DriveApp.getFileById("K1"); k.moveTo(DriveApp.getRootFolder().createFolder("x")); return run(); }; })(dtRun_);' },
    { what: 'something other than the plan file is trashed', code: 'dtRun_ = (function (run) { return function () { DriveApp.getFileById("A1").setTrashed(true); return run(); }; })(dtRun_);' }] };
