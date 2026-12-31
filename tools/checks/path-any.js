/* @family. — tools/checks/path-any.js ANY TYPE HAS ITS ROW AHEAD, AS THE LIBRARY'S SHELF DOES (walk, 31 Dec: Any type drew Read · Use from the
   first bundle, then swapped them for Made by when the index came; a tap there landed on the wrong row): tools/learn-paths.js walks from both
   home values that hold the library, its shelf and Any type, and Any type's file names every kind, so it stands only until another kind's rows
   come (js/learn.js learnPathFits_). Planted: Any type not walked; its file naming only the library's kinds. because: should.still */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let B = read('tools/learn-paths.js'), L = read('js/learn.js');
  if (p === 'stands') L = L.replace('(p.kinds || []).every(k =>', '[].every(k =>');
  if (p === 'unwalked') B = B.replace(", [{ detail: 'type', value: ANY_ }]];", '];');
  if (p === 'kinds') B = B.replace('kinds: kindsOf(base),', 'kinds,');
  if (!/todo = \[\[\{ detail: 'type', value: shelf \}\], \[\{ detail: 'type', value: ANY_ \}\]\];/.test(B)) out.push('tools/learn-paths.js: Any type is not walked (its row is drawn from the first bundle, then swapped when the library comes)');
  if (!/kindsOf = base => \(base\[0\]\.value === ANY_ \? everyKind : kinds\)/.test(B) || !/kinds: kindsOf\(base\),/.test(B)) out.push('tools/learn-paths.js: Any type\'s file does not name every kind (it would stand over people and places once their rows come)');
  /* run: a file naming person gives way once people rows are in, and stands while none are (js/learn.js learnPathFits_ on made-up rows) */
  const head = 'const learnPathFits_ = ', i = L.indexOf(head), src = i === -1 ? '' : L.slice(i, L.indexOf('\n/*', i));
  const fits = rows => { try { const C = { KINDS_: () => ({ person: {} }), libOf_: () => ({}), triedKeys_: () => [], screenAll_: () => [], USER: null, DATA: { persons: rows } };
    require('vm').runInNewContext(src + '\nthis.f = learnPathFits_;', C); return C.f({ kinds: ['person'], free: true }); } catch (e) { return 'error'; } };
  if (fits([]) !== true || fits([{ name: 'x' }]) !== false) out.push('js/learn.js learnPathFits_: a file does not give way once a kind it names has rows (or does not stand while none have)');
  return out;
}
module.exports = { run, fail: 'Any type\'s row is drawn from part of the library', pass: 'Any type has its row ahead, as the shelf does',
  breaks: [{ what: 'Any type not walked', p: 'unwalked' }, { what: 'its file naming only the library\'s kinds', p: 'kinds' }, { what: 'a file that never gives way', p: 'stands' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('path-any: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('path-any: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
