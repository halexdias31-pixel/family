/* @family. — tools/checks/kept-fresh.js A KEPT PAPER TEXT IS KEPT, AND READ AGAIN WHEN ITS TABLES CHANGE (30 Dec: keptFresh read 32 bytes of a
   38-byte maths mark, so no maths text was ever kept; and its stamp, tools/gen/paper-pdfs.js TEXT_RULES, now holds the font and maths tables).
   Made-up cache: a maths text under today's mark and stamp is kept; one under another stamp is not. Planted: the mark read short, and the
   tables left out of the stamp. because: should.true */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
function faults(read, plant) {
  const src = path.join(__dirname, '..', 'gen', 'paper-pdfs.js');
  let s = read('tools/gen/paper-pdfs.js');
  if (plant === 'short') s = s.replace('const len = Buffer.byteLength(MATHS_MARK)', 'const len = 32');
  if (plant === 'tables') s = s.replace(" + ['paper-maths.js', 'pdf-encodings.js'].map(", " + [].map(");
  const Module = require('module'), m = new Module(src, module); m.filename = src; m.paths = Module._nodeModulePaths(path.dirname(src)); m._compile(s, src);
  const PD = m.exports, out = [], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kf-')), f = path.join(dir, 'P-X-1-2406-1.ms.pdf');
  try {
    PD.useCache(dir); fs.writeFileSync(path.join(dir, 'P-X-1-2406-1.facts.json'), '{"subject":"mathematics"}');
    const mark = (/const MATHS_MARK = '([^']*)'/.exec(s) || [])[1]; const M = JSON.parse('"' + mark + '"');
    fs.writeFileSync(f + '.txt', M + 'Question 1 answer 7\n'); fs.writeFileSync(f + '.txt.v', PD.TEXT_RULES());
    if (!PD.keptFresh(f)) out.push('a maths text under today\'s mark and stamp is read again (never kept)');
    if (!/paper-maths\.js/.test(s.slice(s.indexOf('const TEXT_RULES'), s.indexOf('const TEXT_RULES') + 600)) || !/'paper-maths\.js', 'pdf-encodings\.js'\]\.map/.test(s)) out.push('the kept text\'s stamp does not hold the font and maths tables');
    fs.writeFileSync(f + '.txt.v', 'deadbeef'); if (PD.keptFresh(f)) out.push('a text under another stamp is kept');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  return out;
}
module.exports = { fail: 'kept paper texts are never kept, or kept under old tables', pass: 'a kept paper text is kept under its stamp, which holds the font and maths tables',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the mark read short', p: 'short' }, { what: 'the tables left out of the stamp', p: 'tables' }] };
if (require.main === module) { const read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'); const f = faults(read); f.forEach(x => console.error('kept-fresh: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); console.log('kept-fresh: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
