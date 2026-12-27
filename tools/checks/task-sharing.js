/* @family. — tools/checks/task-sharing.js SHARING A TASK WITH PEOPLE (owner.json decisions, Sharing, 9 Dec): a task carries its people (its
   `person_id` set, a comma list of accounts); anyone adds anyone by typing an account name, an existing account only (a place or a device,
   the e-ink screen, may have one); everyone on it sees it, ticks it and edits it; nobody takes themselves off; what each types into its pill is their own (tools/checks/pill-entries.js);
   its details go to all on it, its price too (owner, 9 Dec: a price is a plain detail). One door (backend/items.gs `item`, mode set), its one sharing question (taskSharedWith_). because: should.once+persons */
'use strict';
const vm = require('vm');
const line = (src, re) => { const m = re.exec(src); return m ? m[0] : ''; };
const PAGE_PLANTS = ['', 'box'];
async function page(plant) {
  const SB = require('../lib/site-browser.js'), js = plant === 'box' ? (t => t.replace('typed = sharePart_(x);', 'typed = [];')) : undefined;
  const pg = await SB.open({ as: 'child', at: '#type=Task&whose=Made%20by%20me', js, now: SB.NOW, ready: () => !!document.querySelector('#s-stuff .card'), timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { try { const x = stuffTasksBuild_().find(y => taskShareable_(y) && !y.sharedId) /* one's own task (a shared one is changed by its tags: tools/checks/shared-edit.js) */; if (!x) return { error: 'no shareable task' };
      const d = document.createElement('div'); d.innerHTML = taskPills_(x); const f = d.querySelector('form[data-share]');
      return { k: pickKey_(x), share: f ? f.dataset.share : null, box: !!(f && f.querySelector('[name="w"]')) }; } catch (e) { return { error: e.message }; } });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(q => ({ plant: q })))[Math.max(0, PAGE_PLANTS.indexOf(plant || ''))];
function faults(read, plant) {
  const out = [];
  let it = read('backend/items.gs'), pa = read('backend/post-account.gs'), ln = read('js/learn.js');
  if (plant === 'nonmember') it = it.replace("const sharedOn_ = (people, me) => !!S(me) && people.map(S).indexOf(S(me)) !== -1;", 'const sharedOn_ = (people, me) => true;');
  if (plant === 'member') it = it.replace('return sharedOn_(taskOwners_(spec, data), v.id) || (', 'return (');
  if (plant === 'docket') pa = pa.replace('shared: sharedTasksOf_(taskViewer_(me))', 'shared: []');
  if (plant === 'self') it = it.replace("  if (body.out === true && key(pid) === key(v.id)) return { error: text_('msg-you-cannot-leave-a-shared-task'), why: 'self' };\n", '');
  /* WHAT A SHARED TASK SENDS IS THE SCHEMA'S (kinds.task.details `shared: true`), exactly what was shared before it was derived (minutes is now length; board and spec were never task details). */
  const shared = Object.entries(JSON.parse(read('data/settings/schema.json')).kinds.task.details).filter(([f, v]) => v && v.shared && !(plant === 'price' && f === 'price')).map(([f]) => f).concat(plant === 'more' ? ['pin'] : []);
  const BEFORE = ['title', 'notes', 'when', 'repeat', 'end', 'length', 'people', 'place', 'price', 'costs', 'rrule', 'exdate', 'rdate', 'moved', 'link', 'subject', 'level', 'remind' /* owner, 22 Dec: reminders opt-in per person on a lesson */];
  if (shared.slice().sort().join() !== BEFORE.slice().sort().join()) out.push('the details a shared task sends changed: ' + shared.filter(f => BEFORE.indexOf(f) < 0).concat(BEFORE.filter(f => shared.indexOf(f) < 0).map(f => '-' + f)).join(', ') + ' (schema.json kinds.task.details `shared`)');
  if (plant === 'gate') it = it.replace('const linked = !!pid;', 'const linked = !!pid && (!!spec.list || v.admin || pid === v.id || !!itemReach_(v)[pid]);');
  if (plant === 'unknown') it = it.replace('const linked = !!pid;', 'const linked = true;');
  /* A MEMBER SEES AND WRITES; A NON-MEMBER NEITHER (run, not read). */
  const on = line(it, /const sharedOn_ = [^\n]*\n/), S = 'const S = v => (v == null ? "" : String(v).trim()); ' + line(read('js/shared-cells.js'), /const listOf_ = [^\n]*\n/) + 'const pidsOf_ = r => listOf_(r && r.person_id); const colName_ = k => k.replace(/[A-Z]/g, c => "_" + c.toLowerCase());\n';
  if (!on) out.push('backend/items.gs has no sharedOn_ (is this person on the task?)');
  else { const c = vm.createContext({}); vm.runInContext(S + on + 'this.f = sharedOn_;', c);
    if (c.f(['P1', 'P2'], 'P9')) out.push('a person not on a shared task may see or write it (items.gs sharedOn_)');
    if (!c.f(['P1', 'P2'], 'P2')) out.push('a person on a shared task may not see it (items.gs sharedOn_)');
    if (c.f(['P1'], '')) out.push('a signed-out viewer counts as on a task (items.gs sharedOn_)'); }
  /* THE REAL SHARE RULES, RUN (15 Dec; backend/items.gs in tools/lib/backend-vm.js, its planted text where a break plants it): on a made-up
     tasks tab (T1, on P1 and P2), as P2 (on it) and P9 (not on it), neither an admin: who sees it (taskSharedWith_), who writes it (taskWrite_),
     no leaving it, an unknown account refused, anyone added by account name (taskSet_). */
  { const B = require('../lib/backend-vm.js').load({ at: true, src: { 'items.gs': it } });
    let r; try { r = JSON.parse(B.$(`(() => { const spec = taskKind_("task");
      const T = { sheet: {}, headers: ["task_id", "person_id", "title", "when", "made_by", "notes"], rows: [{ _row: 2, task_id: "T1", person_id: ["P1", "P2"], title: "Mend", made_by: "P1" }] };
      read = () => T; readKind_ = () => T; clearCache = () => {}; taskRows_ = k => T.rows.map(x => ({ id: x.task_id, kind: k, data: Object.assign({}, x), _row: x }));
      setCells = (t, x, o) => { Object.assign(x, o); return Object.keys(o); }; addRow = () => true;
      findPerson = a => ({ P1: { person_id: "P1" }, P2: { person_id: "P2" }, P3: { person_id: "P3" } })[a] || null;
      const m = { id: "P2", row: { person_id: "P2" } }, n = { id: "P9", row: { person_id: "P9" } }, w = (b, v) => { try { return taskWrite_(b, v); } catch (e) { return { error: e.message }; } }, s = (b, v) => { try { return taskSet_(b, v); } catch (e) { return { error: e.message }; } };
      return JSON.stringify({ seeM: taskSharedWith_(spec, T.rows[0], m), seeN: taskSharedWith_(spec, T.rows[0], n),
        wN: w({ kind: "task", item: { task_id: "T1", title: "Mine" } }, n), wM: w({ kind: "task", item: { task_id: "T1", title: "Mend it" } }, m),
        self: s({ kind: "task", id: "T1", who: "P2", out: true }, m), unk: s({ kind: "task", id: "T1", who: "nobody" }, m),
        add: s({ kind: "task", id: "T1", who: "P3" }, m), people: T.rows[0].person_id }); })()`)); } catch (e) { r = { error: e.message }; }
    if (r.error) out.push('the share rules do not run: ' + r.error);
    else {
      if (!r.seeM) out.push('the one sharing question (taskSharedWith_) does not let the people on a task see it');
      if (r.seeN) out.push('a person not on a shared task sees it (taskSharedWith_)');
      if (!r.wM || !r.wM.ok) out.push('a person on a shared task may not write it (taskWrite_): ' + JSON.stringify(r.wM));
      if (!r.wN || !r.wN.error) out.push('a person not on a shared task may write it (taskWrite_)');
      if (!r.self || r.self.why !== 'self') out.push('a person may take themselves off a shared task (items.gs taskSet_): ' + JSON.stringify(r.self));
      if (!r.unk || r.unk.why !== 'who') out.push('taskSet_ does not refuse an account that does not exist: ' + JSON.stringify(r.unk));
      if (!r.add || !r.add.ok || String(r.people) !== 'P1,P2,P3') out.push('taskSet_ does not share a task with anyone by account name: ' + JSON.stringify(r.add) + ' ' + r.people);
    } }
  /* NOBODY TAKES THEMSELVES OFF; AN UNKNOWN ACCOUNT IS REFUSED; A TASK IS SHARED WITH ANYONE. */
  { const m = /function taskSet_\(body, v\) \{[\s\S]*?\n}\n/.exec(it); if (!m || /itemReach_|taskViewer_\(person\)|acceptedParents|childrenOf/.test(m[0])) out.push('sharing is gated by a relation (taskSet_ lets only linked people be added; owner.json: anyone shares any task with any account)'); }
  /* WHAT A SHARED TASK SENDS: its details, its price like any other (owner, 9 Dec). */
  const sf = line(it, /const SHARED_FIELDS_ = [^\n]*\n/), sr = /function sharedRowPure_[\s\S]*?\n}\n/.exec(it);
  if (!sf || !sr) out.push('backend/items.gs has no sharedRowPure_ (what a shared task sends)');
  else { const c = vm.createContext({}); vm.runInContext(S + 'const TASK_SHARED = ' + JSON.stringify(shared) + ';\n' + sf + sr[0] + 'this.f = sharedRowPure_;', c);
    const o = c.f('T1', { title: 'Homework: p. 12', when: '2026-12-12', price: '2500', lesson_pence: '3000', cost: '4', person_id: ['P1', 'P2'] });
    if (o.price !== '2500') out.push('a shared task does not carry its price like any other detail');
    if (o.title !== 'Homework: p. 12' || o.when !== '2026-12-12' || JSON.stringify(o.people) !== '["P1","P2"]' ) out.push('a shared task is not sent with its title, due and people: ' + JSON.stringify(o)); }
  /* ONE DONE FOR ALL (owner.json: anyone on a shared task ticks it done): the one attempt record, tools/checks/done-one.js. */
  /* THE DOCKET BRINGS THEM, RUN (post-account.gs postDocketImport_ read, in the backend vm): the reader's shared tasks, theirs alone */
  { let got; try { const B = require('../lib/backend-vm.js').load({ at: true, src: { 'post-account.gs': pa } });
      got = B.$('(() => { findPerson = () => ({ person_id: "P2", todo: "" }); jsonOut = o => o; sharedTasksOf_ = v => [{ id: "shared-T1", for: v && v.id }]; taskViewer_ = r => ({ id: r && r.person_id, row: r }); docketTasksOf_ = () => []; docketLeads_ = () => []; holdsSite_ = () => false; return JSON.stringify(postDocketImport_({ read: true, personId: "P2" }, "x", 0).shared); })()');
    } catch (e) { got = 'threw: ' + e.message; }
    if (got !== '[{"id":"shared-T1","for":"P2"}]') out.push('a task shared with a person is not in their Docket (post-account.gs postDocketImport_ `shared`): ' + got); }
  /* THE SHARE BOX, RUN (js/learn.js taskPills_ / sharePart_ on a made-up child's page): a shareable task's pills hold a form for it by its key, with a box for the account name */
  { const g = got(plant === 'box' ? 'box' : ''); if (!g || g.error) out.push('the page did not open: ' + ((g && g.error) || ''));
    else if (!g.k || g.share !== g.k || !g.box) out.push('the one card has no box to share a task by account name (js/learn.js sharePart_): ' + JSON.stringify(g)); }
  return out;
}
module.exports = {
  fail: 'sharing a task is broken: a non-member sees or writes it, a member cannot, one leaves it, an unknown account is let in, or its price is not sent',
  pass: 'a task is shared by account name: members see and edit it, each ticking their own; non-members do not; nobody leaves; no unknown account; its price sent like any detail',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'a non-member sees a shared task', p: 'nonmember' }, { what: 'a member does not see it', p: 'member' }, { what: 'one takes oneself off', p: 'self' },
    { what: 'the price left off a shared task', p: 'price' }, { what: 'an unknown account let in', p: 'unknown' }, { what: 'sharing gated by a relation', p: 'gate' }, { what: 'a shared task sends a detail it did not before', p: 'more' },
    { what: 'shared tasks left out of the Docket', p: 'docket' }, { what: 'no share box on the card', p: 'box' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('task-sharing: ' + x)); console.log('task-sharing: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
