/* @family. — tools/checks/medly-papers.js MEDLY'S GCSE AND A-LEVEL PAPERS, ONE LAYOUT, NEVER A PAPER TWICE (owner, 8 Dec: permission from Medly).
   (1) the MEDLY layout (settings.json contentSources) reads a page as Medly prints it into the boards' own ids: a label naming its paper
   ("(1MA1/1H)", "1BI0/1F", OCR's "(J351/01)"), Edexcel maths and combined science where the label does not (the page's subject and the
   label's paper and tier), each row's question paper, insert and mark scheme; a specimen paper and a malformed code are left out.
   (2) heldKey: one paper under any id of its series (a June Paper 1 held as 05; 1SC0/1BH held as P-1SC0-2406-1H by its printed code).
   (3) the chain: no paper taken from Medly is one the chain or the Ledger holds under another id of its series.
   (4) every insert taken from Medly has its card (data/inserts.json INS-<board>-<paper>, for_papers it, its text promised).
   (5) the permission is recorded, and the layout fetches only Medly's pages. because: should.true */
'use strict';
const path = require('path');
const BP = require(path.join(__dirname, '../lib/board-papers.js')), RC = require(path.join(__dirname, '../gen/regulator-chain.js')), P = require(path.join(__dirname, '../gen/paper-pdfs.js'));
const a = (u, t) => '<td class="x"><a href="' + u + '" target="_blank" class="y">' + (t || 'Download PDF') + '</a></td>';
const row = (label, ...urls) => '<tr class="r"><td class="p"><span class="s">' + label + '</span></td>' + urls.map(u => a(u)).join('') + '</tr>';
const PAGE = '<h1 class="t">Edexcel<!-- --> <!-- -->GCSE<!-- --> <!-- -->Mathematics<!-- --> past papers and mark schemes</h1>'
  + '<h2 id="higher-heading">Higher tier</h2><h3 class="y">2024</h3><h4 class="m">June</h4><table><thead><tr><th>Paper</th><th>Question Paper</th><th>Mark Scheme</th></tr></thead><tbody>'
  + row('(1MA1/1H) Paper 1: Non-Calculator -Higher', 'https://x.test/q1.pdf?alt=media&amp;token=1', 'https://x.test/m1.pdf') + '</tbody></table>'
  + '<h3 class="y">2019</h3><h4 class="m">November</h4><table><tbody>' + row('Paper 2: Calculator -Foundation', 'https://x.test/q2.pdf', 'https://x.test/m2.pdf') + '</tbody></table>'
  + '<h3 class="y">Specimen Paper</h3><h4 class="m">June</h4><table><tbody>' + row('Paper 3: Calculator -Higher', 'https://x.test/q3.pdf', 'https://x.test/m3.pdf') + '</tbody></table>';
const SCI = '<h1>Edexcel<!-- --> <!-- -->GCSE<!-- --> <!-- -->Combined Biology<!-- --> past papers</h1><h3>2022</h3><h4>June</h4><table><tbody>'
  + row('Science Paper 1BH - June 2022', 'https://x.test/b.pdf', 'https://x.test/bm.pdf') + row('Paper 1 (Higher) 1BI0/1H', 'https://x.test/c.pdf', 'https://x.test/cm.pdf')
  + row('Paper 1: Thematic Study 1H10/10 Option 10', 'https://x.test/h.pdf', 'https://x.test/hm.pdf') + '</tbody></table>';
const OCR = '<h1>OCR<!-- --> <!-- -->GCSE<!-- --> <!-- -->English Language</h1><h2>2023</h2><h3>November</h3><table><thead><tr><th>Paper</th><th>Question Paper</th><th>Insert</th><th>Mark Scheme</th></tr></thead><tbody>'
  + row('(J351/01) Paper 1: Communicating Information and Ideas', 'https://x.test/o.pdf', 'https://x.test/oi.pdf', 'https://x.test/om.pdf') + row('(J247F/01) Paper 1 -Foundation', 'https://x.test/f.pdf', 'https://x.test/fm.pdf') + '</tbody></table>';
