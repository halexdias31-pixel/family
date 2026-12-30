/* @family. — tools/checks/delete-pending.js A TASK DELETED WHILE ITS ADD IS SAVING STAYS DELETED (live walk, 30 Dec: the test account made a
   task, × Delete took its card away, and after a fresh load it was back: the card was still the pending row, js/view.js askPendingAdd_, whose
   id the cell never holds, so the delete marked nothing and the add landed after it). On a signed-in made-up page (tools/lib/site-browser.js)
   whose backend is a made-up Docket cell (its base checked as the real one, items.gs TASK_HOOKS_.todo): a task added and deleted before its
   add answers is marked deleted in the cell once the add is in, and its card is gone; a task added, then a detail typed (sign.js newTaskEdit_),
   keeps the detail and is not deleted; a task added and deleted after its add landed is deleted. Planted: the pending row deleted as a stored one.
   because: should.safe+persons */
'use strict';
const PLANTS = { pending: t => t.replace('if (x._pending) {', 'if (false) {') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'family', at: '', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 4000, js: plant ? PLANTS[plant] : undefined });
  try { return await pg.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), cell = { v: 1, lists: [{ name: 'Docket', tasks: [] }] }, base = () => 'b' + JSON.stringify(cell).length + ':' + JSON.stringify(cell).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
      let hold = null; const tasks = () => cell.lists[0].tasks;
      api = b => { b = b || {};
        if (b.what === 'docket' && b.words) return new Promise(r => { hold = () => { tasks().push({ id: b.words.toLowerCase().replace(/\W+/g, '-'), title: b.words }); r({ success: true }); }; });
        if (b.what === 'docket' && b.edit) { const t = tasks().filter(x => x.title === b.edit).pop(); if (t) t[b.f] = b.v; return Promise.resolve(t ? { success: true } : { error: 'x' }); }
        if (b.what === 'docket' && b.read) return Promise.resolve({ success: true, todo: JSON.stringify(cell), base: base() });
        if (b.what === 'todo') { if (b.base !== base()) return Promise.resolve({ error: 'stale', stale: true, todo: JSON.stringify(cell), base: base() });
          Object.assign(cell, JSON.parse(b.todo)); return Promise.resolve({ success: true, base: base() }); }
        return Promise.resolve({}); };
      location.hash = '#' + new URLSearchParams({ type: kindSay_({ kind: 'task' }), whose: sayRaw_({ w: 'made-mine' }) }).toString(); await wait(800); paint();
      const box = () => document.querySelector('[data-sign="new"]:not([data-f])'); if (!box()) return { has: false, why: location.hash + " " + document.body.innerText.slice(0, 300) };
      await kindAsks_(); await wait(200);
      const add = t => { const b = box(); b.value = t; newTaskAnswer_(t, b); }, row = t => stuffTasksBuild_().find(x => String(x.title || '') === t && !x._sign);
      const shown = t => [...document.querySelectorAll('#s-stuff article.card')].some(c => c.textContent.indexOf(t) >= 0);
      const said = t => { const x = tasks().filter(y => y.title === t).pop(); return x ? (x.deleted ? 'deleted' : 'kept') + (x.notes ? '+notes' : '') : 'none'; };
      const out = {};
      /* deleted while its add is saving */
      add('Early zq'); await wait(200); const p = row('Early zq'); out.pendingRow = !!(p && p._pending); if (p) taskDelete_(p); await wait(200); paint(); out.earlyGone = !shown('Early zq');
      hold(); await wait(1500); paint(); out.early = said('Early zq'); out.earlyStillGone = !shown('Early zq');
      /* a detail after adding */
      add('Edit zq'); await wait(100); hold(); await wait(800); newTaskEdit_('notes', 'some notes'); await wait(800); out.edit = said('Edit zq');
      /* deleted after its add landed */
      add('Late zq'); await wait(100); hold(); await wait(800); await kindAsks_(); await wait(300); const q = row('Late zq'); if (q) taskDelete_(q); await wait(1200); out.late = said('Late zq');
      return Object.assign({ has: true }, out); }); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'pending' }])[{ '': 0, pending: 1 }[plant || '']], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.has) return ['no New task card for a signed-in person: ' + (g.why || '')];
  if (!g.pendingRow) out.push('the task just added was not drawn as its pending row (the case this check is about)');
  if (!g.earlyGone || !g.earlyStillGone) out.push('a task deleted while its add was saving is still drawn');
  if (g.early !== 'deleted') out.push('a task deleted while its add was saving is ' + g.early + ' in the cell once the add is in (back after a fresh load)');
  if (g.edit !== 'kept+notes') out.push('a task added, then a detail typed, is ' + g.edit + ' in the cell');
  if (g.late !== 'deleted') out.push('a task deleted after its add landed is ' + g.late + ' in the cell');
  return out;
}
module.exports = { fail: 'a task deleted just after it was made comes back', pass: 'a task deleted while or after its add is saving stays deleted; a detail after adding is kept',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the pending row deleted as a stored one', p: 'pending' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
