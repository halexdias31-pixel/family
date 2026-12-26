/* @family. — tools/checks/columns-enem.js ENEM MATEMÁTICA THROUGH THE ONE COLUMNS READER, EVERY DIFFERENCE AS DATA (owner, 26 Dec: Brazil's
   national exam beside OBMEP; tools/checks/columns-paper.js holds the reader itself). On a made-up paper as the position pass leaves it (no
   PDF, OCR or network here):
     source  ENEM is a paper source of Brazil read by layout "columns", its run starting at 136 (`read.first`), its choice icons, maths and
             symbol font named (`icons`, `maths`, `symbols`), a withdrawn key entry named (`void`);
     run     a paper whose numbers start at its `first` is the paper's own run, never short for not starting at 1;
     key     each answer read from the gabarito's "136 / C" pairs; one "Anulado" withholds its question (the placeholder the site withholds
             for, js/shared-lost.js) with no key, so it is never marked;
     chain   its papers and keys found at the addresses its years fill (`at`, `years`), no listing page read.
   Planted: `first` ignored, `void` ignored, `at` ignored, the source's `void` taken away. because: should.true+owner */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '../..');
const F = { paper: 'tools/gen/paper-pdfs.js', cols: 'tools/lib/columns-paper.js', ministry: 'tools/gen/ministry-chain.js', settings: 'data/settings/settings.json' };
const PLANTS = {
  first: [F.cols, "+g.place !== (+layout.first || 1) + i", '+g.place !== i + 1'],
  void: [F.cols, "const voided = Q => !!layout.void &&", 'const voided = Q => false &&'],
  at: [F.ministry, "for (const yyyy of [].concat(b.years || []))", 'for (const yyyy of [])'],
  data: [F.settings, '"void": "^Anulad[oa]$"', '"voidless": "^Anulad[oa]$"'],
};
const PID = 'P-ENEM-MT-2411-2';
const PAPER = { v: 6, questions: [
  { q: 136, lines: ['O custo total, em real, será', '(A) 2 400,00.', '(B) 2 520,00.', '(C) 2 550,00.', '(D) 2 700,00.', '(E) 2 800,00.'], figs: 0, withheld: [], ocr: 0 },
  { q: 137, lines: ['A mediana foi', '(A) 56.', '(B) 58.', '(C) 59.', '(D) 60.', '(E) 62.'], figs: 0, withheld: [], ocr: 0 },
  { q: 138, lines: ['A área será k²/16 .', '(A) 1', '(B) 2', '(C) 3', '(D) 4', '(E) 5'], figs: 0, withheld: [], ocr: 0 }], figs: [] };
const KEY = 'Gabarito 2024\nQUESTÃO\nGABARITO\n101\nE\n102\nAnulado\n136\nC\n137\nAnulado\n138\nE\n';

