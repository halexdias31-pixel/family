/* @family. — tools/checks/speed-reader-tags.js THE SPEED READER READS WITH YOU, PLAY AND PAUSE AS TAGS (owner, 26 Dec: "it reads with you,
   with play and pause as tags. Not a button"). As a guest at Task › Tool, the Speed reader card has a ▷ and a ‖ tag (their words only their
   accessible names); typed text is read a word at a time; ‖ stops it on a word, ▷ goes on from that word, and ▷ after the end starts again.
   Planted breaks: pause that does not stop; play that starts again from the first word; no tags. */
'use strict';
const PLANTS = {
  nopause: t => t.replace("if (k.dataset.speed === 'pause') { if (S) S.run = 0; return; }", ''),
  restart: t => t.replace('if (S.i >= S.w.length) S.i = 0;', 'S.i = 0;'),
  notags: t => t.replace('const v = t => (t && typeof', "if (s.data && s.data.speed) return ''; const v = t => (t && typeof"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Use', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(async () => {
    const xs = stuffTasksBuild_(), sp = xs.find(x => x.activity === 'speedReader'); if (!sp) return { error: 'no speed reader task' };
    const at = document.querySelector('#s-stuff'); at.innerHTML = card_(sp, null, false, xs, xs);
    const q = s => at.querySelector(s), out = () => (q('.speed-out') || {}).textContent.trim(), sleep = ms => new Promise(r => setTimeout(r, ms));
    const tags = [...at.querySelectorAll('[data-speed]')].map(b => ({ v: b.dataset.speed, t: b.textContent.trim(), name: b.getAttribute('aria-label') || '' }));
    const ms = MEASURE_.speedMs, words = 'a1 a2 a3 a4 a5 a6 a7 a8';
    const b = q('.speed-box'); b.value = words; b.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(ms * 2.5); const click = v => { const k = q('[data-speed="' + v + '"]'); if (k) k.click(); };
    click('pause'); const paused = out(); await sleep(ms * 3); const still = out();
    click('play'); await sleep(ms * 1.5); const next = out();
    await sleep(ms * 10); const end = out(); click('play'); await sleep(ms * 1.5); const again = out();
    return { tags, paused, still, next, end, again };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'nopause', 'restart', 'notags'];
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [], n = s => +String(s || '').replace(/\D/g, '');
  const t = v => (g.tags || []).find(x => x.v === v);
  if (!t('play') || !t('pause')) return ['the speed reader has no play and pause tags: ' + JSON.stringify(g.tags)];
  if (t('play').t !== '▷' || t('pause').t !== '‖' || !/Play/.test(t('play').name) || !/Pause/.test(t('pause').name)) out.push('the tags are not the symbols ▷ ‖ with their words as accessible names: ' + JSON.stringify(g.tags));
  if (!/^a\d$/.test(g.paused) || g.still !== g.paused) out.push('pause does not stop on a word: ' + g.paused + ' then ' + g.still);
  if (n(g.next) !== n(g.paused) + 1) out.push('play does not go on from the paused word: ' + g.paused + ' then ' + g.next);
  if (g.end !== 'a8' || g.again !== 'a1') out.push('play after the end does not start again: ' + g.end + ' then ' + g.again);
  return out;
}
module.exports = {
  fail: 'the speed reader does not read with play and pause as tags',
  pass: 'the speed reader has ▷ and ‖ tags: pause stops on a word, play goes on from it, play after the end starts again',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'pause does not stop', p: 'nopause' }, { what: 'play starts from the first word', p: 'restart' }, { what: 'no tags', p: 'notags' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('speed-reader-tags: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, faults(read, b.p).length > 0]); caught.filter(c => !c[1]).forEach(c => console.error('speed-reader-tags: not caught: ' + c[0]));
  const ok = !f.length && caught.every(c => c[1]); console.log('speed-reader-tags: ' + (ok ? 'PASS' : 'FAIL')); process.exit(ok ? 0 : 1);
}
