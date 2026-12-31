/* @family. — tools/gen/board-sitemaps.js (shape of tools/gen.js; was tools/board-crawl.js) A BOARD'S PAPERS, FOUND WITHOUT A PERSON (L11, owner 30 Nov: "the design must not need a person to find
   websites"). Nothing here names a board, a site or a file grammar:
     1. BOARDS   the regulator's register (data/curriculum/<country>/chain.json `qualifications`, from its public API): each
                 board's site is the address its qualifications' links most often point at.
     2. PAGES    the site's own sitemap (robots.txt `Sitemap:` lines, else /sitemap.xml; indexes followed), every page on it fetched.
     3. LINKS    every PDF a page names (a link, or an address in the page's data), with the words beside it.
     4. LEARNED  from known examples (papers we already hold, with their paper ids, and their files): which words mark a question paper
                 or a mark scheme among a page's links, and how a paper's cover prints its code, paper and series. Only links carrying those
                 words are opened; the cover says which paper it is.
     5. ANY BOARD (owner, 1 Dec): a board with too few known papers learns from every board's examples pooled, and reads any code its
                 covers print, so a new board needs no code. Pages its robots.txt disallows are not fetched; a page that lists its files
                 through a search service (its key in the page) is not read but logged as unreachable, with the reason.
   6. ELSEWHERE  public pages off the board's site that link its PDFs (the register's government subject pages, other boards' pages),
                 robots.txt honoured; a PDF is the board's by the host it sits on.
   Out: data/curriculum/<country>/crawled.json [{ paper_id, role, url }], `report` per board (reachable, found, converted,
   unreachable with the reason), and how it compares with the papers already found.
   Usage: node tools/gen.js <the crawled.json card> -- [country] [--board=OCR] [--pages=N] because: world:dfe */
'use strict';
const fs = require('fs'), path = require('path'), https = require('https'), http = require('http'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const COUNTRY = process.argv.slice(2).find(a => !a.startsWith('--')) || 'england';
const CACHE = path.join(ROOT, '.cache'), PAGES = path.join(CACHE, 'crawl'), PDFS = path.join(CACHE, 'papers');

function get(url, binary, hops = 5) {
  return new Promise((ok, no) => {
    const r = (/^http:/i.test(url) ? http : https).get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (family-papers)' }, timeout: 60000 }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops) { res.resume(); return get(new URL(res.headers.location, url).href, binary, hops - 1).then(ok, no); }
      if (res.statusCode !== 200) { res.resume(); return no(new Error(String(res.statusCode))); }
      const b = []; res.on('data', d => b.push(d)); res.on('end', () => ok(binary ? Buffer.concat(b) : Buffer.concat(b).toString('utf8')));
    });
    r.on('timeout', () => r.destroy(new Error('timeout'))); r.on('error', no);
  });
}
const hash = s => crypto.createHash('sha1').update(s).digest('hex');
/* a page is kept a day; a PDF for good */
async function page(url) {
  const f = path.join(PAGES, hash(url) + '.html');
  if (fs.existsSync(f) && Date.now() - fs.statSync(f).mtimeMs < 864e5) return fs.readFileSync(f, 'utf8');
  const h = await get(url); fs.mkdirSync(PAGES, { recursive: true }); fs.writeFileSync(f, h); return h;
}
async function pdf(url, name) {
  const f = path.join(PDFS, name || hash(url) + '.pdf');
  if (!fs.existsSync(f)) { const b = await get(url, true); fs.mkdirSync(PDFS, { recursive: true }); fs.writeFileSync(f, b); }
  return f;
}
const cover = f => require('../lib/pdf-text.js').pdftotext(f, ['-l', '3', '-layout'], { quiet: true, stdio: ['ignore', 'pipe', 'ignore'] });
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k], k); } catch (e) { /* a page or file that does not answer is passed over */ } } })); }

