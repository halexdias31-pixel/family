/* @family. — tools/checks/feel.js AN ANSWER CHANGES ONLY WHAT IT CHANGES (owner, 21 Dec: "intuitive, not clanky"). Measured at 390 px in a real
   browser (21 Dec): Enter in a question's Write… box redrew the whole screen (s.innerHTML), so the box lost its focus (the keyboard went
   down), every card under the finger was made anew and the scroll could jump. Now a repaint at the same address changes the screen in place
   (js/shell.js screenMorph_). On the page (jsdom, the made-up student, tools/lib/site-browser.js): a generated question reached by its set's
   address and number, its answer typed and Enter: the card is the same element, the box keeps its focus, the screen's path pills above it
   are the same elements (nothing above the tapped card moved), and the mark is shown. Planted: the whole redraw back. because: persons */
'use strict';
const { spawnSync } = require('child_process');
const PLANTS = { whole: t => t.replace("else { s.removeAttribute('data-waiting'); if (s.innerHTML !== html) screenMorph_(s, html); }", "else { s.removeAttribute('data-waiting'); if (s.innerHTML !== html) s.innerHTML = html; }") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  /* FIRST, A GENERATED QUESTION AND ITS SET'S ADDRESS, from the whole library (a page of its own, as tools/checks/gen-render.js) */
  const p0 = await SB.open({ as: 'student', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 300 });
  const at = await p0.evaluate(async F => { learnLoad_(); while (!LEARN.index) await new Promise(r => setTimeout(r, 100));
    LEARN.use = null; const n = LEARN.index.slices.length; for (let i = 0; i < n; i += 8) await Promise.all([...Array(Math.min(8, n - i)).keys()].map(j => learnSlice_(i + j)));
    const T = learnRows_().find(x => /^Q-GEN-hcf-/.test(x.row_id || '')) || learnRows_().find(x => /^Q-GEN-/.test(x.row_id || '')); if (!T) return null;
    const q = ['type=Task', 'category=Questions']; F.forEach(f => { const d = detailDef_(f), w = d && detailOwn_(d, T)[0]; if (w != null && w !== '') q.push(f + '=' + encodeURIComponent(w)); });
    q.push('paperSide=Question'); return { h: q.join('&'), id: 'q:' + T.row_id, n: String(T.question) }; }, require('./gen-render.js').ADDR_FIELDS);
  await p0.close();
  const pg = await SB.open({ as: 'student', js: PLANTS[plant], ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 300 });
  await pg.evaluate(() => { if (!window.CSS || !CSS.escape) window.CSS = Object.assign(window.CSS || {}, { escape: t => String(t).replace(/["\\\]\[]/g, '\\$&') }); }); /* jsdom has none */
  if (!at) { await pg.close(); SB.closeAll && SB.closeAll(); return { faults: ['no generated question to answer'] }; }
  await pg.evaluate(a => { location.hash = a.h; addrRead_(); paint(); }, at);
  const has = () => pg.evaluate(a => !!document.querySelector('#s-stuff .ans-box[data-k="' + a.id + '"]'), at);
  for (let i = 0; i < 8 && !(await has()); i++) {
    await pg.evaluate(a => { const bs = [...document.querySelectorAll('#s-stuff [data-do="filter"]')]; const b = bs.find(e => e.textContent.trim() === a.n) || bs.find(e => e.textContent.trim() === '@family'); if (b) b.click(); }, at);
    await pg.waitForFunction(() => STORE.flying === 0, null, { timeout: 3000, polling: 30 }).catch(() => {}); await pg.waitForTimeout(60);
  }
  const r = await pg.evaluate(async a => { const box = document.querySelector('#s-stuff .ans-box[data-k="' + a.id + '"]'); if (!box) return { faults: ['the question was not reached'] };
    const card = box.closest('.card'), pills = [...document.querySelectorAll('#s-stuff .path [data-do], #s-stuff > :first-child [data-do]')].slice(0, 6);
    const w = LEARN.words[a.id] || {}; box.focus(); box.value = String(w.accept || '').split('|')[0].trim() || '1';
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    /* read at once: the mark and its repaint are drawn in the Enter's own turn (the page's warm-ups after it are slow in jsdom) */
    const f = [];
    if (!LEARN.tried[a.id]) f.push('Enter marked nothing');
    if (!card.isConnected) f.push('the answered card was drawn anew (the whole screen redrawn on an answer)');
    if (document.activeElement !== box) f.push('the Write… box lost its focus after Enter (' + (document.activeElement && document.activeElement.tagName) + ')');
    if (pills.some(p => !p.isConnected)) f.push('a pill above the answered card was drawn anew');
    return { faults: f }; }, at);
  await pg.close(); SB.closeAll && SB.closeAll();
  return r;
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant ? plant.p : '' }), encoding: 'utf8', timeout: 170000 });
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  return o.faults;
}
module.exports = {
  fail: 'an answer redraws more than it changes (focus, the card or the pills above it lost)',
  pass: 'Enter on a question keeps its card, its focus and the pills above it: only what changed is drawn',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the whole redraw on a repaint at the same address', p: 'whole' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('feel: ' + x)); process.exit(f.length ? 1 : 0); }
