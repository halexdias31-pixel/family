/* @family. — tools/checks/food-notes.js FOOD AND EXERCISE BECOME NOTES, PROVEN ON A BOOK() FIRST (owner, 10 Dec: no picking engine):
   backend/access-job-foodNotes10Dec.gs run through migrate_ on an in-memory Ledger with made-up food rows (four groups, a price, fast days,
   keeps or buy, one not in use, one with no group) and exercise rows (two groups), and a made-up owner cell: a Food line of every group
   (`of: "*"`, id F1), an Exercise line of one group (Push, id E1), a Shopping line with bought rows. After: one task per food group, ids
   F1-<group> (the ids the site gave each group's card, so ticks keep), every 8 hours from 00:00 as the line was, its notes every food of
   the group with its price, fast days and keeping; E1 kept as Push; a new task for Pull; Shopping's bought said in its notes; every other
   item as it was, in the same order; no food or exercise row left; every row backed up whole first; the proof holds; a re-run is "nothing
   to do". Planted: a food left out of the notes, and the rows not deleted. because: should.safe */
'use strict';
const FOOD = [['Eggs', 'Protein', { price: '2', fast: 'false', keeps: '21' }], ['Lentils', 'Protein', { price: '1.20', fast: 'true', buy: 'bulk' }],
  ['Rice', 'Carbs', { cost: '£1', fast: 'true', keeps: '365' }], ['Spinach', 'Veg', { fast: 'true', buy: 'perishable' }], ['Old jam', 'Sauces', { use: 'false' }], ['Mystery', '', {}]];
const EX = [['Push-ups', 'Push', { muscles: 'chest,triceps', minutes: '5' }], ['Dips', 'Push', {}], ['Chin-ups', 'Pull', { muscles: 'back' }]];
const START = () => [{ title: 'Wake' },
  { id: 'F1', title: 'Food', rotate: 'food', of: '*', every: 8, unit: 'hour', when: { start: '2026-12-01T00:00' } },
  { id: 'E1', title: 'Exercise', rotate: 'exercise', of: 'Push', every: 1, unit: 'day', minutes: 20 },
  { title: 'Shopping', buys: 'food', bought: ['Rice'], every: 1, unit: 'week' }, { title: 'Read' }];
function faults(plant) {
  const out = [], L = require('../lib/docket-rows.js'), x = L.book({ v: 1, lists: [{ name: 'Docket', items: START() }] }), $ = x.$;
  const thing = (id, kind, words, f) => [id, kind, words, '', '', '', JSON.stringify(f)];
  FOOD.forEach(([n, g, f], i) => x.bk.tabs.things.v.push(thing('FD' + i, 'food', n, Object.assign({ name: n, styles: 'any' }, g ? { group: g } : {}, f))));
  EX.forEach(([n, g, f], i) => x.bk.tabs.things.v.push(thing('EX' + i, 'exercise', n, Object.assign({ name: n, group: g }, f))));
  $('holdsSite_ = r => String(r && r.person_id) === "POWN";');
  { const f = L.on($); if (f) return [f]; }
  if (plant && plant.code) $(plant.code);
  const said = $('return migrate_(Object.assign({ id: "food-notes-10dec", backup: "backup_food_notes_10dec" }, foodNotesJob_()));');
  if (/threw|Error/.test(String(said))) return ['the job stopped: ' + said];
  const g = JSON.parse(JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "POWN") || {});')).todo || 'null') || {};
  const items = ((g.lists || [{}])[0].items) || [];
  const N = (t, ...l) => l.join('\n');
  const WANT = [{ title: 'Wake' },
    { id: 'F1-protein', title: 'Food · Protein', every: 8, unit: 'hour', when: { start: '2026-12-01T00:00' }, notes: N('', '- Eggs: about £2; not on fast days; keeps 21 days', '- Lentils: about £1.20; fine on fast days; keeps for months') },
    { id: 'F1-carbs', title: 'Food · Carbs', every: 8, unit: 'hour', when: { start: '2026-12-01T00:00' }, notes: '- Rice: about £1; fine on fast days; keeps 365 days' },
    { id: 'F1-veg', title: 'Food · Veg', every: 8, unit: 'hour', when: { start: '2026-12-01T00:00' }, notes: '- Spinach: price not noted; fine on fast days; keeps a few days' },
    { id: 'F1-sauces', title: 'Food · Sauces', every: 8, unit: 'hour', when: { start: '2026-12-01T00:00' }, notes: '- Old jam: price not noted; fast days not noted; keeping not noted (not in use)' },
    { id: 'F1-other', title: 'Food · Other', every: 8, unit: 'hour', when: { start: '2026-12-01T00:00' }, notes: '- Mystery: price not noted; fast days not noted; keeping not noted' },
    { id: 'E1', title: 'Exercise', every: 1, unit: 'day', minutes: 20, notes: N('', '- Push-ups: chest, triceps; 5 min', '- Dips: muscles not noted') },
    { title: 'Shopping', every: 1, unit: 'week', notes: 'Bought: Rice' }, { title: 'Read' },
    { id: 'exercise-pull', title: 'Exercise · Pull', every: 1, unit: 'day', notes: '- Chin-ups: back' }];
  const norm = a => JSON.stringify(a.map(y => Object.keys(y).sort().reduce((o, k) => (o[k] = y[k], o), {})));
  if (!plant && norm(items) !== norm(WANT)) out.push('the tasks after the job: ' + norm(items).slice(0, 600));
  const left = JSON.parse($('clearCache(); return JSON.stringify(storeImg_(TAB.things, ["food", "exercise"]).rows.filter(r => r.kind === "food" || r.kind === "exercise").map(r => r.id));') || '[]');
  if (left.length) out.push(left.length + ' food or exercise row(s) left');
  const bk = x.bk.tabs.backup_food_notes_10dec;
  if (!bk || bk.v.filter(r => r[2] === '*').length !== FOOD.length + EX.length) out.push('not every food and exercise row backed up whole');
  if (!bk || !bk.v.some(r => r[2] === 'todo')) out.push('the owner\'s Docket not backed up');
  const proof = $('return proofFoodNotes_();');
  if (proof !== '') out.push('the proof does not hold after the job: ' + proof);
  if ($('return migrate_(Object.assign({ id: "food-notes-10dec", backup: "backup_food_notes_10dec" }, foodNotesJob_()));') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  return out;
}
module.exports = { fail: 'the food and exercise rows did not become group tasks with notes', pass: 'food and exercise rows as one task per group with notes on a book(), the same ids, rows deleted, backup first, proven, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a food left out of the notes', code: 'const __l = foodNotesGroups_; foodNotesGroups_ = rows => __l(rows.filter(r => r.name !== "Rice"));' },
    { what: 'the rows not deleted', code: 'const __j = foodNotesJob_; foodNotesJob_ = () => { const j = __j(); j.parts = j.parts.slice(0, 1); return j; };' }] };
if (require.main === module) { const f = faults(); f.forEach(y => console.error('food-notes: ' + y)); console.log('food-notes: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
