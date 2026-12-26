/* @family. — tools/checks/columns-paper.js A COUNTRY'S PAPERS THROUGH THE ONE IMPORTER, CHOSEN BY DATA (owner, 26 Dec: Brazil's OBMEP; any
   board with the same traits reuses it). On made-up files, with the reader's position pass already kept (no PDF, OCR or network here):
     route   a paper whose source says `read.layout: "columns"` is read by tools/lib/columns-paper.js through tools/gen/paper-pdfs.js read;
     key     each answer read from the scheme by the source's `read.key` ("QUESTÃO 10 – ALTERNATIVA A", a figure's label run into it after);
     lost    a line the reader could not recover stands in the words as the placeholder the site withholds (js/shared-lost.js), never dropped;
     card    a minted paper's card takes its source's `card` and the `by` fields its id matches (OBMEP Nível 2: Ensino Fundamental, Nível 2);
     country a past paper is its exam maker's country (js/shell.js curriculumOf_, settings `curricula.boards`), whatever its nodes;
     chain   a ministry country's maker read from its own pages (tools/gen/ministry-chain.js), a year page that never prints its year given it.
   Planted: the layout not routed, the key pattern ignored, the placeholder dropped, the card's `by` ignored, the maker's country ignored,
   the year heading not given. because: should.true+world:standards */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '../..');
const F = { paper: 'tools/gen/paper-pdfs.js', cols: 'tools/lib/columns-paper.js', shell: 'js/shell.js', ministry: 'tools/gen/ministry-chain.js' };
const PLANTS = {
  route: [F.paper, "if (readOf(pid).layout === 'columns') {", 'if (false) {'],
  key: [F.cols, 'for (const m of String(text).matchAll(new RegExp(layout.key', 'for (const m of [] || String(text).matchAll(new RegExp(layout.key'],
  lost: [F.cols, "Q.lines.concat(Q.withheld.length ? [LOST_LINE] : [])", 'Q.lines.concat([])'],
  card: [F.paper, '...(sc.by || []).filter(', '...[].filter('],
  country: [F.shell, "own = C && C.boards && x && x.paper_id && C.boards[String(x.exam_board || '').trim()]", 'own = null'],
  year: [F.ministry, "BP.files(b, '<!-- year: ' + yyyy + ' -->' + html, url)", 'BP.files(b, html, url)']
};
const PID = 'P-OBMEP-N2-2506-1';
/* the made-up paper as the position pass leaves it: three questions, the second with a line not read sure */
const PAPER = { v: 6, questions: [
  { q: 1, lines: ['Quanto é 2 + 3?', '(A) 4', '(B) 5', '(C) 6', '(D) 7', '(E) 8'], figs: 0, withheld: [], ocr: 0 },
  { q: 2, lines: ['Uma folha foi dobrada.', '(A) 1', '(B) 2', '(C) 3', '(D) 4', '(E) 5'], figs: 0, withheld: ['a line drawn as outlines the OCR reads unsure (40): xx'], ocr: 0 },
  { q: 3, lines: ['Qual é o valor de x?', '(A) 10', '(B) 12', '(C) 14', '(D) 20', '(E) 7'], figs: 0, withheld: [], ocr: 1 }], figs: [] };
