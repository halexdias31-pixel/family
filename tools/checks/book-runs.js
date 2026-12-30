/* @family. — tools/checks/book-runs.js A BOOK'S CHAPTERS IN A FEW FILES, NOT ONE EACH (Read walk, 30 Dec: Hapgood's 545 chapters asked 545 files;
   the screen took 42 s). Over every book tools/lib/bible-rows.js builds: a book of n chapters is written in at most about √n files, every chapter's
   place is held by exactly one file, and that file holds the chapter's own words. Planted: one file a chapter; a run that drops its last chapter.
   because: should.now */
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const PLANTS = { one: s => s.replace('per = Math.ceil(Math.sqrt(ks.length))', 'per = ks.length && 1'), drop: s => s.replace('run.map(k => inOf(b, k))]', 'run.slice(0, -1).map(k => inOf(b, k))]') };
function load(p) { const f = path.join(__dirname, '../lib/bible-rows.js'); if (!p) return require(f);
  const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(PLANTS[p](fs.readFileSync(f, 'utf8')), f); return m.exports; }
function run(read, tracked, plant) {
  const B = load(plant && plant.p), out = [];
  B.books().forEach(b => { const F = B.files(b); if (!(b.t && b.t.split)) return; const n = b.parts.length, w = B.words(b), held = new Map();
    if (F.length > Math.ceil(n / Math.ceil(Math.sqrt(n)))) out.push(B.paperOf(b) + ': ' + n + ' chapters in ' + F.length + ' files');
    F.forEach(([, words, ins]) => ins.forEach(i => held.set(i, (held.get(i) || []).concat([words]))));
    b.parts.forEach((p, i) => { const k = B.keyOf(b, i), at = held.get(B.inOf(b, k)) || [];
      if (at.length !== 1) out.push(B.inOf(b, k) + ': held by ' + at.length + ' files');
      else if (JSON.stringify(at[0][k]) !== JSON.stringify(w[k])) out.push(B.inOf(b, k) + ': its file lacks its words'); }); });
  return out.slice(0, 20);
}
module.exports = { run, fail: 'a book\'s chapters are asked one file each, or a chapter is not in its file', pass: 'each book\'s chapters come in about √n files, each chapter in one',
  breaks: [{ what: 'one file a chapter', p: 'one' }, { what: 'a run that drops its last chapter', p: 'drop' }] };