async function inner(files) {
  const Module = require('module');
  const load = (rel) => { const full = path.join(ROOT, rel), m = new Module(full, module); m.filename = full; m.paths = Module._nodeModulePaths(path.dirname(full)); require.cache[full] = m; m._compile(files[rel], full); return m.exports; };
  const settings = JSON.parse(files[F.settings]), src = settings.contentSources.value.sources.find(s => s.id === 'ENEM') || {};
  load(F.cols); const P = load(F.paper), MC = load(F.ministry), C = require.cache[path.join(ROOT, F.cols)].exports;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'enem-')), out = { src: { country: src.country, read: src.read || {} } };
  const layout = Object.assign({}, src.read || {}, { count: PAPER.questions.length }); /* (the made-up paper's three, for the paper's 45) */ out.routed = (P.readOf(PID) || {}).layout || '';
  const qp = path.join(tmp, PID + '.pdf'); fs.writeFileSync(qp, 'made up');
  fs.writeFileSync(qp + '.cols.json', JSON.stringify(Object.assign({}, PAPER, { layout: JSON.stringify(layout) })));
  let got = null; try { got = C.read(qp, null, PID, layout, KEY); } catch (e) { out.readErr = String(e.message).slice(0, 120); }
  out.got = got ? { short: !!got.short, parts: got.map(g => ({ place: g.place, answer: g.answer, lost: /\[[^\]]*\bMISSING\b[^\]]*\]/.test(g.words) })) } : null;
  out.chain = (await MC.makerPapers(Object.assign({}, src, { id: 'ENEM' }), async () => { throw new Error('no page should be read'); })).map(f => f.paper_id + ' ' + f.role + ' ' + f.url);
  fs.rmSync(tmp, { recursive: true, force: true });
  return out;
}
function faults(plant) {
  const files = {}; Object.values(F).forEach(f => { files[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
  if (plant) { const [f, a, b] = PLANTS[plant.kind]; files[f] = files[f].replace(a, b); }
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--inner'], { input: JSON.stringify(files), encoding: 'utf8', timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the made-up ENEM paper was not read: ' + String(r.stderr || r.stdout).slice(-300)]; }
  const out = [], L = s.src.read;
  if (s.src.country !== 'brazil' || L.layout !== 'columns' || +L.first !== 136 || +L.count !== 45 || !L.icons || !L.maths || !L.symbols || !L.void) out.push('the ENEM source does not say its columns layout, first 136, count 45, icons, maths, symbols and void: ' + JSON.stringify(L).slice(0, 200));
  if (s.routed !== 'columns') out.push('an ENEM paper id is not routed to the columns reader (' + (s.routed || 'none') + ')');
  if (!s.got) out.push('the columns reader gave no parts (' + (s.readErr || 'null') + ')');
  else {
    if (s.got.short) out.push('a paper whose run starts at its `first` (136) is read as short');
    const want = [['136', 'C', false], ['137', '', true], ['138', 'E', false]];
    want.forEach(([q, a, lost], i) => { const g = s.got.parts[i] || {}; if (g.place !== q || g.answer !== a || g.lost !== lost) out.push('question ' + q + ' read ' + JSON.stringify(g) + ', wanted key "' + a + '"' + (lost ? ' and withheld (Anulado: never marked)' : '')); });
  }
  const chain = ['P-ENEM-MT-2311-2 ms https://download.inep.gov.br/enem/provas_e_gabaritos/2023_GB_impresso_D2_CD5.pdf', 'P-ENEM-MT-2311-2 qp https://download.inep.gov.br/enem/provas_e_gabaritos/2023_PV_impresso_D2_CD5.pdf',
    'P-ENEM-MT-2411-2 ms https://download.inep.gov.br/enem/provas_e_gabaritos/2024_GB_impresso_D2_CD5.pdf', 'P-ENEM-MT-2411-2 qp https://download.inep.gov.br/enem/provas_e_gabaritos/2024_PV_impresso_D2_CD5.pdf'];
  if (JSON.stringify(s.chain) !== JSON.stringify(chain)) out.push('the ENEM papers from their addresses read as ' + JSON.stringify(s.chain).slice(0, 300));
  return out;
}
module.exports = { fail: 'an ENEM paper is not read, keyed, withheld or found by its data', pass: 'ENEM Matemática: its layout as data, its run from 136, Anulado withheld, its papers at their addresses',
  run: (t, tr, p) => faults(p), breaks: Object.keys(PLANTS).map(kind => ({ what: 'planted: ' + kind, kind })) };
if (require.main === module && process.argv[2] === '--inner') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => inner(JSON.parse(s)).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('columns-enem: ' + x)); console.log('columns-enem: ' + (f.length ? 'FAIL' : module.exports.pass));
  Object.keys(PLANTS).forEach(k => console.log('  planted ' + k + ': ' + (faults({ kind: k }).length ? 'caught' : 'MISSED'))); process.exit(f.length ? 1 : 0); }