const SCHEME = 'Solução da prova da 1ª Fase\nQUESTÃO 1 – ALTERNATIVA B\nSolução: ...\nQUESTÃO 3 – ALTERNATIVA A\n1a dobra\nQUESTÃO 2 – ALTERNATIVA D\n';
const INDEX = '<a onclick="load_page(\'provas-2025.htm\',\'2025\')">2025</a>';
const YEAR = '<h2>20ª OBMEP - 1ª FASE</h2><div class="line-title"><span>NÍVEL 2</span></div><div class="inline">'
  + '<a href="https://drive.google.com/file/d/QP2a/view" target="_new">\n<div class="doc-icon inline level-2 mb-medium">\n<img src="images/icon-provas-n2.png" /><span>PROVA</span></div></a>'
  + '<a href="https://drive.google.com/file/d/MS2a/view" target="_new">\n<div class="doc-icon inline level-2 mb-medium">\n<img src="images/icon-solucoes-n2.png" /><span>SOLUÇÃO</span></div></a></div>'
  + '<div class="inline"><a href="https://drive.google.com/file/d/QP2b/view" target="_new">\n<div class="doc-icon inline level-2 mb-medium">\n<img src="images/icon-provas-n2.png" /></div></a></div>'
  + '<h2>20ª OBMEP - 2ª FASE</h2><a href="https://drive.google.com/file/d/QP2c/view" target="_new">\n<div class="doc-icon inline level-2 mb-medium">\n<img src="images/icon-provas-n2.png" /></div></a>';

