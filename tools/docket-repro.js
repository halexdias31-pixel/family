/* TEMPORARY REPRO (docket delete comes back): the test account makes a task, deletes it, and its cell is read by the API after. Made-up titles only. */
const { signInApi, signOutAll, apiUrl, SITE } = require('./live-check.js');
const out = { steps: [] }, log = (...a) => { console.log('repro:', ...a); };
const post = (u, b) => fetch(apiUrl(), { method: 'POST', body: JSON.stringify(Object.assign({ token: u.token, personId: u.personId }, b)) }).then(r => r.json()).catch(e => ({ err: String(e) }));
const cellTasks = todo => { try { return [].concat(...(JSON.parse(todo).lists || []).map(l => l.tasks || [])); } catch (e) { return []; } };
async function main() {
  const u = await signInApi(); if (!u) { log('no sign-in'); return; }
  const r0 = await post(u, { action: 'task', what: 'docket', door: 'fetch', read: true });
  const walkT = cellTasks(r0.todo).filter(t => /^walk test \d+$/.test(String(t.title || '')));
  log('before: tasks', cellTasks(r0.todo).length, 'walk tests', walkT.length, 'undeleted', walkT.filter(t => !t.deleted).length);
  /* TIMING: the returning open's GET, with and without its asks, three each */
  const g = q => { const t = Date.now(); return fetch(apiUrl() + '?person=' + encodeURIComponent(u.personId) + '&token=' + encodeURIComponent(u.token) + q + '&_=' + Date.now()).then(r => r.text()).then(x => [Date.now() - t, x.length, x]); };
  for (let i = 0; i < 3; i++) { const a = await g('&asks=1'), b = await g(''), d = await g('&debugTiming=1');
    let tm = {}; try { tm = JSON.parse(d[2]).timings || {}; } catch (e) { }
    log('GET asks=1', a[0], 'ms', Math.round(a[1] / 1024), 'KB | no asks', b[0], 'ms | debugTiming rt', d[0], 'ms', JSON.stringify(tm)); }
  for (const ask of [{ what: 'docket', door: 'fetch', read: true }, { what: 'video', door: 'fetch' }]) { const t = Date.now(); const r = await post(u, Object.assign({ action: 'task' }, ask)); log('POST', ask.what, Date.now() - t, 'ms', JSON.stringify(r).length, 'bytes'); }
  for (let i = 0; i < 3; i++) { const t = Date.now(); await fetch(apiUrl() + '?ping=1'); log('ping', Date.now() - t, 'ms'); }
  for (let i = 0; i < 2; i++) for (const ask of [{ what: 'docket', door: 'fetch', read: true }, { what: 'video', door: 'fetch' }]) { const t = Date.now(); const r = await post(u, Object.assign({ action: 'task', debugTiming: 1 }, ask));
    log('DBG', ask.what, 'rt', Date.now() - t, 'backend', r.ms, 'steps', (r.reads || []).filter(x => x[1] >= 30 || /^\(img/.test(x[0])).map(x => x[0] + ' ' + x[1] + (x[2] ? ' <' + String(x[2]).slice(0, 80) + '>' : '')).join(', ').slice(0, 1500)); }
  process.exitCode = 0; if (process.env.TIMING_ONLY) return;
  const { chromium, devices } = require('playwright');
  const b = await chromium.launch();
  try {
    const c = await b.newContext(devices['iPhone 13']);
    await c.addInitScript(s => { try { localStorage.setItem('familyUser', s); } catch (e) { } }, JSON.stringify(u));
    const p = await c.newPage();
    p.on('pageerror', e => log('pageerror', String(e.message).split('\n')[0]));
    p.on('response', async r => { if (r.request().method() !== 'POST') return; let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (e) { } if (b.action !== 'task' && b.action !== 'item') return;
      let j = {}; try { j = await r.json(); } catch (e) { } log('POST', b.action, b.what || b.kind, b.door || b.mode, b.words ? 'words' : '', b.read ? 'read' : '', b.base != null ? 'base=' + String(b.base).slice(0, 8) : '', '->', JSON.stringify({ success: j.success, ok: j.ok, stale: j.stale, error: j.error, base: j.base && String(j.base).slice(0, 8) })); });
    const home = () => p.goto(SITE + '?_=' + Date.now(), { waitUntil: 'domcontentloaded' }).then(() => p.waitForFunction(() => window.PAYLOAD_IN, null, { timeout: 30000 })).catch(() => {});
    const mine = async () => { await p.getByText('Task', { exact: true }).first().click().catch(() => {}); await p.waitForTimeout(2500); await p.getByText(await p.evaluate(() => sayRaw_({ w: 'made-mine' })), { exact: true }).first().click().catch(() => {}); await p.waitForTimeout(2500); };
    for (let i = 0; i < 2; i++) { const t = Date.now(); await home(); log('page home to PAYLOAD_IN', Date.now() - t, 'ms'); }
    p.on('requestfinished', r => { const u2 = r.url(); if (!/script\.google|googleusercontent/.test(u2)) return; const tm = r.timing(); log('net', r.method(), u2.split('?')[0].slice(-20), /asks=1/.test(u2) ? 'asks' : '', Math.round(tm.responseEnd), 'ms'); });
    await home(); await mine();
    const title = 'walk test ' + Date.now(); const box = p.locator('#s-stuff [data-sign="new"]').first();
    if (!(await box.count())) { log('no new box'); return; }
    await box.fill(title); await box.press('Enter');
    const made = await p.waitForFunction(t => [...document.querySelectorAll('#s-stuff article.card')].some(c => c.innerText.indexOf(t) >= 0), title, { timeout: 30000 }).then(() => true).catch(() => false);
    log('made', made); await p.waitForTimeout(4000);
    const row = await p.evaluate(t => { const o = []; Object.keys(DATA).forEach(k => { if (Array.isArray(DATA[k])) DATA[k].forEach(r => { if (r && r.title === t) o.push({ at: k, keys: Object.keys(r).join(','), id: r.id, line: r.line, sharedId: r.sharedId, pending: r._pending }); }); });
      const D = (KIND_ANSWER_['docket:fetch'] || {}); return { rows: o, cellHas: String(D.todo || '').indexOf(t) >= 0, base: String(D.base || '').slice(0, 8) }; }, title);
    log('screen rows', JSON.stringify(row));
    const card = () => p.locator('#s-stuff article.card', { hasText: title }).first();
    const del = card().locator('[data-do="card-tool"][data-t="delete"]');
    log('delete tag', await del.count()); await del.first().click().catch(() => {}); await p.waitForTimeout(8000);
    const r1 = await post(u, { action: 'task', what: 'docket', door: 'fetch', read: true }), t1 = cellTasks(r1.todo).filter(t => t.title === title);
    log('after delete, cell:', JSON.stringify(t1.map(t => ({ id: t.id, deleted: !!t.deleted }))));
    await home(); await mine(); log('after reload, card shown:', await p.locator('#s-stuff article.card', { hasText: title }).count());
    await c.close();
  } finally { await b.close(); }
  /* CLEAN UP: every walk test task of the test account marked deleted, one save */
  const r2 = await post(u, { action: 'task', what: 'docket', door: 'fetch', read: true });
  let n = 0; const cell = JSON.parse(r2.todo || '{}'); (cell.lists || []).forEach(l => (l.tasks || []).forEach(t => { if (/^walk test \d+$/.test(String(t.title || '')) && !t.deleted) { t.deleted = new Date().toISOString(); n++; } }));
  if (n) { const s = await post(u, { action: 'task', door: 'save', what: 'todo', base: r2.base, todo: JSON.stringify(cell) }); log('cleanup marked', n, '->', JSON.stringify({ success: s.success, error: s.error, stale: s.stale })); } else log('cleanup: none left');
}
main().catch(e => log('fail', String(e && e.stack || e).split('\n').slice(0, 3).join(' | '))).finally(() => signOutAll());
