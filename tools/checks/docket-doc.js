/* @family. — tools/checks/docket-doc.js THE "MY TASKS" DOC FOR GEMINI (owner, 22 Dec): in the backend VM, docketDocText_ (backend/docket-doc.gs)
   turns a made-up Docket into the Doc's text: the "Last updated" line at the top; "Every 8 hours", then daily/weekly/monthly, then one-offs;
   each group by due time (the site's order); each task's title, repeat, due, deadline, length and notes; a deleted task, one past its end and a
   one-off ticked done left out. An unchanged Docket gives the same body (no rewrite); a changed one a new body. Planted: a deleted task shown;
   order not by due time; a stale write when nothing changed. because: owner */
'use strict';
const NOW = '2026-12-22T10:00';
const T = [{ id: 'w', title: 'Water plants', repeat: { every: 1, unit: 'week' }, when: '2026-12-20T09:00', length: 15 },
  { id: 'm', title: 'Take medicine', repeat: { every: 8, unit: 'hour' }, when: '2026-12-01T06:00', note: 'With food' },
  { id: 'd', title: 'Book dentist', when: '2026-12-23', deadline: '2026-12-31', length: 10 },
  { id: 'o', title: 'Overdue letter', when: '2026-12-19' },
  { id: 'x', title: 'Deleted thing', when: '2026-12-22', deleted: '2026-12-21' },
  { id: 'e', title: 'Ended habit', repeat: { every: 1, unit: 'day' }, when: '2026-11-01T08:00', end: '2026-12-01' },
  { id: 'f', title: 'Finished job', when: '2026-12-20' },
  { id: 'u', title: 'Someday idea' }];
const TRIED = ['habit:docket:f@once'];
function run(read, tracked, plant) {
  const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), src = {};
  if (plant) src[plant.file.replace(/^backend\//, '').replace(/^js\//, '../js/')] = plant.edit(fs.readFileSync(path.join(R, plant.file), 'utf8'));
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 22, 10, 0), src }), out = [];
  const text = (tasks, now) => JSON.parse(B.$('JSON.stringify(docketDocText_(' + JSON.stringify(tasks) + ', ' + JSON.stringify(now || NOW) + ', ' + JSON.stringify(TRIED) + '))'));
  let t; try { t = text(T); } catch (e) { return ['docketDocText_ threw: ' + e.message]; }
  const doc = B.$('docketDocJoin_(' + JSON.stringify(t) + ')');
  const lines = doc.split('\n');
  if (!/^Last updated: Tue 22 Dec 2026, 10:00/.test(lines[1] || '')) out.push('no "Last updated" line at the top: ' + lines.slice(0, 2).join(' | '));
  ['Deleted thing', 'Ended habit', 'Finished job'].forEach(n => { if (doc.indexOf(n) >= 0) out.push('a gone task is shown: ' + n); });
  const W = JSON.parse(B.$('JSON.stringify(DOCKET_DOC_.say)')), order = ['Every 8 hours', 'Take medicine', W.regular, 'Water plants', W.once, 'Overdue letter', 'Book dentist', 'Someday idea'];
  const at = order.map(n => doc.indexOf(n));
  if (at.some(i => i < 0) || at.some((i, k) => k && i < at[k - 1])) out.push('not in groups by due time: ' + JSON.stringify(order.map((n, k) => [n, at[k]])));
  ['Repeats: every 8 hours', 'Repeats: weekly', 'Due: Tue 22 Dec 2026, 14:00', 'Due: Sun 27 Dec 2026, 09:00', 'Due: Wed 23 Dec 2026', 'Deadline: Thu 31 Dec 2026', 'Length: 15 minutes', 'Notes: With food']
    .forEach(s => { if (doc.indexOf(s) < 0) out.push('the Doc does not say "' + s + '"'); });
  const same = text(T, '2026-12-22T10:01'), sum = B.$('docketDocSum_(' + JSON.stringify(t.body) + ')');
  if (B.$('docketDocNeed_(' + JSON.stringify(same) + ', ' + JSON.stringify(sum) + ')') !== 'skip') out.push('an unchanged Docket is written again');
  const moved = text(T.concat([{ id: 'n', title: 'New task' }]));
  if (B.$('docketDocNeed_(' + JSON.stringify(moved) + ', ' + JSON.stringify(sum) + ')') !== 'write') out.push('a changed Docket is not written');
  return out;
}
module.exports = { run, fail: 'the "My tasks" Doc shows a gone task, is out of due order, lacks a detail, or is rewritten when nothing changed', pass: 'the "My tasks" Doc text: stamp on top, groups by due time, gone tasks left out, unchanged Docket not rewritten',
  breaks: [{ what: 'a deleted task shown', file: 'backend/docket-doc.gs', edit: t => t.replace("S(x[DELETED_F]) || ", '') },
    { what: 'order not by due time', file: 'backend/docket-doc.gs', edit: t => t.replace('tickSiteOrder_(T, now).forEach', 'T.map((x, i) => i).forEach') },
    { what: 'a stale write when nothing changed', file: 'backend/docket-doc.gs', edit: t => t.replace("? 'skip' : 'write'", "? 'write' : 'write'") }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('docket-doc: ' + x)); const caught = module.exports.breaks.map(b => [b.what, run(null, null, b).length]);
  console.log('docket-doc: ' + (o.length ? 'FAIL' : module.exports.pass), JSON.stringify(caught)); process.exit(o.length || caught.some(c => !c[1]) ? 1 : 0); }
