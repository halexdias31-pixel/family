/* @family. — tools/checks/slices-beside-books.js THE ADDRESS'S SLICES ASKED BESIDE THE BOOKS (signed walk, 31 Dec: Task › Any › ENEM 5.1 s; its
   two small slices were asked only after every book file had come). On the guest's page (tools/lib/site-browser.js) opened at a Task address
   that needs a slice, a slice file is asked by the time the book files are in (js/learn.js learnSlicesEarly_). Planted: the early ask taken out. because: should.now */
'use strict';
const AT = /const AT = '([^']+)'/.exec(require('fs').readFileSync(require('path').join(__dirname, 'early-files.js'), 'utf8'))[1]; /* a question's address, whose slice the local build holds */
const HOOK = '{ LEARN.index = ix; setTimeout(';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof LEARN === 'object' && !!LEARN.index, timeout: 90000,
    js: t => { t = t.replace(HOOK, '{ window.__sl = [...LEARN_GOT_.keys()].filter(u => Object.values(ix.slices || {}).some(x => x && x.file && u.split(\'?\')[0].endsWith(x.file))).length; window.__bk = Object.keys(ix.slim || {}).length; ' + HOOK.slice(2));
      return plant === 'late' ? t.replace('learnSlicesEarly_(ix);', '') : t; } });
  try { return await pg.evaluate(() => ({ slices: window.__sl, books: window.__bk })); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0);
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'late' }])[plant === 'late' ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.slices == null) return ['the books were never all in'];
  return g.slices > 0 ? [] : ['no slice of the address was asked by the time its ' + g.books + ' book file(s) were in']; }
module.exports = { run, fail: 'an address\'s slices wait behind the book files', pass: 'an address\'s slices are asked beside the book files', breaks: [{ what: 'the early ask taken out', p: 'late' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
