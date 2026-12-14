/* @family. — tools/checks/task-sharing.js SHARING A TASK WITH PEOPLE (owner.json decisions, Sharing, 9 Dec): a task carries its people (its
   `person_id` set, a comma list of accounts); anyone adds anyone by typing an account name, an existing account only (a place or a device,
   the e-ink screen, may have one); everyone on it sees it, ticks it and edits it; nobody takes themselves off; what each types into its pill is their own (tools/checks/pill-entries.js);
   its details go to all on it, its price too (owner, 9 Dec: a price is a plain detail). One door (backend/items.gs `item`, mode set), its one sharing question (itemSharedWith_). because: should.once+persons */
'use strict';
const vm = require('vm');
const line = (src, re) => { const m = re.exec(src); return m ? m[0] : ''; };
function faults(read, plant) {
  const out = [];
  let it = read('backend/items.gs'), pa = read('backend/post-account.gs'), ln = read('js/learn.js');
  if (plant === 'nonmember') it = it.replace("const sharedOn_ = (people, me) => !!S(me) && people.map(S).indexOf(S(me)) !== -1;", 'const sharedOn_ = (people, me) => true;');
  if (plant === 'member') it = it.replace('return sharedOn_(taskOwners_(spec, data), v.id) || (', 'return (');
  if (plant === 'self') it = it.replace("  if (body.out === true && key(pid) === key(v.id)) return { error: text_('msg-you-cannot-leave-a-shared-task'), why: 'self' };\n", '');
  /* WHAT A SHARED TASK SENDS IS THE SCHEMA'S (kinds.task.fields `shared: true`), exactly what was shared before it was derived (minutes is now length; board and spec were never task details). */
  const shared = Object.entries(JSON.parse(read('data/settings/schema.json')).kinds.task.fields).filter(([f, v]) => v && v.shared && !(plant === 'price' && f === 'price')).map(([f]) => f).concat(plant === 'more' ? ['pin'] : []);
  const BEFORE = ['title', 'notes', 'when', 'repeat', 'end', 'length', 'category', 'people', 'place', 'price', 'costs', 'rrule', 'exdate', 'rdate', 'moved', 'link', 'subject', 'level'];
  if (shared.slice().sort().join() !== BEFORE.slice().sort().join()) out.push('the details a shared task sends changed: ' + shared.filter(f => BEFORE.indexOf(f) < 0).concat(BEFORE.filter(f => shared.indexOf(f) < 0).map(f => '-' + f)).join(', ') + ' (schema.json kinds.task.fields `shared`)');
  if (plant === 'gate') it = it.replace('const linked = !!pid;', 'const linked = !!pid && (!!spec.list || v.admin || pid === v.id || !!itemReach_(v)[pid]);');
  if (plant === 'unknown') it = it.replace('const linked = !!pid;', 'const linked = true;');
  /* A MEMBER SEES AND WRITES; A NON-MEMBER NEITHER (run, not read). */
  const on = line(it, /const sharedOn_ = [^\n]*\n/), S = 'const S = v => (v == null ? "" : String(v).trim()); ' + line(read('js/shared-cells.js'), /const listOf_ = [^\n]*\n/) + 'const pidsOf_ = r => listOf_(r && r.person_id); const colName_ = k => k.replace(/[A-Z]/g, c => "_" + c.toLowerCase());\n';
  if (!on) out.push('backend/items.gs has no sharedOn_ (is this person on the task?)');
  else { const c = vm.createContext({}); vm.runInContext(S + on + 'this.f = sharedOn_;', c);
    if (c.f(['P1', 'P2'], 'P9')) out.push('a person not on a shared task may see or write it (items.gs sharedOn_)');
    if (!c.f(['P1', 'P2'], 'P2')) out.push('a person on a shared task may not see it (items.gs sharedOn_)');
    if (c.f(['P1'], '')) out.push('a signed-out viewer counts as on a task (items.gs sharedOn_)'); }
  if (it.indexOf('function itemSharedWith_(spec, data, v, via) { return sharedOn_(taskOwners_(spec, data), v.id) || (') < 0) out.push('the one sharing question (itemSharedWith_) does not let the people on a task see it');
  if (!/if \(!taskMayChange_\(kind, spec, next, v\) \|\| \(have && !taskMayChange_\(kind, spec, have\.data, v\)\)\)/.test(it) || !/if \(LIST_KINDS\[kind\] \|\| [^\n]*return taskOwners_\(spec, data \|\| \{\}\);/.test(it)) out.push('taskWrite_ no longer holds a write to the people on the item (a member writes; a non-member is refused)');
  /* NOBODY TAKES THEMSELVES OFF; AN UNKNOWN ACCOUNT IS REFUSED; A TASK IS SHARED WITH ANYONE. */
  if (it.indexOf("if (body.out === true && key(pid) === key(v.id)) return { error: text_('msg-you-cannot-leave-a-shared-task'), why: 'self' };") < 0) out.push('a person may take themselves off a shared task (items.gs taskSet_)');
  if (it.indexOf('const person = findPerson(who, who), pid = person ? pidOf_(person) : \'\';') < 0 || it.indexOf('const linked = !!pid;') < 0) out.push('taskSet_ does not refuse an account that does not exist, or does not share a task with anyone by account name');
  { const m = /function taskSet_\(body, v\) \{[\s\S]*?\n}\n/.exec(it); if (!m || /itemReach_|taskViewer_\(person\)|acceptedParents|childrenOf/.test(m[0])) out.push('sharing is gated by a relation (taskSet_ lets only linked people be added; owner.json: anyone shares any task with any account)'); }
  /* WHAT A SHARED TASK SENDS: its details, its price like any other (owner, 9 Dec). */
  const sf = line(it, /const SHARED_FIELDS_ = [^\n]*\n/), sr = /function sharedRowPure_[\s\S]*?\n}\n/.exec(it);
  if (!sf || !sr) out.push('backend/items.gs has no sharedRowPure_ (what a shared task sends)');
  else { const c = vm.createContext({}); vm.runInContext(S + 'const TASK_SHARED = ' + JSON.stringify(shared) + ';\n' + sf + sr[0] + 'this.f = sharedRowPure_;', c);
    const o = c.f('T1', { title: 'Homework: p. 12', when: '2026-12-12', price: '2500', lesson_pence: '3000', cost: '4', person_id: ['P1', 'P2'] });
    if (o.price !== '2500') out.push('a shared task does not carry its price like any other detail');
    if (o.title !== 'Homework: p. 12' || o.when !== '2026-12-12' || JSON.stringify(o.people) !== '["P1","P2"]' ) out.push('a shared task is not sent with its title, due and people: ' + JSON.stringify(o)); }
  /* ONE DONE FOR ALL (owner.json: anyone on a shared task ticks it done): the one attempt record, tools/checks/done-one.js. */
  if (pa.indexOf('shared: sharedTasksOf_(taskViewer_(me))') < 0) out.push('a task shared with a person is not in their Docket (post-account.gs postDocketImport_ `shared`)');
  if (ln.indexOf('sharePart_(x)') < 0 || ln.indexOf("data: { share: pickKey_(x) }") < 0) out.push('the one card has no box to share a task by account name (js/learn.js sharePart_)');
  return out;
}
module.exports = {
  fail: 'sharing a task is broken: a non-member sees or writes it, a member cannot, one leaves it, an unknown account is let in, or its price is not sent',
  pass: 'a task is shared by account name: members see and edit it, each ticking their own; non-members do not; nobody leaves; no unknown account; its price sent like any detail',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'a non-member sees a shared task', p: 'nonmember' }, { what: 'a member does not see it', p: 'member' }, { what: 'one takes oneself off', p: 'self' },
    { what: 'the price left off a shared task', p: 'price' }, { what: 'an unknown account let in', p: 'unknown' }, { what: 'sharing gated by a relation', p: 'gate' }, { what: 'a shared task sends a detail it did not before', p: 'more' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('task-sharing: ' + x)); console.log('task-sharing: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
