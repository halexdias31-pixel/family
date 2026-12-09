#!/usr/bin/env node
/* @family. — tools/kind-props.js KIND IS JUST A DETAIL (owner, 9 Dec; owner.json decisions, Unification): everything is a task, any task can
   carry any detail, and behaviour follows the details an item has, never its kind. Counts what kinds.json still says kind by kind: every
   property path of a kind to depth 3 (kinds.<id>.a, .a.b, .a.b.c; arrays are values, `say` and `_about` are words, not behaviour). A difference
   moved into a detail rule (kinds.json `details`, read for every kind alike) lowers it. tools/checks/kind-props.js fails when the count is
   above tools/kind-props.json `max`; only ever lower it. `node tools/kind-props.js` prints the count, the kinds and the file's size; `--list`
   each kind's paths. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), FILE = 'data/settings/kinds.json', DEPTH = 3, WORDS = new Set(['say', '_about']);
function paths(o, at, d, out) {
  Object.keys(o).filter(k => !WORDS.has(k)).forEach(k => { const p = at + '.' + k, v = o[k]; out.push(p);
    if (d < DEPTH && v && typeof v === 'object' && !Array.isArray(v)) paths(v, p, d + 1, out); });
  return out;
}
/* count(json): { kinds, props, list } for kinds.json as text or parsed. */
function count(j) {
  const K = (typeof j === 'string' ? JSON.parse(j) : j).kinds || {}, list = [];
  Object.keys(K).forEach(k => paths(K[k] || {}, k, 1, list));
  return { kinds: Object.keys(K).length, props: list.length, list };
}
module.exports = { count, FILE, DEPTH };
if (require.main === module) { const t = fs.readFileSync(path.join(ROOT, FILE), 'utf8'), c = count(t);
  if (process.argv.includes('--list')) c.list.forEach(p => console.log(p));
  console.log(c.props + ' per-kind properties in ' + c.kinds + ' kinds; kinds.json ' + Buffer.byteLength(t) + ' bytes'); }
