/* @family. — tools/checks/rows-readonly.js NO CODE OUTSIDE THE STORE WRITES INTO THE DATA (owner, 13 Dec: slowness; the records are built once a
   data version, js/shell.js stuffTasksBuild_, so a row changed in place would be drawn stale until the next change). DATA is written only by
   js/store.js (keep_, a load), which moves the version. Every other script, comments aside: no `DATA.x = `, no write into a list or a row
   of it (`DATA.x[i].f = `, `DATA[k].f = `), no list changed in place (push, splice, sort, …), no Object.assign onto DATA, and none of those
   through a name given a DATA list (`const L = DATA.x; L.push(…)`). Read only, never run. Planted: a row's field written in place; a list
   grown in place through its name. because: should.once+should.now */
'use strict';
const OWN_ = ['js/store.js', 'js/kinds.js', 'js/core.js'];
const MUT_ = '(?:push|splice|unshift|pop|shift|sort|reverse|fill|copyWithin)\\(';
const REF_ = '\\bDATA(?:\\.\\w+|\\[[^\\]\\n]+\\])';
const WRITE_ = new RegExp(REF_ + '(?:\\[[^\\]\\n]*\\]|\\.\\w+)*\\s*(?:=(?![=>])|\\+=|-=|\\+\\+|--)');
const MUTATE_ = new RegExp(REF_ + '(?:\\[[^\\]\\n]*\\]|\\.\\w+)*\\.' + MUT_);
const ASSIGN_ = /Object\.assign\(\s*DATA\b/;
const ALIAS_ = new RegExp('(?:const|let|var)\\s+(\\w+)\\s*=\\s*' + REF_ + '\\s*[;,)]', 'g');
function faults(read, tracked, plant) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  (tracked || require('child_process').execSync('git ls-files', { cwd: require('path').join(__dirname, '../..') }).toString().split('\n'))
    .filter(f => /^js\/[^/]+\.js$/.test(f) && OWN_.indexOf(f) === -1).forEach(f => {
      let t; try { t = read(f); } catch (e) { return; } if (plant && plant.file === f) t = t.replace(plant.find, plant.put);
      const s = strip(t), say = (m, w) => out.push(f + ': ' + w + ': ' + m[0].slice(0, 80));
      let m; if ((m = s.match(WRITE_))) say(m, 'writes into DATA'); if ((m = s.match(MUTATE_))) say(m, 'changes a DATA list in place'); if ((m = s.match(ASSIGN_))) say(m, 'assigns onto DATA');
      let a; ALIAS_.lastIndex = 0; while ((a = ALIAS_.exec(s))) { const n = a[1], re = new RegExp('\\b' + n + '(?:\\[[^\\]\\n]*\\]\\.\\w+\\s*(?:=(?![=>])|\\+=|-=)|\\.' + MUT_ + ')'); const w = s.slice(a.index).match(re); if (w) say(w, 'changes a DATA list through ' + n); }
    });
  return out;
}
module.exports = { fail: 'code outside the store writes into the data in place', pass: 'only the store writes DATA: no row or list changed in place anywhere else',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'a row\'s field written in place', file: 'js/view.js', find: 'const had = DATA[askKeep_(x.kind)];', put: 'const had = DATA[askKeep_(x.kind)]; DATA[askKeep_(x.kind)][0].seen = 1;' },
    { what: 'a list grown in place through its name', file: 'js/view.js', find: 'const had = DATA[askKeep_(x.kind)];', put: 'const had = DATA[askKeep_(x.kind)]; had.push({});' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'), f = faults(rd);
  f.forEach(x => console.error('rows-readonly: ' + x)); console.log('rows-readonly: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
