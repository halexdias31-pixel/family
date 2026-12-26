/* @family. — tools/checks/addr-drop.js AN ADDRESS NAMING A VALUE NOTHING HOLDS DROPS IT (owner's link, 26 Dec: Edexcel GCSE 2025 June Paper 2,
   every question withheld, opened on "Any set" and Any never moved on): on the guest's page, that paper's questions withheld as the deploy
   withholds them, the address leaves its set, so the address says what the screen shows (js/shell.js doorTaken_). Planted: the step kept. because: word:shows */
'use strict';
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=Edexcel&exam=GCSE&examYear=2025&month=June&set=Paper+2+(Calculator)&paperSide=Question';
const NAMED = h => h.indexOf('set=Paper+2') !== -1; /* the address still names the withheld set */
const KEEP = "if (STUFF.fresh && L && STUFF.filters.length === STUFF.base.length && !(typeof learnPathView_ === 'function' && learnPathView_() === 'coming')) STUFF.base.pop();";
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 8000,
    js: t => { t = t.replace("const gone = (i, r) => (LEARN.slices[i].status || {})[r.row_id] === 'broken';", "const gone = (i, r) => /1MA1-2506-2F/.test(r.row_id);"); return plant ? t.replace(KEEP, '') : t; } });
  try { for (let k = 0; k < 40; k++) { await new Promise(r => setTimeout(r, 500)); if (await pg.evaluate(() => !!LEARN.index && !Object.values(LEARN.slices).some(s => s && s.coming) && location.hash.indexOf('set=Paper+2') === -1)) break; }
    return await pg.evaluate(() => ({ hash: location.hash, any: STUFF.filters.some(f => f.detail === 'set' && f.value === ANY_) && STUFF.base.some(f => f.detail === 'set' && f.value !== ANY_) }));
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'keep' }])[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  return NAMED(g.hash) ? ['the address still names Paper 2, which nothing holds: ' + g.hash] : [];
}
module.exports = { fail: 'an address keeps a value nothing holds', pass: 'an address naming a value nothing holds drops it',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'the step kept', p: 'keep' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
}
