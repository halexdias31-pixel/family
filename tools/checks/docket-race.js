/* @family. — tools/checks/docket-race.js TWO TASKS ADDED AT ONCE ARE BOTH KEPT (live walk, 26 Dec: two tasks made at almost the same moment, one
   answered "That was not saved"). On a made-up book (tools/lib/docket-rows.js) with a script lock that is really held: the New task card's add
   (post-account.gs postDocketImport_ `words`) is run, and the moment it has read the person's cell a second add arrives, as a second request
   would; it waits while the lock is held (run on release) and runs at once if it is not. Both must answer success and both tasks be in the cell,
   and the same for a tag written while another add lands (`edit`). Planted: the writer takes no lock (docketOneWriter_ runs straight through). because: should.safe */
'use strict';
const RACE = (first, second) => 'let HELD = false; const WAIT = [];'
  + ' LockService = { getScriptLock: () => ({ tryLock() { if (HELD) return false; HELD = true; return true; }, waitLock() { if (HELD) throw new Error("held"); HELD = true; },'
  + '   releaseLock() { HELD = false; WAIT.splice(0).forEach(f => f()); }, hasLock: () => HELD }) };'
  + ' const j0 = jsonOut; jsonOut = o => ({ getContent: () => JSON.stringify(o) }); const said = [];'
  + ' const ask = b => { let d = {}; try { d = JSON.parse(String(postDocketImport_(Object.assign({ personId: "POWN" }, b), "task", 0).getContent())); } catch (e) { d = { error: "threw: " + e.message }; } said.push(d); };'
  + ' const plan0 = docketPlanOf_; let once = false;'
  + ' docketPlanOf_ = function () { const r = plan0.apply(this, arguments); if (!once) { once = true; const go = () => ask(' + JSON.stringify(second) + '); if (HELD) WAIT.push(go); else go(); } return r; };'
  + ' try { ask(' + JSON.stringify(first) + '); } finally { jsonOut = j0; docketPlanOf_ = plan0; }'
  + ' clearCache(); const t = JSON.parse(read(TAB.people).rows.find(x => x.person_id === "POWN").todo || "{}");'
  + ' return JSON.stringify({ said, tasks: [].concat(...(t.lists || []).map(l => l.tasks || [])) });';
function run(read, tracked, plant) {
  const L = require('../lib/docket-rows.js'), out = [];
  const go = (first, second) => {
    const x = L.book({ v: 1, lists: [{ name: 'Docket', tasks: [{ id: 'k1', title: 'Kept before' }] }] }), f = L.on(x.$);
    if (f) return { error: f };
    if (plant && plant.code) x.$(plant.code);
    const r = x.$(RACE(first, second)); try { return JSON.parse(r); } catch (e) { return { error: r }; } };
  const a = go({ words: 'Buy the paper' }, { words: 'Post the letter' });
  if (a.error) out.push('the race did not run: ' + a.error);
  else { const bad = a.said.filter(d => !d.success), titles = a.tasks.map(t => t.title);
    if (bad.length) out.push('of two tasks added at once, one answered: ' + JSON.stringify(bad[0]));
    ['Kept before', 'Buy the paper', 'Post the letter'].forEach(w => { if (titles.indexOf(w) < 0) out.push('two tasks added at once: "' + w + '" was lost (' + titles.join(' | ') + ')'); }); }
  const c = (() => { const x = L.book({ v: 1, lists: [{ name: 'Docket', tasks: [{ id: 'k1', title: 'Read a chapter' }] }] }), f = L.on(x.$); if (f) return { error: f };
    if (plant && plant.code) x.$(plant.code);
    const r = x.$(RACE({ edit: 'Read a chapter', f: 'notes', v: 'pages 1 to 9' }, { words: 'Ring the plumber' })); try { return JSON.parse(r); } catch (e) { return { error: r }; } })();
  if (c.error) out.push('the race did not run: ' + c.error);
  else { const n = c.tasks.find(t => t.title === 'Read a chapter'), bad = c.said.filter(d => !d.success);
    if (bad.length) out.push('a tag written while a task is added answered: ' + JSON.stringify(bad[0]));
    if (!n || n.notes !== 'pages 1 to 9') out.push('a tag written while a task is added was lost');
    if (!c.tasks.some(t => t.title === 'Ring the plumber')) out.push('a task added while a tag is written was lost'); }
  return out;
}
module.exports = { run, fail: 'two Docket saves at once lose one', pass: 'two Docket saves at once are both kept',
  breaks: [{ what: 'the Docket writer takes no lock', code: 'docketOneWriter_ = fn => { WRITE_LOCK_DEPTH_++; try { return fn(); } finally { WRITE_LOCK_DEPTH_--; } };' }] };
if (require.main === module) { const f = run(); f.forEach(y => console.error('docket-race: ' + y)); console.log('docket-race: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
