/* @family. — tools/checks/pending-one.js EVERY TAP ANSWERS IN THE SAME FRAME, WITH ONE PENDING LOOK (owner, 13 Dec): the tapped tag fills at
   once; anything not ready yet is the one blank pulsing tag outline (js/view.js pending_, css .pill.pending) until its value comes.
   1. Read: the placeholder is drawn only by pending_ (no other script writes the class `pending`), styled once (css), and no spinner,
      skeleton or loading look exists anywhere (js, css).
   2. Run (jsdom, tools/lib/site-browser.js, a guest at Questions › Maths › @family, whose key stages' slices come later): the first real choice is tapped and the screen read in the same
      frame: the tapped value is on the path, the body under the path is never blank, and while what it needs is still coming (a slice of
      the library on its way) the old choices stay dimmed (owner, 23 Dec), or on a first open the pending outline is drawn.
   Planted: the pending outline not drawn while content comes; a second placeholder style. because: should.now+site.form */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const PLANTS = { none: t => t.replace("parts.push(pending_());", "void 0;").replace("if (s && TAP_MOVES_[el.dataset.do]) s.setAttribute('data-waiting', '');", "") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Answer&subject=Maths&madeBy=%40family', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 120000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].find(e => !e.dataset.any); if (!b) return { none: true };
    const v = b.textContent.trim(); b.click(); const s = document.getElementById('s-stuff'), path = s.querySelector('p.chips');
    const coming = !!(typeof LEARN === 'object' && Object.values(LEARN.slices || {}).some(x => x && x.coming)) || s.hasAttribute('aria-busy');
    const below = [...s.children].slice(1).filter(e => e.textContent.trim() || e.querySelector('.pill, button, img, input')).length;
    return { v, onPath: !!path && path.textContent.indexOf(v) !== -1, below, coming, pending: s.querySelectorAll('.pill.pending').length, waiting: s.hasAttribute('data-waiting') && s.children.length > 1 }; });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'none'];
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
function readFaults(read, plant) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  let css = fs.readdirSync(path.join(ROOT, 'css')).filter(f => f.endsWith('.css') && !/\.min\.css$/.test(f)).map(f => read('css/' + f)).join('\n');
  if (plant === 'style') css += '\n.spinner { animation: spin 1s linear infinite; }';
  css = css.replace(require('../lib/gen.js').COMMENT_RE, ' '); /* a comment's words are not a style */
  if (/spinner|skeleton|\.loading\b/i.test(css)) out.push('a second waiting look is styled (spinner, skeleton or loading)');
  if (!/\.pill\.pending[^{]*\{/.test(css)) out.push('the one pending tag is not styled (css .pill.pending)');
  fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && ['kinds.js', 'core.js', 'shared.js', 'shared-plain.js'].indexOf(f) === -1).forEach(f => { const s = strip(read('js/' + f));
    if (/spinner|skeleton|\bloading_\s*\(/.test(s)) out.push('js/' + f + ' draws a waiting look of its own');
    if (f !== 'view.js' && /['"`][^'"`]*\bpending\b[^'"`]*['"`]\s*\]?\s*[,}]?/.test(s) && /class[^\n]{0,40}pending|pill_\(\s*['"`]pending/.test(s)) out.push('js/' + f + ' draws the pending tag itself (only view.js pending_)'); });
  return out;
}
function faults(read, plant) {
  const out = readFaults(read, plant === 'style' ? 'style' : ''); if (plant === 'style') return out;
  const g = got(plant === 'none' ? 'none' : ''); if (!g || g.error) return out.concat(['the page did not open: ' + ((g && g.error) || '')]);
  if (g.none) return out.concat(['no choice to tap at Questions › Maths']);
  if (!g.onPath) out.push('the tapped value "' + g.v + '" is not on the path in the same frame');
  if (!g.below) out.push('after tapping "' + g.v + '", the body under the path is blank');
  if (g.coming && !g.pending && !g.waiting) out.push('after tapping "' + g.v + '", what it needs is coming and neither the old choices (dimmed) nor the pending outline is drawn');
  if (!g.coming && plant !== 'none') out.push('the tap needed nothing coming, so the pending outline was not tried (choose a step whose files come later)');
  return out;
}
module.exports = { fail: 'a tap does not answer in the same frame with the one pending look', pass: 'a tap fills its tag at once; what is coming is the one pending outline; no other waiting look',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'no pending outline while content comes', p: 'none' }, { what: 'a second placeholder style (a spinner)', p: 'style' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(rd); f.forEach(x => console.error('pending-one: ' + x)); console.log('pending-one: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
