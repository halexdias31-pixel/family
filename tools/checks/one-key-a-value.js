/* @family. — tools/checks/one-key-a-value.js ONE VALUE, ONE CHOICE, HOWEVER IT IS WRITTEN (feature audit, 26 Dec: at Read › Maths › KS4
   "Arcs & Sectors" stood beside "Arcs and sectors", "Bounds & Error Intervals" beside "Bounds and error intervals"). On the guest's page
   (tools/lib/site-browser.js) at that address, no two choices of a step are one value written two ways (capitals, "&" for "and", marks):
   js/shared-levels.js spellKey_ is every value's one key. Planted: "&" no longer read as "and". because: word:word */
'use strict';
const AT = '#type=Task&category=Read&subject=Maths&keyStage=KS4&exam=%E2%88%97';
const PLANTS = { amp: t => t.replace(".toLowerCase().replace(/&/g, 'and').replace(", '.toLowerCase().replace(') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: PLANTS[plant], ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 120000, settle: 6000 });
  try { return await pg.evaluate(() => [...document.querySelectorAll('#s-stuff [data-do="filter"]:not([data-any])')].map(e => [e.dataset.f, e.dataset.v])); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'amp' }])[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.length < 5) return ['too few choices to check at ' + AT + ' (' + g.length + ')'];
  const key = ([f, v]) => f + ':' + String(v).toLowerCase().split('&').join(' and ').replace(/[^a-z0-9]/g, ''), seen = new Map(), out = [];
  g.forEach(c => { const k = key(c); if (seen.has(k)) out.push('one value offered twice: "' + seen.get(k) + '" and "' + c[1] + '"'); else seen.set(k, c[1]); });
  return out;
}
module.exports = { fail: 'one value is offered as two choices', pass: 'each value is one choice, however it is written',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: '"&" no longer read as "and"', p: 'amp' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
