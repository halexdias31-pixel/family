/* @family. — tools/checks/new-source.js A NEW SOURCE NEEDS ONLY DATA (owner, 8 Dec: one importer). A made-up source, one entry in the shape
   of settings.json contentSources and no code of its own, flows through the one pipeline on a made-up web (tools/lib/fetch.js `stub`): its
   index, subject and spec pages found (tools/gen/regulator-chain.js papers), its listing read into paper ids (tools/lib/board-papers.js),
   each PDF fetched into the reader's cache, split at its own numbers with its mark scheme (tools/gen/paper-pdfs.js read), held by the guards
   (a paper read short of its printed total, or of too few parts, is never made), minted under the one id scheme with its answers'
   rules (tools/lib/mark-import.js), and packed for the Ledger (paper-pdfs packs). because: word:derive */
'use strict';
const Z_INDEX = 'https://zz.test/subjects', Z_PAPERS = 'https://zz.test/s/maths/spec-9999/papers', Z_QP = 'https://zz.test/f/q.pdf'; /* the made-up source's pages */
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '../..');
/* THE MADE-UP SOURCE: data only */
const SOURCE = { id: 'ZZX', kind: 'paper', permission: 'made up for this check', index: Z_INDEX, subject: 'href="(/s/[a-z]+)"',
  spec: 'href="(?:https://zz\\.test)?/s/[a-z]+/spec-(\\d{4})"', resources: '/papers', listing: '<a href="(?<url>[^"]+\\.pdf)">(?<name>[^<]+)</a>',
  file: '^ZZX-(?<code>\\d{4})-(?<paper>\\d)-(?<role>QP|MS)-(?<month>JUN)(?<yy>\\d\\d)$', roles: { QP: 'qp', MS: 'ms' } };
const QP = ['ZZX GCSE Mathematics', 'Paper 1', 'The total mark for this paper is 4', '\f',
  '1    Work out 3 + 4', '', '                                                        (1)', '',
  '2    (a)   Work out 5 x 6', '', '                                                        (1)', '',
  '     (b)   Work out 9 - 2', '', '                                                        (2)', ''].join('\n');
const MS = ['Question    Answer    Mark', '1     7     B1', '2     (a)   30    B1', '      (b)   7     B2'].join('\n');
const WEB = { [Z_INDEX]: '<a href="/s/maths">Maths</a>', 'https://zz.test/s/maths': '<a href="/s/maths/spec-9999">Spec</a>',
  [Z_PAPERS]: '<a href="https://zz.test/f/q.pdf">ZZX-9999-1-QP-JUN25</a> <a href="https://zz.test/f/m.pdf">ZZX-9999-1-MS-JUN25</a>',
  [Z_QP]: QP, 'https://zz.test/f/m.pdf': MS };
