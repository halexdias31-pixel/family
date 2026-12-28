/* @family. — tools/checks/drive-tidy-two.js THE OWNER'S DRIVE TIDIED AGAIN, INSIDE ITS FOLDERS (owner, 28 Dec). backend/access-job-driveTidyTwo28Dec.gs
   run in the backend, Drive stood in with made-up ids: a nested path is made once (its steps found by exact name, an existing folder reused);
   each listed entry renamed and moved; a keep-list id, an "@family" entry and an "@family" path step refused; nothing but the plan file
   trashed; a second run changes nothing; the return holds counts, never a title. Planted: a keep-list id is moved; something other than the
   plan file is trashed. because: owner+should.private */
'use strict';
function faults(read, plant) {
  const out = [], props = {};
  const items = {}, mk = (id, name, kind, parent) => (items[id] = { id, name, kind, parent: parent || 'ROOT', trashed: false, text: '' });
  mk('ROOT', 'My Drive', 'folder');
  mk('OLD', 'Made top', 'folder'); mk('LC', 'made top', 'folder'); mk('LOW', 'Made low old', 'folder');
  ['A1', 'A2', 'K1', 'S1', 'R1', 'P1'].forEach(id => mk(id, id === 'S1' ? '@family. Made' : 'Made ' + id, 'file'));
  mk('D1', 'made sub', 'folder', 'LOW');
  const plan = mk('PLAN', 'family-drive-plan-2.json', 'file');
  plan.text = JSON.stringify({ keep: [{ id: 'K1' }],
    renames: [{ id: 'R1', newTitle: 'Made new title' }, { id: 'K1', newTitle: 'Nope' }, { id: 'LOW', newTitle: 'Made low' }],
    moves: [{ id: 'A1', to: 'Made top/Made sub' }, { id: 'A2', to: 'Made top/Made sub' }, { id: 'R1', to: 'Made top' }, { id: 'K1', to: 'Made top' },
      { id: 'S1', to: 'Made top' }, { id: 'P1', to: 'Made top/@family x' }, { id: 'GONE', to: 'Made top' }, { id: 'LOW', to: 'Made top/Made sub' }] });
  let n = 0;
  const iter = l => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; };
  const wrap = it => !it ? null : ({ getId: () => it.id, getName: () => it.name, setName: v => { it.name = v; }, isTrashed: () => it.trashed,
    setTrashed: b => { it.trashed = !!b; }, getBlob: () => ({ getDataAsString: () => it.text }), moveTo: f => { it.parent = f.getId(); },
    getParents: () => iter([wrap(items[it.parent])]),
    /* Drive's name search ignores case: the job must pick the exact name itself */
    getFoldersByName: nm => iter(Object.values(items).filter(x => x.kind === 'folder' && x.parent === it.id && x.name.toLowerCase() === nm.toLowerCase()).map(wrap)),
    createFolder: nm => { const id = 'F' + (++n); const f = mk(id, nm, 'folder'); f.parent = it.id; return wrap(f); } });
  const get = kind => id => { const it = items[id]; if (!it || (kind && it.kind !== kind)) throw new Error('not found'); return wrap(it); };
  const google = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    DriveApp: { getRootFolder: () => wrap(items.ROOT), getFileById: get('file'), getFolderById: get('folder'),
      getFilesByName: nm => iter(Object.values(items).filter(x => x.kind === 'file' && x.name === nm).map(wrap)) } };
  const B = require('../lib/backend-vm.js').load({ at: true, google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.code) $(plant.code);
  if ($('return proofDriveTidyTwo_();') === '') out.push('the proof holds before the job ran');
  const r = String($('return dt2Run_();'));
  const tops = Object.values(items).filter(x => x.kind === 'folder' && x.parent === 'ROOT' && x.name === 'Made top');
  if (tops.length !== 1 || tops[0].id !== 'OLD') out.push('the existing top folder was not reused once');
  const subs = Object.values(items).filter(x => x.kind === 'folder' && x.name === 'Made sub');
  if (subs.length !== 1 || subs[0].parent !== 'OLD') out.push('the nested folder was not made once inside its parent');
  const F = subs[0] && subs[0].id;
  if (items.A1.parent !== F || items.A2.parent !== F) out.push('a listed entry was not moved into its nested folder');
  if (items.LOW.parent !== F || items.LOW.name !== 'Made low') out.push('a folder was not renamed and moved');
  if (items.R1.name !== 'Made new title' || items.R1.parent !== 'OLD') out.push('a rename or its move was not applied');
  if (items.K1.parent !== 'ROOT' || items.K1.name !== 'Made K1') out.push('a keep-list id was moved or renamed');
  if (items.S1.parent !== 'ROOT') out.push('an @family entry was moved');
  if (items.P1.parent !== 'ROOT' || Object.values(items).some(x => /^@family/.test(x.name) && x.kind === 'folder')) out.push('an @family path step was made or used');
  const binned = Object.values(items).filter(x => x.trashed).map(x => x.id);
  if (binned.join() !== 'PLAN') out.push('something other than the plan file was trashed: ' + binned.join());
  if (/Made|made|family-drive/.test(r) || !/moved: 4/.test(r) || !/refused: 4/.test(r) || !/failed: 1/.test(r) || !/folders: 1,/.test(r)) out.push('the return is not counts only, or the counts are wrong: ' + r);
  if ($('return proofDriveTidyTwo_();') !== '') out.push('the proof does not hold after the job ran');
  plan.trashed = false; const before = JSON.stringify(items);
  const r2 = String($('return dt2Run_();'));
  items.PLAN.trashed = false; const after = JSON.stringify(items);
  if (before !== after || !/moved: 0/.test(r2) || !/folders: 0/.test(r2)) out.push('a second run changed something: ' + r2);
  return out;
}
module.exports = { run: (read, tracked, plant) => faults(read, plant),
  fail: 'the second Drive tidy moves a kept entry, trashes something, or says a name', pass: 'the second Drive tidy renames and moves the listed entries into their nested folders only, trashes only its plan, says counts only',
  breaks: [{ what: 'a keep-list id is moved', code: 'dt2Run_ = (function (run) { return function () { const k = DriveApp.getFileById("K1"); k.moveTo(DriveApp.getRootFolder().createFolder("x")); return run(); }; })(dt2Run_);' },
    { what: 'something other than the plan file is trashed', code: 'dt2Run_ = (function (run) { return function () { DriveApp.getFileById("A1").setTrashed(true); return run(); }; })(dt2Run_);' }] };
