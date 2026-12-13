/* @family. — tools/checks/tag-taps.js NO BUTTONS, ONLY TAGS; WHAT A TAP DOES COMES FROM THE VALUE'S TYPE (owner approved, 13 Dec; owner.json
   decisions "Cards", mock tags5): a typeable tag (a card's pill) is typed and Enter saves it, so no card has a Submit tag (kinds.json actions,
   js/sign.js signCard_); on a made-up page a task's pill typed "done" and Enter marks it done; the Sign in card's pill takes Enter (js/sign.js).
   Planted: Enter not saving; Submit back. because: should.once+site.form */
'use strict';
const PLANTS = { noenter: t => t.replace("e.preventDefault(); learnSubmit_(b); } });", "e.preventDefault(); } });") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'family', at: '#type=Task&whose=Made%20by%20me', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff .card .ans-box[data-task]'), timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { const b = document.querySelector('#s-stuff .card .ans-box[data-task]'), k = b && b.dataset.k; if (!b) return { none: true };
    b.value = 'done'; b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return { k, tried: !!LEARN.tried[k], submits: document.querySelectorAll('#s-stuff [data-t="submit"]').length }; });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'noenter'];
function faults(read, plant) {
  const out = [], kinds = plant === 'submitback' ? read('data/settings/kinds.json').replace('"value": [{"word": "read-aloud"', '"value": [{"word": "submit", "tap": "submit"}, {"word": "read-aloud"') : read('data/settings/kinds.json');
  if ((((JSON.parse(kinds).actions) || {}).value || []).some(a => a.tap === 'submit')) out.push('kinds.json actions: a Submit tag on every card (a typeable tag saves on Enter)');
  const sg = read('js/sign.js');
  if (/t: 'submit'/.test(sg) || !/t\.dataset\.sign && e\.key === 'Enter'\) \{ e\.preventDefault\(\); signAnswer_\(t\.value, t\);/.test(sg)) out.push('js/sign.js: the Sign in card has a Submit tag, or its pill does not take Enter');
  if (plant === 'submitback') return out;
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return out.concat('the page did not open: ' + ((g && g.error) || ''));
  if (g.none) out.push('no task pill on the Docket');
  else { if (!g.tried) out.push('a task\'s pill typed "done" and Enter does not mark it'); if (g.submits) out.push('a card still shows a Submit tag'); }
  return out;
}
module.exports = { fail: 'a typeable tag does not save on Enter, or a Submit tag is back', pass: 'a typeable tag saves on Enter (a task marked done), no Submit tag anywhere, Sign in takes Enter',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'Enter not saving', p: 'noenter' }, { what: 'Submit back', p: 'submitback' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('tag-taps: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('tag-taps: a planted break was not caught');
  console.log('tag-taps: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
