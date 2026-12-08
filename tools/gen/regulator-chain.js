/* @family. — tools/gen/regulator-chain.js (shape of tools/gen.js; was tools/country-papers.js) COUNTRY → PAPERS, MECHANICAL (L11, owner 30 Nov: "adding a country is the one base fact; everything
   else derives"). The one base fact is a line of data/settings/countries.json (a country and the two public registers that speak for it);
   every stage after it is read from those registers and the boards' own pages, never typed:
     1. SPECS   the government's subject-content documents (England: the DfE's gov.uk collections whose title ends "subject content",
                each publication and its PDF attachments, by the gov.uk content API);
     2. BOARDS  the qualifications the regulator lists as offered in the country (England: the Ofqual register API), of the types the
                government's documents are written for (a collection "GCSE subject content" ↔ type "GCSE (9 to 1)"; "GCE AS and A level" ↔
                "GCE A Level"), each paired with the subject document whose subject it names;
     3. PAPERS  each board's published past papers and mark schemes, found from its own listing pages (a board's layout is data in
                countries.json `boards`, never a link list) — stage 3 onwards in tools/lib/board-papers.js as each board is taught;
     4. QUESTIONS by the repeatable parser, ids reproduced exactly (tools/papers-reproduce.js compares with data/questions.json).
   Out: data/settings/curriculum/<country>/chain.json (public: titles, codes and links only; no outside text). Network answers are kept
   in .cache/country-papers/ (git-ignored) so a re-run is the same bytes; --fresh fetches again. Usage: node tools/country-papers.js england because: world:dfe */
'use strict';
const fs = require('fs'), path = require('path'), https = require('https'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const CACHE = path.join(ROOT, '.cache', 'country-papers');
const FRESH = process.argv.includes('--fresh');
const COUNTRY = process.argv.slice(2).find(a => !a.startsWith('--')) || 'england';

function get(url) {
  url = String(url).replace(/^http:/, 'https:'); /* the register keeps some boards' links as http; every board serves https */
  const file = path.join(CACHE, crypto.createHash('sha256').update(url).digest('hex').slice(0, 24));
  if (!FRESH && fs.existsSync(file)) return Promise.resolve(fs.readFileSync(file, 'utf8'));
  /* politely: one request at a time, a second apart */
  const at = get.next = Math.max(Date.now(), get.next || 0) + 1000;
  return new Promise(ok => setTimeout(ok, at - 1000 - Date.now())).then(() => new Promise((ok, bad) => {
    const go = (u, n) => https.get(u, { headers: { 'User-Agent': 'family-papers/1', Accept: 'application/json' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && n < 5) { res.resume(); return go(new URL(res.headers.location, u).href, n + 1); }
      if (res.statusCode !== 200) { res.resume(); return bad(new Error(res.statusCode + ' ' + u)); }
      let s = ''; res.setEncoding('utf8'); res.on('data', d => s += d); res.on('end', () => { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(file, s); ok(s); });
    }).on('error', bad);
    go(url, 0);
  }));
}
const json = async u => JSON.parse(await get(u));
/* WHERE A SHORT LINK POINTS (its Location, not its page): asked once, kept in the cache like any answer, at the same polite pace */
function where(url) {
  const file = path.join(CACHE, crypto.createHash('sha256').update('where ' + url).digest('hex').slice(0, 24));
  if (!FRESH && fs.existsSync(file)) return Promise.resolve(fs.readFileSync(file, 'utf8') || null);
  const at = get.next = Math.max(Date.now(), get.next || 0) + 1000;
  return new Promise(ok => setTimeout(ok, at - 1000 - Date.now())).then(() => new Promise((ok, bad) => {
    const req = https.request(url, { method: 'HEAD', headers: { 'User-Agent': 'family-papers/1' } }, res => { res.resume();
      const to = res.statusCode >= 300 && res.statusCode < 400 ? res.headers.location || '' : '';
      fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(file, to); ok(to || null); });
    req.on('error', bad); req.end();
  }));
}

/* A SUBJECT'S WORDS, the same from a DfE title and an Ofqual title: "GCSE mathematics: subject content…" and "… GCSE (9-1) in Mathematics" → "mathematics" */
/* THE QUALIFICATION'S SUBJECT: the words after its last " in " ("AQA Level 3 Advanced GCE in Further Mathematics" → "further mathematics") */
const qualSubject = t => { const x = String(t).toLowerCase().replace(/\(.*?\)/g, ' '); const i = x.lastIndexOf(' in '); return (i < 0 ? x : x.slice(i + 4)).replace(/\s+/g, ' ').trim(); };
/* THE DOCUMENT'S SUBJECT: its title less the qualification words ("GCSE mathematics: subject content and assessment objectives" → "mathematics") */
const subjectOf = t => String(t).toLowerCase().replace(/\(.*?\)/g, ' ')
  .replace(/\b(?:gcse|gce|as and a level|a level|as level|subject content|and assessment objectives|new content|and gcse)\b|[:,]/g, ' ').replace(/\s+/g, ' ').trim();
/* THE SAME SUBJECT, said two ways: whole words the title shares (2 each) or its page and attachments name (1 each: "single science"
   says biology, chemistry and physics); never by a word's first letters (physics is not physical education) */
const words = s => String(s).toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2 && !/^(and|the|for|with|level|gcse|gce|content|subject)$/.test(w));
function alike(d, subject) {
  const q = words(subject), t = new Set(words(d.subject)), sum = new Set(words(d.summary));
  let n = 0; q.forEach(w => { if (t.has(w)) n += 2; else if (sum.has(w)) n += 1; });
  return n ? n - t.size * 0.01 : 0;
}

