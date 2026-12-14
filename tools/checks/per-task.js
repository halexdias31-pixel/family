/* @family. — tools/checks/per-task.js WHO SEES WHAT IS DECIDED ONLY PER TASK (owner.json decisions, 9 Dec): a task shared with three people is
   seen by those three, plus whoever made it; no relation ("family", "teaches") widens it. Run, not read:
   the door's own taskMaySee_ (backend/items.gs) over made-up rows (a lesson is a task: no viewers of its own).
   because: should.private+persons */
'use strict';
/* a list detail's values, the one reader both sides run (js/shared-cells.js listOf_) */
const listOf_ = read => { const c = require('vm').createContext({}); require('vm').runInContext(read('js/shared-cells.js') + ';this.listOf_ = listOf_;', c); return c.listOf_; };
/* THE ONE SEE RULE'S PIECES in backend/items.gs (videos.js reads them from here). */
const SEE_CONSTS = ['SET_WORDS_', 'itemSetWords_', 'sharedOn_'], SEE_FNS = ['taskMaySee_', 'itemPeople_', 'taskOwners_', 'itemSharedWith_'];
const vm = require('vm');
const fn = (src, name) => { const m = new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n}(\\n|$)').exec(src) || new RegExp('function ' + name + '\\([^\\n]*\\n').exec(src); return m ? m[0] : ''; };
const line = (src, re) => { const m = re.exec(src); return m ? m[0] : ''; };
function faults(read, plant) {
  const out = [];
  let it = read('backend/items.gs');
  if (plant === 'relation') it = it.replace('function itemSharedWith_(spec, data, v, via) { return sharedOn_(taskOwners_(spec, data), v.id) || (',
    'function itemSharedWith_(spec, data, v, via) { return sharedOn_(taskOwners_(spec, data), v.id) || itemPeople_(spec, data).some(id => ((itemReach_(v) || {})[id] || []).some(h => [].concat(via || []).indexOf(h) !== -1)) || (');
  if (plant === 'nonmember') it = it.replace("const sharedOn_ = (people, me) => !!S(me) && people.map(S).indexOf(S(me)) !== -1;", 'const sharedOn_ = (people, me) => !!S(me);');
  if (plant === 'member') it = it.replace('return sharedOn_(taskOwners_(spec, data), v.id) || (', 'return false && (');
  /* THE DOOR, RUN: a child P2 looked after by P1 and taught by P3; a task shared with P4 and P5, made by P4. */
  const code = SEE_CONSTS.map(n => line(it, new RegExp('const ' + n + ' = [^\\n]*\\n'))).join('') +
    SEE_FNS.map(n => fn(it, n)).join('');
  if (code.split('\n').filter(Boolean).length < 8) out.push('backend/items.gs has lost a piece of the one see rule (taskMaySee_, itemPeople_, itemSharedWith_, sharedOn_)');
  else {
    const reach = { P1: { P1: ['self'], P2: ['family'] }, P3: { P3: ['self'], P2: ['staff'] } };
    const c = vm.createContext({ listOf_: listOf_(read), S: v => (v == null ? '' : String(v).trim()), norm: v => String(v == null ? '' : v).trim().toLowerCase(),
      colName_: require('../lib/names.js').colName,
      itemReach_: v => reach[v.id] || {} });
    try { vm.runInContext(code + 'this.see = taskMaySee_;', c); } catch (e) { out.push('the one see rule does not run: ' + e.message); return out; }
    const V = id => ({ row: { person_id: id }, id, admin: false, owner: false }), task = { sheet: { owner: ['person_id'] }, see: { who: 'admin' } };
    const person = { sheet: { owner: ['person_id'] }, see: { who: 'self, family, staff, admin' } };
    const row = { task_id: 'T1', person_id: ['P4', 'P5', 'P6'] };
    row.person_id.forEach(p => { if (!c.see(task, row, V(p))) out.push('a member (' + p + ') does not see a task shared with them'); });
    ['P1', 'P3', 'P7'].forEach(p => { if (c.see(task, row, V(p))) out.push('a non-member (' + p + ') sees a task not shared with them'); });
    if (!c.see(person, { person_id: 'P2' }, V('P2'))) out.push('a person does not see their own record');
    if (c.see(person, { person_id: 'P2' }, V('P1'))) out.push('a relation ("family": one who looks after) grants visibility again');
    if (c.see(person, { person_id: 'P2' }, V('P3'))) out.push('a relation ("teaches") grants visibility again');
    if (c.see(task, row, { row: null, id: '', admin: false, owner: false })) out.push('a signed-out viewer sees a shared task');
  }
  return out;
}
module.exports = { SEE_CONSTS, SEE_FNS,
  fail: 'who sees what is not decided per task: a relation grants visibility, a non-member sees a task, or a member does not',
  pass: 'who sees what is decided per task alone: members see, non-members and relations do not',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'a relation grants visibility again', p: 'relation' }, { what: 'a non-member sees a task', p: 'nonmember' },
    { what: 'a member does not see it', p: 'member' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('per-task: ' + x)); console.log('per-task: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
