/* @family. — tools/checks/text-markup.js A TEXT CARRIES NO MATHS (checks sweep, seed 1022, 30 Dec: Quran 22:77 read "returned. $$A"): every book
   whose file holds "$$" is read through tools/lib/texts.js chapters, and no line it gives holds "$$". Planted: the lines given unread.
   because: word:shows */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '../..');
function faults(plant) {
  const f = path.join(ROOT, 'tools/lib/texts.js'); let src = fs.readFileSync(f, 'utf8');
  if (plant) { const n = src.replace(/\.map\(plain\)/g, '').replace('b.parts.map(p => plain(sh(read(p[3]), p)[0] || []))', 'b.parts.map(p => sh(read(p[3]), p)[0] || [])'); if (n === src) return ['the planted break did not apply']; src = n; }
  const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(src, f); const T = m.exports;
  const out = [], dir = path.join(ROOT, T.DIR), has = r => { try { return fs.readFileSync(path.join(dir, r), 'utf8').indexOf('$$') !== -1; } catch (e) { return false; } };
  (T.index().texts || []).forEach(t => T.books(t.id).forEach(b => { b.t = t; b.text = t.id;
    if (!has(b.file || '') && !(b.parts || []).some(p => p[3] && has(p[3]))) return;
    let c; try { c = T.chapters(b); } catch (e) { return; }
    c.forEach((L, i) => (L || []).forEach(l => { if (typeof l === 'string' && l.indexOf('$$') !== -1) out.push(t.id + ' ' + (b.file || '') + ' ch ' + (i + 1) + ': ' + l.slice(0, 80)); })); }));
  return out;
}
module.exports = { fail: 'a text read aloud as maths ("$$" in its lines)', pass: 'no text line holds "$$"', run: (r, t, plant) => faults(!!plant), breaks: [{ what: 'the lines given unread' }] };
if (require.main === module) { const o = faults(false); o.slice(0, 10).forEach(x => console.error('text-markup: ' + x)); const caught = faults(true).length > 0;
  console.log('text-markup: ' + (o.length || !caught ? 'FAIL' : 'ok') + (caught ? '' : ' (break not caught)')); process.exit(o.length || !caught ? 1 : 0); }
