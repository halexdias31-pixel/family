/* @family. — tools/checks/card-people.js PEOPLE ON EVERY SHARED TASK THAT HAS THEM (owner, 13 Dec: lessons showed their place but not their
   people): js/learn.js tickDetailMore_ says each person on a task but the viewer, first name, one tag each (" · ", the one tag split), run on a
   made-up lesson. Planted: the people dropped; joined into one tag. because: persons */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p; let ln = read('js/learn.js');
  if (p === 'none') ln = ln.replace("const who = [].concat(x.people || [])", "const who = [].concat([])");
  if (p === 'joined') ln = ln.replace("who: who.join(' \\u00b7 ')", "who: who.join(' and ')");
  const hl = ['const personHandle_ = ', 'const personMe_ = ', 'const personSay_ = '].map(h => { const i = ln.indexOf(h); return i < 0 ? '' : ln.slice(i, ln.indexOf('\nconst ', i + 1)); }).join('\n');
  const a = ln.indexOf('  const who = [].concat('), b = ln.indexOf('\n', a), w = hl + '\n' + ln.slice(a, b), j = (/who: who\.join\([^)]*\)/.exec(ln) || [''])[0], C = { USER: { personId: 'P1' }, sharePeople_: () => [{ personId: 'P2', title: 'Luca Rossi' }, { personId: 'P3', title: 'Sasha Grey' }] }, out = [];
  try { vm.runInNewContext('const x = { people: ["P1", "P2", "P3", "P2"] };' + w + '; this.r = ({ ' + j + ' }).who;', C); } catch (e) { C.r = 'throws ' + e.message; }
  if (C.r !== 'Luca · Sasha') out.push('js/learn.js tickDetailMore_ does not say a task\'s people (but the viewer), first names, one tag each: ' + C.r);
  return out;
}
module.exports = { run, fail: 'a shared task does not show its people', pass: 'every shared task shows its people, one tag each', breaks: [{ what: 'the people dropped', p: 'none' }, { what: 'the people one tag', p: 'joined' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('card-people: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('card-people: planted break not caught: ' + missed.join(', '));
  console.log('card-people: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
