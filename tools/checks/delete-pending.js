/* @family. — tools/checks/delete-pending.js A TASK DELETED WHILE ITS ADD IS SAVING STAYS DELETED (live walk, 30 Dec: the test account made a
   task, × Delete took its card away, and after a fresh load it was back: the card was still the pending row, js/view.js askPendingAdd_, whose
   id the cell never holds, so the delete marked nothing and the add landed after it). On a signed-in made-up page (tools/lib/site-browser.js)
   whose backend is a made-up Docket cell (its base checked as the real one, items.gs TASK_HOOKS_.todo): a task added and deleted before its
   add answers is marked deleted in the cell once the add is in, and its card is gone; a task added, then a detail typed (sign.js newTaskEdit_),
   keeps the detail and is not deleted; a task added and deleted after its add landed is deleted; and a task deleted while its add was saving,
   the page then gone before the add answered (live walk, 31 Dec: back after a fresh load), is deleted by the next page once it holds the task,
   and never drawn there. Planted: the pending row deleted as a stored one; the waiting delete not kept past its page.
   because: should.safe+persons */
'use strict';
const PLANTS = { pending: t => t.replace('if (x._pending) {', 'if (false) {'), left: t => t.replace('+ 1; deletedLeftSet_(t, true);', '+ 1;'), lost: t => t.replace('if (lt) deletedLeftSet_(lt, true);', '') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'family', at: '', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 4000, js: plant ? PLANTS[plant] : undefined });
  try { return await pg.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), cell = { v: 1, lists: [{ name: 'Docket', tasks: [] }] }, base = () => 'b' + JSON.stringify(cell).length + ':' + JSON.stringify(cell).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
      let hold = null; const tasks = () => cell.lists[0].tasks;
      api = b => { b = b || {};
        if (b.what === 'docket' && b.words && /^Left/.test(b.words)) return new Promise(() => { hold = () => { tasks().push({ id: 'left-zq', title: b.words }); }; }); /* the page gone: its answer never comes */
        if (b.what === 'docket' && b.words) return new Promise(r => { hold = () => { tasks().push({ id: b.words.toLowerCase().replace(/\W+/g, '-'), title: b.words }); r({ success: true }); }; });
        if (b.what === 'docket' && b.edit) { const t = tasks().filter(x => x.title === b.edit).pop(); if (t) t[b.f] = b.v; return Promise.resolve(t ? { success: true } : { error: 'x' }); }
        if (b.what === 'docket' && b.read) return Promise.resolve({ success: true, todo: JSON.stringify(cell), base: base() });
        if (b.what === 'todo' && window.__hang) return new Promise(() => {}); /* a slow backend: the save's answer never comes on this page */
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
      /* deleted while its add is saving, and the page gone before the add answered: a fresh page asks the cell */
      add('Left zq'); await wait(200); const l = row('Left zq'); if (l) taskDelete_(l); await wait(200); hold();
      delete REQ_.pending.deleted['Left zq']; REQ_.pending.ask.task = []; NEW_.adding = null; NEW_.busy = false; /* what a fresh page starts with (localStorage stays) */
      await kindAsks_(); await wait(1500); paint(); out.leftGone = !shown('Left zq'); out.left = said('Left zq');
      out.leftKept = (JSON.parse(localStorage.getItem('familyDeletedPending') || '{}')[USER.personId] || {})['Left zq'] != null;
      /* deleted after its add landed, and the page gone before the delete's save answered (a slow backend) */
      add('Lost zq'); await wait(100); hold(); await wait(800); await kindAsks_(); await wait(300); const g = row('Lost zq'); window.__hang = true; if (g) taskDelete_(g); await wait(300);
      window.__hang = false; delete DELETED_LEFT_ON_['Lost zq']; await kindAsks_(); await wait(1500); paint(); out.lostGone = !shown('Lost zq'); out.lost = said('Lost zq');
      return Object.assign({ has: true }, out); }); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'pending' }, { plant: 'left' }, { plant: 'lost' }])[{ '': 0, pending: 1, left: 2, lost: 3 }[plant || '']], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.has) return ['no New task card for a signed-in person: ' + (g.why || '')];
  if (!g.pendingRow) out.push('the task just added was not drawn as its pending row (the case this check is about)');
  if (!g.earlyGone || !g.earlyStillGone) out.push('a task deleted while its add was saving is still drawn');
  if (g.early !== 'deleted') out.push('a task deleted while its add was saving is ' + g.early + ' in the cell once the add is in (back after a fresh load)');
  if (g.edit !== 'kept+notes') out.push('a task added, then a detail typed, is ' + g.edit + ' in the cell');
  if (g.late !== 'deleted') out.push('a task deleted after its add landed is ' + g.late + ' in the cell');
  if (g.left !== 'deleted') out.push('a task deleted while its add was saving, the page gone before it answered, is ' + g.left + ' in the cell after a fresh page (back after a fresh load)');
  if (!g.leftGone) out.push('a task deleted while its add was saving is drawn again on a fresh page');
  if (g.lost !== 'deleted' || !g.lostGone) out.push('a task deleted, the page gone before the delete\'s save answered, is ' + g.lost + (g.lostGone ? '' : ' and drawn') + ' on a fresh page (back after a fresh load)');
  if (g.leftKept) out.push('a delete done by the next page is still kept on the phone');
  return out;
}
module.exports = { fail: 'a task deleted just after it was made comes back', pass: 'a task deleted while or after its add is saving stays deleted; a detail after adding is kept',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the pending row deleted as a stored one', p: 'pending' }, { what: 'the waiting delete not kept past its page', p: 'left' }, { what: 'a delete whose save is on its way not kept past its page', p: 'lost' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
