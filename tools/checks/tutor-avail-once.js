/* @family. — tools/checks/tutor-avail-once.js EVERY TUTOR'S TIMED TASKS FROM ONE PASS (coordinator, 30 Dec: live, tutorOut_ spent ~60 ms a
   tutor walking every task three times; backend/booking-tutors.gs tasksWithAll_): on a backend-vm with three tutors and timed tasks, the
   tutors' cards under one tasksWithAll_ read the tasks once, and each person's timed tasks are the same as asked one by one. Planted: the
   index not kept; a person's second listing dropped from the index; the qualifications not indexed; one ask handed the kept objects. because: should.now */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), B = V.load({ at: true }), out = [];
  const $ = c => B.$('(() => {' + c + '})()');
  $(`globalThis.__n = 0; globalThis.__ids = [0, 1, 2].map(i => 'T' + i);
    const tasks = []; for (let i = 0; i < 24; i++) tasks.push({ id: 'K' + i, kind: 'task', data: { person_id: i % 4 === 3 ? ['T0', 'T2'] : ['T' + (i % 3)], when: '2027-01-0' + (1 + i % 7) + 'T1' + (i % 8) + ':00', length: '60' } });
    taskRows_ = k => { __n++; return k === 'task' ? tasks.map(t => ({ id: t.id, kind: t.kind, data: Object.assign({}, t.data, { person_id: t.data.person_id.slice() }) })) : []; };
    docketTasksOf_ = () => [];`);
  if (plant && plant.code) $(plant.code);
  const one = $('__n = 0; const x = __ids.map(id => JSON.stringify(tasksWith_(id))); return x.join("|");');
  const got = $('__n = 0; const x = tasksWithAll_(() => __ids.map(id => (tutorAvail_({ person_id: id }), tutorHoursSaid_({ person_id: id }), JSON.stringify(tasksWith_(id))))); return x.join("|") + "#" + __n;');
  const [all, n] = String(got).split('#');
  if (Number(n) !== 1) out.push("three tutors' gaps under one index read the tasks " + n + ' times (once)');
  if (all !== one) out.push("a person's timed tasks from the index differ from those asked one by one");
  if (!/T0/.test(one.split('|')[2] || '')) out.push('the fixture lost its shared task');
  /* THEIR QUALIFICATIONS, the same way: one walk of the facts for every ask, each ask handed its own copies */
  $(`globalThis.__f = 0; const facts = []; __ids.forEach((id, i) => { for (let j = 0; j < 3; j++) facts.push({ who: id, what: 'qualification:S' + j, value: JSON.stringify({ subject: 'S' + j, level: String(i) }) }); });
    facts.push({ who: __ids[0], what: 'other', value: '{}' });
    const r0 = read; read = t => (t === TAB.facts ? { sheet: {}, get rows() { __f++; return facts; } } : r0(t));`);
  const q1 = $('return JSON.stringify(__ids.map(id => qualFactsOf_(id)));');
  const q2 = $('__f = 0; return tasksWithAll_(() => { __ids.forEach(id => qualFactsOf_(id)); const a = __ids.map(id => qualFactsOf_(id)); a[0][0].subject = "changed"; return JSON.stringify(__ids.map(id => (qualFactsOf_(id), qualFactsOf_(id)))) + "#" + __f; });');
  const [qa, qf] = String(q2).split('#');
  if (Number(qf) !== 1) out.push("three people's qualifications asked again and again under one index walked the facts " + qf + ' times (once)');
  if (qa !== q1) out.push("a person's qualifications from the index differ from those asked one by one, or one ask's change reached the next");
  return out;
}
module.exports = { fail: "a tutor's timed tasks or qualifications are not read once for every card", pass: "every tutor's timed tasks and qualifications come from one pass, the same as asked one by one",
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the index not kept', code: "tasksWithAll_ = fn => fn();" },
    { what: 'the qualifications not indexed', code: "const tw1 = tasksWithAll_; tasksWithAll_ = fn => tw1(() => { QUAL_FACTS_BY_ = null; return fn(); });" },
    { what: 'one ask handed the kept objects', code: "const qf0 = qualFactsOf_; qualFactsOf_ = function (pid) { if (QUAL_FACTS_BY_ && QUAL_FACTS_BY_.on) return QUAL_FACTS_BY_.by[pid] || []; return qf0(pid); };" },
    { what: "a person's second listing dropped", code: "const tw0 = tasksWithAll_; tasksWithAll_ = fn => tw0(() => { Object.keys(TASKS_WITH_BY_).forEach(k => { TASKS_WITH_BY_[k] = TASKS_WITH_BY_[k].filter(d => d.person_id[0] === k); }); return fn(); });" }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('tutor-avail-once: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('tutor-avail-once: a planted break was not caught: ' + b.what));
  console.log('tutor-avail-once: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
