/* @family. — tools/checks/text-order.js A TEXT'S CARDS IN ITS BOOK'S OWN ORDER (owner, 6 Dec: Letters before Chapter 1 in Frankenstein, a
   prologue before Act 1; never a sort by name or number). Two halves: every set-text record (tools/lib/text-rows.js) carries `_at` rising in
   the order its parts stand in data/texts/index.json, which is the source's order (tools/import-texts.js); and the one row order (js/shell.js
   orderOf_) puts records with `_at` in that order, whatever their names say. Planted: the records reversed, and orderOf_ sorting by name. */
'use strict';
const vm = require('vm');
function orderFn(src) {
  const a = src.indexOf('const byName_ ='), b = src.indexOf('/* THE ROW: all of it');
  if (a < 0 || b < 0) throw new Error('js/shell.js: byName_/orderOf_ not found');
  const ctx = { MONTH_NAMES: [] }; vm.createContext(ctx);
  vm.runInContext(src.slice(a, b).replace(/^const /gm, 'var '), ctx);
  return ctx.orderOf_;
}
function run(text, tracked, plant) {
  const bad = [], TR = require('../lib/text-rows.js');
  const rows = plant && plant.rows ? plant.rows : TR.rows();
  const byBook = {}; rows.forEach(r => (byBook[r._in] = byBook[r._in] || []).push(r));
  Object.keys(byBook).forEach(k => { const L = byBook[k];
    for (let i = 1; i < L.length; i++) if (!(L[i]._at > L[i - 1]._at)) { bad.push(k + ': "' + L[i].name + '" is not after "' + L[i - 1].name + '" in its book'); break; } });
  const shell = plant && plant.shell ? plant.shell : text('js/shell.js');
  let order; try { order = orderFn(shell); } catch (e) { return bad.concat(e.message); }
  const sample = [{ _at: 0, name: 'Letter 1' }, { _at: 1, name: 'Letter 2' }, { _at: 2, name: 'Chapter 1' }, { _at: 3, name: 'Chapter 10' }, { _at: 4, name: 'Chapter 2' }];
  const got = order(sample.slice().reverse(), x => x.name, null).map(x => x.name).join(' | '), want = sample.map(x => x.name).join(' | ');
  if (got !== want) bad.push('js/shell.js orderOf_ does not keep a book\'s own order: ' + got);
  return bad;
}
module.exports = { run, breaks: [
  { what: 'a book\'s records out of order', rows: [{ _in: 'b', _at: 2, name: 'Chapter 1' }, { _in: 'b', _at: 1, name: 'Letter 1' }] },
  { what: 'orderOf_ sorting by name', shell: "const byName_ = (say) => (a, b) => String(say(a)).localeCompare(String(say(b)), undefined, { numeric: true });\nconst orderOf_ = (l, say) => l.slice().sort(byName_(say));\n/* THE ROW: all of it */" }
], fail: 'a text\'s cards keep the order of the book they come from', pass: 'set texts in their books\' own order' };
