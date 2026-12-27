/* @family. — tools/checks/site-holders-kept.js WHO HOLDS THE SITE, KEPT A MINUTE (instant feel, 27 Dec: every signed-in request read the whole tasks
   tab first to learn it). Run as the backend runs (tools/lib/backend-vm.js), with a script cache: a second request asks no tab for it; a write
   on the settings task (core.gs recordWrite_, storeSave_) drops it, so the next asks afresh; nothing is kept when no settings task is found.
   Planted: the drop taken out. because: should.now+should.safe */
'use strict';
function faults(plant) {
  const store = {}, out = [];
  const B = require('../lib/backend-vm.js').load({ at: true, google: { CacheService: { getScriptCache: () => ({ get: k => (k in store ? store[k] : null), put: (k, v) => { store[k] = v; }, remove: k => { delete store[k]; } }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  $('globalThis.__reads = 0; const r0 = readKind_; readKind_ = function (k) { if (k === "task") { __reads++; return { rows: [{ task_id: SITE_TASK, person_id: "POWN", made_by: "POWN" }], headers: [] }; } return r0.apply(this, arguments); };');
  const ask = () => $('clearCache(); __reads = 0; siteHolders_(); return __reads;');
  const first = ask();
  const kept = 'site:holders' in store;
  if (!kept) return ['no settings task in the made-up book, or it was not kept (first read ' + first + ')'];
  if (ask()) out.push('a second request read the tasks tab again to learn who holds the site');
  $('recordWrite_({ tab: TAB.tasks, headers: ["id"] }, { id: SITE_TASK, task_id: SITE_TASK }, "set", ["people"]);');
  if ('site:holders' in store) out.push('a write on the settings task left who holds the site kept (a removed holder would stay an admin)');
  if (!ask()) out.push('after the settings task changed, who holds the site was not asked afresh');
  return out;
}
module.exports = { fail: 'who holds the site is read on every request, or kept past a change', pass: 'who holds the site is kept a minute and dropped by any write on the settings task',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the drop taken out', code: 'siteHoldersDrop_ = () => {};' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('site-holders-kept: ' + x)); console.log('site-holders-kept: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
