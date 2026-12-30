/* @family. — tools/checks/unmarked-total.js A QUESTION THAT CANNOT BE MARKED YET STILL SAYS ITS MARKS (audit, 30 Dec: 7,345 live questions whose key
   the server says is `unmarked`, P-AQA-8462-1806-1H 8.6 among them, showed no marks total). js/shell.js cardScore_ in a vm: such a row is
   "of n", "Can not be marked yet", no got; a shared start and a row with no marks have none. Planted: the line gone. because: word:shows */
'use strict';
const vm = require('vm');
function faults(read, plant) {
  let s = read('js/shell.js'); const i = s.indexOf('function cardScore_(x)'), j = s.indexOf('\n/*', s.indexOf("marked: got != null && !wait }; }", i));
  if (i === -1 || j === -1) return ['js/shell.js cardScore_ not found'];
  let f = s.slice(i, j); if (plant === 'gone') f = f.replace(/\n  if \(!ask && x && !x\._stem[^\n]*/, '');
  const c = { learnAsk_: () => null, learnKeyOf_: () => '', learnWire_: () => false, cardDoable_: () => true, sayRaw_: o => o.w + (o.vars ? ' ' + o.vars.n : ''), LEARN: { tried: {} } };
  vm.createContext(c); vm.runInContext(f + ';this.cs = cardScore_;', c);
  const out = [], a = c.cs({ marks: '1', asks: { unmarked: 1 } });
  if (a.of !== 'of-n 1' || a.got !== '' || a.mark !== 'cant-mark-yet') out.push('a question the key cannot mark yet shows no marks total (' + JSON.stringify(a) + ')');
  if (c.cs({ _stem: 1, marks: '2', asks: { unmarked: 1 } }).of) out.push('a shared start shows a marks total');
  if (c.cs({ asks: { unmarked: 1 } }).of) out.push('a row with no marks shows a total');
  return out;
}
module.exports = { fail: 'a question that cannot be marked yet shows no marks total', pass: 'a question that cannot be marked yet says its marks, never a got',
  run: (read, tr, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the line gone', p: 'gone' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = faults(read); o.forEach(x => console.error('unmarked-total: ' + x)); const caught = faults(read, 'gone').length > 0;
  console.log('unmarked-total: ' + (o.length || !caught ? 'FAIL' : 'ok')); process.exit(o.length || !caught ? 1 : 0); }
