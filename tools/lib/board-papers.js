/* @family. — tools/lib/board-papers.js A BOARD'S OWN PAST PAPERS AND MARK SCHEMES (L11 stage 3), found from its public pages, never a link list.
   Each board is a layout in data/settings/sources.json (kind paper): from the qualification's regulator link (its subject page), the spec pages
   it links to (`spec`, a pattern with the spec code as its group), each spec's resources page (`resources`), and on that page each file's
   own published name read by `file` (groups: code, paper, role, month, yy) into the paper id every question already carries
   (P-<board>-<code>-<yymm>-<paper>). Only exact original names count (a modified-paper variant is another file, not this paper). */
'use strict';
const MONTHS = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };

/* THE SPEC PAGES a subject page links to: [{ code, url }] */
function specPages(layout, html, base) {
  const re = new RegExp(layout.spec, 'g'), out = new Map();
  let m; while ((m = re.exec(html))) { const u = new URL(m[0].replace(/^href="|"$/g, ''), base).href.replace(/\/$/, ''); out.set(m[1].toUpperCase(), u); }
  return [...out].map(([code, url]) => ({ code, url }));
}
/* THE FILES on a resources page: [{ paper_id, role, url, name }]. One grammar for every board: `listing` reads each file's entry (named
   groups: url, and any of name, code, paper, role, month, yy, yyyy); `file`, if given, reads more of them from the published name; `series`,
   if given, is a heading (month, yy or yyyy) holding for the entries after it. A board is only these patterns, never code. */