const AL = '<h1>Edexcel<!-- --> <!-- -->A-Level<!-- --> <!-- -->Mathematics</h1><h2>2024</h2><h3>June</h3><table><tbody>'
  + row('(9MA0/01) Paper 1: Pure Mathematics 1', 'https://x.test/a1.pdf', 'https://x.test/a1m.pdf') + row('(9MA0/31) Paper 31: Statistics', 'https://x.test/a3.pdf', 'https://x.test/a3m.pdf') + '</tbody></table>';
const WANT = 'P-9MA0-2406-31 ms|P-9MA0-2406-31 qp|P-9MA0-2406-P1 ms|P-9MA0-2406-P1 qp|P-1MA1-1911-2F ms|P-1MA1-1911-2F qp|P-1MA1-2406-1H ms|P-1MA1-2406-1H qp|P-1BI0-2206-1H ms|P-1BI0-2206-1H qp|P-1SC0-2206-1BH ms|P-1SC0-2206-1BH qp|P-OCR-J351-2311-01 insert|P-OCR-J351-2311-01 ms|P-OCR-J351-2311-01 qp';
const got = b => [PAGE, SCI, OCR, AL].flatMap(h => BP.files(b, h, require('../lib/made-up.js').PAPERS_SITE)).map(f => f.paper_id + ' ' + f.role).sort().join('|');
const MEDLY = /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/newcontent-/;

