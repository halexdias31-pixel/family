/* @family. — tools/checks/furniture-out.js PAGE FURNITURE NEVER REACHES A CARD (live, 30 Dec: deploys red on "Live papers open", P-OCR-J351-2411-02
   a copyright line, P-1MA1-SAM-3F "Do not write outside the box", in words read before the paper reader learnt to drop them). The site's one
   list (js/shared-lost.js PAGE_FURNITURE_, which tools/paper-cards.js walks the live papers with) drops each furniture paragraph at render;
   words still holding furniture are not shown. In a vm: a furniture line dropped, a question's own line kept, inline furniture left reported.
   On the guest's page: a question's words given a furniture line show without it. Planted: nothing dropped; the page not dropping it. because: should.now */
'use strict';
const vm = require('vm');
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=Edexcel&exam=GCSE&examYear=2025&month=June&set=Paper+2+(Calculator)&paperSide=Question&question=1';
const LINE = '<p>DO NOT WRITE IN THIS AREA</p>', OWN = '<p>Work out 2 + 2</p>';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof LEARN === 'object' && !!LEARN.index, timeout: 90000, js: t => (plant === 'page' ? t.replace(/x\.html = furnitureOut_\(x\.html\)/, 'x.html = x.html') : t) });
  try { return await pg.evaluate(async ([L, O, P]) => { for (let i = 0; i < 150 && !Object.keys(LEARN.words || {}).length; i++) await new Promise(r => setTimeout(r, 200));
    const k = Object.keys(LEARN.words).find(k => LEARN.words[k] && typeof LEARN.words[k].html === 'string'); if (!k) return { error: 'no words came' };
    /* THE ROWS ARE MEMOISED BY HOW MANY WORDS HAVE COME (js/learn.js learnRows_, LR_MEMO_), so words changed in place are a stale memo's: run
       31 Dec, shard 7, "the card shows furniture: <p>Made-up html</p>" whenever the rows had been read since the last words came. Read them
       first (always stale then), plant, and forget the memo, as a fresh arrival of words would; planted: the memo kept. */
    learnRows_(); LEARN.words[k] = Object.assign({}, LEARN.words[k], { html: O + L }); if (P !== 'memo') LR_MEMO_ = []; const a = learnRows_().find(x => 'q:' + x.row_id === k); return { html: a ? a.html : null }; }, [LINE, OWN, plant]); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let S = read('js/shared-lost.js');
  if (p === 'none') S = S.replace(/const furnitureOut_ = h => /, 'const furnitureOut_ = h => h; const _x = h => ');
  if (p === 'mid') S = S.replace("k = k0 !== inner ? k0 : inner.replace(FURNITURE_MID_, ' ')", 'k = k0');
  if (p === 'svg') S = S.replace('furnitureSvg_(h).replace(', 'h.replace(');
  if (p === 'tail') S = S.replace(/const furnitureTail_ = inner => /, 'const furnitureTail_ = inner => inner; const _t = inner => ');
  const b = {}; try { vm.runInNewContext(S + '\nthis.o = furnitureOut_; this.l = furnitureLeft_;', b); } catch (e) { return ['js/shared-lost.js does not load: ' + e.message]; }
  if (b.o(OWN + LINE) !== OWN) out.push('a furniture line kept: ' + b.o(OWN + LINE));
  if (b.o('<p>© OCR 2024</p>' + OWN + '<li>Turn over</li>') !== OWN) out.push('a copyright line or Turn over kept');
  /* a page's tail read on to a question's last line is cut off it, the question's words kept (paper walk, 30 Dec) */
  const TAIL = [['<p>Solve x + 1 = 5 BLANK PAGE *P75157A02224* BLANK PAGE</p>', '<p>Solve x + 1 = 5</p>'], ['<p>How many more? Tick one. [END OF TEST] Please do not write on this page. End of test</p>', '<p>How many more? Tick one.</p>']];
  /* a page's barcode read into the middle of a line is cut from it, the line kept (paper walk, 31 Dec: 1BS0 June 2019 01 Q3b) */
  { const g = b.o('<p>for the period January *P59925A0724* Turn over 7 to March.</p>'); if (g !== '<p>for the period January  to March.</p>') out.push('a barcode in the middle of a question\'s line not cut from it: ' + JSON.stringify(g)); }
  /* a figure's label that is furniture alone is not drawn (1BS0 June 2019 01 Q3b's chart: its page's barcode, Turn over) */
  { const g = b.o('<svg><text x="1">*P59925A0724*</text><text x="2">Turn over</text><text x="3">Profit</text></svg>'); if (/P59925|Turn over/.test(g) || !/Profit/.test(g)) out.push('a figure keeps its page\'s furniture as labels: ' + JSON.stringify(g)); }
  TAIL.forEach(([i, o]) => { const g = b.o(i); if (g !== o) out.push('a page\'s tail on a question\'s line not cut off it: ' + JSON.stringify(g)); });
  if (b.l(OWN)) out.push('a question\'s own words called furniture');
  if (!b.l('<p>Work out 2 + 2 *P75157A02224* BLANK PAGE</p>')) out.push('furniture inside a question\'s line not reported');
  if (p !== 'none') { const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'page' }, { plant: 'memo' }])[p === 'page' ? 1 : p === 'memo' ? 2 : 0];
    if (!g || g.error) out.push('the page did not open: ' + ((g && g.error) || '')); else if (g.html !== OWN) out.push('the card shows furniture: ' + g.html); }
  return out;
}
module.exports = { run, fail: 'page furniture reaches a question\'s card', pass: 'page furniture is dropped from a question\'s words at render',
  breaks: [{ what: 'nothing dropped', p: 'none' }, { what: 'a tail not cut', p: 'tail' }, { what: 'a mid-line barcode not cut', p: 'mid' }, { what: 'a figure\'s furniture label drawn', p: 'svg' }, { what: 'the page not dropping it', p: 'page' }, { what: 'the rows memo kept after words change', p: 'memo' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('furniture-out: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('furniture-out: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
