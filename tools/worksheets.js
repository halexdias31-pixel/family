#!/usr/bin/env node
/* @family. — tools/worksheets.js WORKSHEETS FROM A PUBLISHER'S INDEX, BY ITS LAYOUT (data/settings/sources.json, kind worksheet; owner, 7 Dec: a source is data).
   Reads each source's index once, each row's title, sheet PDF, solutions PDF and its grade by the layout, and writes the papers pipeline's
   list (data/settings/curriculum/england/worksheets.json, git-ignored): a qp and an ms entry per sheet not yet held, each with its card. The
   reader (tools/gen/paper-pdfs.js) does the rest, as for any paper. No site has code of its own here.
     node tools/worksheets.js                              list each source's sheets not held (a held sheet's name may be spelled otherwise
                                                            than the index spells it, so nothing is read on a list alone)
     node tools/worksheets.js --only "<title>|<title>…"    read these titles, held or not
     node tools/worksheets.js --auto [--pack <dir>]        read every sheet not held of each `auto` source, and its `days` (dated sets): a
                                                            pack of their set cards for the Ledger (the papers run sends it)
     node tools/worksheets.js --days                       the dated sets only: how many each series has and how many are held */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data/settings/curriculum/england/worksheets.json');
const slug = s => String(s).toLowerCase().replace(/&/g, 'and').normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const text = s => String(s).replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&nbsp;/g, ' ').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const flat = s => slug(s).replace(/-(and|the|of|a|with|in|form|to)-/g, '-');
/* ONE SOURCE'S ROWS: [{ title, sheet, solutions, grade }] in the index's order */
function rows(L, html) {
  const out = [], seen = new Set();
  for (const m of html.matchAll(new RegExp(L.row, 'g'))) {
    /* by `fields` (a pattern each on the row; a `page` is the sheet's own page, its PDFs read there by follow) */
    if (L.details) { const F = k => L.details[k] ? ((new RegExp(L.details[k]).exec(m[1]) || [])[1] || '') : '', title = text(F('title')).replace(/[\s:–-]+$/, '');
      const r = { title, sheet: F('sheet'), solutions: F('solutions'), page: F('page'), board: L.board || '', card: L.card };
      if (/\.pdf$/i.test(r.page)) { r.sheet = r.sheet || r.page.replace(/^http:/, 'https:'); r.page = ''; } /* a row whose page is its PDF itself */
      if (!title || !(r.sheet || r.page) || seen.has(title)) continue; seen.add(title); out.push(r); continue; }
    const cells = [...m[1].matchAll(new RegExp(L.cell, 'g'))].map(c => c[1]);
    const title = text(cells[L.cells.title] || ''), link = i => ((new RegExp(L.link).exec(cells[i] || '') || [])[1] || '');
    if (!title || !link(L.cells.sheet) || seen.has(title)) continue; seen.add(title);
    out.push({ own: title, title: L.tag ? title + ' (' + L.tag + ')' : title, sheet: link(L.cells.sheet), solutions: link(L.cells.solutions), board: L.board || '', card: L.card });
  }
  /* its own grade: blocks in order, highest first, a block ending where A-to-Z starts again */
  if (L.grade && L.grade.blocks === 'alphabetical') { let g = L.grade.top; out.forEach((r, i) => { if (i && (r.own || r.title).toLowerCase() < (out[i - 1].own || out[i - 1].title).toLowerCase()) g--; r.grade = g; }); }
  return out;
}
/* A SOURCE'S INDEX PAGES: `index` is a page or a list of them; a page is its url, or { url, tag, and any of row/cell/cells/link/grade of its
   own }, the source's patterns standing for what it leaves out. A tag marks the page's sheets (title "<title> (<tag>)", so its id and name
   are its own beside a same-named sheet of another page) */
