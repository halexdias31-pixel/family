/* @family. — tools/checks/listed-words.js EVERY ROW THE SITE LISTS HAS WORDS FROM SOME SOURCE, OR IS NOT LISTED (live, 25 Dec: 17,214 public rows
   in 1,552 groups the backend held no words for; Edexcel's 1MA1 specimen papers were offered and showed no card). A row's words come from the
   public words (data/q/w, the backend's own answer, fetched at deploy by tools/public-words.js) or from its own static file (a generated set's,
   data/gen/<set>.json). Fails when: the build (tools/split-library.js unlisted) lists a row the backend said it holds no words for, or leaves
   out a generated row (its words are its own file's); public words are asked for a generated row (tools/lib/public-words.js ownFile); the
   deploy fetches the public words after the build (the build could not see them); or, over the built files where the deploy fetched words, a
   listed row is held as {} or a generated row's file lacks it. Run again by pages.yml on the real files before they are served. because: should.true */
'use strict';
const fs = require('fs'), path = require('path'), P = require('../lib/public-words.js');
const ROOT = path.join(__dirname, '..', '..'), R = require('../lib/schema-text.js').reader(f => fs.readFileSync(path.join(ROOT, f), 'utf8')), J = f => JSON.parse(R(f));
/* (R serves the schema's old path, data/settings/schema.json, from settings.json: no such file is built, and pages.yml runs this check by itself) */
function faults(plant) {
  const out = [], w = plant && plant.what, SL = require('../split-library.js');
  const unlisted = w === 'the build lists an unheld row' ? rows => rows : w === 'a row not yet fetched is listed' ? (rows, none, a) => SL.unlisted(rows, none, a) : w === 'a generated row is left out' ? (rows, none, a) => SL.unlisted(rows, none, a).filter(r => !P.ownFile(r)) : SL.unlisted;
  /* MADE-UP ROWS: a paper with one question held, one not; a paper with none held; a generated set the backend never holds */
  const G = require('../lib/qgen.js').SET_PREFIX + 'X-s1', rows = [
    { row_id: 'D-P-A', paper_id: 'P-A', kind: 'document', active: 'True' }, { row_id: 'Q-A-1', paper_id: 'P-A', kind: 'question', active: 'True', lib_has: 'html answer' },
    { row_id: 'Q-A-2', paper_id: 'P-A', kind: 'question', active: 'True', lib_has: 'html answer' },
    { row_id: 'D-P-C', paper_id: 'P-C', kind: 'document', active: 'True' }, { row_id: 'Q-C-1', paper_id: 'P-C', kind: 'question', active: 'True', lib_has: 'html answer' },
    { row_id: 'D-P-B', paper_id: 'P-B', kind: 'document', active: 'True' }, { row_id: 'Q-B-1', paper_id: 'P-B', kind: 'question', active: 'True', lib_has: 'html answer' },
    { row_id: 'D-' + G, paper_id: G, kind: 'document', active: 'True' }, { row_id: 'Q-G-1', paper_id: G, kind: 'question', active: 'True', lib_has: 'html answer' }];
  /* a learning-web card carries its words in its row (30 Dec: 672 called "from no source", the deploy red) */
  { const web = { row_id: 'WEB-X#1', book_id: 'WEB-X', kind: 'content', active: 'True', lib_has: 'html', html: '<p>Fractions</p>' };
    if (!(w === 'a web card called wordless' ? false : P.ownFile(web))) out.push('a row carrying its own words is called wordless (tools/lib/public-words.js inRow)'); }
  const none = new Set(['q:Q-A-2', 'q:Q-B-1', 'q:Q-G-1']), kept = new Set(unlisted(rows, none, 'question').map(r => r.row_id));
  /* a minted paper whose words no served file holds yet (30 Dec: P-AQA-8300-1911-3F listed, every tap dead) */
  { const has = new Set(['q:Q-A-1']), k2 = new Set(unlisted(rows, none, 'question', has).map(r => r.row_id));
    ['Q-C-1', 'D-P-C'].forEach(id => { if (k2.has(id)) out.push('the build lists ' + id + ', whose words no served file holds yet (tools/split-library.js unlisted has)'); });
    ['Q-A-1', 'Q-G-1'].forEach(id => { if (!k2.has(id)) out.push('the build leaves out ' + id + ', whose words are served'); }); }
  ['Q-A-2', 'Q-B-1'].forEach(id => { if (kept.has(id)) out.push('the build lists ' + id + ', whose words the backend does not hold (tools/split-library.js unlisted)'); });
  if (kept.has('D-P-B')) out.push('the build lists a paper none of whose questions has words');
  ['D-P-A', 'Q-A-1', 'Q-G-1', 'D-' + G].forEach(id => { if (!kept.has(id)) out.push('the build leaves out ' + id + ', which has words (held, or its own file)'); });
  if (unlisted(rows, new Set(), 'question').length !== rows.length) out.push('with no public words fetched, the build leaves rows out');
  const own = w === 'public words asked for a generated row' ? () => false : P.ownFile;
  if (!own(rows.find(r => r.row_id === 'Q-G-1'))) out.push('public words would be asked of the backend for a generated row (tools/lib/public-words.js ownFile)');
  if (!/!P\.ownFile\(r\)/.test(R('tools/public-words.js'))) out.push('tools/public-words.js asks for generated rows (no ownFile)');
  /* THE DEPLOY: the words restored and topped up before the build, which reads them */
  let pages = R('.github/workflows/pages.yml'); if (w === 'the deploy fetches the words after the build') pages = pages.replace(/(- name: The public words[\s\S]*?)(\n      - name: Build[\s\S]*?\n)(?=      - name|      #)/, '$2$1');
  /* (fetched beside the build since 26 Dec: started before it, and the build waits for it before split-library: BUILD_WAIT_FILE, tools/checks/deploy-overlap.js) */
  const iw = pages.indexOf('tools/public-words.js --fetch'), ib = pages.search(/^\s+(BUILD_WAIT_FILE=\S+ )?node tools\/build\.js --fast/m);
  if (iw < 0 || ib < 0 || iw > ib || !/^\s+BUILD_WAIT_FILE=\S+ node tools\/build\.js --fast/m.test(pages)) out.push('pages.yml fetches the public words after the build, so the build cannot leave out rows with no words');
  if (!/node tools\/checks\/listed-words\.js/.test(pages)) out.push('pages.yml no longer checks the listed rows before serving them');
  /* THE DEPLOY'S OWN CHECKS, run by node outside ci (which serves the schema's old path): none reads a file no build makes (29 Dec: ENOENT on
     data/settings/schema.json stopped the deploy); they read it through tools/lib/schema-text.js reader */
  [...new Set((pages.match(/node tools\/checks\/[\w-]+\.js/g) || []).map(x => x.slice(5)))].forEach(f => { let src = fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : '';
    if (w === 'a deploy check reads the schema file' && f === 'tools/checks/listed-words.js') src = src.split('.reader(').join('(');
    if (/settings\/schema\.json/.test(src) && !/schema-text\.js'\)\.reader\(/.test(src)) out.push(f + ' (run by pages.yml) reads data/settings/schema.json, which no build makes, not through tools/lib/schema-text.js reader'); });
  /* THE BUILT FILES, where words were fetched: no listed row held as {}, every generated row in its own file */
  let held = {}; try { held = J(P.DIR + '/index.json'); } catch (e) { held = {}; }
  if (Object.keys(held).length && fs.existsSync(path.join(ROOT, 'data/q/index.json'))) {
    const HF = P.heldFiles(ROOT), nh = P.unheld(HF), sv = P.served(HF), S = J('data/settings/schema.json').activities, ix = J('data/q/index.json'), gen = {}, bad = [];
    const look = (r, A) => { if (!r || String(r.active) === 'False' || !/\S/.test(String(r.lib_has || ''))) return;
      if (P.inRow(r) && w !== 'a web card called wordless') return; /* its words are in its row */
      if (P.ownFile(r)) { const f = 'data/gen/' + r.paper_id + '.json'; if (!(f in gen)) gen[f] = fs.existsSync(path.join(ROOT, f)) ? J(f) : null; if (!gen[f] || !gen[f][r.row_id]) bad.push(r.row_id + ' (no words in ' + f + ')'); }
      else if (nh.has(P.wire(r, A)) || !sv.has(P.wire(r, A))) bad.push(r.row_id || P.wire(r, A)); };
    ix.slices.forEach(s => (J(s.file).rows || []).forEach(r => look(r, S.question)));
    if (ix.slim && ix.slim.textbooks) J(ix.slim.textbooks).forEach(r => look(r, S.content));
    if (bad.length) out.push(bad.length + ' listed row(s) have words from no source: ' + bad.slice(0, 5).join(', '));
  }
  return out;
}
module.exports = { fail: 'a listed row may have words from no source', pass: 'every listed row has words, held or in its own file',
  run: (t, tr, p) => faults(p), breaks: ['the build lists an unheld row', 'a row not yet fetched is listed', 'a web card called wordless', 'a generated row is left out', 'public words asked for a generated row', 'the deploy fetches the words after the build', 'a deploy check reads the schema file'].map(what => ({ what })) };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('listed-words: ' + x)); console.log('listed-words: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
