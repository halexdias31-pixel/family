/* @family. — tools/checks/rotate-each.js EACH PICK ITS OWN DOCKET ITEM (owner, 6 Dec): run as the shared code runs (tools/lib/backend-vm.js loads
   js/shared*.js), a Food line (`of: "*"`) is one item per food group, an Exercise line one per exercise group, and a reading with three tracks
   one per track; each id the line's own with its own end, all distinct (so a tick is one item's); and the picks, chosen together, are byte for
   byte what the one line chose (tickRotAll_), at several times of several days. Nothing is stored: tickFlat_ (which writes cells) is unchanged. */
'use strict';
const FOOD = [['Eggs', 'Protein', 'breakfast'], ['Chicken', 'Protein', 'lunch'], ['Tofu', 'Protein', 'lunch'], ['Rice', 'Carbs', 'lunch'], ['Pasta', 'Carbs', 'lunch'], ['Oats', 'Carbs', 'breakfast'],
  ['Bread', 'Carbs', 'breakfast'], ['Broccoli', 'Veg', 'any'], ['Yoghurt', 'Dairy', 'breakfast'], ['Cheese', 'Dairy', 'lunch'], ['Apple', 'Fruit', 'lunch'], ['Banana', 'Fruit', 'breakfast'],
  ['Olive oil', 'Fats', 'any'], ['Water', 'Water', 'any']];
const EX = [['Push-ups', 'Push'], ['Rows', 'Pull'], ['Squats', 'Legs'], ['Plank', 'Core'], ['Dips', 'Push']];
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  const spec = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../data/settings/kinds.json'), 'utf8')).kinds.docket.list;
  $('globalThis.KINDS_ = () => ({ docket: { list: ' + JSON.stringify({ each: spec.each }) + ' } });');
  $('tickPoolsSet_(' + JSON.stringify({ food: { spec: spec.rotate.food, rows: FOOD.map(([name, group, styles]) => ({ name, group, styles, place: 'home', fast: true })) },
    exercise: { spec: spec.rotate.exercise, rows: EX.map(([name, group]) => ({ name, group })) } }) + ');');
  if (plant && plant.code) $(plant.code);
  const line = [{ id: 'F1', title: 'Food', rotate: 'food', of: '*', every: 1, start: '2026-12-01T00:00' }, { id: 'E1', title: 'Exercise', rotate: 'exercise', of: '*', every: 1, start: '2026-12-01T00:00' },
    { id: 'R1', title: 'Read 5 minutes', every: 3, tracks: ['1@=bible', '1@=wisdom', '1@=fathers'] }, { id: 'T1', title: 'Book dentist' }];
  const each = JSON.parse($('return JSON.stringify(tickEachAll_(' + JSON.stringify(line) + '));'));
  const ids = each.map(x => x.id);
  const want = ['F1-protein', 'F1-carbs', 'F1-veg', 'F1-dairy', 'F1-fruit', 'F1-fats', 'F1-water', 'E1-push', 'E1-pull', 'E1-legs', 'E1-core', 'R1-bible', 'R1-wisdom', 'R1-fathers', 'T1'];
  if (JSON.stringify(ids) !== JSON.stringify(want)) out.push('the items are ' + JSON.stringify(ids));
  if (new Set(ids).size !== ids.length) out.push('two items share an id, so one tick would be both');
  ['2026-12-05 07:30', '2026-12-05 12:30', '2026-12-05 19:00', '2026-12-09 07:30', '2026-12-20 16:30'].forEach(now => [['F1', 0], ['E1', 1]].forEach(([id, i]) => {
    const line1 = JSON.parse($('const L = ' + JSON.stringify(line) + '; const r = tickRotAll_(L, ' + i + ', ' + JSON.stringify(now) + '); return JSON.stringify(r.rows.map(x => x.name));'));
    const picks = JSON.parse($('const E = ' + JSON.stringify(each) + '; return JSON.stringify(E.filter(x => x.line === ' + JSON.stringify(id) + ').map(x => tickTitle_(x, ' + JSON.stringify(now) + ', E)));'));
    if (JSON.stringify(line1) !== JSON.stringify(picks)) out.push(id + ' at ' + now + ': the picks ' + JSON.stringify(picks) + ' are not the line\'s ' + JSON.stringify(line1)); }));
  const flat = JSON.parse($('return JSON.stringify(tickFlat_(' + JSON.stringify(line) + ').map(x => x.id));'));
  if (JSON.stringify(flat) !== '["F1","E1","R1","T1"]') out.push('tickFlat_ (which writes cells) now expands: ' + JSON.stringify(flat));
  return out;
}
module.exports = { fail: 'a rotating line\'s picks are not each their own item, or not chosen as the line chose them', pass: 'one item per group and per track, distinct ids, the picks byte-identical to the line\'s, nothing stored',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'one id for every pick', code: 'const __e = tickEach_; tickEach_ = x => __e(x).map(y => Object.assign({}, y, { id: x.id }));' },
    { what: 'each pick chosen alone', code: 'const __t = tickTitle_; tickTitle_ = (it, now, items) => __t(it, now, [it]);' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('rotate-each: ' + x)); console.log('rotate-each: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
