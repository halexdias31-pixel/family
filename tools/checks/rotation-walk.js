/* @family. — tools/checks/rotation-walk.js EVERY HOUR OF A WEEK, THE SAME TASKS (owner, 9 Dec: his special lists become ordinary tasks;
   behaviour identical; 10 Dec: food and exercise are notes, no picking engine). The anonymised owner Docket (tools/fixtures/owner-docket.js)
   as the jobs leave it (reading-rows-9dec, then food-notes-10dec with made-up food and exercise rows: their pure functions run on the
   fixture), read at every hour from 1 to 9 Dec 2026: each task's id, title, its count and its reading passage (the selected row's
   chapters). The whole walk must hash to tools/fixtures/rotation-walk.sha256 (re-recorded once on 10 Dec, when the food and exercise
   columns went, with the owner's approval; the reading column unchanged), so every later step proves it changed nothing.
   `node tools/checks/rotation-walk.js --lines` prints the walk. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HASH = path.join(__dirname, '..', 'fixtures', 'rotation-walk.sha256');
const ROWS = [['food', 'Eggs', 'Protein', { price: '2', fast: 'false', keeps: '30' }], ['food', 'Lentils', 'Protein', { fast: 'true', buy: 'bulk' }], ['food', 'Rice', 'Carbs', { fast: 'true', keeps: '365' }],
  ['food', 'Broccoli', 'Veg', { fast: 'true', buy: 'perishable' }], ['food', 'Apple', 'Fruit', { price: '0.30', fast: 'true', keeps: '20' }],
  ['exercise', 'Dips', 'Push', { muscles: 'chest,arms' }], ['exercise', 'Chin-ups', 'Pull', { muscles: 'back,arms' }], ['exercise', 'Lunges', 'Legs', { muscles: 'quads,glutes' }], ['exercise', 'Crunches', 'Core', { muscles: 'abs' }]]
  .map(([kind, name, group, f]) => ({ kind, name, f: Object.assign({ group }, f) }));
function lines(plant) {
  const F = require('../fixtures/owner-docket.js'), B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()');
  /* THE READING AS ROWS (reading-rows-9dec), THEN FOOD AND EXERCISE AS NOTES (food-notes-10dec): the jobs' own pure functions on the fixture. */
  if (plant && plant.code && /foodNotes/.test(plant.code)) $(plant.code);
  const R = JSON.parse($('return JSON.stringify(readingRowsPure_(' + JSON.stringify(F.CELL()) + '));'));
  const cell = JSON.parse($('return JSON.stringify(foodNotesPure_(' + JSON.stringify(R.cell) + ', ' + JSON.stringify(ROWS) + '));'));
  $('tickRowsSet_(' + JSON.stringify({ reading: { rows: R.rows } }) + ');');
  if (plant && plant.code && !/foodNotes/.test(plant.code)) $(plant.code);
  return JSON.parse($('const cell = ' + JSON.stringify(cell) + ', out = [], E = taskRead_(cell.lists[0].items);'
    + ' for (let d = 1; d <= 9; d++) for (let h = 0; h < 24; h++) { const now = "2026-12-0" + d + " " + String(h).padStart(2, "0") + ":30";'
    + ' E.forEach((x, i) => { const q = tickReading_(x, now, { ticks: { [x.id]: d - 1 } }), R = q ? [[tickSelectRead_(x.select).where.plan, q.at, q.done]] : [];'
    + ' out.push([now, x.id || x.title, x.title, tickCount_(x, now), JSON.stringify(R)].join(" | ")); }); }'
    + ' return JSON.stringify(out);'));
}
const hashOf = L => crypto.createHash('sha256').update(L.join('\n')).digest('hex') + ' ' + L.length;
function faults(plant) {
  const L = lines(plant), got = hashOf(L), want = fs.readFileSync(HASH, 'utf8').trim();
  if (!L.length) return ['the walk is empty'];
  return got === want ? [] : ['the walk hashes to ' + got + ', not ' + want + ' (worked out before the rotations moved)'];
}
module.exports = { fail: 'a task, its order, its count or a reading passage moved in the hourly walk', pass: 'every hour of nine days reads the same tasks, counts and passages',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a reading row lost', code: 'TICK_ROWS.reading.rows.shift();' },
    { what: 'a food group task lost', code: 'const __f = foodNotesGroups_; foodNotesGroups_ = rows => { const g = __f(rows); g.food = g.food.slice(1); return g; };' }] };
if (require.main === module) {
  if (process.argv[2] === '--lines') { lines(null).forEach(l => console.log(l)); process.exit(0); }
  if (process.argv[2] === '--hash') { console.log(hashOf(lines(null))); process.exit(0); }
  const f = faults(); f.forEach(x => console.error('rotation-walk: ' + x)); console.log('rotation-walk: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