/* ---------- 1. BOARDS: their sites, from the register's links ---------- */
function sites(chain) {
  const by = {};
  chain.qualifications.forEach(q => { try { const o = new URL(q.spec_page).origin.replace(/^http:/, 'https:'); (by[q.board] = by[q.board] || {})[o] = (by[q.board][o] || 0) + 1; } catch (e) { /* no link */ } });
  return Object.entries(by).map(([board, o]) => ({ board, site: Object.entries(o).sort((a, b) => b[1] - a[1])[0][0] }));
}

/* ---------- 2. PAGES: the site's own sitemap, less what its robots.txt disallows ---------- */
/* the Disallow lines of the `User-agent: *` group: a path starting with one is not fetched */
function disallowed(robots) {
  const out = []; let star = false, inGroup = false;
  String(robots).split(/\r?\n/).forEach(l => {
    const m = /^\s*([a-z-]+)\s*:\s*(.*?)\s*(?:#.*)?$/i.exec(l); if (!m) return; const k = m[1].toLowerCase();
    if (k === 'user-agent') { if (!inGroup) star = false; inGroup = true; if (m[2] === '*') star = true; return; }
    inGroup = false; if (k === 'disallow' && star && m[2]) out.push(m[2]);
  });
  return out;
}
const allowedBy = rules => u => { let p; try { const x = new URL(u); p = x.pathname + x.search; } catch (e) { return false; }
  return !rules.some(r => { const re = new RegExp('^' + r.replace(new RegExp(require('../lib/patterns.js').REGEX_SPECIAL.source, 'g'), '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$')); return re.test(p); }); };
const robotsOf = new Map();
async function robots(origin) {
  if (!robotsOf.has(origin)) { let t = ''; try { t = await get(origin + '/robots.txt'); } catch (e) { /* none: all allowed */ } robotsOf.set(origin, { text: t, ok: allowedBy(disallowed(t)) }); }
  return robotsOf.get(origin);
}
/* a page that fills its file list from a search service, its key in the page, is not read (that service is not ours to call) */
const SEARCH = [['Algolia', /algolia/i], ['Coveo', /coveo/i], ['Elastic App Search', /search-elastic|elastic-app-search|swiftype/i], ['Bloomreach', /bloomreach|brxm/i]];
const searchService = html => (SEARCH.find(([, re]) => re.test(html)) || [])[0];
async function sitemap(site) {
  const r = await robots(site);
  let roots = [...r.text.matchAll(/^sitemap:\s*(\S+)/gim)].map(m => m[1]);
  if (!roots.length) roots = [site + '/sitemap.xml'];
  const seen = new Set(), pages = new Set(), todo = [...roots];
  while (todo.length) {
    const u = todo.shift(); if (seen.has(u) || seen.size > 200) continue; seen.add(u);
    let x; try { x = await get(u); } catch (e) { continue; }
    const locs = [...x.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1].replace(/&amp;/g, '&'));
    (/<sitemapindex/i.test(x) ? todo : null) ? locs.forEach(l => todo.push(l)) : locs.filter(l => !/\.pdf$/i.test(l)).forEach(l => pages.add(l));
  }
  return [...pages].filter(r.ok);
}

