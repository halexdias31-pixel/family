/* @family. — tools/lib/lib-files.js THE LIBRARY FILES, FROM kinds.json (rule 1.80): each learning activity's `library.activities` entry with a file, in its `order`.
   The one importer's definition: tools/cards-gen.js writes it into backend/cards-gen.gs as LIB_FILES, and tools/lib/lib-full.js reads it here. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
function libFiles() {
  const acts = require('./site-data.js').library().activities || {};
  const out = {};
  Object.keys(acts).map(k => ({ k, L: acts[k] })).filter(x => x.L.file)
    .sort((a, b) => a.L.order - b.L.order)
    .forEach(({ k, L }) => {
      const d = { tab: L.tab, file: L.file, prefix: L.prefix, id: L.key };
      if (L.skip) d.skip = L.skip;
      if (L.newer) d.newer = true;
      /* WHERE ITS PRIVATE HALF IS KEPT, said by every file (owner, 10 Dec): `things` (the one store, library-things.gs) or `tab` (its own Ledger tab). */
      if (L.store !== 'things' && !(L.store === 'tab' && L.tab)) throw new Error('library.activities.' + k + ' says no store: things, or tab with its tab');
      d.store = L.store;
      if (L.joined) d.joined = { from: L.joined.from, by: L.joined.by, fields: L.joined.fields };
      d.private = L.private;
      d.kind = k;
      out[L.name] = d;
    });
  return out;
}
module.exports = { libFiles };
