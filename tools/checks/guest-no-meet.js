/* @family. — tools/checks/guest-no-meet.js A GUEST IS NEVER SHOWN A MEETING LINK (live audit, 26 Dec: the Online place's card said "Join meeting"
   to a guest; owner: private unless shared). On the guest's made-up page (tools/lib/site-browser.js), a task and a place holding a meeting link
   draw no link to it (js/learn.js tickJoinPill_), and the backend sends a guest no place link (backend/get-people.gs venues). Planted: the
   guest's guard taken out. because: should.private */
'use strict';
const GUARD = "if (m && typeof USER !== 'undefined' && !USER) return '';";
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 4000, js: plant ? t => t.replace(GUARD, '') : undefined });
  try { return await pg.evaluate(() => { const L = 'https://meet.google.com/abc-defg-hij';
      const html = [{ kind: 'task', link: L, title: 'A lesson' }, { kind: 'person', link: L, title: 'Online' }].map(x => tickJoinPill_(x)).join('');
      return { meet: html.indexOf('meet.google.com') !== -1 }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'open' }])[plant ? 1 : 0], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.meet) out.push('a meeting link is drawn for a guest');
  const B = require('fs').readFileSync(require('path').join(__dirname, '../../backend/get-people.gs'), 'utf8');
  if (!/link: meAsked \? S\(r\.link\) : ''/.test(B)) out.push('the backend sends a guest a place\'s link (backend/get-people.gs venues)');
  return out;
}
module.exports = { fail: 'a guest is shown a meeting link', pass: 'a guest is shown no meeting link',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'the guest\'s guard taken out', p: 'open' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
