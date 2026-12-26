/* @family. — tools/checks/own-list-first.js YOUR OWN LIST FIRST (audit, 26 Dec: signed in, choosing Task asked for a subject and showed none of
   the person's own tasks, which only a madeBy step found): on a signed-in made-up page (tools/lib/site-browser.js) at the own list kind, every
   one of the person's listed rows is drawn as a card at once (js/shell.js paintPath_ `ownAt`). Planted: the own list not drawn first. because: should.now+persons */
'use strict';
const ON = "ownAt = !lean && !!USER && ownListChosen_()";
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'family', at: '', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 4000, js: plant ? t => t.replace(ON, 'ownAt = false && ownListChosen_()') : undefined });
  try { return await pg.evaluate(async () => { const k = ownLists_()[0]; if (!k) return { none: true };
      STUFF.base = [{ detail: 'type', value: kindSay_({ kind: k }) }]; STUFF.filters = STUFF.base.slice(); paintPath_(); await new Promise(r => setTimeout(r, 300));
      const want = stuffTasksBuild_().filter(tickListed_).length, drawn = document.querySelectorAll('#s-stuff article.card').length;
      return { want, drawn }; }); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'later' }])[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.none) return ['the signed-in made-up person has no own list'];
  if (!g.want) return ['the signed-in made-up person has no listed rows to check'];
  return g.drawn >= g.want ? [] : ['choosing the own list drew ' + g.drawn + ' card(s) of the person\'s ' + g.want + ' listed rows'];
}
module.exports = { fail: 'choosing your own list does not draw your rows first', pass: 'choosing your own list draws your rows at once',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'the own list not drawn first', p: 'later' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
