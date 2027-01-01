/* @family. — tools/lib/sources.js EVERY SOURCE, ONE FILE (data/settings/sources.json; owner, 8 Dec: one importer, a new source is data).
   Each entry is one source: its `id`, its `kind` (paper, worksheet, drive, library), its `permission`, its `publisher` card, and its layout.
   The readers ask here for the view they read -- the paper layouts by id, the worksheet layouts, the folder patterns, the publisher cards --
   each layout exactly as its reader takes it (the entry less what is about the source rather than how it reads). `read` (a path → text, as a
   check is given) stands for the disk. */
'use strict';
const fs = require('fs'), path = require('path');
const FILE = 'data/settings/settings.json#contentSources', ROOT = path.join(__dirname, '..', '..');
const META = ['kind', 'permission', 'publisher', 'read', 'spec_code', 'retired', 'prefix']; /* (how its papers read and its spec codes: the importer's, not the layout's) */
const disk = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function load(read) {
  const S = JSON.parse((read || disk)('data/settings/settings.json')).contentSources.value, list = S.sources || [];
  /* A SERIES' TIER BY ITS ID (tools/lib/refs.js: settings.json levels' tiers are the one definition); a series with no name is named by its tier */
  const R = require('./refs.js');
  list.forEach(s => ((s.days || {}).pages || []).forEach(p => (p.series || []).forEach(x => { if (x.tier != null) x.tier = R.name('tier', x.tier, read && (f => { try { return read(f); } catch (e) { return disk(f); } })); if (x.name == null) x.name = x.tier; })));
  const layout = (s, drop) => Object.fromEntries(Object.entries(s).filter(([k]) => !META.concat(drop || []).includes(k)));
  const of = kind => list.filter(s => s.kind === kind);
  return {
    about: S.about, list,
    byId: id => list.find(s => s.id === id),
    /* a past paper source's layout, by id, in the file's order (the first source to give a paper and role keeps it) */
    boards: () => Object.fromEntries(of('paper').map(s => [s.id, layout(s)])),
    /* (a retired source is read no more: its held sets are kept, inactive: tools/machine-cards.js retiredIds) */
    worksheets: all => of('worksheet').filter(s => all || !s.retired).map(s => layout(s)), /* (`all`: a retired source's layout too, still read by its checks) */
    /* the ids of the retired sources (an entry's `retired`: who retired it and when) */
    retired: () => list.filter(s => s.retired).map(s => s.prefix || s.id), /* (by the prefix its ids carry, where it is not its id: PMT) */
    /* an uploaded folder's name patterns (its id is the entry's, never in a paper id) */
    drive: () => ({ sources: of('drive').map(s => layout(s, ['id'])) }),
    /* the publisher cards by name, as the content pipeline reads them */
    publishers: () => Object.fromEntries(list.filter(s => s.publisher).map(s => { const { name, ...p } = s.publisher; return [name, p]; })),
    permissions: () => Object.fromEntries(list.filter(s => s.permission).map(s => [s.publisher && s.publisher.name || s.company || s.id, s.permission]))
  };
}
/* ONE SCHEME FOR A PAPER'S VARIANTS (AQA 8525/1A, 1B, 1C: one paper in three programming languages, one mark scheme "8525/1" whose cover
   names all three): a question paper with no scheme of its own, whose id is a scheme's id and one capital letter, shares that scheme -- held
   by `variant`, the code its scheme must print ("8525/1B"); the reader (tools/gen/paper-pdfs.js) drops it where the scheme does not print it,
   so a scheme is never matched to a paper it does not name. Returns the entries to add. */
function variantSchemes(papers) {
  const ms = new Map(papers.filter(x => x.role === 'ms').map(x => [x.paper_id, x])), add = [];
  papers.forEach(x => { const m = /^(P-[A-Z]+-(\w+)-\d{4}-(\d+))([A-Z])$/.exec(x.paper_id); if (x.role !== 'qp' || !m || ms.has(x.paper_id) || !ms.has(m[1])) return;
    add.push(Object.assign({}, ms.get(m[1]), { paper_id: x.paper_id, variant: m[2] + '/' + m[3] + m[4] })); });
  return add;
}
/* does a scheme's text name the variant it is shared with (its code, spaces aside)? */
const namesVariant = (text, variant) => !variant || String(text || '').replace(/\s+/g, '').includes(variant);
module.exports = { load, FILE, variantSchemes, namesVariant };
