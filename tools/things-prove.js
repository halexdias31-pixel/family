/* @family. — tools/things-prove.js (--prove): ONE KIND OF STORED ROW (owner, 4 Dec). For every kind backend/things.gs thingsMove_ names,
   no code outside the store path (core.gs store*, things.gs) reads its old place: the items tab for that kind, or its old tab by name.
   Red if one does. because: should.true (all shown is true now: a moved kind read from two places could show what is no longer true) */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), be = path.join(root, 'backend');
const src = fs.readFileSync(path.join(be, 'store-things.gs'), 'utf8');
const moved = JSON.parse((/function thingsMove_\(\) \{ return (\[[^\]]*\]); \}/.exec(src) || [])[1].replace(/'/g, '"'));
const kinds = require('./lib/kinds-src.js').kindsJson(), def = Object.assign({}, kinds.stored || {}, kinds.kinds);
const allowed = ['store-things.gs', 'core.gs', 'access-jobs.gs'];
const bad = [];
fs.readdirSync(be).filter(f => f.endsWith('.gs') && allowed.indexOf(f) < 0).forEach(f => {
  fs.readFileSync(path.join(be, f), 'utf8').split('\n').forEach((line, i) => {
    moved.forEach(k => {
      const tab = ((def[k] || {}).sheet || {}).tab;
      if (/storeImg_\(\s*TAB\.items/.test(line) && line.indexOf("'" + k + "'") >= 0) bad.push(f + ':' + (i + 1) + ' reads ' + k + ' from the items tab');
      if (tab && new RegExp("getSheetByName\\(\\s*['\"]" + tab + "['\"]").test(line)) bad.push(f + ':' + (i + 1) + ' opens the old ' + tab + ' tab');
      if (/data_1/.test(line) && line.indexOf("'" + k + "'") >= 0) bad.push(f + ':' + (i + 1) + ' reads ' + k + "'s items cell");
    });
  });
});
if (bad.length) { console.error('things-prove: a moved kind is read from its old place:\n' + bad.join('\n')); process.exit(1); }
console.log('things-prove: ' + moved.length + ' kind(s) moved (' + moved.join(', ') + '); none read from its old place');
// @check