function pages(L) {
  return [].concat(L.index).map(p => typeof p === 'string' ? { url: p } : p).map(p => Object.assign({}, L, p, { tag: p.tag || '', board: p.board || L.board || '',
    /* the page's exam board (its `board`) rides on each sheet's card in the one exam-board detail past papers use (exam_board), so Find offers the board as a step */
    card: Object.assign({}, L.card, p.card, (p.board || L.board) ? { exam_board: p.board || L.board } : {}) }));
}
/* A SET'S IDENTITY IS PUBLISHER + TOPIC + EXAM BOARD (+ EDITION) (owner, 21 Dec: 1st Class Maths prints AQA and Edexcel sheets of one topic;
   the Edexcel import was refused when its parts were compared with rows held under the same id that were another sheet: a hand import of
   an older or other board's copy (a Drive file), or another publisher's sheet filed under the id). A sheet's id is W-<source>-<title>[-<tag>]
   as always, so every set already live keeps its id; but where a set is held under that id from ANOTHER origin (its card's source_url not on
   this publisher's site, or naming another board or company), the new sheet is never compared with it: it takes its board in its id
   (W-1CM-rotations-edexcel), then an edition number (-2, -3) if that too is taken by another origin. `lib` is data/questions.json's rows. */
function idOf(L, r, lib) {
  const base = 'W-' + L.id + '-' + slug(r.title), site = hostOf(L.url || [].concat(L.index).map(p => p.url || p)[0]), docs = new Map();
  (lib || []).forEach(x => { if (x.kind === 'document' && x.paper_id) docs.set(x.paper_id, x); });
  const ours = id => { const d = docs.get(id); return !d || clashOf(d, L, r, site) === ''; };
  if (ours(base)) return base;
  const b = slug(r.board || ''), withBoard = b && !base.endsWith('-' + b) ? base + '-' + b : base;
  if (withBoard !== base && ours(withBoard)) return withBoard;
  for (let n = 2; ; n++) if (ours(withBoard + '-' + n)) return withBoard + '-' + n;
}
const hostOf = u => (/^https?:\/\/(?:www\.)?([^/]+)/i.exec(String(u || '')) || [])[1] || '';
/* WHY A HELD SET IS NOT THIS SHEET: '' when it is (or may be) the same; else 'board' (it names another exam board), 'publisher' (another
   company's sheet), or 'edition' (a copy from elsewhere: a hand import whose words may differ). Read by the reader's guard too. */
function clashOf(d, L, r, site) {
  if (d.company && L.company && d.company !== L.company) return 'publisher';
  if (d.exam_board && r.board && d.exam_board !== r.board) return 'board';
  const h = hostOf(d.source_url);
  if (h && site && h !== site) return 'edition';
  return '';
}
/* EACH SHEET ONCE: a row whose sheet PDF an earlier row (any page of the source) already gave is the same sheet, not imported again */
function once(R) { const seen = new Set(); return R.filter(r => !r.sheet || (!seen.has(r.sheet) && seen.add(r.sheet))); }
/* A SHEET'S OWN PAGE: its PDFs read by the layout's `page` patterns (an absolute link, http as https) */
function pageLinks(L, html) {
  const at = k => ((new RegExp(L.page[k]).exec(html) || [])[1] || '').replace(/^http:/, 'https:');
  return { sheet: at('sheet'), solutions: at('solutions') };
}
/* POLITE: the one fetcher (tools/lib/fetch.js), one request at a time, the source's delay apart; nothing kept but what is asked */
function getter(delay) {
  const F = require('./lib/fetch.js').fetcher({ delay: delay || 5 });
  return (url, file) => file ? F.to(url, file) : F.text(url);
}

/* DATED SETS (a source's `days`): a listing read in order, a printed date ("1st January", "Jan 1", "1st Sept") setting the day and each PDF
   link after it belonging to that day, its words naming the series */
