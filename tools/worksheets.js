#!/usr/bin/env node
/* @family. — tools/worksheets.js WORKSHEETS FROM A PUBLISHER'S INDEX, BY ITS LAYOUT (data/settings/worksheets.json; owner, 7 Dec: a source is data).
   Reads each source's index once, each row's title, sheet PDF, solutions PDF and its grade by the layout, and writes the papers pipeline's
   list (data/settings/curriculum/england/worksheets.json, git-ignored): a qp and an ms entry per sheet not yet held, each with its card. The
   reader (tools/gen/paper-pdfs.js) does the rest, as for any paper. No site has code of its own here.
     node tools/worksheets.js                              list each source's sheets not held (a held sheet's name may be spelled otherwise
                                                            than the index spells it, so nothing is read on a list alone)
     node tools/worksheets.js --only "<title>|<title>…"    read these titles */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data/settings/curriculum/england/worksheets.json');
const slug = s => String(s).toLowerCase().replace(/&/g, 'and').normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const text = s => String(s).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const flat = s => slug(s).replace(/-(and|the|of|a|with|in|form|to)-/g, '-');
/* ONE SOURCE'S ROWS: [{ title, sheet, solutions, grade }] in the index's order */
function rows(L, html) {
  const out = [], seen = new Set();
  for (const m of html.matchAll(new RegExp(L.row, 'g'))) {
    const cells = [...m[1].matchAll(new RegExp(L.cell, 'g'))].map(c => c[1]);
    const title = text(cells[L.cells.title] || ''), link = i => ((new RegExp(L.link).exec(cells[i] || '') || [])[1] || '');
    if (!title || !link(L.cells.sheet) || seen.has(title)) continue; seen.add(title);
    out.push({ own: title, title: L.tag ? title + ' (' + L.tag + ')' : title, sheet: link(L.cells.sheet), solutions: link(L.cells.solutions) });
  }
  /* its own grade: blocks in order, highest first, a block ending where A-to-Z starts again */
  if (L.grade && L.grade.blocks === 'alphabetical') { let g = L.grade.top; out.forEach((r, i) => { if (i && r.own.toLowerCase() < out[i - 1].own.toLowerCase()) g--; r.grade = g; }); }
  return out;
}
/* A SOURCE'S INDEX PAGES: `index` is a page or a list of them; a page is its url, or { url, tag, and any of row/cell/cells/link/grade of its
   own }, the source's patterns standing for what it leaves out. A tag marks the page's sheets (title "<title> (<tag>)", so its id and name
   are its own beside a same-named sheet of another page) */
function pages(L) {
  return [].concat(L.index).map(p => typeof p === 'string' ? { url: p } : p).map(p => Object.assign({}, L, p, { tag: p.tag || '' }));
}
/* EACH SHEET ONCE: a row whose sheet PDF an earlier row (any page of the source) already gave is the same sheet, not imported again */
function once(R) { const seen = new Set(); return R.filter(r => !seen.has(r.sheet) && seen.add(r.sheet)); }
/* HELD: a sheet whose id or name the library has (its held sheets' names, spelling aside) */
function held(L) {
  const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')), ids = new Set(), names = new Set();
  all.forEach(r => { if (String(r.paper_id || '').startsWith('W-' + L.id + '-')) { ids.add(r.paper_id); if (r.kind === 'document' && r.name) names.add(flat(r.name)); if (r.worksheet) names.add(flat(r.worksheet)); } });
  return r => ids.has('W-' + L.id + '-' + slug(r.title)) || names.has(flat(r.title));
}
function main(argv) {
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/worksheets.json'), 'utf8'));
  const oi = argv.indexOf('--only'), only = oi >= 0 ? argv[oi + 1].split('|').map(s => s.trim().toLowerCase()) : null;
  const papers = [];
  S.sources.forEach(L => {
    const R = once(pages(L).reduce((R, P) => R.concat(rows(P, execFileSync('curl', ['-sSLf', '-A', 'family-papers/1', P.url], { encoding: 'utf8', maxBuffer: 1 << 27 }))), [])), isHeld = held(L), take = only ? R.filter(r => !isHeld(r) && only.includes(r.title.toLowerCase())) : [];
    console.log(L.company + ': ' + R.length + ' sheets on its index, ' + R.filter(isHeld).length + ' held, ' + take.length + ' to read' + (take.length ? ': ' + take.map(r => r.title + ' (grade ' + r.grade + ')').join('; ') : '') + (only ? '' : '; not held by name: ' + R.filter(r => !isHeld(r)).map(r => r.title).join('; ')));
    take.forEach(r => { const pid = 'W-' + L.id + '-' + slug(r.title), sheet = { name: r.title, grade: r.grade, card: L.card, url: r.sheet };
      papers.push({ paper_id: pid, role: 'qp', url: r.sheet, sheet }); if (r.solutions && (L.solutions || {}).read !== false) papers.push({ paper_id: pid, role: 'ms', url: r.solutions, sheet }); });
  });
  /* each PDF fetched here, one at a time, the source's delay apart, into the reader's cache (.cache/papers/<id>.pdf, .ms.pdf), so the reader fetches nothing */
  const CACHE = path.join(ROOT, '.cache/papers'); fs.mkdirSync(CACHE, { recursive: true });
  const wait = s => execFileSync('sleep', [String(s)]);
  papers.forEach(x => { const f = path.join(CACHE, x.paper_id + (x.role === 'ms' ? '.ms' : '') + '.pdf'); if (x.role === 'ms' && fs.existsSync(f)) return; if (fs.existsSync(f) || fs.existsSync(f + '.txt')) return;
    const L = S.sources.find(s => x.paper_id.startsWith('W-' + s.id + '-')); wait(L.delay || 5); execFileSync('curl', ['-sSLf', '-A', 'family-papers/1', '-o', f, x.url]); });
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify({ papers }, null, 1));
}
if (require.main === module) main(process.argv.slice(2));
module.exports = { rows, slug, pages, once };
