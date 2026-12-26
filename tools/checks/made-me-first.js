/* @family. — tools/checks/made-me-first.js YOUR OWN TASKS ARE FOUND EARLY, BY MADE BY: ME (owner, 26 Dec: "isn't it made by me? isn't that how
   you find your own task?"). On a made-up owner's page (tools/lib/site-browser.js; every task made up) at Task, the first choice asked is
   whose it is (the detail `whose`, declared `some`: js/view.js nextStepsNow_'s generality rule counts it over every card, holding it or not),
   offering Made by me beside Any; choosing it shows the owner's own tasks at once, in the Docket's order (each one's day a pill on it, never a heading row: tools/checks/docket-one-list.js), with no step before them. A
   guest is asked no such step. Planted: a `some` detail counted only over the cards that hold it (Answer / Read / Use asked first again). because: should.now+persons */
'use strict';
const NOW = Date.UTC(2026, 11, 8, 12, 0), day = n => new Date(NOW + n * 864e5).toISOString().slice(0, 10);
const TODO = () => ({ v: 1, lists: [{ name: 'Docket', tasks: [{ id: 'a2', title: 'Pay the made-up cleaner', when: day(0), time: '23:50' }, { id: 'a3', title: 'Post the made-up parcel', when: day(2), time: '10:00' }, { id: 'a4', title: 'Mend the made-up gate' }] }] });
const PLANTS = { cover: t => t.replace('cover: f.some ? 1 : got / (tasks.length || 1)', 'cover: got / (tasks.length || 1)') };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = {};
  const answer = q => ((q.action === 'task' && q.what + ':' + q.door === 'docket:fetch') ? { success: true, todo: JSON.stringify(TODO()), shared: [] } : null);
  const read = pg => pg.evaluate(() => ({ ch: [...document.querySelectorAll('#s-stuff [data-do="filter"]')].map(e => e.dataset.f + '=' + e.dataset.v), days: [...document.querySelectorAll('#s-stuff .day')].map(e => e.textContent.trim()), text: document.querySelector('#s-stuff').textContent }));
  for (const as of ['admin', 'none']) {
    const pg = await SB.open({ as, at: '#type=Task', answer, js: PLANTS[plant], timeout: 120000, now: NOW });
    try { await SB.settled(pg); out[as] = { first: await read(pg) };
      if (as === 'admin') { await pg.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"][data-f="whose"]')].find(e => e.dataset.v !== ANY_); if (b) { b.click(); tapsNow_(); } }); await SB.settled(pg); out[as].mine = await read(pg); }
    } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
  }
  return out;
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'cover' }])[plant ? 1 : 0], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const a = g.admin, f = a.first.ch.filter(c => !/=∗$/.test(c));
  if (!f.length || !f.every(c => /^whose=/.test(c))) out.push('signed in, Task asks first ' + (f.join(', ') || 'nothing') + ', not whose it is (Made by me)');
  const m = a.mine || { ch: [], days: [], text: '' };
  if (m.ch.length) out.push('after Made by me there is still a step: ' + m.ch.join(', '));
  ['Pay the made-up cleaner', 'Post the made-up parcel', 'Mend the made-up gate'].forEach(t => { if (m.text.indexOf(t) === -1) out.push('Made by me does not show the own task "' + t + '"'); });
  const at = ['Pay the made-up cleaner', 'Post the made-up parcel', 'Mend the made-up gate'].map(s => m.text.indexOf(s)); if (!(at[0] < at[1] && at[1] < at[2])) out.push('the own tasks are not in the Docket order (due first, the undated last)');
  if (g.none.first.ch.some(c => /^whose=/.test(c))) out.push('a guest is asked whose a task is');
  return out;
}
module.exports = { fail: 'one\'s own tasks are not found early by Made by me', pass: 'signed in, Task asks Made by me first and it shows one\'s own tasks in the Docket order',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a some detail counted only where held', p: 'cover' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