const MONTHS = require('./lib/month-names.js');
const MON = MONTHS.map(m => m.slice(0, 3) + '(?:' + m.slice(3).split('').map((c, i, a) => a.slice(0, i + 1).join('')).reverse().join('|') + ')?').join('|');
const DATE = new RegExp('(\\d{1,2})(?:st|nd|rd|th)?\\s+(' + MON + ')\\b|\\b(' + MON + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b', 'g');
const mmdd = d => String(MONTHS.findIndex(m => m.slice(0, 3) === (d[2] || d[3]).slice(0, 3)) + 1).padStart(2, '0') + String(+(d[1] || d[4])).padStart(2, '0');
const validDay = k => { const m = +k.slice(0, 2), d = +k.slice(2); return d >= 1 && d <= [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; };
function readListing(html) {
  const out = [], tok = /<a\s[^>]*href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>|([^<]+)/g;
  let day = null, m;
  /* every tag but a link goes, so a date the page splits across spans ("1</span><span>8th August") reads whole */
  const body = html.replace(new RegExp(require('./lib/patterns.js').SCRIPT_STYLE_BLOCK.source, 'g'), '').replace(/<(?!\/?a[\s>])[^>]*>/g, '');
  while ((m = tok.exec(body))) {
    if (m[3]) { let d, last = null; DATE.lastIndex = 0; while ((d = DATE.exec(m[3]))) last = d; if (last) day = mmdd(last); continue; }
    const words = text(m[2]).replace(/&#8211;|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    if (day) out.push({ day, words, url: m[1].replace(/^http:/, 'https:') });
  }
  return out;
}
/* ONE LISTING PAGE'S DAYS: { code: { series, page, days: { MMDD: { sheet, answers } } } }, the first link printed for a day winning;
   `listing` and `answerPages` are the pages' html (the listing's answer pages found on it by the layout's `answers` pattern) */
function daysOf(D, P, listing, answerPages) {
  const out = {}, put = (l, role0) => P.series.forEach(s => {
    const isAns = (s.answers || []).includes(l.words); if (!isAns && !(s.words || [s.name]).includes(l.words)) return; if (!validDay(l.day)) return;
    const S = out[s.code] = out[s.code] || { series: s, page: P, days: {} }, d = S.days[l.day] = S.days[l.day] || {}, role = isAns ? 'answers' : role0;
    if (!d[role]) d[role] = l.url; });
  readListing(listing).forEach(l => put(l, 'sheet'));
  answerPages.forEach(h => readListing(h).forEach(l => put(l, 'answers')));
  return out;
}
/* EACH DAY'S SET CARD, under the layout's id and name */
function dayCards(L, all) {
  const D = L.days, out = [];
  Object.entries(all).forEach(([code, S]) => Object.keys(S.days).sort().forEach(day => { const d = S.days[day]; if (!d.sheet) return;
    const id = D.id.replace('{code}', code).replace('{mmdd}', day), date = (+day.slice(2)) + ' ' + MONTHS[+day.slice(0, 2) - 1];
    out.push(Object.assign({ row_id: 'D-' + id, paper_id: id, kind: 'document', name: D.name.replace('{series}', S.series.name).replace('{date}', date) }, D.card, S.page.card,
      S.series.tier ? { tier: S.series.tier } : {}, { source_url: d.sheet, description: d.answers ? 'Answers (marked by eye): ' + d.answers : 'No answer sheet published' })); }));
  return out;
}
/* HELD SETS: a day whose id the library has, or whose name a held set of the source carries (matched by content, never made twice) */
function heldDays(L, lib) {
  const ids = new Set(), names = new Set(), pre = L.days.id.split('{')[0];
  lib.forEach(r => { if (r.kind === 'document' && String(r.paper_id || '').startsWith(pre)) { ids.add(r.paper_id); names.add(String(r.name)); } });
  return c => ids.has(c.paper_id) || names.has(c.name);
}
function readDays(L, get) {
  let all = {};
  L.days.pages.forEach(P => { const h = get(P.url), ans = [...new Set([...h.matchAll(new RegExp(L.days.answers, 'g'))].map(m => m[1].replace(/^http:/, 'https:')))];
    const pages = ans.map(u => { try { return get(u); } catch (e) { console.log('  answers page not read: ' + u); return ''; } });
    Object.assign(all, daysOf(L.days, P, h, pages)); });
  return all;
}

/* HELD: a sheet whose id or name the library has (its held sheets' names, spelling aside) */
function held(L) {
  const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')), ids = new Set(), names = new Set();
  all.forEach(r => { if (String(r.paper_id || '').startsWith('W-' + L.id + '-')) { ids.add(r.paper_id); if (r.kind === 'document' && r.name) names.add(flat(r.name)); if (r.worksheet) names.add(flat(r.worksheet)); } });
  return r => { const id = idOf(L, r, all); return ids.has(id) || (id === 'W-' + L.id + '-' + slug(r.title) && names.has(flat(r.title))); };
}
function main(argv) {
  const S = { sources: require('./lib/sources.js').load().worksheets() };
  const oi = argv.indexOf('--only'), only = oi >= 0 ? argv[oi + 1].split('|').map(s => s.trim().toLowerCase()) : null, auto = argv.includes('--auto'), daysOnly = argv.includes('--days');
  const pi = argv.indexOf('--pack'), packDir = pi >= 0 ? argv[pi + 1] : '';
  const CACHE = path.join(ROOT, '.cache/papers'); fs.mkdirSync(CACHE, { recursive: true });
  const lib = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8'));
  const papers = [], cards = [];
  S.sources.forEach(L => {
    const get = getter(L.delay);
    /* ITS DATED SETS: every day of every series, a held one (by id or name) left as it is */
    if (L.days && (auto && L.auto || daysOnly)) {
      const all = readDays(L, get), C = dayCards(L, all), isHeld = heldDays(L, lib), fresh = C.filter(c => !isHeld(c));
      Object.entries(all).forEach(([code, X]) => { const mine = C.filter(c => c.paper_id.split('-').slice(-2, -1)[0] === code);
        console.log(L.company + ' days ' + code + ' (' + X.series.name + '): ' + mine.length + ' sets, ' + mine.filter(isHeld).length + ' held, ' + Object.values(X.days).filter(d => d.answers).length + ' with answers'); });
      console.log(L.company + ' days: ' + C.length + ' sets on its listings, ' + (C.length - fresh.length) + ' held, ' + fresh.length + ' new');
      cards.push(...fresh);
    }
    if (daysOnly) return;
    const index = () => once(pages(L).reduce((R, P) => R.concat(rows(P, get(P.url))), []));
    if (!only && !(auto && L.auto)) { const R = index(), isHeld = held(L);
      return console.log(L.company + ': ' + R.length + ' sheets on its index, ' + R.filter(isHeld).length + ' held; not held by name: ' + R.filter(r => !isHeld(r)).map(r => r.title).join('; ')); }
    /* (`--only "*1CM"`: every sheet of that source, held or not, read again: the whole source re-read by today's reader, never minted twice) */
    const R = index(), isHeld = held(L), whole = only && only.includes('*' + L.id.toLowerCase()), take = R.filter(r => whole || (only ? only.includes(r.title.toLowerCase()) : !isHeld(r)));
    /* (a title named in --only is read even when held, owner 13 Dec: a held sheet read again by today's layout; the reader judges it against the rows held, never mints it twice) */
    /* a sheet's own page read once: what it links is kept in the cache (.cache/papers/<id>-pages.json), so a later run asks it nothing */
    const pf = path.join(CACHE, L.id + '-pages.json'), seenPages = fs.existsSync(pf) ? JSON.parse(fs.readFileSync(pf, 'utf8')) : {};
    take.forEach(r => { if (!r.page || r.sheet) return; if (!seenPages[r.page]) { try { seenPages[r.page] = pageLinks(L, get(r.page)); } catch (e) { console.log('  page not read: ' + r.title); return; }
      fs.writeFileSync(pf, JSON.stringify(seenPages)); } Object.assign(r, seenPages[r.page]); });
    const ready = take.filter(r => r.sheet);
    console.log(L.company + ': ' + R.length + ' sheets on its index, ' + R.filter(isHeld).length + ' held, ' + ready.length + ' to read' + (only ? ': ' + ready.map(r => r.title + (r.grade != null ? ' (grade ' + r.grade + ')' : '')).join('; ') : ''));
    ready.forEach(r => { const pid = idOf(L, r, lib), sheet = Object.assign({ name: r.title, card: r.card || L.card, url: r.sheet }, L.text ? { text: L.text } : {}, r.grade != null ? { grade: r.grade } : {}, r.solutions ? { answers: r.solutions } : {}, r.solutions && (L.solutions || {}).read === 'handwritten' ? { hand: { trust: L.solutions.trust || ['computed'] } } : {});
      papers.push({ paper_id: pid, role: 'qp', url: r.sheet, sheet }); if (r.solutions && (L.solutions || {}).read !== false && !sheet.hand) papers.push({ paper_id: pid, role: 'ms', url: r.solutions, sheet }); });
    /* each PDF fetched here, one at a time, the source's delay apart, into the reader's cache (.cache/papers/<id>.pdf, .ms.pdf), so the reader fetches nothing */
    /* (a sheet with handwritten answers is fetched again, though its text is kept, until today's reader has read its answers: the reader needs its pages) */
    const MI = require('./lib/mark-import.js');
    /* (the sheets are named to the reader first, so a fetch cut short by its time still leaves every sheet listed; each later run fetches on) */
    fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify({ papers }, null, 1));
    papers.filter(x => x.paper_id.startsWith('W-' + L.id + '-')).forEach(x => { const f = path.join(CACHE, x.paper_id + (x.role === 'ms' ? '.ms' : '') + '.pdf');
      if (Date.now() > FETCH_END) return;
      if (fs.existsSync(f) || (fs.existsSync(f + '.txt') && !(x.sheet && x.sheet.hand && !MI.handFresh(path.join(CACHE, x.paper_id + '.hw.pdf'))))) return; try { get(x.url, f); } catch (e) { console.log('  not fetched: ' + x.url); } });
    /* handwritten answers (solutions.read "handwritten") are no mark scheme: fetched beside the sheet as <id>.hw.pdf, read by tools/hand-read.py at import */
    papers.filter(x => x.role === 'qp' && x.sheet && x.sheet.hand && x.paper_id.startsWith('W-' + L.id + '-')).forEach(x => { const f = path.join(CACHE, x.paper_id + '.hw.pdf');
      if (Date.now() < FETCH_END && !fs.existsSync(f) && !MI.handFresh(f)) try { get(x.sheet.answers, f); } catch (e) { console.log('  not fetched: ' + x.sheet.answers); } });
  });
  if (daysOnly) return;
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify({ papers }, null, 1));
  /* THE SETS' CARDS, a pack for the Ledger's machine door (backend/library-machine.gs: a new paper's document card alone), each sent once */
  if (packDir && cards.length) { fs.mkdirSync(packDir, { recursive: true });
    const sentF = path.join(CACHE, 'sent.json'), sent = fs.existsSync(sentF) ? JSON.parse(fs.readFileSync(sentF, 'utf8')) : {}, hashOf = c => require('crypto').createHash('sha256').update(JSON.stringify(c)).digest('hex');
    const todo = cards.filter(c => sent[c.paper_id] !== hashOf(c));
    for (let i = 0; i < todo.length; i += 300) { const part = todo.slice(i, i + 300), name = path.join(packDir, 'worksheets-days-' + String(i / 300).padStart(3, '0'));
      fs.writeFileSync(name + '.json', JSON.stringify({ version: 1, note: part.length + ' dated sets', files: { questions: part.map(c => ({ id: c.row_id, card: JSON.stringify(c) })) }, cards: { questions: part.map(c => ({ id: c.row_id })) } }));
      fs.writeFileSync(name + '.sent', JSON.stringify(Object.fromEntries(part.map(c => [c.paper_id, hashOf(c)])))); }
    fs.writeFileSync(path.join(packDir, '..', 'minted-days.txt'), String(todo.length) + '\n');
    console.log(todo.length + ' dated sets packed for the Ledger (' + (cards.length - todo.length) + ' sent before)'); }
}
/* (a whole source asked again is fetched over several runs: fetching stops at 30 minutes, what came kept in the cache) */
const FETCH_END = Date.now() + 30 * 60e3;
if (require.main === module) main(process.argv.slice(2));
module.exports = { rows, slug, idOf, clashOf, hostOf, pages, once, pageLinks, readListing, daysOf, dayCards, heldDays };
