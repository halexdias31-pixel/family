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
  let m; while ((m = re.exec(html))) { const u = new URL(m[0].replace(/^href="|"$/g, ''), base).href.replace(/\/$/, ''); out.set(m[1], u); }
  return [...out].map(([code, url]) => ({ code, url }));
}
/* THE FILES on a resources page: [{ paper_id, role, url, name }] for each name the layout's grammar reads */
function files(layout, html) {
  const s = html.replace(/\\"/g, '"'), re = new RegExp(layout.listing, 'g'), name = new RegExp(layout.file, 'i'), out = [];
  let m;
  while ((m = re.exec(s))) {
    const f = name.exec(m[1]); if (!f) continue;
    const g = f.groups, mm = MONTHS[g.month.toUpperCase().slice(0, 3)]; if (!mm) continue;
    out.push({ paper_id: 'P-' + layout.id + '-' + g.code.toUpperCase() + '-' + g.yy + mm + '-' + g.paper.toUpperCase(), role: layout.roles[g.role.toUpperCase()], url: m[2], name: m[1] });
  }
  return out.filter(x => x.role);
}
module.exports = { specPages, files, MONTHS };
