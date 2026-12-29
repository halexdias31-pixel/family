/* @family. — tools/checks/calc-task.js THE CALCULATOR IS ITS OWN TASK (owner, 13 Dec card v4: a general tool is never a card button; it is its own
   task under Task › Tool). As a guest at Task › Tool: one Calculator task, drawn by the one card_ (its activity's `form` in the schema, drawn by js/view.js formDraw_; was `draw`, js/view.js calcPad_),
   typing 2+3*4 says = 14; no card's action row offers a calculator (kinds.json actions). A TOOL HAS NO MARKS AND NO BOX (owner, 25 Dec: marks and
   the answer box are only for questions): its card shows no marks tag ("0 of 1") and no writable tag ("Write…"). Planted: the pad dropped; the sum read
   left to right; the marks back on a tool; its writable tag back. */
'use strict';
const PLANTS = {
  nopad: t => t.replace('drawn = act.form ? formDraw_(act.form, x) :', "drawn = act.form ? '' :"),
  marks: t => t.replace(' && !(x && no && x.activity && ', ' && !(false && '),
  box: t => t.replace("taskAct_(x) === 'tick' && (typeof cardDoable_ !== 'function' || cardDoable_(x));", "taskAct_(x) === 'tick';"),
  flat: t => t.replace("while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + T() : v - T();", "while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + E() : v - E();").replace("const T = () => { let v = E(); while (t[i] === '*' || t[i] === '/')", "const T = () => { let v = E(); while (false)"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Use', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const xs = stuffTasksBuild_().filter(x => x.activity === 'calculator'), x = xs[0];
    const html = x ? card_(x, null, false, xs, xs) : '';
    const b = document.querySelector('#s-stuff .calc-box'); if (b) { b.value = '2+3*4'; b.dispatchEvent(new Event('input', { bubbles: true })); }
    const out = (document.querySelector('#s-stuff .calc-out') || {}).textContent || '';
    return { n: xs.length, cat: x ? categorySay_(x).say : '', html, out, acts: ((TASK_KINDS.every || []).map(a => a.tap)) };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'nopad', 'flat', 'marks', 'box'];
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (g.n !== 1 || g.cat !== 'Use') out.push('the Finder holds ' + g.n + ' calculator tasks (category "' + g.cat + '"), not one under Use');
  if (!require('../lib/patterns.js').CARD_START.test(g.html) || !/calc-box/.test(g.html)) out.push('the calculator is not drawn through the one card_: ' + g.html.slice(0, 200));
  if (!/= 14/.test(g.out)) out.push('typing 2+3*4 at Task › Tool does not say = 14 ("' + g.out + '")');
  if (/data-f="(got|outOf)"/.test(g.html)) out.push('the calculator shows a marks tag (owner, 25 Dec: never on a tool)');
  if (/class="ans-box"/.test(g.html)) out.push('the calculator shows a writable tag (owner, 25 Dec: the box is only for questions)');
  if (g.acts.indexOf('calc') !== -1) out.push('a calculator is still a button on every card');
  return out;
}
module.exports = {
  fail: 'the calculator is not its own task under Task › Tool',
  pass: 'one Calculator task under Task › Tool, drawn by card_, 2+3*4 = 14, no marks and no box on it, no calculator button on any card',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the pad dropped', p: 'nopad' }, { what: 'the sum read left to right', p: 'flat' }, { what: 'the marks back on a tool', p: 'marks' }, { what: 'the writable tag back on a tool', p: 'box' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('calc-task: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('calc-task: a planted break was not caught');
  console.log('calc-task: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
