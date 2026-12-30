/* @family. — tools/checks/rtl-lines.js EACH PARAGRAPH IN ITS OWN SCRIPT'S DIRECTION (Read walk, 30 Dec: the Quran's Arabic sat left to right, each
   verse's number on the wrong side). On the built site in a real chromium at a phone's width, a guest's Al-Faatiha: the Arabic card's verse lines
   run right to left and start at the right; the English card's lines run left to right. Planted: the rule taken out of the served styles.
   because: word:shows */
'use strict';
const AT = '#type=∗&category=Read&subject=Religious+Studies&writing=Quran&book=Al-Faatiha+(The+Opening)';
async function page(plant) {
  const SB = require('../lib/site-browser.js'), { chromium } = require('playwright'), base = await SB.serve(), br = await chromium.launch();
  try { const pg = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    if (plant) await pg.route(/style(\.min)?\.css/, async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/unicode-bidi:\s*plaintext;?/g, '') }); });
    await pg.goto(base + '/' + AT, { waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => [...document.querySelectorAll('#s-stuff .words p')].some(p => /[\u0600-\u06ff]/.test(p.textContent)) && [...document.querySelectorAll('#s-stuff .words p')].some(p => /Beneficent/.test(p.textContent)), null, { timeout: 60000 });
    return await pg.evaluate(() => { const ps = [...document.querySelectorAll('#s-stuff .words p')], side = p => { const r = document.createRange(); r.selectNodeContents(p); const t = r.getClientRects()[0], q = p.getBoundingClientRect(); return t ? { left: t.left - q.left, right: q.right - t.right } : null; };
      const ar = ps.find(p => /^\s*1 [\u0600-\u06ff]/.test(p.textContent)), en = ps.find(p => /^\s*1 In the name/.test(p.textContent));
      const num = p => { const r = document.createRange(), n = p.firstChild; r.setStart(n, 0); r.setEnd(n, 1); const a = r.getBoundingClientRect(), b = p.getBoundingClientRect(); return a.left - b.left < b.right - a.right ? 'left' : 'right'; };
      return { ar: ar && { dir: getComputedStyle(ar).direction === 'rtl' || ar.matches(':dir(rtl)'), num: num(ar) }, en: en && { num: num(en) } }; });
  } finally { await br.close(); }
}
function run(read, tracked, plant) {
  const r = require('../lib/site-browser.js').pages(__filename, [{ plant: false }, { plant: true }])[plant ? 1 : 0];
  if (!r || r.error) return ['the page did not open: ' + ((r && r.error) || '')];
  const out = [];
  if (!r.ar) out.push('no Arabic verse line on Al-Faatiha'); else if (r.ar.num !== 'right') out.push('an Arabic verse runs left to right (its number at the ' + r.ar.num + ')');
  if (!r.en) out.push('no English verse line on Al-Faatiha'); else if (r.en.num !== 'left') out.push('an English verse runs right to left');
  return out;
}
module.exports = { run, fail: 'a right-to-left script is laid out left to right', pass: 'Arabic and Hebrew lines run right to left; English left to right', breaks: [{ what: 'the rule taken out of the served styles' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); })); }
else if (require.main === module) { const o = run(); o.forEach(x => console.error('rtl-lines: ' + x)); const caught = run(null, null, {}).length > 0; console.log('rtl-lines: ' + (o.length || !caught ? 'FAIL' : 'ok')); process.exit(o.length || !caught ? 1 : 0); }