/* IN ITS OWN PROCESS (the reader is async): each file as given (planted or not), the made-up paper read, minted, shown and found */
async function inner(files) {
  const Module = require('module');
  const load = (rel, done) => { const full = path.join(ROOT, rel), m = new Module(full, module); m.filename = full; m.paths = Module._nodeModulePaths(path.dirname(full)); require.cache[full] = m; m._compile(files[rel], full); return m.exports; };
  load(F.cols); const P = load(F.paper), MC = load(F.ministry);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cols-')), out = {};
  P.useCache(tmp);
  const layout = P.readOf(PID); out.layout = layout.layout || '';
  fs.writeFileSync(path.join(tmp, PID + '.pdf'), 'made up'); fs.writeFileSync(path.join(tmp, PID + '.ms.pdf'), 'made up');
  fs.writeFileSync(path.join(tmp, PID + '.pdf.cols.json'), JSON.stringify(Object.assign({}, PAPER, { layout: JSON.stringify(layout) })));
  fs.writeFileSync(path.join(tmp, PID + '.ms.pdf.key.txt'), SCHEME);
  const chain = { papers: [{ paper_id: PID, role: 'qp', url: 'https://zz.test/q.pdf' }, { paper_id: PID, role: 'ms', url: 'https://zz.test/s.pdf' }] };
  let got = null; try { got = await P.read(chain, PID); } catch (e) { out.readErr = String(e.message).slice(0, 120); }
  out.got = got ? got.map(g => ({ id: g.id, place: g.place, marks: g.marks, answer: g.answer, lost: /\[[^\]]*\bMISSING\b[^\]]*\]/.test(g.words) })) : null;
  if (got) { const M = P.mintFrom([], { qualifications: [] }, { exams: {} }), c = M.mint(PID, got, 'Nível 2 8o e 9o anos do Ensino Fundamental', false, null, { name: 'OBMEP 2025 1ª fase Nível 2' }); out.mint = c.why || c.rows[0]; }
  /* the Finder's country: the page's own functions, on a card of an OBMEP paper and one of an AQA paper with a BNCC-mapped node */
  const sh = files[F.shell];
  const vm = require('vm'), lines = sh.split('\n'), take = re => { const i = lines.findIndex(l => re.test(l)); let j = i; while (j + 1 < lines.length && !/^(?:const|function|\/\*) /.test(lines[j + 1])) j++; return lines.slice(i, j + 1).join('\n'); };
  const code = [/^const CURRIC_NAME_ /, /^const countryName_ /, /^const CURRIC_OF_ /, /^function curriculumOf_/, /^function curriculumNow_/].map(take).join('\n');
  const box = { SHARED_SETTINGS: { curricula: { trees: ['uk'], views: { n1: ['br EF08MA11'] }, say: {}, boards: { OBMEP: 'br' } } }, DETAIL_PAINT_: 1, lang_: () => 'en', Intl };
  vm.runInNewContext(code + '\nthis.f = curriculumOf_;', box);
  out.country = { obmep: box.f({ paper_id: PID, exam_board: 'OBMEP' }).country || [], aqa: box.f({ paper_id: 'P-AQA-8300-2406-1F', exam_board: 'AQA', dfe: 'n1' }).country || [] };
  /* the maker's chain from its own made-up pages */
  const S = require(path.join(ROOT, 'tools/lib/sources.js')).load(), b = S.boards().OBMEP;
  out.chain = b ? (await MC.makerPapers(Object.assign({}, b, { id: 'OBMEP', country: 'brazil' }), async u => (/provas\.htm$/.test(u) ? INDEX : YEAR))).map(f => f.paper_id + ' ' + f.role + ' ' + f.url) : null;
  fs.rmSync(tmp, { recursive: true, force: true });
  return out;
}
function faults(plant) {
  const files = {}; Object.values(F).forEach(f => { files[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
  if (plant) { const [f, a, b] = PLANTS[plant.kind]; files[f] = files[f].replace(a, b); }
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--inner'], { input: JSON.stringify(files), encoding: 'utf8', timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the made-up paper was not read: ' + String(r.stderr || r.stdout).slice(-300)]; }
  const out = [];
  if (s.layout !== 'columns') out.push('the OBMEP source does not say read.layout "columns" (settings.json contentSources)');
  if (!s.got) out.push('read() gave no parts (' + (s.readErr || 'null') + ')');
  else {
    if (s.got.length !== 3 || s.got.some((g, i) => g.id !== 'Q-' + PID.slice(2) + '-' + (i + 1) || g.marks !== 1)) out.push('the columns reader was not the one read() used: ' + JSON.stringify(s.got).slice(0, 200));
    const want = ['B', 'D', 'A']; if (s.got.some((g, i) => g.answer !== want[i])) out.push('the key read ' + s.got.map(g => g.answer || '-').join(' ') + ', the scheme says ' + want.join(' '));
    if (!s.got[1] || !s.got[1].lost || s.got[0].lost) out.push('a line not read sure does not leave the placeholder the site withholds for (question 2), or one stands where every line was read');
  }
  const d = s.mint || {}; if (typeof d === 'string') out.push('the paper was not minted: ' + d);
  else if (d.level !== 'Ensino Fundamental' || d.tier !== 'Nível 2' || d.exam_board !== 'OBMEP' || d.subject !== 'Maths') out.push('the minted card is not its source\'s card for Nível 2: ' + JSON.stringify(d).slice(0, 200));
  const C = s.country || {}; if (JSON.stringify(C.obmep) !== '["Brazil"]') out.push('an OBMEP paper\'s country is ' + JSON.stringify(C.obmep) + ', not Brazil');
  if (JSON.stringify(C.aqa) !== '["United Kingdom","Brazil"]') out.push('an AQA question with a BNCC-mapped node is ' + JSON.stringify(C.aqa) + ' (its views, unchanged, are the United Kingdom and Brazil)');
  const want = ['P-OBMEP-N2-2506-1 ms https://drive.usercontent.google.com/download?id=MS2a&export=download&confirm=t', 'P-OBMEP-N2-2506-1 qp https://drive.usercontent.google.com/download?id=QP2a&export=download&confirm=t'];
  if (JSON.stringify(s.chain) !== JSON.stringify(want)) out.push('the maker\'s own pages read as ' + JSON.stringify(s.chain).slice(0, 300) + ', not its first version\'s paper and key');
  return out;
}
module.exports = { fail: 'a columns paper is not read, keyed, withheld, carded, placed or found by its data', pass: 'columns papers: routed by data, keyed, a lost line withheld, carded, Brazil, found on the maker\'s pages',
  run: (t, tr, p) => faults(p), breaks: Object.keys(PLANTS).map(kind => ({ what: 'planted: ' + kind, kind })) };
if (require.main === module && process.argv[2] === '--inner') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => inner(JSON.parse(s)).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('columns-paper: ' + x)); console.log('columns-paper: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
