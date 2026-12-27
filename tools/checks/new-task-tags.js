/* @family. — tools/checks/new-task-tags.js TAGS AFTER ADDING (owner, 25 Dec: on the New task card, after adding, due time, notes and people
   are optional tags on the task): js/sign.js signCard_, run, offers the detail boxes only once Write… has added a task (NEW_.last); the
   backend's postDocketImport_, run with `edit`, writes the tag onto that task in the person's own cell; the details are settings.json newTask's
   when, notes and people. Planted: boxes before adding; the edit dropped. because: should.once */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let sg = read('js/sign.js'), be = read('backend/post-account.gs');
  if (p === 'nopick') sg = sg.replace('NEW_.last && !NEW_.has.activity ? [', 'false ? [');
  if (p === 'before') sg = sg.replace('(NEW_.last ? NEW_DETAILS_() : [])', 'NEW_DETAILS_()');
  if (p === 'door') be = be.replace("if (S(body.edit).trim()) {", 'if (false) {');
  const settings = JSON.parse(read('data/settings/settings.json')), d = ((settings.newTask || {}).value || {}).details || [];
  ['when', 'notes', 'people'].forEach(f => { if (d.indexOf(f) === -1) out.push('settings.json newTask.details lacks ' + f); });
  /* the card */
  const g = re => (re.exec(sg) || [''])[0], card = [g(/^const NEW_MAKES_ = [^\n]*/m), g(/^const NEW_DETAILS_ = [^\n]*/m), g(/^const NEW_ = [^\n]*/m), g(/^const signCard_ = [\s\S]*?\/\* NO SUBMIT TAG/m).replace(/\/\* NO SUBMIT TAG$/, '')];
  if (card.some(x => !x)) return out.concat('js/sign.js: signCard_ not found');
  const MK = { activity: { legoVerifier: { make: true, noun: 'parts check' }, roomOrganiser: { make: true, noun: 'room' }, chess: { noun: 'chess' } } };
  const C = { TASK_KINDS: MK, SHARED_SETTINGS: { newTask: (settings.newTask || {}).value } /* as shipped: each entry's value (tools/checks/settings-flat.js) */, USER: { personId: 'P1' }, SIGN: {}, DATA: {}, switchOn_: () => true, NEW_TASK_ID: '_new', SIGN_ITEM_ID: '_s', newTaskOf_: () => true,
    pill_: (is, o) => (is === 'box' ? '[box ' + ((o.data || {}).f || 'write') + ']' : is === 'choice' ? '[pick ' + (o.data || {}).v + ']' : [].concat((o || {}).html || '').join('')), say_: () => '', sayRaw_: () => '', label_: (k, f) => f, taskCardOf_: o => [].concat(o.html).join('') };
  vm.runInNewContext(card.join('\n') + '\nthis.card = signCard_; this.NEW = NEW_;', C);
  const boxes = () => (C.card({}).match(/\[box (\w+)\]/g) || []).map(b => b.slice(5, -1));
  if (boxes().join() !== 'write') out.push('the New task card offers ' + boxes().join(', ') + ' before a task is added (only Write…)');
  C.NEW.last = 'Read a chapter'; if (boxes().filter(b => b !== 'write').join() !== d.join()) out.push('once added, the New task card offers ' + boxes().join(', ') + ', not ' + d.join(', '));
  const picks = (C.card({}).match(/\[pick (\w+)\]/g) || []).map(b => b.slice(6, -1)).join();
  if (picks !== 'legoVerifier,roomOrganiser') out.push('once added, Make does not offer what it is (a LEGO check, a room organiser), only: ' + picks);
  /* the backend's write */
  const i = be.indexOf('function postDocketImport_('), j = be.indexOf('\n}\n', i), k = be.indexOf('function docketPeopleOf_('), l = be.indexOf('\n}\n', k);
  if (i < 0 || k < 0) return out.concat('backend/post-account.gs: postDocketImport_ or docketPeopleOf_ not found');
  const B = { WRITE_LOCK_DEPTH_: 1 /* held, as doPost's lock would be (post-account.gs docketOneWriter_) */, S: x => (x == null ? '' : String(x)), key: x => String(x).toLowerCase(), findPerson: () => ({ person_id: 'P1' }), pidOf_: r => r && r.person_id, refuse_: () => ({ refused: true }), text_: k => k,
    jsonOut: o => o, TASK_KINDS: MK, SHARED_SETTINGS: { newTask: (settings.newTask || {}).value } /* as shipped: each entry's value (tools/checks/settings-flat.js) */, TASK_FORM_: { moment: /^\d{4}-\d{2}-\d{2}/ }, LINE_MAX: 500, DOCKET_CELL_MAX: 50000, TICK_TYPE_OK: { link: () => true },
    readKind_: () => ({ rows: [{ person_id: 'P2', first_name: 'Ada', handle: 'ada' }] }), firstNameOf_: r => r.first_name,
    docketPlanOf_: () => { const t = [{ id: 't1', title: 'Read a chapter' }]; return { got: { v: 1 }, items: t, tasks: t }; }, taskTidy_: c => c, docketTidy_: () => [], postSavePerson_: (w, f, cell) => ({ saved: JSON.parse(cell) }) };
  const fnOf = n => { const a = be.indexOf('function ' + n + '('); return a < 0 ? '' : be.slice(a, be.indexOf('\n}\n', a) + 2); };
  vm.runInNewContext(be.slice(k, l + 2) + fnOf('docketEditOne_') + fnOf('docketPlanSave_') + be.slice(i, j + 2) + '\nthis.f = postDocketImport_;', B);
  const put = (f, v) => { const r = B.f({ personId: 'P1', edit: 'Read a chapter', f, v }); return r && r.saved && r.saved.lists[0].tasks[0]; };
  const n = put('notes', 'pages 1 to 9'); if (!n || n.notes !== 'pages 1 to 9') out.push('a note typed after adding is not written onto the task');
  const w = put('when', '2027-01-02T10:00'); if (!w || w.when !== '2027-01-02T10:00') out.push('a due time typed after adding is not written onto the task');
  const pp = put('people', 'Ada'); if (!pp || [].concat(pp.people || []).indexOf('P2') === -1) out.push('a person named after adding is not put on the task');
  const a = put('activity', 'legoVerifier'); if (!a || a.activity !== 'legoVerifier') out.push('a LEGO check picked in Make is not written onto the task');
  if (put('activity', 'chess')) out.push('an activity not offered in Make (no `make`) is written onto the task');
  return out;
}
module.exports = { run, fail: 'the new task\'s tags are not offered after adding', pass: 'due, notes and people are optional tags once a task is added',
  breaks: [{ what: 'boxes before adding', p: 'before' }, { what: 'the edit dropped', p: 'door' }, { what: 'no pick in Make', p: 'nopick' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('new-task-tags: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('new-task-tags: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
