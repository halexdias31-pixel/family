/* @family. — tools/checks/detail-says.js A VALUE SAID IN WORDS, NEVER A KEY OR A DEFAULT (owner, 12 Dec: "price-per-hour" and "1+ student 1+ hour" on
   every person card): each kinds.json detail's `per` has its words.json `price-per-<per>` word, and js/shell.js detailSay_ says nothing for a count of one.
   Planted: the word gone; a count of one said. because: should.word */
'use strict';
const vm = require('vm');
function details(o, out) { if (Array.isArray(o)) o.forEach(v => details(v, out)); else if (o && typeof o === 'object') { if (typeof o.detail === 'string') out.push(o); Object.values(o).forEach(v => details(v, out)); } return out; }
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let W = read('data/settings/words.json'), sh = read('js/shell.js');
  if (p === 'word') W = W.replace('"price-per-hour"', '"price-per-hour-gone"');
  if (p === 'one') sh = sh.replace('f.count ? (Number(v) > 1', 'f.count ? (Number(v) > 0');
  const words = JSON.parse(W).words || {}, K = require('../lib/site-data.js').facets(); /* every step as built: kinds.json and the schema fields' own (find) */
  [...new Set(details(K, []).filter(f => typeof f.per === 'string').map(f => f.per))].forEach(per => { if (!words['price-per-' + per]) out.push('no words.json "price-per-' + per + '": the key would show as the value'); });
  { const ds = (/^const detailSay_ = [^\n]*\n(?:[^\n]*\n){0,3}?[^\n]*: null\);/m.exec(sh) || [''])[0], D = { sayRaw_: o => o.w + ':' + (o.vars ? o.vars.n : '') };
    try { vm.runInNewContext(ds + '; this.r = [detailSay_({ count: "student" }, 1), detailSay_({ count: "student" }, 3)].join("|");', D); } catch (e) { D.r = 'throws ' + e.message; }
    if (D.r !== '|plus-students:3') out.push('js/shell.js detailSay_ says a count of one ("1+ student"): ' + D.r); }
  return out;
}
module.exports = { run, fail: 'a key or a default is said as a value', pass: 'every price per unit has its words, and a count of one says nothing', breaks: [{ what: 'word gone', p: 'word' }, { what: 'one said', p: 'one' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('detail-says: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('detail-says: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
