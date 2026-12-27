/* @family. — tools/checks/new-task-at-once.js THE NEW TASK'S TAGS SHOW AT ONCE (live walk, 26 Dec: its When, Notes and People boxes came only
   after the 5-15 s add; owner.json `instant`): js/sign.js newTaskAnswer_ and newTaskEdit_, run on a made-up person whose add has not answered:
   at Enter the task is the card's (NEW_.last, which draws the tag boxes: tools/checks/new-task-tags.js); a tag typed meanwhile is sent only
   once the add has answered, naming that task; an add that fails takes the boxes away. Planted: the boxes only after the answer; a tag sent
   before its task exists. because: should.now */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let s = read('js/sign.js');
  if (p === 'late') s = s.replace('NEW_.has = {}; NEW_.last = v; /* the tags at once', 'NEW_.has = {}; /* the tags at once');
  if (p === 'early') s = s.replace('Promise.resolve(NEW_.adding).then(ok =>', 'Promise.resolve(true).then(ok =>');
  const fn = name => (new RegExp('^function ' + name + '\\([\\s\\S]*?\\n\\}\\n', 'm').exec(s) || [''])[0];
  const code = fn('newTaskAnswer_') + fn('newTaskEdit_') + ((/^const newTagVal_ = [^\n]*/m.exec(s) || [''])[0]);
  if (!/newTaskAnswer_/.test(code) || !/newTaskEdit_/.test(code)) return ['js/sign.js newTaskAnswer_ or newTaskEdit_ not found'];
  /* A PROMISE THAT SETTLES IN THE SAME TURN (the checks run synchronously): then-callbacks run at once once it holds its value. */
  const SyncP = function (ex) { let done = false, val, cbs = []; const fire = v => { if (done) return; if (v && typeof v.then === 'function') { v.then(fire); return; } done = true; val = v; cbs.splice(0).forEach(f => f(v)); };
    this.then = f => new SyncP(r => { const go = v => r(f ? f(v) : v); if (done) go(val); else cbs.push(go); }); this.catch = () => this; ex(fire); };
  SyncP.resolve = v => new SyncP(r => r(v));
  const mk = () => { const C = { USER: { personId: 'P1' }, NEW_: { has: {}, last: '', said: '' }, NEW_DETAILS_: () => ((JSON.parse(read('data/settings/settings.json')).newTask || {}).value || {}).details || [], newIso_: d => String(d), sent: [], adds: [],
      paint: () => {}, load: () => {}, KINDS_: () => ({}), askPendingAdd_: () => ({}), askPendingDrop_: () => {}, kindAsks_: () => {}, loadFailed_: () => {}, api: b => b, Promise: SyncP };
    C.saved_ = (b, o) => { C.sent.push(b); if (b.words) return new SyncP(r => C.adds.push(r)); return SyncP.resolve({ success: true }); };
    vm.runInNewContext(code + '\nthis.add = newTaskAnswer_;', C); return C; };
  const C = mk(); C.add('Walk the dog', { value: 'Walk the dog' });
  if (C.NEW_.last !== 'Walk the dog') out.push('at Enter the New task card does not hold the task it is adding, so its When, Notes and People wait for the add');
  C.add('pages 1 to 9', { value: '' }, 'notes');
  if (C.sent.some(b => b.edit)) out.push('a tag typed while its task is being added is sent before the task exists');
  C.adds.forEach(r => r({ success: true }));
  const e = C.sent.find(b => b.edit); if (!e || e.edit !== 'Walk the dog' || e.f !== 'notes') out.push('a tag typed while its task was added is not sent once it is: ' + JSON.stringify(C.sent));
  const D = mk(); D.add('Feed the cat', { value: '' }); D.adds.forEach(r => r({ error: 'no' }));
  if (D.NEW_.last) out.push('an add that failed leaves its tag boxes on the card');
  return out;
}
module.exports = { run, fail: 'the New task card\'s tags wait for the add', pass: 'the New task card\'s tags show at Enter, saving in place',
  breaks: [{ what: 'the boxes only after the answer', p: 'late' }, { what: 'a tag sent before its task exists', p: 'early' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('new-task-at-once: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('new-task-at-once: planted break not caught: ' + missed.join(', '));
  console.log('new-task-at-once: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