function run(read, tracked, plant) {
  plant = plant || {};
  const bad = [], J = s => JSON.parse(read(s));
  const SRC = require(path.join(__dirname, '../lib/sources.js')).load(read), B = plant.boards || SRC.boards(), b = B.MEDLY;
  /* (1) the layout */
  if (!b) return ['no MEDLY source in settings.json contentSources'];
  const g = got(b);
  if (g !== WANT.split('|').sort().join('|')) bad.push('the MEDLY layout reads ' + g + ', want ' + WANT);
  const one = BP.files(b, PAGE, require('../lib/made-up.js').PAPERS_SITE).find(f => f.role === 'qp' && /2406/.test(f.paper_id));
  if (!one || one.url !== 'https://x.test/q1.pdf?alt=media&token=1') bad.push('a file\'s address is not read whole (&amp; kept, or its query lost): ' + (one && one.url));
  /* (5) Medly's pages only, its permission recorded */
  if ([].concat(b.index || []).some(u => !/^https:\/\/www\.medlyai\.com\/uk\/past-papers\/(?:gcse\/(?:edexcel|ocr)|a-level\/edexcel)$/.test(u))) bad.push('the MEDLY layout reads pages other than Medly\'s Edexcel and OCR GCSE and Edexcel A-level indexes');
  const perm = (plant.names || { permissions: SRC.permissions() }).permissions || {};
  if (!/Medly/i.test(Object.keys(perm).join(' '))) bad.push('Medly\'s permission is not recorded (the `permission` of its sources.json entry)');
  /* (2) one paper under any id of its series */
  const heldKey = plant.heldKey || RC.heldKey;
  if (heldKey('P-1SC0-2406-1BH') !== heldKey('P-1SC0-2406-1H', '1SC0/1BH')) bad.push('heldKey: a paper held under another id (P-1SC0-2406-1H, printed 1SC0/1BH) is not the same paper');
  if (heldKey('P-1MA1-1906-1H') !== heldKey('P-1MA1-1905-1H')) bad.push('heldKey: a June paper held as May is not the same paper');
  if (heldKey('P-1MA1-1911-1H') === heldKey('P-1MA1-1906-1H') || heldKey('P-1MA1-1906-1H') === heldKey('P-1MA1-1906-1F')) bad.push('heldKey: two papers read as one');
  /* (3) the chain takes no held paper twice */
  const chain = plant.chain || J('data/curriculum/england/chain.json'), ledger = J('data/questions.json');
  const keys = new Map(), put = (k, id) => { if (k) (keys.get(k) || keys.set(k, new Set()).get(k)).add(id); };
  const ids = new Set(chain.papers.map(x => x.paper_id)); /* (a series the chain names P1 and 01 of holds two papers: tools/lib/paper-id.js key) */
  chain.papers.forEach(x => put(heldKey(x.paper_id, '', ids), x.paper_id));
  ledger.forEach(r => { if (r.kind === 'document' && r.paper_id && r.active !== 'False') { put(heldKey(r.paper_id, '', ids), r.paper_id); put(heldKey(r.paper_id, r.paper_code, ids), r.paper_id); } });
  const only = new RegExp(b.only), twice = [...new Set(chain.papers.filter(x => only.test(x.paper_id) && MEDLY.test(x.url)).map(x => x.paper_id))]
    .filter(pid => [...(keys.get(heldKey(pid, '', ids)) || [])].some(o => o !== pid));
  if (twice.length) bad.push('papers taken from Medly that are already held under another id: ' + twice.slice(0, 5).join(' ') + (twice.length > 5 ? ' …' : ''));
  /* (4) a card for every insert */
  const ins = plant.inserts || J('data/inserts.json'), byId = new Map(ins.map(r => [r.insert_id, r]));
  const lacking = chain.papers.filter(x => x.role === 'insert' && only.test(x.paper_id) && MEDLY.test(x.url)).map(x => x.paper_id).filter(pid => {
    const c = byId.get(P.insertIdOf(pid)) || ins.find(r => String(r.for_papers || '').split(',').map(s => s.trim()).indexOf(pid) >= 0); return !c || String(c.for_papers).split(',').map(s => s.trim()).indexOf(pid) < 0 || !require('../lib/patterns.js').SOURCE_TEXT_WORD.test(c.lib_has || '') || c.active !== 'True'; });
  if (lacking.length) bad.push('inserts taken from Medly with no card for their paper: ' + lacking.slice(0, 5).join(' '));
  return bad;
}
const fs = require('fs'), J0 = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
const boardsWith = f => { const B = require(path.join(__dirname, '../lib/sources.js')).load().boards(); f(B.MEDLY); return B; };
module.exports = { run,
  fail: 'Medly\'s papers must be read into the boards\' own ids, with their schemes and inserts, and never a paper already held',
  pass: 'the MEDLY layout reads every paper into its board\'s id, no held paper is taken twice, every insert has its card, the permission is recorded',
  breaks: [
    { what: 'the uncoded Edexcel maths label not read', boards: boardsWith(L => { L.file = L.file.map(f => f.replace('^Paper (?<n>[123])', '^Paper X(?<n>[123])')); }) },
    { what: 'the insert column taken as the mark scheme', boards: boardsWith(L => { L.listing = L.listing.replace('url_insert', 'url_ms2'); }) },
    { what: 'A-level papers 01 and 02 read as 01, not the held P1', boards: boardsWith(L => { L.file = L.file.slice(1); }) },
    { what: 'specimen papers let in', boards: boardsWith(L => { L.series = L.series.filter(s => !/Specimen/.test(s)); }) },
    { what: 'Pearson ids written with a board part', boards: boardsWith(L => { L.words.edexcel = 'EDX-'; }) },
    { what: 'AQA\'s pages read again', boards: boardsWith(L => { L.index = L.index.concat('https://www.medlyai.com/uk/past-papers/gcse/aqa'); }) },
    { what: 'heldKey blind to the printed code', heldKey: (pid, printed) => RC.heldKey(pid) },
    { what: 'heldKey blind to May and June', heldKey: pid => String(pid) },
    { what: 'a held paper taken again', chain: (c => Object.assign({}, c, { papers: c.papers.concat({ paper_id: 'P-1SC0-2406-1BH', role: 'qp', url: 'https://firebasestorage.googleapis.com/v0/b/newcontent-a3a1e/o/x.pdf' }) }))(J0('data/curriculum/england/chain.json')) },
    { what: 'an insert with no card', inserts: J0('data/inserts.json').filter(r => !/^INS-OCR-P-OCR-J351-2011-01$/.test(r.insert_id)) },
    { what: 'no permission recorded', names: { permissions: {} } }
  ]
};