/* ---------- 1. SPECS: the government's documents ---------- */
async function specs(c) {
  const g = c.government;
  const found = await json(g.api + '/search.json?filter_organisations=' + g.organisation + '&filter_format=document_collection&q=' + encodeURIComponent(g.query) + '&count=50&fields=title,link');
  const cols = found.results.filter(r => new RegExp(g.query + '$', 'i').test(r.title)).sort((a, b) => a.link < b.link ? -1 : 1);
  const out = [];
  for (const col of cols) {
    const cj = await json(g.api + '/content' + col.link);
    for (const d of (cj.links.documents || []).slice().sort((a, b) => a.base_path < b.base_path ? -1 : 1)) {
      const dj = await json(g.api + '/content' + d.base_path);
      const pdfs = ((dj.details && dj.details.attachments) || []).filter(a => /pdf/i.test(a.content_type || '')).map(a => a.url);
      out.push({ collection: col.title, title: dj.title, subject: subjectOf(dj.title), summary: [dj.description, (dj.details && dj.details.body || '').replace(/<[^>]+>/g, ' '), ((dj.details && dj.details.attachments) || []).map(a => a.title).join(' ')].join(' '), url: g.site + d.base_path, pdfs });
    }
  }
  return out;
}

/* ---------- 2. BOARDS: the regulator's register ---------- */
async function quals(c, docs) {
  const r = c.regulator, all = [];
  for (let page = 1; ; page++) {
    const j = await json(r.api + '?page=' + page + '&limit=10000');
    all.push(...j.results);
    if (all.length >= j.count || !j.results.length) break;
  }
  const types = Object.keys(r.types);
  return all.filter(q => q[r.offered] && /Available/i.test(q.status) && types.includes(q.type)).map(q => {
    const subject = qualSubject(q.title), col = r.types[q.type];
    const doc = docs.filter(d => d.collection === col).map(d => [alike(d, subject), d]).filter(x => x[0] > 0).sort((x, y) => y[0] - x[0])[0];
    return { number: q.qualificationNumber, board: q.organisationAcronym, type: q.type, title: q.title, subject, spec_doc: doc ? doc[1].url : '', spec_page: q.linkToSpecification || '' };
  }).sort((a, b) => a.number < b.number ? -1 : 1);
}

