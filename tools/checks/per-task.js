/* @family. — tools/checks/per-task.js WHO SEES WHAT IS DECIDED ONLY PER TASK (owner.json decisions, 9 Dec): a task shared with three people is
   seen by those three, plus whoever made it; no relation ("family", "teaches") widens it; children still never see prices. Run, not read:
   the door's own itemMaySee_ (backend/items.gs) over made-up rows, and a lesson's viewers (backend/booking.gs lessonViewAs_) from its set alone.
   because: should.private+persons */
'use strict';
const vm = require('vm');
const fn = (src, name) => { const m = new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n}(\\n|$)').exec(src) || new RegExp('function ' + name + '\\([^\\n]*\\n').exec(src); return m ? m[0] : ''; };
const line = (src, re) => { const m = re.exec(src); return m ? m[0] : ''; };
function faults(read, plant) {
  const out = [];
  let it = read('backend/items.gs'), bk = read('backend/booking.gs'), roles = read('data/settings/roles.js'), kinds = read('data/settings/kinds.json');
  if (plant === 'relation') it = it.replace('function itemSharedWith_(spec, data, v, via) { return sharedOn_(itemOwners_(spec, data), v.id) || (',
    'function itemSharedWith_(spec, data, v, via) { return sharedOn_(itemOwners_(spec, data), v.id) || inSet_(itemPeople_(spec, data), itemReach_(v), via) || (');
  if (plant === 'nonmember') it = it.replace("const sharedOn_ = (people, me) => !!S(me) && people.map(S).indexOf(S(me)) !== -1;", 'const sharedOn_ = (people, me) => !!S(me);');
  if (plant === 'member') it = it.replace('return sharedOn_(itemOwners_(spec, data), v.id) || (', 'return false && (');
  if (plant === 'price') roles = roles.replace('noMoney: !!x && (!!x.child || !!x.noMoney)', 'noMoney: !!x && !!x.noMoney');
  if (plant === 'lesson') bk = bk.replace('  if (id && lessonSetHas_(ls, id)) return \'payer\';\n', "  if (id && lessonSetHas_(ls, id)) return 'payer';\n  if (id && lessonAllWhoPure_(ls).some(l => acceptedParents(l).some(p => pidOf_(p) === id))) return 'payer';\n");
  /* THE DOOR, RUN: a child P2 looked after by P1 and taught by P3; a task shared with P4 and P5, made by P4. */
  const code = ['itemOwnerOnly_', 'itemSetWords_', 'sharedOn_'].map(n => line(it, new RegExp('const ' + n + ' = [^\\n]*\\n'))).join('') +
    ['itemMaySee_', 'itemPeople_', 'itemOwners_', 'itemSharedWith_'].map(n => fn(it, n)).join('');
  if (code.split('\n').filter(Boolean).length < 8) out.push('backend/items.gs has lost a piece of the one see rule (itemMaySee_, itemPeople_, itemSharedWith_, sharedOn_)');
  else {
    const reach = { P1: { P1: ['self'], P2: ['family'] }, P3: { P3: ['self'], P2: ['staff'] } };
    const c = vm.createContext({ S: v => (v == null ? '' : String(v).trim()), norm: v => String(v == null ? '' : v).trim().toLowerCase(),
      colName_: k => ({ personId: 'person_id', learnerId: 'learner_id' })[k] || k,
      inSet_: (about, r, via) => about.some(id => ((r || {})[id] || []).some(h => via.indexOf(h) !== -1)), itemReach_: v => reach[v.id] || {} });
    try { vm.runInContext(code + 'this.see = itemMaySee_;', c); } catch (e) { out.push('the one see rule does not run: ' + e.message); return out; }
    const V = id => ({ row: { person_id: id }, id, admin: false, owner: false }), task = { sheet: { owner: ['person_id'] }, see: { who: 'admin' } };
    const person = { sheet: { owner: ['person_id'] }, see: { who: 'self, family, staff, admin' } };
    const row = { task_id: 'T1', person_id: 'P4,P5,P6' };
    ['P4', 'P5', 'P6'].forEach(p => { if (!c.see(task, row, V(p))) out.push('a member (' + p + ') does not see a task shared with them'); });
    ['P1', 'P3', 'P7'].forEach(p => { if (c.see(task, row, V(p))) out.push('a non-member (' + p + ') sees a task not shared with them'); });
    if (!c.see(person, { person_id: 'P2' }, V('P2'))) out.push('a person does not see their own record');
    if (c.see(person, { person_id: 'P2' }, V('P1'))) out.push('a relation ("family": one who looks after) grants visibility again');
    if (c.see(person, { person_id: 'P2' }, V('P3'))) out.push('a relation ("teaches") grants visibility again');
    if (c.see(task, row, { row: null, id: '', admin: false, owner: false })) out.push('a signed-out viewer sees a shared task');
  }
  /* A LESSON IS SEEN BY ITS SET (the learner, the tutor, the payer and the carers it names), never by a relation outside it. */
  const lv = fn(bk, 'lessonViewAs_');
  if (!lv) out.push('backend/booking.gs has no lessonViewAs_');
  else if (/acceptedParents|childrenOf|bookedCircles_/.test(lv)) out.push('a lesson is seen through a relation (lessonViewAs_ reads a family or teaching link, not the lesson\'s set)');
  else if (lv.indexOf('lessonSetHas_(ls, id)') < 0) out.push('a lesson is not seen by the people in its set (lessonViewAs_)');
  /* CHILDREN NEVER SEE PRICES: the one viewer rule withholds them from a child; the price detail rule names the price fields; the net is on. */
  const vo = fn(roles, 'viewerOf_');
  try { const c = vm.createContext({ SEE_ROLES: ['student', 'client', 'tutor', 'admin'] }); vm.runInContext(vo + 'this.v = viewerOf_;', c);
    if (!c.v({ child: true }).noMoney) out.push('a child is sent prices (roles.js viewerOf_ noMoney)'); } catch (e) { out.push('roles.js viewerOf_ does not run'); }
  let K = {}; try { K = JSON.parse(kinds); } catch (e) { /* named below */ }
  const pr = (((((K.details || {}).price || {}).see || {}).hide || {}).prices) || [];
  if (['price', 'rate', 'total_pence'].some(f => pr.indexOf(f) < 0)) out.push('kinds.json details.price no longer names the price fields hidden from a child');
  if (read('backend/people.gs').indexOf('function kidPricesOff_(') < 0) out.push('backend/people.gs has no kidPricesOff_ (no price reaches a child)');
  return out;
}
module.exports = {
  fail: 'who sees what is not decided per task: a relation grants visibility, a non-member sees a task, a member does not, or a child sees a price',
  pass: 'who sees what is decided per task alone: members see, non-members and relations do not; a lesson by its set; no price to a child',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'a relation grants visibility again', p: 'relation' }, { what: 'a non-member sees a task', p: 'nonmember' },
    { what: 'a member does not see it', p: 'member' }, { what: 'a child sees a price', p: 'price' }, { what: 'a carer outside the set sees a lesson', p: 'lesson' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('per-task: ' + x)); console.log('per-task: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
