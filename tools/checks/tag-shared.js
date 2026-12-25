/* @family. — tools/checks/tag-shared.js A TAG EVERY CARD IN VIEW SAYS TELLS NONE APART (sweep, 23 Dec: "2" on both 2(a) and 2(b) of one
   Hamlet set): on a made-up child's page at a set whose questions are 2(a) and 2(b), no tag (a number's part included) is on every card,
   and each card still says its own part. Planted: a number's shared part said (numberAlike_ never true). because: should.now */
'use strict';
const AT = '#type=Task&category=%E2%88%97&subject=English&exam=A-Level&paperSide=Question&set=Paper+1:+Drama+and+poetry+pre-1900&month=November&topic=Hamlet';
const PLANTS = { said: t => t.replace('const numberAlike_ = (L, i, n, view) => !!view', 'const numberAlike_ = (L, i, n, view) => false && !!view') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', at: AT, js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff .card'), timeout: 120000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff .card')].filter(c => c.querySelector('.pair')) /* the parts, each with its marks; the shared start, its own card, asks nothing (owner, 25 Dec) */.map(c => [...c.querySelectorAll('[data-f]')].filter(b => !b.closest('.pair, .ans, [data-toggles]')).map(b => b.dataset.f + '=' + (b.dataset.v != null ? b.dataset.v : b.textContent.trim()))));
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'said'];
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
function faults(plant) {
  const g = got(plant); if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.length < 2) return ['the Hamlet set drew ' + g.length + ' card(s), not its two parts'];
  const out = [], all = g.map(t => { const nth = {}; return new Set(t.map(k => { const f = k.split('=')[0]; nth[f] = (nth[f] || 0) + 1; return nth[f] > 1 ? k.replace('=', '#' + nth[f] + '=') : k; })); }); /* a number's parts by their place (tools/sweep.js) */
  [...all[0]].filter(k => all.every(s => s.has(k))).forEach(k => out.push('every one of ' + g.length + ' cards says ' + k));
  if (g.some(t => !t.some(k => /^questionNumber=/.test(k)))) out.push('a card no longer says its own part');
  return out;
}
module.exports = { fail: 'a tag every card in view says is drawn', pass: 'no tag is on every card in view; each card says its own part', run: (r, t, p) => faults(p && p.p), breaks: [{ what: 'a number\'s shared part said', p: 'said' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('tag-shared: ' + x)); console.log('tag-shared: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
