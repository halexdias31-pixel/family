/* @family. — tools/gen/things.js A SHAPE OF tools/gen.js: ONE KIND OF LIST (owner, 4 Dec; fact site, parts lists, web and cards). The things
   of one kind (a subject, a level, a topic, a tag, a specification, a concept), or the link records between concepts, made from a source's own
   file by its card alone, so a new list or a new part of the web is a card, never code or a hand list. The card says:
     from   the source's file, or a glob of its files (each file then one entry of a list);
     each   where its entries are, a dotted path whose `*` steps into every key of an object or every item of a list;
     id, words (a thing) or from, to (a record), and why: each a template, `{k1}` the key at the first `*`, `{p1.name}` a field of the value
            there, `{v}` / `{v.name}` the last value;
     links  (a thing) [{ each, to }]: the things it is linked to, `each` a path under the entry, `{item}` each value there.
   Writes data/things/<kind>.json (built, never committed): { kind, is, source, rows }, one row per id. because: site.holds */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT } = require('../lib/gen.js');
const { globRe: re, walkFiles: walk } = require('../lib/gen.js');
/* a file, or one settings entry's value ('file#key', as tools/gen.js writes it) */
const read = f => { const [file, key] = f.split('#'), o = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')); return key ? o[key].value : o; };
/* the card's source: one file, or every file a glob names, as a list */
const source = from => /\*/.test(from) ? walk(from.split('/').slice(0, from.split('/').findIndex(s => /\*/.test(s))).join('/')).filter(f => re(from).test(f)).sort().map(read) : read(from);
/* every entry a path reaches: { k: [keys at each *], p: [values at each *], v: the last value } */
function entries(o, p, k = [], pv = []) {
  if (o == null) return [];
  if (!p.length) return [{ k, p: pv, v: o }];
  const [s, ...rest] = p;
  if (s !== '*') return entries(o[s], rest, k, pv);
  const kv = Array.isArray(o) ? o.map((x, i) => [String(i), x]) : typeof o === 'object' ? Object.entries(o) : [];
  return kv.flatMap(([key, val]) => entries(val, rest, k.concat(key), pv.concat([val])));
}
const at = (o, p) => p.split('.').reduce((x, s) => (x == null ? x : x[s]), o);
/* a template's `{name}` from an entry: k1.., p1.name.., v, v.name, item */
const fill = (t, e, item) => String(t).replace(/\{([\w.]+)\}/g, (m, n) => {
  const [h, ...r] = n.split('.'), kp = /^([kp])(\d+)$/.exec(h);
  const base = h === 'v' ? e.v : h === 'item' ? item : kp ? (kp[1] === 'k' ? e.k : e.p)[kp[2] - 1] : undefined;
  const x = r.length ? at(base, r.join('.')) : base;
  return x == null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x);
});
function shape(c) {
  const all = entries(source(c.from), String(c.each).split('.')), rows = new Map(), record = c.is === 'record';
  all.forEach(e => {
    const row = record ? Object.assign(c.activity ? { activity: c.activity } : {}, { from: fill(c.rowFrom, e), to: fill(c.to, e), why: fill(c.why || '', e) })
      : { ...(c.activity ? { activity: c.activity } : {}), id: fill(c.id, e), words: fill(c.words, e), links: [...new Set((c.links || []).flatMap(l => entries(e.v, String(l.each || '').split('.').filter(Boolean)).map(x => fill(l.to, e, x.v))))] };
    if (record ? !row.from || !row.to : !row.id || !row.words) return;
    const key = record ? row.from + '>' + row.to : row.id;
    if (!rows.has(key)) rows.set(key, row);
  });
  /* A KIND IS JUST A DETAIL (owner, 9 Dec): a card with `activity` makes task rows carrying it, written under the activity's name */
  const out = path.join(ROOT, 'data/things', (c.activity || c.kind) + '.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ about: 'BUILT by tools/gen.js (shape things) from ' + c.from + ' by its card in ' + c.source + '; never edit, never committed.', kind: c.kind, activity: c.activity, is: record ? 'record' : 'thing', source: c.source, rows: [...rows.values()] }) + '\n');
  console.log('gen: things ' + (c.activity || c.kind) + ': ' + rows.size + (record ? ' records' : ' things') + ' from ' + c.from);
  return null;
}
module.exports = Object.assign(shape, { entries, fill });
