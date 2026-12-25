/* @family. — tools/checks/one-value.js ONE VALUE A DETAIL ON THE PATH (live, 25 Dec: examYear=2022&examYear=2023&… grew with each tap until a pt-BR
   walk's page crashed): js/shell.js pathReduce_, run on made-up paths, never holds a detail twice; a detail chosen again replaces its value,
   and what came after it stays. Planted: a choice always appended. because: should.true */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let s = read('js/shell.js');
  if (plant) s = s.replace(/for \(let j = base\.length - 1; j >= 0; j--\) if \(base\[j\]\.detail === String\(act\.detail\)\) base\.splice\(j, 1\); /, '');
  const m = /function pathReduce_\(st, act\) \{[\s\S]*?\n  return \{ base \};\n\}/.exec(s); if (!m) return ['js/shell.js: no pathReduce_'];
  const C = {}; vm.runInNewContext(m[0] + '; this.f = pathReduce_;', C);
  const p = b => b.map(c => c.detail + '=' + c.value).join('&'), out = [];
  let st = { base: [{ detail: 'type', value: 'Task' }, { detail: 'examYear', value: '2022' }, { detail: 'month', value: 'June' }] };
  st = C.f(st, { t: 'add', detail: 'examYear', value: '2023' });
  if (p(st.base) !== 'type=Task&month=June&examYear=2023') out.push('choosing a year again gives ' + p(st.base) + ', not type=Task&month=June&examYear=2023');
  st = C.f(st, { t: 'add', detail: 'set', value: 'Paper 1' });
  if (p(st.base) !== 'type=Task&month=June&examYear=2023&set=Paper 1') out.push('a new detail is not added at the end: ' + p(st.base));
  return out;
}
module.exports = { run, fail: 'a detail is held twice on the path', pass: 'a detail chosen again replaces its value', breaks: [{ what: 'a choice always appended', p: 'append' }] };
