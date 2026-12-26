/* @family. — tools/checks/card-currency.js A CURRENCY SYMBOL STAYS WITH ITS AMOUNT (pt-BR audit, 26 Dec: "£ 30" shown as "30", the £ cut as a
   word already said): js/shell.js cardAtoms_ drops a wordless piece only with the worded piece after it. Over symbols said with a space after
   them, as some languages write them, after pills that said other words. Planted: the wordless rule taken out. because: word:shows */
'use strict';
const RULE = "if (!ks.length) { const j = ts.findIndex((u, k) => k > i && !cur(u) && w(u).length); return j !== -1 && gone(ts[j], j, ts); }";
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '', ready: () => typeof cardAtoms_ === 'function', timeout: 90000, settle: 0, js: plant === 'cut' ? t => t.replace(RULE, '') : plant === 'stray' ? t => t.replace('w(t).length || /\\p{Sc}/u.test(t) ||', 'w(t).length ||') : undefined });
  try { return await pg.evaluate(() => ['£', 'R$', '€', 'US$', '¥'].map(c => { const out = cardAtoms_([{ say: 'Tutor rate' }, { say: c + ' 30' }, { say: c + ' 30 / h' }, { say: c + '\u00a015 por hora' } /* as Intl writes it in pt-BR, a no-break space */], ['rate']);
      return [c, out.map(a => (a && (a.say || a.text)) || String(a)).join(' | ')]; })); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'cut' }, { plant: 'stray' }])[['', 'cut', 'stray'].indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  return g.filter(([c, s]) => s.split(' | ').slice(1).some(p => p.indexOf(c) !== 0)).map(([c, s]) => 'the symbol ' + c + ' is cut from its amount: ' + s);
}
module.exports = { fail: 'a currency symbol is cut from its amount', pass: 'a currency symbol stays with its amount',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the wordless rule taken out', p: 'cut' }, { what: 'a currency trimmed as a stray mark', p: 'stray' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
