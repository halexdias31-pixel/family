/* @family. — tools/checks/new-task-own.js THE NEW TASK CARD ONLY WHERE IT SAVES (audit, 26 Dec: it showed under Booking and every owned kind,
   then saved a task): on a signed-in made-up page (tools/lib/site-browser.js), the New task card is among a kind's records only for the
   person's own list kinds (js/shell.js ownLists_), and is there for at least one. Planted: the own-list condition taken out. because: word:shows */
'use strict';
const COND = " && ownLists_().includes(k)";
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'family', at: '', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 4000, js: plant ? t => t.replace(COND, '') : undefined });
  try { return await pg.evaluate(() => { DETAIL_PAINT_++; const own = ownLists_(), at = stuffTasksBuild_().filter(x => x._sign === 'new').map(x => x.kind);
      return { own, at, out: at.filter(k => own.indexOf(k) === -1) }; }); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'all' }])[plant ? 1 : 0], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.at.length) out.push('no New task card on any kind for a signed-in person');
  if (g.out.length) out.push('the New task card shows under ' + g.out.join(', ') + ', not the person\'s own list (' + g.own.join(', ') + ')');
  return out;
}
module.exports = { fail: 'the New task card shows where it does not save', pass: 'the New task card shows only on the person\'s own list kinds',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'the own-list condition taken out', p: 'all' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
