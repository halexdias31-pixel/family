/* @family. — tools/checks/no-empty-door.js NO EMPTY DOOR (owner, 10 Dec: "Nothing here yet" must not exist): a guest at an address whose step
   has nothing behind it for them (#type=Task&whose=Made%20by%20me, a home-screen app opened signed out) is never shown an empty screen: the path steps back until
   something is there (js/shell.js paintPath_). Planted: the old empty look put back. because: should.now+persons */
'use strict';
const AT = '#type=Task&whose=Made%20by%20me&_guest=1';
const PLANT = t => t.replace(/if \(!busy && !coming && !offline && !said && STUFF\.filters\.length && [^\n]*?\{ STUFF\.filters\.pop\(\); return paintPath_\(\); \}/, "if (!busy && !said) parts.push(taskCardOf_({ title: 'Nothing here yet.' }));");
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: plant ? PLANT : undefined, ready: () => !!document.querySelector('#s-stuff > p.chips:first-child'), timeout: 90000 });
  await SB.settled(pg);
  const o = await pg.evaluate(() => ({ text: document.querySelector('#s-stuff').textContent, choices: document.querySelectorAll('#s-stuff [data-do="filter"]').length }));
  await pg.close(); SB.closeAll && SB.closeAll();
  return o;
}
function faults(read, plant) {
  plant = plant && typeof plant === 'object' ? plant.p : plant;
  if (/nothing-here-yet/.test(read('js/shell.js')) || /"nothing-here-yet"/.test(read('data/settings/words.json'))) return ['the empty look "nothing-here-yet" is still in js/shell.js or words.json'];
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'empty' }])[plant === 'empty' ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (/Nothing here yet/i.test(g.text) || !g.choices) return ['a guest at ' + AT + ' sees an empty step: ' + JSON.stringify(g.text.slice(0, 200))];
  return [];
}
module.exports = {
  fail: 'a step with nothing behind it is offered', pass: 'a step with nothing behind it for this viewer is never shown: the path steps back',
  run: (read, tr, p) => faults(read, p), breaks: [{ what: 'the empty look put back', p: 'empty' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
