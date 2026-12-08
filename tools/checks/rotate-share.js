/* @family. — tools/checks/rotate-share.js WHAT A ROTATING LINE'S PICKS SHARE, DERIVED (owner, 6 Dec: [Meal: bowl], [Workout: part 2]): run as the
   shared code runs, every Food pick says the line's name and the one style the line chose (tickRotAll_'s style, the lead's), every Exercise
   pick the line's name and the day part, at several times of several days; and nothing of it is stored (no field written on the item). */
'use strict';
const FOOD = [['Eggs', 'Protein', 'breakfast'], ['Chicken', 'Protein', 'lunch'], ['Tofu', 'Protein', 'lunch'], ['Rice', 'Carbs', 'lunch'], ['Oats', 'Carbs', 'breakfast'],
  ['Broccoli', 'Veg', 'any'], ['Yoghurt', 'Dairy', 'breakfast'], ['Cheese', 'Dairy', 'lunch'], ['Apple', 'Fruit', 'lunch'], ['Olive oil', 'Fats', 'any'], ['Water', 'Water', 'any']];
const EX = [['Push-ups', 'Push'], ['Rows', 'Pull'], ['Squats', 'Legs'], ['Plank', 'Core']];
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  const spec = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../data/settings/kinds.json'), 'utf8')).kinds.docket.list;
  $('globalThis.KINDS_ = () => ({ docket: { list: ' + JSON.stringify({ each: spec.each }) + ' } });');
  $('tickPoolsSet_(' + JSON.stringify({ food: { spec: spec.rotate.food, rows: FOOD.map(([name, group, styles]) => ({ name, group, styles, place: 'home', fast: true })) },
    exercise: { spec: spec.rotate.exercise, rows: EX.map(([name, group]) => ({ name, group })) } }) + ');');
  if (plant && plant.code) $(plant.code);
  const line = [{ id: 'F1', title: 'Meal', rotate: 'food', of: '*', every: 1, start: '2026-12-01T00:00' }, { id: 'E1', title: 'Workout', rotate: 'exercise', of: '*', every: 1, start: '2026-12-01T00:00' }];
  ['2026-12-05 07:30', '2026-12-05 12:30', '2026-12-05 19:00', '2026-12-09 07:30', '2026-12-20 16:30'].forEach(now => {
    const r = JSON.parse($('const L = ' + JSON.stringify(line) + ', E = tickEachAll_(L), st = tickRotAll_(L, 0, ' + JSON.stringify(now) + ').style, part = String(tickOn_(' + JSON.stringify(now) + ')).split("/").pop();' +
      'return JSON.stringify({ st, part, f: E.filter(x => x.line === "F1").map(x => tickShare_(x, ' + JSON.stringify(now) + ')), e: E.filter(x => x.line === "E1").map(x => tickShare_(x, ' + JSON.stringify(now) + ')), stored: JSON.stringify(E) });'));
    if (!r.st) out.push(now + ': the food line chose no style (fixture)');
    r.f.forEach((s, k) => { if (s !== 'Meal: ' + r.st) out.push(now + ': food pick ' + k + ' says ' + JSON.stringify(s) + ', not "Meal: ' + r.st + '"'); });
    r.e.forEach((s, k) => { if (s !== 'Workout: part ' + r.part) out.push(now + ': exercise pick ' + k + ' says ' + JSON.stringify(s) + ', not "Workout: part ' + r.part + '"'); });
    if (/_each|"share"/.test(r.stored)) out.push('the shared choice is stored on the items');
  });
  return out;
}
module.exports = { fail: 'a rotating line\'s picks do not each say the choice they share', pass: 'each pick says its line and the style the lead chose (or the day part), derived, nothing stored',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'each pick\'s style chosen alone', code: 'const __s = tickShare_; tickShare_ = (x, now) => (TICK_POOLS[x.rotate].spec.share ? String(x.title).split(" · ")[0] + ": " + ((tickRot_([x], 0, now) || {}).style || "") : __s(x, now));' },
    { what: 'the shared choice stored on the item', code: 'const __e = tickEach_; tickEach_ = x => __e(x).map(y => Object.assign(y, { share: "Meal: x" }));' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('rotate-share: ' + x)); console.log('rotate-share: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
