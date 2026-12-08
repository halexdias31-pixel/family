/* @family. — tools/lib/sources.js EVERY SOURCE, ONE FILE (data/settings/sources.json; owner, 8 Dec: one importer, a new source is data).
   Each entry is one source: its `id`, its `kind` (paper, worksheet, drive, library), its `permission`, its `publisher` card, and its layout.
   The readers ask here for the view they read -- the paper layouts by id, the worksheet layouts, the folder patterns, the publisher cards --
   each layout exactly as its reader takes it (the entry less what is about the source rather than how it reads). `read` (a path → text, as a
   check is given) stands for the disk. */
'use strict';
const fs = require('fs'), path = require('path');
const FILE = 'data/settings/sources.json', ROOT = path.join(__dirname, '..', '..');
const META = ['kind', 'permission', 'publisher'];
const disk = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function load(read) {
  const S = JSON.parse((read || disk)(FILE)), list = S.sources || [];
  const layout = (s, drop) => Object.fromEntries(Object.entries(s).filter(([k]) => !META.concat(drop || []).includes(k)));
  const of = kind => list.filter(s => s.kind === kind);
  return {
    about: S.about, list,
    byId: id => list.find(s => s.id === id),
    /* a past paper source's layout, by id, in the file's order (the first source to give a paper and role keeps it) */
    boards: () => Object.fromEntries(of('paper').map(s => [s.id, layout(s)])),
    worksheets: () => of('worksheet').map(s => layout(s)),
    /* an uploaded folder's name patterns (its id is the entry's, never in a paper id) */
    drive: () => ({ sources: of('drive').map(s => layout(s, ['id'])) }),
    /* the publisher cards by name, as the content pipeline reads them */
    publishers: () => Object.fromEntries(list.filter(s => s.publisher).map(s => { const { name, ...p } = s.publisher; return [name, p]; })),
    permissions: () => Object.fromEntries(list.filter(s => s.permission).map(s => [s.publisher && s.publisher.name || s.company || s.id, s.permission]))
  };
}
module.exports = { load, FILE };