const PID = 'P-ZZX-9999-2506-1';
async function flow(web, source, nopack) {
  const FETCH = require(path.join(ROOT, 'tools/lib/fetch.js')), RC = require(path.join(ROOT, 'tools/gen/regulator-chain.js')), P = require(path.join(ROOT, 'tools/gen/paper-pdfs.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'new-source-')), log = console.log;
  FETCH.stub(u => web[u] != null ? web[u] : null); P.useCache(dir); console.log = () => {};
  try {
    /* find: the source's own pages (as `node tools/import.js find ZZX` runs it) */
    const quals = [{ board: source.id, type: 'GCSE (9 to 1)', subject: 'mathematics', spec_page: '' }];
    const papers = await RC.papers({ [source.id]: source }, quals);
    const chain = { qualifications: quals, papers };
    /* the PDF's text layer, as pdftotext gives it, kept beside each fetched file (the reader reads the kept text) */
    for (const x of papers) { const f = path.join(dir, x.paper_id + (x.role === 'ms' ? '.ms' : '') + '.pdf'); await P.fetchTo(x.url, f); fs.writeFileSync(f + '.txt', fs.readFileSync(f, 'utf8')); fs.writeFileSync(f + '.txt.v', P.TEXT_RULES()); }
    /* read, split, mark scheme, guards, mint, rules, packs */
    const got = await P.read(chain, PID);
    const M = P.mintFrom([], chain, { exams: { KS4: 'GCSE' } }), c = got ? M.mint(PID, got, P.pdfText(path.join(dir, PID + '.pdf')), false) : { why: 'not read' };
    const rows = c.rows ? P.newRows(PID, got, c.rows) : [], pack = path.join(dir, 'packs');
    if (rows.length && !nopack) P.packs(pack, rows, new Map(rows.map(r => [r.id, PID])), new Map());
    const packed = fs.existsSync(pack) ? fs.readdirSync(pack).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(pack, f), 'utf8'))) : [];
    return { papers, got, why: c.why, rows, packed };
  } finally { console.log = log; FETCH.stub(null); fs.rmSync(dir, { recursive: true, force: true }); }
}
function check(r) {
  const bad = [];
  const found = r.papers.map(x => x.paper_id + ' ' + x.role + ' ' + x.url).sort().join(', ');
  if (found !== PID + ' ms https://zz.test/f/m.pdf, ' + PID + ' qp https://zz.test/f/q.pdf') bad.push('the made-up source\'s pages are not found by its entry alone: ' + (found || 'nothing'));
  if (r.why) bad.push('the made-up paper was not made: ' + r.why);
  const ids = r.rows.map(x => x.id).join(' ');
  if (ids !== 'D-' + PID + ' Q-ZZX-9999-2506-1-1 Q-ZZX-9999-2506-1-2a Q-ZZX-9999-2506-1-2b') bad.push('the made-up paper\'s ids are not the one scheme\'s: ' + ids);
  const q2b = r.rows.find(x => x.id === 'Q-ZZX-9999-2506-1-2b');
  if (!q2b || !/7/.test(q2b.answer || '') || JSON.parse(q2b.card).marks !== '2') bad.push('a part\'s answer or marks are not read from its mark scheme');
  const sent = r.packed.flatMap(p => (p.files && p.files.questions) || []).map(x => x.id).join(' ');
  if (sent !== ids || !r.packed.every(p => p.version === 1)) bad.push('the made paper is not packed for the Ledger: ' + sent);
  return bad;
}
/* THE PLANTS: each a way the pipeline or the data could go wrong, which the check must see */
const PLANTS = {
  listing: { what: 'the source\'s listing read by a pattern that misses its files', source: Object.assign({}, SOURCE, { listing: '<a data-x="(?<url>[^"]+\\.pdf)">(?<name>[^<]+)</a>' }) },
  scheme: { what: 'the mark scheme gone from its page', web: Object.assign({}, WEB, { [Z_PAPERS]: WEB[Z_PAPERS].replace(/ <a href="https:\/\/zz\.test\/f\/m\.pdf">[^<]*<\/a>/, '') }) },
  ids: { what: 'the paper read under another id (its paper group read as the year)', source: Object.assign({}, SOURCE, { file: SOURCE.file.replace('(?<paper>\\d)', '(?<paper>\\d)(?<x>)').replace('(?<yy>\\d\\d)', '(?<yy>\\d)\\d') }) },
  unpacked: { what: 'nothing packed for the Ledger', nopack: true },
  guardless: { what: 'a paper read short of its printed total taken as made', short: 'made' }
};
/* THE GUARD: the same paper printing a total its parts do not make (a question lost in the reading) is never made */
const SHORT = Object.assign({}, WEB, { [Z_QP]: QP.replace('this paper is 4', 'this paper is 5') });
function flowSync(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--flow', plant || ''], { encoding: 'utf8', maxBuffer: 1 << 24 });
  const m = /@@(.*)$/s.exec(r.stdout || ''); if (!m) throw new Error('the pipeline did not run: ' + String(r.stderr || r.stdout).slice(0, 300));
  return JSON.parse(m[1]);
}
function run(read, tracked, plant) {
  const k = plant && plant.plant, r = flowSync(k), bad = check(r);
  if (r.short !== 'refused') bad.push('a paper read short of its printed total was made (the guard did not hold)');
  /* THE ONE ENTRY POINT: the papers run reaches every source through tools/import.js, never a source's tool by itself */
  const yml = plant && plant.yml != null ? plant.yml : read('.github/workflows/papers.yml');
  ['sheets', 'drive', 'read'].forEach(st => { if (!new RegExp('node tools/import\\.js ' + st + '\\b').test(yml)) bad.push('the papers run does not ' + st + ' through tools/import.js'); });
  if (/node tools\/(?:worksheets|drive-papers)\.js|-- --(?:words|shape)/.test(yml)) bad.push('the papers run calls a source\'s tool by itself, beside tools/import.js');
  return bad;
}
module.exports = { run,
  fail: 'a new source must need only its entry in settings.json contentSources: found, read, checked, made and packed by the one pipeline',
  pass: 'a made-up source (data only, a made-up web) is found, split with its mark scheme, held by the guards, minted under the one id scheme and packed',
  breaks: Object.keys(PLANTS).map(k => ({ what: PLANTS[k].what, plant: k })).concat([{ what: 'the papers run calling the worksheet tool by itself',
    yml: require('fs').readFileSync(path.join(ROOT, '.github/workflows/papers.yml'), 'utf8').replace('node tools/import.js sheets --auto', 'node tools/worksheets.js --auto') }]) };
if (require.main === module && process.argv[2] === '--flow') {
  const P = PLANTS[process.argv[3]] || {};
  (async () => { const r = await flow(P.web || WEB, P.source || SOURCE, P.nopack);
    r.short = P.short || ((await flow(SHORT, SOURCE, true)).why ? 'refused' : 'made');
    delete r.got; process.stdout.write('@@' + JSON.stringify(r)); })().catch(e => { process.stderr.write(String(e && e.stack || e)); process.exit(1); });
}
