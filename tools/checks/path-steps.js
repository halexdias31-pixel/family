/* @family. — tools/checks/path-steps.js THE PATH SHOWS ONLY STEPS (owner, 10 Dec: the signed-in account's name must not be on the Finder):
   on made-up pages (tools/lib/site-browser.js), signed in and as a guest, at the home and at an address, the path row holds the brand pill
   (@f.) and then only the Finder's steps (data-do="unfilter"), nothing else: no handle, no name. Signing in and out is the People › Sign in /
   Sign out item. Planted: the handle pill put back on the path. because: site.form */
'use strict';
const FROM = 'const path = [MARK_()]';
const PLANT = t => t.replace(FROM, "const path = [MARK_(), USER ? pill_('choice', { do: 'sign-name', on: true, text: handleSay_(USER) }) : '']");
const WHERE = [{ as: 'child', at: '' }, { as: 'child', at: '#type=Learn' }, { as: 'none', at: '' }, { as: 'none', at: '#type=Learn' }];
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = [];
  for (const w of WHERE) {
    const pg = await SB.open({ as: w.as, at: w.at, js: plant ? PLANT : undefined, ready: () => !!document.querySelector('#s-stuff > p.chips:first-child'), timeout: 90000 });
    await SB.settled(pg);
    out.push(Object.assign({}, w, await pg.evaluate(() => { const p = document.querySelector('#s-stuff > p.chips:first-child');
      return { signed: !!USER, pills: p ? [...p.children].map(e => ({ logo: e.classList.contains('logo'), do: e.dataset.do || '', text: e.textContent.trim() })) : null }; })));
    await pg.close();
  }
  SB.closeAll && SB.closeAll();
  return out;
}
function faults(read, plant) {
  plant = plant && typeof plant === 'object' ? plant.p : plant;
  if (read('js/shell.js').indexOf(FROM) === -1) return ['js/shell.js no longer builds the path as `' + FROM + '`: update this check'];
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'handle' }])[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  g.forEach(s => { const where = (s.as === 'none' ? 'a guest' : 'signed in') + ' at ' + (s.at || 'the home');
    if (s.as !== 'none' && !s.signed) out.push(where + ': not signed in');
    if (!s.pills || !s.pills.length || !s.pills[0].logo) { out.push(where + ': the path does not start with the brand pill'); return; }
    s.pills.slice(1).filter(p => p.do !== 'unfilter').forEach(p => out.push(where + ': the path holds a pill that is not a step: ' + JSON.stringify(p.text) + (p.do ? ' (do="' + p.do + '")' : ''))); });
  return out;
}
module.exports = {
  fail: 'the path holds more than steps', pass: 'the path is the brand pill and the Finder\'s steps only, signed in or not',
  run: (read, tr, p) => faults(read, p), breaks: [{ what: 'the handle pill put back on the path', p: 'handle' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('path-steps: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b).length > 0); if (!caught) console.error('path-steps: a planted break was not caught');
  console.log('path-steps: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
