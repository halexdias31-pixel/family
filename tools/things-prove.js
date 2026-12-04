/* @family. — tools/things-prove.js (--prove): ONE KIND OF STORED ROW (owner, 4 Dec). For every kind backend/things.gs thingsMove_ names,
   no code outside the store path (core.gs store*, things.gs) reads its old place: the items tab for that kind, or its old tab by name.
   Red if one does. because: should.once (all shown is true now: a moved kind read from two places could show what is no longer true) */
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
      if (/TAB\.items/.test(line) && line.indexOf("'" + k + "'") >= 0) bad.push(f + ':' + (i + 1) + ' reads ' + k + ' from the items tab');
      if (tab && new RegExp("getSheetByName\\(\\s*['\"]" + tab + "['\"]").test(line)) bad.push(f + ':' + (i + 1) + ' opens the old ' + tab + ' tab');
      if (/data_1/.test(line) && line.indexOf("'" + k + "'") >= 0) bad.push(f + ':' + (i + 1) + ' reads ' + k + "'s items cell");
    });
  });
});
/* ONE ROW PER ID: thingsOnce_ keeps the first, passes over an identical copy, names a differing one; the read and add paths use it. */
const sh = fs.readFileSync(path.join(root, 'js/shared-things.js'), 'utf8'), core = fs.readFileSync(path.join(be, 'core.gs'), 'utf8');
const once = new Function(sh + '; return thingsOnce_;')(), eq = (a, b) => a.v === b.v, k = r => r.id;
const o1 = once([{ id: 'a', v: 1 }, { id: 'a', v: 1 }, { id: '', v: 2 }, { id: '', v: 3 }], k, eq), o2 = once([{ id: 'a', v: 1 }, { id: 'a', v: 2 }], k, eq);
if (o1.rows.length !== 3 || o1.clash.length || o2.clash.join() !== 'a') bad.push('thingsOnce_ does not keep one row per id');
if (!/thingsOnce_\(mine/.test(core)) bad.push('core.gs storeRead_ does not read things one row per id');
if (!/t\.moved\.th && id && t\.rows\.some/.test(core)) bad.push('core.gs storeAdd_ does not refuse an id already in things');
/* THE OLD READ PATH IS GONE: the store (core.gs) never reads an items cell or the items tab. */
if (/data_1|TAB\.items/.test(core)) bad.push('core.gs still reads the items tab');
if (bad.length) { console.error('things-prove: a moved kind is read from its old place:\n' + bad.join('\n')); process.exit(1); }
console.log('things-prove: ' + moved.length + ' kind(s) moved (' + moved.join(', ') + '); none read from its old place');
// @check
