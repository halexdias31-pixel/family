/* @family. — tools/checks/path-keys.js ONLY A PATH FILE THE BUILD WROTE IS ASKED (live, 25 Dec: every next tap asked data/q/path/<key>.json and
   most were never written, a row of 404s in the console): tools/learn-paths.js writes data/q/path-keys.json, the keys it wrote, and js/learn.js
   learnPathAsk_ asks a path's file only when its key is there. Planted: the list not written; the file asked unlisted. because: should.true */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let L = read('js/learn.js'), B = read('tools/learn-paths.js');
  if (p === 'unwritten') B = B.replace("fs.writeFileSync(path.join(OUT, '..', 'path-keys.json')", 'void (0');
  if (p === 'asked') L = L.replace('if (!K.has(learnPathKey_(base))) { LEARN.paths[f] = null; return; }', '');
  if (!/fs\.writeFileSync\(path\.join\(OUT, '\.\.', 'path-keys\.json'\), JSON\.stringify\(r\.out\.map\(o => o\.key\)\)\)/.test(B)) out.push('tools/learn-paths.js: data/q/path-keys.json (the files written) is not written');
  const a = (/function learnPathAsk_\(base\) \{[\s\S]*?\n\}/.exec(L) || [''])[0];
  if (!/'path-keys\.json'/.test(a) || !/if \(!K\.has\(learnPathKey_\(base\)\)\) \{ LEARN\.paths\[f\] = null; return; \}/.test(a)) out.push('js/learn.js learnPathAsk_: a path file is asked without its key in data/q/path-keys.json (a 404 for every path not built)');
  return out;
}
module.exports = { run, fail: 'unbuilt path files are asked (404s)', pass: 'only path files the build wrote are asked',
  breaks: [{ what: 'the list not written', p: 'unwritten' }, { what: 'a file asked unlisted', p: 'asked' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('path-keys: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('path-keys: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
