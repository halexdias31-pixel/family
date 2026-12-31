/* @family. — tools/checks/mark-pending.js A MARK ON ITS WAY SHOWS NO SCORE (walk, 31 Dec: a guest's right answer showed a dimmed "0 of 1" for
   ~4 s while the server marked it, read as wrong): js/shell.js doneTags_, run on made-up scores, draws "…" in the got tag while `wait` holds no
   got, "0" for no try, and the mark once in. Planted: the pending tag said as 0. because: should.true */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let s = read('js/shell.js'); const out = [];
  if (plant && plant.p === 'zero') s = s.replace("c.got || (c.wait ? '\\u2026'", "c.got || (c.wait ? '0'");
  const i = s.indexOf('const doneTags_ = '), src = i === -1 ? '' : s.slice(i, s.indexOf('\n', i));
  const draw = c => { try { const C = { cardScore_: () => c, pill_: (k, o) => o.html ? o.html.join('|') : o.text }; vm.runInNewContext(src + '\nthis.f = doneTags_;', C); return C.f({}); } catch (e) { return 'error ' + e.message; } };
  const pend = draw({ got: '', of: 'of 1', none: true, wait: true }), none = draw({ got: '', of: 'of 1', none: true }), got = draw({ got: '1', of: 'of 1', marked: true });
  if (pend !== '\u2026|of 1') out.push('js/shell.js doneTags_: a mark on its way shows "' + pend + '", not "…|of 1" (no score until it comes)');
  if (none !== '0|of 1') out.push('js/shell.js doneTags_: an untried card shows "' + none + '", not "0|of 1"');
  if (got !== '1|of 1') out.push('js/shell.js doneTags_: a mark in shows "' + got + '", not "1|of 1"');
  return out;
}
module.exports = { run, fail: 'a mark on its way shows a score', pass: 'a mark on its way shows no score', breaks: [{ what: 'the pending tag said as 0', p: 'zero' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('mark-pending: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('mark-pending: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