/* ---------- 3. PAPERS: each board's own pages ---------- */
async function papers(boards, q) {
  const BP = require('../lib/board-papers.js'), seen = new Map();
  for (const b of Object.values(boards)) {
    const subjects = new Set(q.filter(x => x.board === b.regulator && x.spec_page).map(x => x.spec_page));
    const specs = new Map();
    /* A BOARD'S SUBJECT INDEX (one page or several): the subject pages it links (`subject`), and any spec pages it links straight to */
    for (const ix of [].concat(b.index || [])) { try { const h = await get(ix);
      if (b.subject) [...h.matchAll(new RegExp(b.subject, 'g'))].forEach(m => subjects.add(new URL(m[1], ix).href));
      BP.specPages(b, h, ix).forEach(s => specs.set(s.code, s.url)); } catch (e) { console.log('  ' + b.id + ': ' + e.message); } }
    let stale = 0;
    for (const u of [...subjects].sort()) { try { BP.specPages(b, await get(u), u).forEach(s => specs.set(s.code, s.url)); } catch (e) { stale++; } }
    if (stale) console.log('  ' + b.id + ': ' + stale + ' of the register\'s links no longer answer (its subject index covers them)');
    for (const [code, url] of [...specs].sort()) {
      let html; try { html = await get(url + b.resources); } catch (e) { console.log('  ' + b.id + ' ' + code + ': no resources page (' + e.message.split(' ')[0] + ')'); continue; }
      /* A FILE ON SEVERAL PAGES: the copy on its own spec's page (the paper code begins with the page's code) is the one */
      (await BP.resolve(b, BP.files(b, html, url + b.resources), where)).forEach(f => { const k = f.paper_id + '|' + f.role, own = f.paper_id.split('-')[2].startsWith(code);
        if (!seen.has(k) || (own && !seen.get(k).own)) seen.set(k, { own, row: Object.assign({ paper_id: f.paper_id, role: f.role, url: f.url }, b.paper_id ? { name: f.name } : {}) }); });
    }
  }
  return [...seen.values()].map(x => x.row).sort((a, b) => a.paper_id < b.paper_id ? -1 : a.paper_id > b.paper_id ? 1 : a.role < b.role ? -1 : 1);
}

/* ONE PAPER UNDER ANY ID OF ITS SERIES: its spec, year, season and paper (a June paper held as 05 or 06; the paper as its cover prints it
   where a held card says, P-1SC0-2406-1H being 1SC0/1BH), so a second source never makes again a paper held under another id */
function heldKey(pid, printed) {
  const m = /^P-(?:[A-Z]+-)?([0-9A-Z]*\d[0-9A-Z]*)-(\d\d)(\d\d)-([0-9A-Z]+)$/.exec(String(pid || '')); if (!m) return '';
  const paper = /\//.test(printed || '') ? String(printed).split('/').pop() : m[4];
  return [m[1], m[2], m[3] === '05' ? '06' : m[3], paper.toUpperCase()].join('|');
}
/* the keys held: the chain's papers and the Ledger's cards (data/questions.json documents, their printed paper_code), key -> [ids] */
function heldKeys(papers, questions) {
  const out = new Map(), put = (k, id) => { if (k) (out.get(k) || out.set(k, []).get(k)).push(id); };
  papers.forEach(x => put(heldKey(x.paper_id), x.paper_id));
  let rows = []; try { rows = JSON.parse(fs.readFileSync(questions, 'utf8')); } catch (e) { /* none built: the chain alone */ }
  rows.forEach(r => { if (r.kind === 'document' && r.paper_id && r.active !== 'False') { put(heldKey(r.paper_id), r.paper_id); put(heldKey(r.paper_id, r.paper_code), r.paper_id); } });
  return out;
}

