/* @family. — tools/lib/refs.js A SUBJECT, LEVEL OR TIER BY ITS ID (owner, 9 Dec: ids defined once, in the file that owns them; every other data
   file points to the id; the name shown comes from the one definition). An id is the name's slug ("Foundation Plus" is foundation-plus):
     subject  data/settings/subjects-register.json (Ofqual's register and the DfE's programmes, its offLadder from settings.json)
     level    data/settings/settings.json levels.list[].level
     tier     data/settings/settings.json levels.list[].tiers
   name(kind, v): the name of id v; a value that is not an id (capitals or spaces: a name as written) is itself; an id nothing defines throws,
   so a renamed definition fails the build, never shows a slug. Pure but for the read of the two files. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const slug = s => String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
let defs = null;
function load(read) {
  const r = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const reg = JSON.parse(r('data/settings/subjects-register.json')), L = JSON.parse(r('data/settings/settings.json')).levels.value.list;
  const map = names => { const m = new Map(); names.forEach(n => { if (n && !m.has(slug(n))) m.set(slug(n), n); }); /* the first definition of a slug wins: Ofqual's name before the DfE's */ return m; };
  return {
    subject: map(Object.keys(reg.subjects || {}).concat((reg.dfe || []).map(d => (typeof d === 'string' ? d : d && d.subject)), (reg.offLadder || []).map(o => o.subject))),
    level: map(L.map(l => l.level)),
    tier: map([].concat(...L.map(l => l.tiers || [])))
  };
}
function name(kind, v, read) {
  if (typeof v !== 'string' || !ID.test(v)) return v;
  const D = read ? load(read) : (defs = defs || load());
  if (!D[kind]) throw new Error('refs: no kind ' + kind);
  if (!D[kind].has(v)) throw new Error('refs: no ' + kind + ' has the id ' + v + ' (data/settings: its one definition)');
  return D[kind].get(v);
}
/* the card fields that hold an id of their own kind */
const FIELDS = ['subject', 'level', 'tier'];
module.exports = { name, slug, load, FIELDS };
