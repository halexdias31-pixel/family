/* @family. — tools/checks/row-waits.js THE ROW NEVER WAITS (owner, 7 Dec: signed in on a library PC the screen was "@f. · HalexD2026" and
   nothing else for 17 s; the deploy's live-check: "sign-in: a digit key went missing" while the name was looked up): with the backend slow
   (tools/lib/site-browser.js `delay`), (1) the Person › Sign in item's pill stays while a sign-in is checked, and (2) a signed-in home with its payload
   still on its way already offers its ends from what is in hand, both within a second. No waiting look is asked for. Planted: the row
   blanked while anything is on its way (the old rule). because: should.now+persons */
'use strict';
const PLANT = t => t.replace('const row0 = (!door ? nextRows_(', 'const row0 = busy ? [] : (!door ? nextRows_('); /* the bundle drops indents and comments: no leading spaces */
async function page(plant) {
  const SB = require('../lib/site-browser.js'), js = plant ? PLANT : undefined, wait = ms => new Promise(r => setTimeout(r, ms));
  /* (1) a sign-in checked slowly (Person › Sign in, owner 9 Dec): the item and its pill stand */
  const a = await SB.open({ as: 'none', js, ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), settle: 0, timeout: 60000, delay: q => (q.action === 'verifyLogin' ? 4000 : 0),
    answer: q => (q.action === 'verifyLogin' ? { success: false, error: require('../words.js').words()['msg-wrong-pin-handle'] } : null) });
  await SB.signInItem(a, 'testkid', '1357');
  await wait(1000);
  const keys = await a.evaluate(() => ({ n: document.querySelectorAll('#s-stuff [data-sign]').length, waiting: WAIT.n > 0 }));
  await a.close();
  /* (2) signed in, the payload slow: the ends are offered */
  const b = await SB.open({ as: 'child', js, ready: false, settle: 0, timeout: 60000, delay: q => (!q.action ? 8000 : 0) });
  await wait(1500);
  const home = await b.evaluate(() => ({ ends: [...document.querySelectorAll('#s-stuff [data-do="filter"][data-f="type"]')].map(x => x.textContent.trim()), payload: !!window.PAYLOAD_IN }));
  await b.close(); SB.closeAll && SB.closeAll();
  return { keys, home };
}
function faults(plant) {
  plant = plant && typeof plant === 'object' ? plant.p : plant;
  const ins = [{ plant: '' }, { plant: 'blank' }], g = require('../lib/site-browser.js').pages(__filename, ins)[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  /* the Sign in item's pill stays while its sign-in is checked, the backend slow. */
  if (g.keys.n < 1) out.push('the Sign in pill went while its sign-in was checked');
  if (g.home.payload) out.push('the payload came at once, so the slow home was not tried');
  if (!g.home.ends.length) out.push('a signed-in home with its payload on its way offers no ends: "@f." and the name alone');
  return out;
}
module.exports = {
  fail: 'the row waits for what is on its way', pass: 'the Sign in pill stays while a sign-in is checked; a signed-in home offers its ends before its payload is in',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the row blanked while anything is on its way', p: 'blank' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('row-waits: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('row-waits: a planted break was not caught');
  console.log('row-waits: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
