/* @family. — tools/checks/part-keys.js EVERY PART OF A BOOK HAS ITS OWN KEY (Read walk, 30 Dec: Ignatius's "Salutation" has no id; it took "1",
   Chapter 1's, so in 19 books the Salutation read Chapter 1 and its own words were lost). tools/lib/bible-rows.js over every book: no two parts
   share a key, every part's key has its own words, and those words are the part's own chapter. Planted: a part with no id keyed by its place
   again. because: word:shows */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '../..');
const PLANT = ["const keyOf = (b, i) => { const id = String((b.parts[i] || [])[1] || ''); if (id) return id;", "const keyOf = (b, i) => { const id = String((b.parts[i] || [])[1] || ''); if (id || true) return id || String(i + 1);"];
function load(plant) { const f = path.join(ROOT, 'tools/lib/bible-rows.js'); let src = fs.readFileSync(f, 'utf8');
  if (plant) { if (src.indexOf(PLANT[0]) === -1) throw new Error('the planted break did not apply'); src = src.replace(PLANT[0], PLANT[1]); }
  const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(src, f); return m.exports; }
function faults(plant) {
  let B; try { B = load(plant); } catch (e) { return [e.message]; }
  const T = require('../lib/texts.js'), out = [];
  B.books().forEach(b => { const keys = b.parts.map((p, i) => B.keyOf(b, i)), seen = {};
    keys.forEach((k, i) => { if (seen[k] != null && out.length < 10) out.push(b.t.id + ' ' + b.name + ': "' + b.parts[i][0] + '" and "' + b.parts[seen[k]][0] + '" share the key ' + k); seen[k] = i; });
    if (!b.parts.some(p => !String(p[1] || ''))) return; /* the words of a book with an unnamed part: each part's own */
    const w = B.words(b), C = T.chapters(b); keys.forEach((k, i) => { const t = String((w[k] || {}).text || ''), first = String((C[i] || [])[0] || '').replace(/\[([^\]]*)\]/g, '$1').slice(0, 30); /* as the words read it: [supplied] words plain */
      if (first && t.indexOf(first) === -1 && out.length < 10) out.push(b.t.id + ' ' + b.name + ': "' + b.parts[i][0] + '" does not read its own words'); }); });
  return out;
}
module.exports = { fail: 'two parts of a book share a key, so one reads the other\'s words', pass: 'every part of every book has its own key and reads its own words',
  run: (r, t, plant) => faults(!!plant), breaks: [{ what: 'a part with no id keyed by its place' }] };
if (require.main === module) { const o = faults(false); o.forEach(x => console.error('part-keys: ' + x)); const caught = faults(true).length > 0;
  console.log('part-keys: ' + (o.length || !caught ? 'FAIL' : 'ok')); process.exit(o.length || !caught ? 1 : 0); }
