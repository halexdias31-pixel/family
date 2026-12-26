/* @family. — tools/checks/shared-people-names.js A SHARED TASK'S PEOPLE ARE NAMES, NEVER IDS (owner, 13 Dec: first names; live walk, 26 Dec:
   a shared task's people came back as raw ids: the New task card's `people`, a shared detail, overwrote the handles). backend/items.gs
   sharedRowPure_, run, sends each person on it (its set and its New task people) by handle, one with no handle left out; js/learn.js
   personSay_, run, says a person the viewer is shown by first name, else the handle sent, and an own task's unknown id as nothing.
   Planted: the shared details overwrite the people; an id said where no handle is known. because: persons */
'use strict';
const vm = require('vm');
const fnOf = (src, n) => { const a = src.indexOf('function ' + n + '('); return a < 0 ? '' : src.slice(a, src.indexOf('\n}\n', a) + 2); };
const constOf = (src, n) => { const a = src.indexOf('const ' + n + ' = '); return a < 0 ? '' : src.slice(a, src.indexOf('\nconst ', a + 1)); };
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let be = read('backend/items.gs'), ln = read('js/learn.js');
  if (p === 'over') be = be.replace("if (f !== 'people' && S(data[f]))", 'if (S(data[f]))');
  if (p === 'id') be = be.replace("return p ? S(p.handle).replace(/^@+/, '') : ''; }", "return p ? S(p.handle) || id : id; }");
  const sr = fnOf(be, 'sharedRowPure_'), st = fnOf(be, 'sharedTasksOf_');
  const nm = (/const name = id => \{[^\n]*?\} \/\*/.exec(st) || [''])[0].replace(/ \/\*$/, '');
  if (!sr || !nm) return ['backend/items.gs sharedRowPure_ or its handle lookup (sharedTasksOf_ `name`) not found'];
  const C = { S: x => (x == null ? '' : String(x).trim()), listOf_: v => (Array.isArray(v) ? v.map(String).filter(Boolean) : v == null || v === '' ? [] : [String(v)]), colName_: k => (k === 'madeBy' ? 'made_by' : k),
    SHARED_FIELDS_: ['title', 'when', 'people', 'notes'], findPerson: (a, id) => ({ PM: { person_id: 'PM', handle: '@maker' }, PK: { person_id: 'PK', handle: 'kid' } })[id] || null };
  C.pidsOf_ = r => C.listOf_(r && r.person_id);
  try { vm.runInNewContext(sr + nm + ';\nthis.row = sharedRowPure_; this.name = name;', C); } catch (e) { return ['sharedRowPure_ does not run: ' + e.message]; }
  const r = C.row('PM:t9', { made_by: 'PM', person_id: ['PM'], people: ['PM', 'PK', 'P-GONE'], title: 'Bring PE kit', when: '2027-01-02' }, C.name, 'PK');
  if (JSON.stringify(r.people) !== '["maker","kid"]') out.push('a shared task\'s people are sent as ' + JSON.stringify(r.people) + ', not their handles (no id)');
  if (r.made_by_name !== 'maker') out.push('a shared task\'s maker is sent as ' + JSON.stringify(r.made_by_name));
  /* the card */
  const fe = ['personHandle_', 'personMe_', 'personSay_'].map(n => constOf(ln, n)).join('\n');
  const F = { USER: { personId: 'PK', handle: 'kid' }, sharePeople_: () => [{ personId: 'PM', handle: 'maker', title: 'Mona Maker' }] };
  try { vm.runInNewContext(fe + '\nthis.say = personSay_; this.me = personMe_;', F); } catch (e) { return out.concat('personSay_ does not run: ' + e.message); }
  if (F.say('maker', { sharedId: 'PM:t9' }) !== 'Mona') out.push('a person the viewer is shown is not said by first name');
  if (F.say('someone', { sharedId: 'PM:t9' }) !== 'someone') out.push('a shared task\'s handle is not said where the viewer has no row for them');
  if (F.say('P-GONE', { id: 't1' }) !== '') out.push('an own task\'s unknown id is said as it is');
  if (!F.me('kid') || !F.me('PK')) out.push('the viewer is not known by handle or id (their own name would be said on their own task)');
  return out;
}
module.exports = { run, fail: 'a shared task\'s people are ids', pass: 'a shared task\'s people are names or handles, never ids',
  breaks: [{ what: 'the shared details overwrite the people', p: 'over' }, { what: 'an id said where no handle is known', p: 'id' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('shared-people-names: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('shared-people-names: planted break not caught: ' + missed.join(', '));
  console.log('shared-people-names: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
