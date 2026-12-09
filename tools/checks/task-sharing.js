/* @family. — tools/checks/task-sharing.js SHARING A TASK WITH PEOPLE (owner.json decisions, Sharing, 9 Dec): a task carries its people (its
   `person_id` set, a comma list of accounts); anyone adds anyone by typing an account name, an existing account only (a place or a device,
   the e-ink screen, may have one); everyone on it sees it, ticks it and edits it; nobody takes themselves off; replies are seen by all on it;
   a child never sees a price. One door (backend/items.gs `item`, mode set), its one sharing question (itemSharedWith_). because: should.once+persons */
'use strict';
const vm = require('vm');
const line = (src, re) => { const m = re.exec(src); return m ? m[0] : ''; };
function faults(read, plant) {
  const out = [];
  let it = read('backend/items.gs'), ek = read('backend/eink.gs'), pa = read('backend/post-account.gs'), ln = read('js/learn.js');
  if (plant === 'nonmember') it = it.replace("const sharedOn_ = (people, me) => !!S(me) && people.map(S).indexOf(S(me)) !== -1;", 'const sharedOn_ = (people, me) => true;');
  if (plant === 'member') it = it.replace('return sharedOn_(itemOwners_(spec, data), v.id) || (', 'return (');
  if (plant === 'self') it = it.replace("  if (body.out === true && key(pid) === key(v.id)) return { error: text_('msg-you-cannot-leave-a-shared-task'), why: 'self' };\n", '');
  if (plant === 'price') it = it.replace(/(const SHARED_FIELDS_ = \[[^\]]*)\]/, "$1, 'price']");
  if (plant === 'gate') it = it.replace('const linked = !!pid;', 'const linked = !!pid && (!!spec.list || v.admin || pid === v.id || !!itemReach_(v)[pid]);');
  if (plant === 'unknown') it = it.replace('const linked = !!pid;', 'const linked = true;');
  /* A MEMBER SEES AND WRITES; A NON-MEMBER NEITHER (run, not read). */
  const on = line(it, /const sharedOn_ = [^\n]*\n/), S = 'const S = v => (v == null ? "" : String(v).trim()); const pidOf_ = r => S(r.person_id);\n';
  if (!on) out.push('backend/items.gs has no sharedOn_ (is this person on the task?)');
  else { const c = vm.createContext({}); vm.runInContext(S + on + 'this.f = sharedOn_;', c);
    if (c.f(['P1', 'P2'], 'P9')) out.push('a person not on a shared task may see or write it (items.gs sharedOn_)');
    if (!c.f(['P1', 'P2'], 'P2')) out.push('a person on a shared task may not see it (items.gs sharedOn_)');
    if (c.f(['P1'], '')) out.push('a signed-out viewer counts as on a task (items.gs sharedOn_)'); }
  if (it.indexOf('function itemSharedWith_(spec, data, v, via) { return sharedOn_(itemOwners_(spec, data), v.id) || (') < 0) out.push('the one sharing question (itemSharedWith_) does not let the people on a task see it');
  if (!/if \(owners\.indexOf\(v\.id\) === -1 \|\| \(have && itemOwners_\(spec, have\.data\)\.indexOf\(v\.id\) === -1\)\)/.test(it)) out.push('itemWrite_ no longer holds a write to the people on the item (a member writes; a non-member is refused)');
  /* NOBODY TAKES THEMSELVES OFF; AN UNKNOWN ACCOUNT IS REFUSED; A TASK IS SHARED WITH ANYONE. */
  if (it.indexOf("if (body.out === true && key(pid) === key(v.id)) return { error: text_('msg-you-cannot-leave-a-shared-task'), why: 'self' };") < 0) out.push('a person may take themselves off a shared task (items.gs itemSet_)');
  if (it.indexOf('const person = findPerson(who, who), pid = person ? pidOf_(person) : \'\';') < 0 || it.indexOf('const linked = !!pid;') < 0) out.push('itemSet_ does not refuse an account that does not exist, or does not share a task with anyone by account name');
  { const m = /function itemSet_\(body, v\) \{[\s\S]*?\n}\n/.exec(it); if (!m || /itemReach_|itemViewer_\(person\)|acceptedParents|childrenOf/.test(m[0])) out.push('sharing is gated by a relation (itemSet_ lets only linked people be added; owner.json: anyone shares any task with any account)'); }
  /* WHAT A SHARED TASK SENDS: its own words, never a price (children never see prices). */
  const sf = line(it, /const SHARED_FIELDS_ = [^\n]*\n/), sr = /function sharedRowPure_[\s\S]*?\n}\n/.exec(it);
  if (!sf || !sr) out.push('backend/items.gs has no sharedRowPure_ (what a shared task sends)');
  else { const c = vm.createContext({}); vm.runInContext(S + sf + sr[0] + 'this.f = sharedRowPure_;', c);
    const o = c.f('T1', { title: 'Homework: p. 12', when: '2026-12-12', price: '2500', lesson_pence: '3000', cost: '4', person_id: 'P1,P2', replies: '2026-12-09T10:00\tP2\tdone q1' });
    const money = Object.keys(o).filter(k => /price|pence|cost|fee|amount/i.test(k));
    if (money.length) out.push('a shared task sends a price to whoever is on it, a child included: ' + money.join(', '));
    if (o.title !== 'Homework: p. 12' || o.when !== '2026-12-12' || JSON.stringify(o.people) !== '["P1","P2"]' || o.replies.length !== 1) out.push('a shared task is not sent with its title, due, people and replies: ' + JSON.stringify(o)); }
  /* ONE DONE FOR ALL (owner.json: anyone on a shared task ticks it done): the one attempt record, tools/checks/done-one.js. */
  if (pa.indexOf('shared: itemSharedTasks_(itemViewer_(me))') < 0) out.push('a task shared with a person is not in their Docket (post-account.gs postDocketImport_ `shared`)');
  if (it.indexOf('if (S(body.shared)) {') < 0) out.push('a reply on a shared task is not kept on the task for everyone on it (items.gs itemReplyAdd_)');
  if (ek.indexOf('einkShared_().concat(') < 0) out.push('a task shared with the e-ink account is not shown on the screen (backend/eink.gs)');
  if (ln.indexOf('sharePart_(x)') < 0 || ln.indexOf("data: { share: pickKey_(x) }") < 0) out.push('the one card has no box to share a task by account name (js/learn.js sharePart_)');
  return out;
}
module.exports = {
  fail: 'sharing a task is broken: a non-member sees or writes it, a member cannot, one leaves it, an unknown account is let in, or a price is sent',
  pass: 'a task is shared by account name: members see, tick, edit and reply; non-members do not; nobody leaves; no unknown account; no price',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'a non-member sees a shared task', p: 'nonmember' }, { what: 'a member does not see it', p: 'member' }, { what: 'one takes oneself off', p: 'self' },
    { what: 'a price sent on a shared task', p: 'price' }, { what: 'an unknown account let in', p: 'unknown' }, { what: 'sharing gated by a relation', p: 'gate' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('task-sharing: ' + x)); console.log('task-sharing: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