async function main() {
  const countries = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/countries.json'), 'utf8'));
  const c = countries.countries[COUNTRY];
  if (!c) throw new Error('no country ' + COUNTRY + ' in data/settings/countries.json');
  const out = path.join(ROOT, 'data/settings/curriculum', COUNTRY, 'chain.json');
  /* --board=ID: that board's papers found again from its own pages, every other line of the chain kept as it is (a new board, or one whose
     pages changed, without fetching the whole country again) */
  const only = (process.argv.find(a => a.startsWith('--board=')) || '').slice(8);
  if (only) { const b = (countries.boards || {})[only]; if (!b) throw new Error('no board ' + only + ' in data/settings/countries.json');
    /* (`as` "*": a second source of several boards' papers, each read into its own board's ids: every id it gives is its own) */
    const was = JSON.parse(fs.readFileSync(out, 'utf8')), mine = x => b.as === '*' || x.paper_id.startsWith('P-' + (b.as || b.id) + '-'), got = await papers({ [only]: b }, was.qualifications || []);
    /* A SECOND SOURCE OF ANOTHER BOARD'S TESTS (`as`: the SATs Papers Guide's copies of the STA's): it only adds a paper and role the chain lacks,
       and never a paper the chain or the Ledger already holds under another id of its series (heldKeys) */
    const had = new Set(was.papers.map(x => x.paper_id + '|' + x.role)), held = heldKeys(was.papers, path.join(ROOT, 'data/questions.json'));
    const add = b.as ? got.filter(x => mine(x) && !had.has(x.paper_id + '|' + x.role) && !held.get(heldKey(x.paper_id))?.some(h => h !== x.paper_id)) : got.filter(mine);
    was.papers = (b.as ? was.papers : was.papers.filter(x => !mine(x))).concat(add).sort((a, b) => a.paper_id < b.paper_id ? -1 : a.paper_id > b.paper_id ? 1 : a.role < b.role ? -1 : 1);
    fs.writeFileSync(out, JSON.stringify(was, null, 1) + '\n'); console.log('country-papers ' + COUNTRY + ' --board=' + only + ': ' + add.length + ' papers and mark schemes from its own pages'); return; }
  const docs = await specs(c), q = await quals(c, docs), p = await papers(countries.boards || {}, q);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const unpaired = q.filter(x => !x.spec_doc).length;
  fs.writeFileSync(out, JSON.stringify({ say: 'Generated by tools/country-papers.js from data/settings/countries.json — do not edit.', country: COUNTRY, specs: docs.map(({ summary, ...d }) => d), qualifications: q, papers: p }, null, 1) + '\n');
  /* THE TEST (owner, 30 Nov): the hand-collected list (data-private/paper-sources.json) goes only once this reproduces it, board by board */
  const hand = path.join(ROOT, 'data-private/paper-sources.json');
  if (fs.existsSync(hand)) {
    const H = JSON.parse(fs.readFileSync(hand, 'utf8')).filter(x => x.paper_id), C = new Map(p.map(x => [x.paper_id + '|' + x.role, x.url]));
    /* an older hand id names no board (P-8382-…): it is the board's own paper whose id is the same with the board put in */
    const ids = Object.values(countries.boards || {}).map(b => b.id), own = (x, b) => x.paper_id.startsWith('P-' + b + '-') ? x.paper_id : 'P-' + b + '-' + x.paper_id.slice(2);
    const boardOf = x => ids.find(b => x.paper_id.startsWith('P-' + b + '-')) || ids.find(b => C.has(own(x, b) + '|' + x.role));
    let lost = H.filter(x => !boardOf(x)).length;
    Object.values(countries.boards || {}).forEach(b => {
      const mine = H.filter(x => boardOf(x) === b.id); let same = 0, other = [], none = [];
      mine.forEach(x => { const u = C.get(own(x, b.id) + '|' + x.role); if (u === x.url) same++; else (u ? other : none).push(x.paper_id + ' ' + x.role); });
      lost += none.length;
      console.log('  ' + b.id + ': of ' + mine.length + ' hand-listed files, ' + same + ' found at the same address, ' + other.length + ' at another of the board\'s own (' + other.slice(0, 4).join(', ') + '), ' + none.length + ' not found' + (none.length ? ' (' + none.slice(0, 4).join(', ') + ')' : ''));
    });
    /* EVERY HAND-LISTED FILE FOUND: the hand list has done its job and goes, by itself (owner, 30 Nov: no manual steps) */
    if (!lost && H.length) { fs.unlinkSync(hand); console.log('  the hand list is reproduced in full (' + H.length + ' files): data-private/paper-sources.json deleted'); }
  }
  console.log('country-papers ' + COUNTRY + ': ' + docs.length + ' subject documents, ' + q.length + ' qualifications from ' + new Set(q.map(x => x.board)).size + ' boards (' + unpaired + ' with no subject document named alike); ' + p.length + ' papers and mark schemes from the boards\' own pages');
}
/* A SHAPE OF tools/gen.js: its card's `args` (and any given after the file on gen.js's line) are this reader's own words, as process.argv. */
const shape_ = async () => { await main(); return null; };
module.exports = Object.assign(shape_, { subjectOf, qualSubject, alike, heldKey, heldKeys });
