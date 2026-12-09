/* @family. — tools/checks/rotation-walk.js EVERY HOUR OF A WEEK, THE SAME PICKS (owner, 9 Dec: his special lists become ordinary tasks picked
   through the Finder; behaviour identical). The anonymised owner Docket (tools/fixtures/owner-docket.js) with the food and exercise rules as
   kinds.json holds them, food rows made up with group, styles, fast, keeps, buy and minutes, read at every hour from 1 to 9 Dec 2026 (the
   Wednesday 2nd and 9th and Friday 4th fast days): each task's title, its count, its pick (its ticks moving at a made-up pace), the style it shares and its reading passage (since reading-rows-9dec, the job's pure function run on the fixture first, its passage the selected row's chapters). The whole walk
   must hash to tools/fixtures/rotation-walk.sha256, worked out before the rotations moved, so every step of the move proves it changed
   nothing. `node tools/checks/rotation-walk.js --lines` prints the walk. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HASH = path.join(__dirname, '..', 'fixtures', 'rotation-walk.sha256');
const FOOD = [['Eggs', 'Protein', 'breakfast,any', 'false', 30, ''], ['Chicken', 'Protein', 'any', 'false', 3, ''], ['Lentils', 'Protein', 'any', 'true', 365, 'bulk'],
  ['Tofu', 'Protein', 'any', 'true', 5, 'perishable'], ['Rice', 'Carbs', 'any', 'true', 365, 'bulk'], ['Oats', 'Carbs', 'breakfast', 'true', 365, 'bulk'],
  ['Broccoli', 'Veg', 'any', 'true', 5, 'perishable'], ['Spinach', 'Veg', 'any', 'true', '', 'perishable'], ['Apple', 'Fruit', 'any', 'true', 20, ''], ['Yoghurt', 'Fruit', 'breakfast', 'false', 10, '']]
  .map(([name, group, styles, fast, keeps, buy], i) => ({ name, group, styles, fast, keeps, buy, minutes: 5 + (i * 7) % 30, use: i === 9 ? false : '', place: 'home' }));
const EX = [['Dips', 'Push', 'chest,arms'], ['Pike press', 'Push', 'shoulders'], ['Chin-ups', 'Pull', 'back,arms'], ['Lunges', 'Legs', 'quads,glutes'], ['Hip raises', 'Legs', 'glutes'], ['Crunches', 'Core', 'abs']]
  .map(([name, group, muscles]) => ({ name, group, muscles }));
function lines(plant) {
  const F = require('../fixtures/owner-docket.js'), B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()');
  const spec = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/settings/kinds.json'), 'utf8')).details.task;
  /* THE READING AS ROWS (reading-rows-9dec): the job's own pure function on the fixture, its rows the pool of kind reading. */
  const R = JSON.parse($('return JSON.stringify(readingRowsPure_(' + JSON.stringify(F.CELL()) + '));')), cell = R.cell;
  const pools = { food: { spec: spec.rotate.food, rows: FOOD }, exercise: { spec: spec.rotate.exercise, rows: F.POOLS.exercise.rows.concat(EX) }, reading: { rows: R.rows } };
  $('globalThis.KINDS_ = () => ({ task: { list: ' + JSON.stringify({ each: spec.each }) + ' } }); tickPoolsSet_(' + JSON.stringify(pools) + ');');
  if (plant && plant.code) $(plant.code);
  return JSON.parse($('const cell = ' + JSON.stringify(cell) + ', out = [], E = taskRead_(cell.lists[0].items);'
    + ' for (let d = 1; d <= 9; d++) for (let h = 0; h < 24; h++) { const now = "2026-12-0" + d + " " + String(h).padStart(2, "0") + ":30";'
    + ' const k = (d - 1) * 24 + h, ticks = {}; E.forEach((x, j) => { if (x.id != null) ticks[x.id] = Math.floor(k / (2 + j % 3)); });'
    + ' E.forEach((x, i) => { const r = x.rotate ? tickRot_(E, i, now, { ticks }) : null, q = tickReading_(x, now, { ticks: { [x.id]: d - 1 } }), R = q ? [[tickSelectRead_(x.select).where.plan, q.at, q.done]] : [];'
    + ' out.push([now, x.id || x.title, x.title, r && r.row ? r.row.name : "", r ? r.style : "", tickShare_(x, now), tickCount_(x, now), JSON.stringify(R)].join(" | ")); }); }'
    + ' return JSON.stringify(out);'));
}
const hashOf = L => crypto.createHash('sha256').update(L.join('\n')).digest('hex') + ' ' + L.length;
function faults(plant) {
  const L = lines(plant), got = hashOf(L), want = fs.readFileSync(HASH, 'utf8').trim();
  if (!L.length) return ['the walk is empty'];
  return got === want ? [] : ['the walk hashes to ' + got + ', not ' + want + ' (worked out before the rotations moved)'];
}
module.exports = { fail: 'a pick, its order or a reading passage moved in the hourly walk', pass: 'every hour of nine days (fast days among them) picks as before',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'the fast-day rule dropped', code: 'TICK_POOLS.food.spec.rules = TICK_POOLS.food.spec.rules.filter(r => r.kind !== "only");' },
    { what: 'the exercise rows turned in another order', code: 'TICK_POOLS.exercise.rows.reverse();' }] };
if (require.main === module) {
  if (process.argv[2] === '--lines') { lines(null).forEach(l => console.log(l)); process.exit(0); }
  if (process.argv[2] === '--hash') { console.log(hashOf(lines(null))); process.exit(0); }
  const f = faults(); f.forEach(x => console.error('rotation-walk: ' + x)); console.log('rotation-walk: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
