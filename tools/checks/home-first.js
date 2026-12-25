/* @family. — tools/checks/home-first.js NO LINK, THE FIRST FINDER STEP (owner, 24 Dec, owner.json Finder "The home screen": replaces "the site
   reopens where you left off"): atfamily.co.uk with no #path opens on the first Finder step, signed in or not. js/shell.js pathRestore_ moves
   nothing and no page script reads a kept path back. Planted: a kept path restored at load. because: owner */
'use strict';
function run(read, tracked, plant) {
  let s = read('js/shell.js'); const out = [];
  if (plant && plant.p === 'restore') s = s.replace('function pathRestore_() { return false; }', "function pathRestore_() { const k = localStorage.getItem('lastPath'); if (k && !location.hash) location.hash = k; return !!k; }");
  const m = /function pathRestore_\(\) \{([^\n]*)\}/.exec(s);
  if (!m || m[1].trim() !== 'return false;') out.push('js/shell.js pathRestore_: it moves the home screen (owner, 24 Dec: no link shows the first step)');
  const files = ['js/shell.js', 'js/sign.js', 'js/store.js'].map(f => { try { return f === 'js/shell.js' ? s : read(f); } catch (e) { return ''; } });
  files.forEach((t, i) => { if (/getItem\([^)]*path/i.test(t) || /location\.hash\s*=\s*[^;]*(getItem|dataKeep_)/.test(t)) out.push(['js/shell.js', 'js/sign.js', 'js/store.js'][i] + ': a kept path is read back at load'); });
  return out;
}
module.exports = { run, fail: 'the home screen reopens a kept path', pass: 'no link opens on the first Finder step',
  breaks: [{ what: 'a kept path restored at load', p: 'restore' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('home-first: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('home-first: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