/* A PAGE THAT SAYS WHAT A FILE IS BY WHERE IT SITS IN A TABLE (`table`: patterns for the table, its rows, its cells and a cell's links, each
   link's `url` and the `label` printed under it): each link becomes an entry (groups `head`, `label`) named "<its row's first cell> | <its
   column's heading> | <its label>", read by `file` like any published name. The table's place on the page is the entry's, so a `series`
   heading above it holds. */
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;|`/g, "'").replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
function tableEntries(t, s) {
  const out = [];
  for (const tb of s.matchAll(new RegExp(t.table, 'gi'))) {
    let head = null;
    for (const r of tb[1].matchAll(new RegExp(t.row, 'gi'))) {
      const cells = [...r[1].matchAll(new RegExp(t.cell, 'gi'))].map(c => c[1]);
      if (!head) { head = cells.map(plain); continue; }
      const key = plain(cells[0]);
      cells.forEach((c, i) => { if (!i) return; for (const l of c.matchAll(new RegExp(t.link, 'gi')))
        out.push({ at: tb.index, entry: { url: l.groups.url, name: key + ' | ' + (head[i] || '') + ' | ' + plain(l.groups.label), head: head[i] || '', label: plain(l.groups.label) } }); });
    }
  }
  return out;
}
function files(layout, html, base) {
  /* `file` may be several patterns, the first that reads a name is its reading (a table's columns each say their own) */
  const s = html.replace(/\\"/g, '"'), names = [].concat(layout.file || []).map(f => new RegExp(f, 'i')), marks = [], out = [];
  const name = names.length && { exec: n => names.reduce((m, re) => m || re.exec(n), null) };
  /* `series` as a list: headings of several levels (a page's board and subject, its year, its month), each adding the groups it names */
  if (layout.series) [].concat(layout.series).forEach(p => { for (const m of s.matchAll(new RegExp(p, 'gi'))) marks.push({ at: m.index, series: m.groups, merge: Array.isArray(layout.series) }); });
  if (layout.table) marks.push(...tableEntries(layout.table, s));
  else for (const m of s.matchAll(new RegExp(layout.listing, 'g'))) marks.push({ at: m.index, entry: m.groups });
  marks.sort((a, b) => a.at - b.at || (a.series ? -1 : b.series ? 1 : 0));
  let series = {};
  for (const k of marks) {
    if (k.series) { series = k.merge ? Object.assign({}, series, ...Object.entries(k.series).filter(e => e[1] != null).map(([a, b]) => ({ [a]: b }))) : k.series; continue; }
    const f = name ? name.exec(k.entry.name || '') : null; if (name && !f) continue;
    /* (a pattern's group that read nothing leaves the heading's value as it was) */
    const g = Object.assign({}, series, k.entry); if (f) Object.entries(f.groups || {}).forEach(([x, v]) => { if (v !== undefined) g[x] = v; });
    /* AN ENTRY OF SEVERAL FILES (a table row: its question paper, insert and mark scheme side by side): a group url_<role> for each */
    const each = Object.keys(g).filter(n => /^url_/.test(n) && g[n]);
    if (each.length) { each.forEach(n => files_one(Object.assign({}, g, { url: g[n] }), n.slice(4))); continue; }
    files_one(g, layout.roles[String(g.role || '').toUpperCase()]);
  }
  function files_one(g, role) {
    /* `skip`, if given: a file this board lists beside its paper that is none of its roles (29 Dec: OCR's "Question Paper - Statistics printed
       answer booklet", once read as "Question paper" only, took the question paper's place when the role was read in any case): it gives way
       to a file of the same paper and role, and stands where it is the only one (Y421 lists only its answer booklet, the questions in it) */
    const weak = !!(layout.skip && new RegExp(layout.skip, 'i').test(String(g.name || '') + ' ' + String(g.url || '')));
    /* A BOOKLET LISTED AS A QUESTION PAPER (22 Dec: OCR lists "Question paper - Geographical exploration resource booklet" beside the paper
       itself, so it was taken for a second question paper and dropped, and ~2,000 questions naming its figures were withheld): a file whose
       name or address says resource booklet, source booklet or insert is the paper's insert; and OCR's "advance notice article", the
       article a scientific literacy paper's questions are on (29 Dec: H433, H557); "resources booklet" too, as AQA names its geography
       paper 3's (31 Dec: 8035's figures "in the resources booklet" withheld) */
    if (role === 'qp' && /resource[\s_-]?booklet|sources?[\s_-]?booklet|\binsert\b|advance[\s_-]notice/i.test(String(g.name || '') + ' ' + String(g.url || ''))) role = 'insert';
    const mm = MONTHS[String(g.month || '').toUpperCase().slice(0, 3)], yy = g.yy || String(g.yyyy || '').slice(2);
    const url = (base ? new URL(g.url, base).href : g.url).replace(/&amp;/g, '&'), title = (layout.title ? layout.title.replace(/\{(\w+)\}/g, (x, k) => g[k] == null ? '' : g[k]) : g.name || g.url).replace(/\s+/g, ' ').trim();
    /* (`title`, if given: the file's name as a template of its groups; a table's entry is named by its place, not for people) */
    /* A SOURCE WHOSE IDS ARE WRITTEN ANOTHER WAY (`paper_id`: a template of the groups, each `{group}` read through `words` where it
       names one, e.g. the STA's P-STA-KS2-2025-GPS1): an entry naming no paper is the whole test's (one mark scheme for its papers) */
    if (layout.paper_id) {
      if (!role) return;
      const w = layout.words || {}, val = k => { const v = String(g[k] == null ? '' : g[k]).replace(/\s+/g, ' ').trim(); return w[v.toLowerCase()] != null ? w[v.toLowerCase()] : v; };
      /* `{a|b+c}`: the first of its alternatives that reads (b+c: groups b and c together), so one id is written from a label that names
         the paper ("(1MA1/1H)") or from the heading and the tier where it does not ("Mathematics", "Paper 1 ... -Higher") */
      const alt = k => k.split('|').map(a => a.split('+').map(val).join('')).find(Boolean) || '';
      const id = layout.paper_id.replace(/\{([\w|+]+)\}/g, (x, k) => alt(k)).toUpperCase(), stem = layout.paper_id.replace(/\{([\w|+]+)\}/g, (x, k) => k === layout.paper ? '' : alt(k)).toUpperCase();
      out.push({ paper_id: id, role, url, name: title, whole: !alt(layout.paper) && stem });
      return;
    }
    if (!mm || !yy || !role || !g.code || !g.paper) return;
    out.push({ paper_id: 'P-' + layout.id + '-' + g.code.toUpperCase() + '-' + yy + mm + '-' + g.paper.toUpperCase(), role, url, name: title, weak });
  }
  /* the whole test's file goes to each of its papers on the page (and stays its own where the test is one paper) */
  const whole = out.filter(f => f.whole);
  whole.forEach(f => { const mine = [...new Set(out.filter(o => !o.whole && o.paper_id !== f.whole && o.paper_id.startsWith(f.whole)).map(o => o.paper_id))];
    mine.forEach(pid => { if (!out.some(o => o.paper_id === pid && o.role === f.role)) out.push({ paper_id: pid, role: f.role, url: f.url, name: f.name }); }); });
  /* `only`, if given: the paper ids this layout may give (a second source of one board's tests takes only the years and papers the first lacks) */
  const only = layout.only ? new RegExp(layout.only) : null;
  /* (a weak file gives way to another of its paper and role) */
  const strong = new Set(out.filter(f => !f.weak).map(f => f.paper_id + ' ' + f.role));
  out.splice(0, out.length, ...out.filter(f => !f.weak || !strong.has(f.paper_id + ' ' + f.role)).map(({ weak, ...f }) => f));
  return out.filter(f => !f.whole || !out.some(o => o !== f && o.paper_id !== f.paper_id && o.paper_id.startsWith(f.whole))).map(({ whole, ...f }) => f)
    .filter(f => !only || only.test(f.paper_id));
}
/* A SHORT LINK (`short`: the hosts whose links only point on, bit.ly, tinyurl) is followed to where it points, and that address made the
   file's own by `direct` ([pattern, replacement]: a Google Drive viewer page → its download). `where(url)` answers a link's Location. */
const directOf = (layout, u) => (layout.direct || []).reduce((x, [p, w]) => x.replace(new RegExp(p), w), u);
async function resolve(layout, rows, where) {
  if (!layout.short) return rows;
  const re = new RegExp(layout.short), out = [];
  for (const r of rows) {
    let u = r.url;
    for (let n = 0; n < 5 && re.test(u); n++) { const to = await where(u); if (!to) break; u = new URL(to, u).href; }
    if (re.test(u)) continue; /* a link that leads nowhere is no file */
    out.push(Object.assign({}, r, { url: directOf(layout, u) }));
  }
  return out;
}
module.exports = { specPages, files, resolve, directOf, MONTHS };
