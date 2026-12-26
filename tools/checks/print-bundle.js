/* @family. — tools/checks/print-bundle.js PAST PAPER BUNDLES (owner, 26 Dec; data/settings/owner.json): a bundle is the set of papers a Finder
   selection holds, never a typed list (js/learn.js printSel_ reads STUFF.sel alone); its price derives from its pages by the Ledger's config rows
   (js/shared-print.js printPriceOf_: print_rate_per_page, print_minimum, postage_flat), "Price to be set" with no rate; a withheld, hidden or
   retired paper or question is never in it (printRows_); its page count is the real paper's: its PDF's `pages`, else its questions
   laid out as printed (print.questionLines, linesPerMark, linesPerPage, a front page); a full paper is never "2 pages" (owner, 26 Dec). Pure: the two files' own functions run on made-up papers. Planted: a typed list; a hard-coded price; hidden
   papers kept; pages that ignore the questions; pages that ignore the paper's own PDF count. because: should.once+owner */
'use strict';
const vm = require('vm');
const PLANTS = {
  typed: { f: 'js/learn.js', t: s => s.replace('const printSel_ = () => printPapersOf_(printRows_(STUFF.sel));', "const printSel_ = () => printPapersOf_([{ paper_id: 'P1', row_id: 'P1-1' }]);") },
  fixed: { f: 'js/shared-print.js', t: s => s.replace("  if (!pages || rate == null || rate <= 0) return null;", '  return 5;') },
  hidden: { f: 'js/learn.js', t: s => s.replace("const printOut_ = x => !x ||", 'const printOut_ = x => !x && ') },
  pages: { f: 'js/shared-print.js', t: s => s.replace('(p && p.pages > 0 ? p.pages : laid(p))', 'Math.max(1, Math.ceil(((p && p.rows) || []).length / 4))') },
  pdf: { f: 'js/shared-print.js', t: s => s.replace('(p && p.pages > 0 ? p.pages : laid(p))', 'laid(p)') },
};
function faults(read, plant) {
  const P = PLANTS[plant], R = f => (P && P.f === f ? P.t(read(f)) : read(f)), out = [];
  const settings = JSON.parse(read('data/settings/settings.json')), print = settings.print.value, seeds = settings.configSeeds.value.map(r => r[0]);
  Object.values(print.priceRows || {}).concat(['print_rate_per_page', 'print_minimum', 'postage_flat']).forEach(k => { if (seeds.indexOf(k) === -1) out.push('the config tab has no ' + k + ' row to read'); });
  const learn = R('js/learn.js'), line = name => (learn.split('\n').find(l => l.indexOf('const ' + name + ' =') === 0) || '');
  const ctx = { SHARED_SETTINGS: { print, currency: 'GBP' }, TEXT_: { idBase: 36, hex: 16 }, HTML_ENT: {}, HTML_ENTITY_REF_RE: /&(\w+);/, LEARN_HELD_: new WeakSet(), STUFF: { sel: [] } };
  vm.createContext(ctx);
  try { vm.runInContext(R('js/shared-print.js') + '\n' + ['printOut_', 'printRows_', 'printSel_'].map(line).join('\n') + '\nthis.F = { printSel_, printPagesOf_, printPriceOf_, printPapersOf_ };', ctx); } catch (e) { return ['the bundle\'s functions do not run: ' + e.message]; }
  const F = ctx.F, per = 4, page = print.linesPerPage, head = print.questionLines, lpm = print.linesPerMark;
  if (!(page >= 1) || !(head >= 0) || !(lpm >= 0)) out.push('settings print.linesPerPage, questionLines or linesPerMark is not a whole number');
  const q = (p, n, more) => Object.assign({ paper_id: p, row_id: p + '-' + n, marks: 2, name: 'Made-up ' + p }, more || {});
  const held = q('PH', 1); ctx.LEARN_HELD_.add(held);
  ctx.STUFF.sel = [q('PA', 1), q('PA', 2), q('PB', 1), q('PC', 1, { withheld: true }), q('PD', 1, { active: 'False' }), q('PE', 1, { hidden: true }), held].concat(Array.from({ length: per + 1 }, (_, i) => q('PB', i + 2)));
  const papers = F.printSel_(), ids = papers.map(p => p.paper).sort().join();
  if (ids !== 'PA,PB') out.push('the bundle is not the selection less its hidden papers: ' + ids);
  if (!papers.some(p => p.paper === 'PA')) out.push('the bundle is not the selection in view (a typed list?)');
  const pages = F.printPagesOf_(papers), want = papers.reduce((a, p) => a + 1 + Math.ceil(p.rows.reduce((n, r) => n + head + lpm * r.marks, 0) / page), 0);
  if (pages !== Math.max(want, print.minPages || 1)) out.push('the page count (' + pages + ') does not follow the questions (' + want + ')');
  if (pages < papers.length) out.push('fewer pages than papers');
  /* A FULL PAPER (the live walk, 26 Dec: a full AQA Biology paper said "2 pages"): 40 questions of 100 marks, with and without its PDF's own count */
  const full = Array.from({ length: 40 }, (_, i) => q('BIO', i + 1, { marks: 2.5, pages: i ? undefined : '28' })), bare = full.map(x => Object.assign({}, x, { pages: undefined }));
  const fp = F.printPagesOf_(F.printPapersOf_(full)), bp = F.printPagesOf_(F.printPapersOf_(bare));
  if (fp !== 28) out.push('a paper whose PDF has 28 pages is said as ' + fp + ' pages (js/shared-print.js printPagesOf_: its own `pages` first)');
  if (!(bp >= 8)) out.push('a full 100-mark paper with no PDF count is said as ' + bp + ' pages (laid out by its questions and marks, never 4 a page)');
  if (F.printPriceOf_(pages, {}) !== null) out.push('with no rate set a price is said');
  const vars = { print_rate_per_page: '0.1', print_minimum: '1', postage_flat: '2' }, got = F.printPriceOf_(pages, vars), exp = Math.round((Math.max(pages * 0.1, 1) + 2) * 100) / 100;
  if (got !== exp) out.push('the price (' + got + ') is not derived from its pages (' + exp + ')');
  if (F.printPriceOf_(20, vars) === F.printPriceOf_(40, vars)) out.push('a longer bundle costs the same');
  return out;
}
module.exports = {
  fail: 'a past paper bundle is not the Finder selection, priced from its pages, without hidden papers',
  pass: 'a bundle is the selection less hidden papers; its pages follow its questions and its price its pages by the config rows',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a typed list for a bundle', p: 'typed' }, { what: 'a hard-coded price', p: 'fixed' }, { what: 'hidden papers kept', p: 'hidden' }, { what: 'pages that ignore the questions', p: 'pages' }, { what: 'pages that ignore the PDF count', p: 'pdf' }],
};
if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('print-bundle: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(read, b.p).length); miss.forEach(b => console.error('print-bundle: plant not caught: ' + b.what));
  console.log('print-bundle: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0);
}