/* ---------- 3. LINKS: every PDF a page names, with the words beside it ---------- */
function links(html, base) {
  const s = html.replace(/\\u002F/gi, '/').replace(/\\\//g, '/').replace(/\\"/g, '"'), out = [];
  for (const m of s.matchAll(/(?:href="|"url":"|"href":")([^"\s]+?\.pdf(?:\?[^"\s]*)?)"/gi)) {
    let url; try { url = new URL(m[1].replace(/&amp;/g, '&'), base).href; } catch (e) { continue; }
    const after = s.slice(m.index, m.index + 400).replace(/<[^>]+>/g, ' '), before = s.slice(Math.max(0, m.index - 300), m.index).replace(/<[^>]+>/g, ' ');
    const named = /"originalFilename":"([^"]+)"[^{}]{0,300}$/.exec(s.slice(Math.max(0, m.index - 400), m.index));
    out.push({ url, label: ((named ? named[1] : '') + ' ' + after.replace(/^[^>]*>/, '').slice(0, 160) + ' ' + url.split('/').pop()).replace(/\s+/g, ' '), before });
  }
  return out;
}
const tokens = s => new Set(String(s).toLowerCase().split(/[^a-z]+/).filter(t => t.length > 1));

/* ---------- 4. LEARNED: the words that mark a role; how a cover prints a paper ---------- */
function learnWords(examples, all) {
  /* a word is a role's mark when most of that role's own links carry it and few other links do */
  const share = (set, t) => set.filter(x => x.tok.has(t)).length / Math.max(1, set.length);
  const marks = {};
  ['qp', 'ms', 'insert'].forEach(role => {
    const mine = examples.filter(x => x.role === role), rest = all.filter(x => !examples.some(e => e.url === x.url && e.role === role));
    const cand = new Set(); mine.forEach(x => x.tok.forEach(t => cand.add(t)));
    marks[role] = [...cand].map(t => [t, share(mine, t), share(rest, t)]).filter(([, a, b]) => a >= 0.5 && a >= 3 * b).map(([t]) => t);
  });
  return marks;
}
const MONTHS = require('../lib/month-names.js').map(m => m.slice(0, 3).toLowerCase());
function learnCover(examples) {
  /* how the code and paper sit together on a cover ("H556/01", "8463/1H"), and which series each printed month belongs to */
  const seps = {}, series = {};
  examples.forEach(e => {
    const [, , code, yymm, paper] = e.paper_id.split('-'), t = e.text;
    const m = new RegExp(code.replace(/[^A-Z0-9]/gi, '') + '([^A-Z0-9\\n]{1,3})' + paper + '\\b', 'i').exec(t); if (m) seps[m[1]] = (seps[m[1]] || 0) + 1;
    const yy = yymm.slice(0, 2), d = new RegExp('\\b(' + MONTHS.join('|') + ')[a-z]*\\s+20' + yy + '\\b', 'i').exec(t);
    if (d) { const k = d[1].toLowerCase(); (series[k] = series[k] || {})[yymm.slice(2)] = (series[k][yymm.slice(2)] || 0) + 1; }
  });
  const best = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return { seps: best(seps), series: Object.fromEntries(Object.entries(series).map(([k, v]) => [k, best(v)[0]])) };
}
/* A COVER'S BARCODE, where its words do not say the paper (AQA): "*206G8145/1B/A*" (year 20, month 6, code 8145, paper 1B, variant A)
   or "*JUN217408101*" (June 21, code 7408, paper 1, then the page 01). The month is read as the learned series reads a printed month. */
function readBarcode(text, board, codes, learned) {
  for (const m of text.matchAll(/[*G](\d\d)(\d{1,2})G([0-9A-Z]{3,6})\/([0-9][0-9A-Z]{0,2})(?:\/([A-Z]))?\*/gi)) {
    const code = m[3].toUpperCase(), mm = learned.series[MONTHS[+m[2] - 1]] || String(m[2]).padStart(2, '0');
    if (codes.has(code)) return 'P-' + board + '-' + code + '-' + m[1] + mm + '-' + (m[4] + (m[5] || '')).toUpperCase();
  }
  for (const m of text.matchAll(/\*([A-Z]{3})(\d\d)([0-9A-Z]{6,12})\*/gi)) {
    const mm = learned.series[m[1].toLowerCase()], rest = m[3].toUpperCase(); if (!mm || !/01$/.test(rest)) continue;
    const code = [...codes].filter(c => rest.startsWith(c) && rest.length > c.length + 2).sort((a, b) => b.length - a.length)[0];
    if (code) return 'P-' + board + '-' + code + '-' + m[2] + mm + '-' + rest.slice(code.length, -2);
  }
  return null;
}
function readCover(text, board, codes, learned) {
  return readWords(text, board, codes, learned) || readBarcode(text, board, codes, learned);
}
function readWords(text, board, codes, learned) {
  for (const sep of learned.seps) {
    const q = sep.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    /* a code with a variant letter between ("8464/C/1H" for our 8464C) is read first, then the plain "code/paper" */
    const hits = [...text.matchAll(new RegExp('\\b([A-Z0-9]{3,6})' + q + '([A-Z])' + q + '([0-9][0-9A-Z]{0,2})\\b', 'g'))].map(m => [m[0], m[1] + m[2], m[3]])
      .concat([...text.matchAll(new RegExp('\\b([A-Z0-9]{3,6})' + q + '([0-9][0-9A-Z]{0,2}|[A-Z][0-9A-Z]{0,2})\\b', 'g'))].map(m => [m[0], m[1], m[2]]));
    for (const m of hits) {
      if (!codes.has(m[1])) continue;
      const d = new RegExp('\\b(' + MONTHS.join('|') + ')[a-z]*\\s+(20\\d\\d)\\b', 'i').exec(text); if (!d) return null;
      const mm = learned.series[d[1].toLowerCase()]; if (!mm) return null;
      return 'P-' + board + '-' + m[1] + '-' + d[2].slice(2) + mm + '-' + m[2];
    }
  }
  return null;
}

async function main() {
  const dir = path.join(ROOT, 'data/curriculum', COUNTRY), chain = JSON.parse(fs.readFileSync(path.join(dir, 'chain.json'), 'utf8'));
  /* the id our paper ids already use for a board: the one its register name contains */
  const segs = [...new Set(chain.papers.map(p => p.paper_id.split('-')[1]))], idOf = b => segs.find(s => b.toUpperCase().split(/\s+/).includes(s)) || b.toUpperCase().split(/\s+/).pop();
  const known = new Map(chain.papers.map(p => [p.url, p]));
  const cached = u => { const k = known.get(u); return k && k.paper_id + (k.role === 'qp' ? '' : '.' + k.role) + '.pdf'; };
  const out = [], missed = [], report = {};
  /* every board's pages first, so that one with few examples learns from all of them */
  const boards = [];
  for (const { board, site } of sites(chain)) {
    const bid = idOf(board); if (arg('board') && arg('board') !== bid) continue;
    const rep = report[bid] = { site, pages: 0, reachable: 0, pdfs: 0, found: 0, converted: 0, unreachable: {} };
    const away = (why, n = 1) => { rep.unreachable[why] = (rep.unreachable[why] || 0) + n; };
    let pages = [];
    try { pages = (await sitemap(site)).slice(0, Number(arg('pages')) || Infinity); } catch (e) { away('sitemap: ' + e.message); }
    if (!pages.length) away('no pages in its sitemap that robots.txt allows');
    rep.pages = pages.length;
    const found = new Map();
    await pool(pages, 8, async u => {
      let h; try { h = await page(u); } catch (e) { away('page: HTTP ' + e.message); return; }
      rep.reachable++; const ls = links(h, u), svc = !ls.length && searchService(h);
      if (svc) away('file list served by ' + svc + ' (a search service, not called)');
      ls.forEach(l => { if (!found.has(l.url)) found.set(l.url, l); });
    });
    const all = [...found.values()].map(l => Object.assign(l, { tok: tokens(l.label) }));
    rep.pdfs = all.length;
    boards.push({ bid, site, pages, found, all, rep, examples: all.filter(l => known.has(l.url) && known.get(l.url).paper_id.startsWith('P-' + bid + '-')).map(l => Object.assign({}, l, known.get(l.url))) });
  }
  /* PAGES ELSEWHERE (owner, 1 Dec): public pages not on a board's site that link its PDFs -- the government's subject documents the
     register names, and every other board's pages -- read where their robots.txt allows. A PDF is a board's when it sits on the
     board's own site or on a host its known papers sit on. */
  const elsewhere = new Map();
  await pool([...new Set(chain.qualifications.map(q => q.spec_doc).filter(Boolean))], 6, async u => {
    if (!(await robots(new URL(u).origin)).ok(u)) return;
    links(await page(u), u).forEach(l => elsewhere.set(l.url, l));
  });
  boards.forEach(b => b.all.forEach(l => elsewhere.has(l.url) || elsewhere.set(l.url, l)));
  boards.forEach(b => {
    const hosts = new Set([new URL(b.site).host].concat(chain.papers.filter(p => p.paper_id.startsWith('P-' + b.bid + '-')).map(p => { try { return new URL(p.url).host; } catch (e) { return ''; } })));
    let n = 0;
    elsewhere.forEach((l, u) => { let h; try { h = new URL(u).host; } catch (e) { return; } if (hosts.has(h) && !b.found.has(u)) { const x = Object.assign({}, l, { tok: tokens(l.label) }); b.found.set(u, x); b.all.push(x); n++; } });
    b.rep.elsewhere = n; b.rep.pdfs = b.all.length;
  });
  const pooled = boards.flatMap(b => b.examples);
  for (const { bid, site, pages, found, all, rep, examples: own } of boards) {
    /* too few of its own: every board's examples teach it (a paper/mark-scheme word and a cover's print are much alike across boards) */
    const examples = own.length >= 10 ? own : pooled;
    if (examples.length < 10) { console.log(bid + ' (' + site + '): ' + pages.length + ' pages, ' + all.length + ' PDFs: too few examples anywhere to learn from'); rep.unreachable['too few examples to learn from'] = 1; continue; }
    const words = learnWords(examples, own.length >= 10 ? all : boards.flatMap(b => b.all));
    /* the covers of known papers teach how a cover prints a paper */
    const sample = examples.filter((_, i) => i % Math.max(1, Math.floor(examples.length / 200)) === 0);
    await pool(sample, 6, async e => { if (!e.text) e.text = cover(await pdf(e.url, cached(e.url))); });
    const learned = learnCover(sample.filter(e => e.text));
    /* its known codes; none known (a new board): any code its covers print */
    const kc = chain.papers.filter(p => p.paper_id.startsWith('P-' + bid + '-')).map(p => p.paper_id.split('-')[2]);
    const codes = kc.length ? new Set(kc) : { has: c => /\d/.test(c) };
    const roles = Object.keys(words).filter(r => words[r].length), cand = all.filter(l => roles.some(r => words[r].some(t => l.tok.has(t))));
    let read = 0;
    await pool(cand, 6, async l => {
      const role = roles.map(r => [r, words[r].filter(t => l.tok.has(t)).length]).sort((a, b) => b[1] - a[1])[0][0];
      if (!(await robots(new URL(l.url).origin)).ok(l.url)) { rep.unreachable['PDF disallowed by its robots.txt'] = (rep.unreachable['PDF disallowed by its robots.txt'] || 0) + 1; return; }
      let f; try { f = await pdf(l.url, cached(l.url)); } catch (e) { (rep.unreachable['PDF: HTTP ' + e.message] = (rep.unreachable['PDF: HTTP ' + e.message] || 0) + 1); return; }
      const head = cover(f), id = readCover(head, bid, codes, learned); read++;
      if (!cached(l.url)) fs.unlinkSync(f); /* only its cover was wanted: a file not already kept is not kept */
      if (id) out.push({ paper_id: id, role, url: l.url }); else if (known.has(l.url)) missed.push({ url: l.url, why: 'cover not read', code: (head.match(new RegExp('.{0,20}' + known.get(l.url).paper_id.split('-')[2].replace(/[A-Z]$/, '') + '.{0,20}')) || [''])[0], date: (head.match(new RegExp('.{0,20}\\b(' + MONTHS.join('|') + ')[a-z]*\\s+20\\d\\d.{0,10}', 'i')) || [''])[0] });
    });
    /* BOTH FACTS KEPT (ids never change): where a known file's cover prints another id (its printed series, "June 2020", for the
       November 2020 sitting the board lists; the board's own paper code, "LH", for our "1H"), the printed id is stored as an alias
       of the known one. What a known file teaches about a code's printed parts (series, paper) maps printed ids of unknown files too. */
    const segMap = new Map();
    out.forEach(x => { const k = known.get(x.url); if (!k || k.paper_id === x.paper_id) return; const a = x.paper_id.split('-'), b = k.paper_id.split('-'); if (a[2] !== b[2]) return;
      if (a[3] !== b[3]) segMap.set(a[2] + '|s|' + a[3], b[3]); if (a[4] !== b[4]) segMap.set(a[2] + '|p|' + a[4], b[4]); });
    out.forEach(x => { if (!x.paper_id.startsWith('P-' + bid + '-')) return; const k = known.get(x.url), a = x.paper_id.split('-');
      const id = k && k.role === x.role ? k.paper_id : [a[0], a[1], a[2], segMap.get(a[2] + '|s|' + a[3]) || a[3], segMap.get(a[2] + '|p|' + a[4]) || a[4]].join('-');
      if (id !== x.paper_id) { x.printed_id = x.paper_id; x.paper_id = id; } });
    { const ok = new Set(require('../lib/paper-names.js').kept(out.concat(chain.papers))); for (let i = out.length - 1; i >= 0; i--) if (!ok.has(out[i])) out.splice(i, 1); } /* (no file that is no paper of its own: tools/lib/paper-names.js) */
    const mine = out.filter(x => x.paper_id.startsWith('P-' + bid + '-')), have = chain.papers.filter(p => p.paper_id.startsWith('P-' + bid + '-'));
    /* each known paper not found again, and the step that lost it */
    const opened = new Set(cand.map(l => l.url));
    have.forEach(p => { if (!found.has(p.url)) missed.push({ url: p.url, paper_id: p.paper_id, why: 'not linked from any sitemap page' }); else if (!opened.has(p.url)) missed.push({ url: p.url, paper_id: p.paper_id, why: 'label has no marker word', label: found.get(p.url).label }); });
    const got = new Set(mine.flatMap(x => [x.paper_id, x.printed_id].filter(Boolean).map(i => i + '|' + x.role))), same = have.filter(p => got.has(p.paper_id + '|' + p.role)).length;
    /* a board with nothing found says at which step it was lost */
    if (!mine.length) rep.unreachable[!cand.length ? 'no PDF label carries a learned paper/mark-scheme word' : 'no opened cover (' + cand.length + ') read as a paper'] = 1;
    rep.found = new Set(mine.map(x => x.paper_id + '|' + x.role)).size;
    /* converted: found papers the parser reads (tools/paper-parse.js, papers.yml): those with both a question paper and a mark scheme */
    const roles2 = new Map(); mine.forEach(x => roles2.set(x.paper_id, (roles2.get(x.paper_id) || new Set()).add(x.role)));
    rep.converted = [...roles2.values()].filter(r => r.has('qp') && r.has('ms')).length;
    console.log(bid + ' (' + site + '): ' + pages.length + ' pages, ' + all.length + ' PDFs; learned ' + JSON.stringify(words) + ', covers ' + JSON.stringify(learned) + '; ' + cand.length + ' opened, ' + mine.length + ' papers read; of ' + have.length + ' already found, ' + same + ' found again');
  }
  console.log('\nboard | pages reachable/listed | PDFs (of them from pages elsewhere) | found | converted | unreachable');
  Object.entries(report).forEach(([b, r]) => console.log([b, r.reachable + '/' + r.pages, r.pdfs + ' (' + (r.elsewhere || 0) + ')', r.found, r.converted, Object.entries(r.unreachable).map(([k, v]) => k + ' x' + v).join('; ') || '-'].join(' | ')));
  out.sort((a, b) => (a.paper_id + a.role < b.paper_id + b.role ? -1 : 1));
  fs.writeFileSync(path.join(dir, 'crawled.json'), JSON.stringify({ say: 'Generated by tools/board-crawl.js — do not edit.', report, papers: out, missed }, null, 1) + '\n');
}
/* A SHAPE OF tools/gen.js: its card's `args` (and any given after the file on gen.js's line) are this reader's own words, as process.argv. */
const shape_ = async () => { await main(); return null; };
module.exports = Object.assign(shape_, { disallowed, allowedBy, searchService, sites, links, learnWords, learnCover, readCover });
