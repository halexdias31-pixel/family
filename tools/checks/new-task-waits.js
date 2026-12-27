/* @family. — tools/checks/new-task-waits.js WHAT WAS TYPED STAYS IN VIEW WHILE IT IS SENT (live walk, iPhone 13, 26 Dec: "New task", words
   typed and Enter: the box emptied and the card went back to saying how to type a task for the ~9 s the backend took, so the tap looked lost;
   owner.json `instant`: every tap answers in the same frame). js/sign.js newTaskAnswer_ and newTaskEdit_ are run on a made-up person with a
   send that never answers: at the paint that follows Enter the card must say the typed words (as typed: no new
   words to translate) or the task stand as its own card (view.js askPendingAdd_), and a send that fails must say so. Planted: the said line blanked while sending a task, and while sending a detail.
   because: should.once */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let s = read('js/sign.js');
  if (p === 'blank') s = s.replace("mine = askPendingAdd_(k, v);", "mine = null;");
  if (p === 'edit') s = s.replace("NEW_.busy = true; NEW_.said = v; paint();", "NEW_.busy = true; NEW_.said = ''; paint();");
  const fn = name => (new RegExp('^function ' + name + '\\([\\s\\S]*?\\n\\}\\n', 'm').exec(s) || [''])[0];
  const add = fn('newTaskAnswer_'), edit = fn('newTaskEdit_') + ((/^const newTagVal_ = [^\n]*/m.exec(s) || [''])[0]);
  if (!add || !edit) return ['js/sign.js newTaskAnswer_ or newTaskEdit_ not found'];
  const says = d => /^(Walk the dog|Friday)$/.test(String(d)) ? '' : JSON.stringify(d) || 'nothing';
  /* A PROMISE THAT SETTLES IN THE SAME TURN (the check runs synchronously; an add waits for the one before it: Promise.resolve(before)). */
  const SyncP = function (ex) { let done = false, val, cbs = []; const fire = v => { if (done) return; if (v && typeof v.then === 'function') { v.then(fire); return; } done = true; val = v; cbs.splice(0).forEach(f => f(v)); };
    this.then = f => new SyncP(r => { const go = v => r(f ? f(v) : v); if (done) go(val); else cbs.push(go); }); this.catch = () => this; ex(fire); };
  SyncP.resolve = v => new SyncP(r => r(v));
  const once = (call, fail) => { const C = { USER: { personId: 'P1' }, NEW_: { has: {}, last: 'Walk the dog', said: '' }, painted: [], NEW_DETAILS_: () => [], newIso_: d => String(d),
      KINDS_: () => ({}), pending: [], askPendingAdd_: (k, t) => (C.pending.push(t), t), askPendingDrop_: () => {}, kindAsks_: () => {}, api: () => null, saved_: (pr, o) => { C.o = o; return fail ? (o.undo(), SyncP.resolve(null)) : new SyncP(() => {}); }, Promise: SyncP };
    C.paint = () => C.painted.push(C.NEW_.said || C.pending[C.pending.length - 1]); /* the typed words in view: said on the card, or the task's own card (view.js askPendingAdd_) */
    vm.runInNewContext(add + edit + '\nthis.add = newTaskAnswer_; this.edit = newTaskEdit_;', C); call(C); return C; };
  const a = once(C => C.add('Walk the dog', { value: 'Walk the dog' }));
  if (!a.painted.length || says(a.painted[0])) out.push('New task: at the paint after Enter the card says ' + (a.painted.length ? says(a.painted[0]) : 'nothing') + ', not the typed words being added');
  const e = once(C => C.edit('people', 'Friday'));
  if (!e.painted.length || says(e.painted[0])) out.push('a new task\'s detail: at the paint after Enter the card says ' + (e.painted.length ? says(e.painted[0]) : 'nothing') + ', not the typed words being added');
  const f = once(C => C.add('Walk the dog', null), true);
  if (!f.NEW_.said || f.NEW_.said.w !== 'no-connection-retry') out.push('a new task whose send fails still says ' + JSON.stringify(f.NEW_.said) + ' on its card');
  return out;
}
module.exports = { run, fail: 'a new task\'s typed words vanish while it is sent', pass: 'a new task keeps its typed words in view while it is sent, and says a failed send',
  breaks: [{ what: 'the task not shown while it is added', p: 'blank' }, { what: 'the said line blanked while adding a detail', p: 'edit' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('new-task-waits: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('new-task-waits: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
