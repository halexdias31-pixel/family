/* @family. — tools/lib/board-papers.js A BOARD'S OWN PAST PAPERS AND MARK SCHEMES (L11 stage 3), found from its public pages, never a link list.
   Each board is a layout in data/settings/countries.json `boards`: from the qualification's regulator link (its subject page), the spec pages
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
function files(layout, html, base) {
  const s = html.replace(/\\"/g, '"'), name = layout.file && new RegExp(layout.file, 'i'), marks = [], out = [];
  if (layout.series) for (const m of s.matchAll(new RegExp(layout.series, 'gi'))) marks.push({ at: m.index, series: m.groups });
  for (const m of s.matchAll(new RegExp(layout.listing, 'g'))) marks.push({ at: m.index, entry: m.groups });
  marks.sort((a, b) => a.at - b.at);
  let series = {};
  for (const k of marks) {
    if (k.series) { series = k.series; continue; }
    const f = name ? name.exec(k.entry.name || '') : null; if (name && !f) continue;
    const g = Object.assign({}, series, k.entry, f ? f.groups : {});
    const mm = MONTHS[String(g.month || '').toUpperCase().slice(0, 3)], yy = g.yy || String(g.yyyy || '').slice(2);
    const role = layout.roles[String(g.role || '').toUpperCase()];
    if (!mm || !yy || !role || !g.code || !g.paper) continue;
    out.push({ paper_id: 'P-' + layout.id + '-' + g.code.toUpperCase() + '-' + yy + mm + '-' + g.paper.toUpperCase(), role, url: base ? new URL(g.url, base).href : g.url, name: g.name || g.url });
  }
  return out;
}
module.exports = { specPages, files, MONTHS };
