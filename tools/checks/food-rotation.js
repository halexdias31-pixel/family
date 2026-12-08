/* @family. — tools/checks/food-rotation.js THE FOOD AND EXERCISE LINES HAVE THEIR ROWS (owner, 5 Dec: food and exercise were dropped as kinds,
   so the Docket's rotating lines named nothing). Run as the backend runs (tools/lib/backend-vm.js) on a book() with a made-up copy of the
   owner's shape: food and exercise rows as things of their kind, his todo cell with the Food line (rotate food, of *), the Exercise line and a
   "Glass of water" task. The water job (backend/access-job-foodWater5Dec.gs) runs through migrate_ (backup first, a re-run nothing to do);
   then the pools are read (post-account.gs docketPools_) and tickRot_ is asked at several times today: the Food line names one row of each of
   the seven groups, Water among them, and the Exercise line one push, one pull, one legs and one core. because: should.safe+owner */
'use strict';
const V = () => require('../lib/backend-vm.js');
const FOOD = [['Eggs', 'Protein', 'breakfast,any'], ['Chicken', 'Protein', 'any'], ['Rice', 'Carbs', 'any'], ['Oats', 'Carbs', 'breakfast'], ['Broccoli', 'Veg', 'any'],
  ['Yoghurt', 'Dairy', 'any'], ['Apple', 'Fruit', 'any'], ['Banana', 'Fruit', 'breakfast'], ['Olive oil', 'Fats', 'any'], ['Nuts', 'Fats', 'any']];
const EX = [['Push-ups', 'Push'], ['Rows', 'Pull'], ['Squats', 'Legs'], ['Plank', 'Core'], ['Dips', 'Push']];
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const todo = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Food', rotate: 'food', of: '*', every: 1, start: '2026-12-01T00:00' },
    { title: 'Exercise', rotate: 'exercise', of: '*', every: 1, start: '2026-12-01T00:00' }, { title: 'Glass of water', every: 1 }, { title: 'Book dentist' }] }] };
  const thing = (id, kind, words, f) => [id, kind, words, '', '', '', JSON.stringify(f)];
  mk('things', [require('../lib/backend-vm.js').HEAD.things,
    thing('A', 'person', '', { id: 'A', first_name: 'Made', person_id: 'POWN', todo: JSON.stringify(todo) }),
    ...FOOD.map(([n, g, s], i) => thing('F' + i, 'food', n, { name: n, group: g, styles: s, place: 'home' })),
    ...EX.map(([n, g], i) => thing('E' + i, 'exercise', n, { name: n, group: g }))]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  if (plant && plant.rows) { const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pools) $('docketPools_ = () => ({});');
  const run = () => $('return migrate_(Object.assign({ id: "food-water-5dec", backup: "backup_food_water_5dec" }, foodWaterJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') out.push('the water job: ' + said);
  if (run() !== 'nothing to do') out.push('a re-run of the water job was not "nothing to do"');
  if ($('return proofFoodWater_();') !== '') out.push('the water proof does not hold: ' + $('return proofFoodWater_();'));
  if (!bk.tabs.backup_food_water_5dec || bk.tabs.backup_food_water_5dec.v.length < 2) out.push('no backup written');
  const got = JSON.parse($('clearCache(); docketPoolsSet_(); const me = read(TAB.people).rows.find(r => isOwner_(r)); const g = JSON.parse(me.todo); const items = g.lists[0].items;'
    + ' return JSON.stringify({ titles: items.map(x => x.title), at: ["2026-12-05 07:30", "2026-12-05 12:30", "2026-12-05 19:00"].map(now => items.map((x, i) => x.rotate ? (tickRot_(items, i, now) || { rows: [] }).rows.map(r => r.name) : null).filter(Boolean)) });') || '{}');
  if ((got.titles || []).indexOf('Glass of water') !== -1) out.push('"Glass of water" is still a task');
  const gOf = {}; FOOD.concat([['Water', 'Water']]).forEach(([n, g]) => { gOf[n] = g; }); EX.forEach(([n, g]) => { gOf['x:' + n] = g; });
  (got.at || []).forEach((lines, k) => {
    const food = (lines[0] || []).map(n => gOf[n]).sort().join(','), ex = (lines[1] || []).map(n => gOf['x:' + n]).sort().join(',');
    if (food !== 'Carbs,Dairy,Fats,Fruit,Protein,Veg,Water') out.push('time ' + k + ': the Food line names ' + JSON.stringify(lines[0]) + ' (groups ' + food + ')');
    if (ex !== 'Core,Legs,Pull,Push') out.push('time ' + k + ': the Exercise line names ' + JSON.stringify(lines[1]) + ' (groups ' + ex + ')');
  });
  if (!(got.at || []).length) out.push('no rotation read: ' + JSON.stringify(got).slice(0, 200));
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'no pools read', pools: true }],
};
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('food-rotation: ' + x));
  console.log('food-rotation: ' + (f.length ? 'FAIL' : 'the Food line names all seven groups and the Exercise line push, pull, legs and core, at each time today'));
  process.exit(f.length ? 1 : 0);
}
