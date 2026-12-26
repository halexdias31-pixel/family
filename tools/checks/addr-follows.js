/* @family. — tools/checks/addr-follows.js THE ADDRESS FOLLOWS THE SCREEN AFTER A TAP TOO (Finder sweep, 26 Dec: STA KS2 2013 SPaG Q39 and AQA
   8464/B/2F Q5, offered before their words came, tapped, their words unshowable: the screen stepped back to the paper and the address kept
   question=39, so back seemed to do nothing and a fresh load came elsewhere; and "Any" came back as %E2%88%97). On the guest's page, one
   question of Edexcel GCSE 2025 June Paper 2 made unshowable once its words come (as live): tapped, the address leaves its question and no
   history entry is left holding it; the page's own address for an "Any" path spells ∗ as itself. Planted: the drop on the first paint only;
   the address escaped. because: word:shows */
'use strict';
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=Edexcel&exam=GCSE&examYear=2025&month=June&set=Paper+2+(Calculator)&paperSide=Question';
const LOST = 'return out.filter(x => !learnShort_(x) && !learnFigLost_(x, F) && !learnWordsLost_(x) && !lostGlyphs_(x));';
const DROP = 'if (L && STUFF.filters.length === STUFF.base.length'; /* js/shell.js doorTaken_ */
const SPELL = "m => { try { return decodeURIComponent(m); } catch (e) { return m; } }); return q ?"; /* js/shell.js pathAddr_, its letters written as themselves */
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 3000,
    js: t => { t = t.replace(LOST, LOST.replace('!lostGlyphs_(x))', '!lostGlyphs_(x) && !(/^Q-1MA1-2506-2F-3[a-z]*$/.test(x.row_id) && LEARN.words[learnWire_(x)]))'));
      if (plant === 'fresh') t = t.replace(DROP, 'if (STUFF.fresh && L && STUFF.filters.length === STUFF.base.length');
      if (plant === 'escaped') t = t.replace(SPELL, 'm => m); return q ?');
      return t; } });
  try {
    await SB.settled(pg, { timeout: 20000 });
    const tapped = await pg.evaluate(() => { const b = document.querySelector('#s-stuff > p.chips button[data-f="question"][data-v="3"]'); if (!b) return false; b.click(); return true; });
    for (let k = 0; k < 20; k++) { await new Promise(r => setTimeout(r, 500)); await SB.settled(pg, { timeout: 15000 });
      if (await pg.evaluate(() => !!LEARN.index && !Object.values(LEARN.slices).some(s => s && s.coming) && ![...document.querySelectorAll('#s-stuff > p.chips button[data-f="question"][data-v="3"]')].length)) break; }
    const after = await pg.evaluate(() => decodeURIComponent(location.hash));
    /* an "Any" path: the page's own spelling of its address */
    await pg.evaluate(() => { const b = document.querySelector('#s-stuff > p.chips button[data-v="∗"]'); if (b) b.click(); });
    await SB.settled(pg, { timeout: 15000 });
    return { tapped, after, spelt: await pg.evaluate(() => pathAddr_()) };
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'fresh' }, { plant: 'escaped' }])[{ '': 0, fresh: 1, escaped: 2 }[plant || '']];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const f = [];
  if (!g.tapped) f.push('question 3 was not offered to tap');
  if (/question=3(&|$)/.test(g.after)) f.push('the address kept question=3 after its screen stepped back: ' + g.after);
  if (!/∗/.test(g.spelt)) f.push('the address spells "Any" escaped: ' + g.spelt);
  return f;
}
module.exports = { fail: 'the address keeps a value the screen dropped after a tap, or spells "Any" escaped', pass: 'the address follows the screen after a tap, and reads as written',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the drop on the first paint only', p: 'fresh' }, { what: 'the address escaped', p: 'escaped' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
}
