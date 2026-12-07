/* @family. — tools/checks/exercise-balance.js EXERCISE IS BALANCED (owner, 7 Dec): run as the shared code runs, an Exercise line (`of: "*"`)
   on a made-up list whose rows carry `muscles`, the spec's `balance` on (data: kinds.json docket.list.rotate.exercise): at every place in
   the turn no pick works only muscles another pick already works when its group has a row that works a new one; over a whole turn
   every row of every group comes up (variety); and each pick as its own item (tickEach_) is byte for byte the line's. Pure; nothing stored. */
'use strict';
const EX = [['Push-ups', 'Push', 'chest,triceps'], ['Dips', 'Push', 'triceps,shoulders'], ['Press', 'Push', 'shoulders'], ['Rows', 'Pull', 'back,biceps'],
  ['Curls', 'Pull', 'biceps'], ['Face pulls', 'Pull', 'shoulders,back'], ['Squats', 'Legs', 'glutes'], ['Lunges', 'Legs', 'quads'], ['Bridges', 'Legs', 'glutes'],
  ['Calf raises', 'Legs', 'calves'], ['Plank', 'Core', 'abs'], ['Leg raises', 'Core', 'quads'], ['Side plank', 'Core', 'obliques']];
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  const spec = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../data/settings/kinds.json'), 'utf8')).kinds.docket.list.rotate.exercise;
  if (!spec.balance) out.push('the exercise spec has no `balance`');
  $('globalThis.KINDS_ = () => ({ docket: { list: { each: ["rotate"] } } });');
  $('tickPoolsSet_(' + JSON.stringify({ exercise: { spec, rows: EX.map(([name, group, muscles]) => ({ name, group, muscles })) } }) + ');');
  if (plant && plant.code) $(plant.code);
  const mus = {}; EX.forEach(([n, , m]) => { mus[n] = m.split(','); });
  const line = [{ id: 'E', title: 'Exercise', rotate: 'exercise', of: '*', every: 1, start: '2026-12-01T00:00' }];
  const last = {};
  for (let n = 0; n < 12; n++) {
    const ticks = { E: n }; ['push', 'pull', 'legs', 'core'].forEach(g => { ticks['E-' + g] = n; });
    const got = JSON.parse($('const r = tickRotAll_(' + JSON.stringify(line) + ', 0, "2026-12-05 12:30", ' + JSON.stringify({ ticks }) + '); return JSON.stringify(r.rows.map(x => x.name));'));
    const seen = {}; got.forEach(x => { const m = mus[x] || []; if (m.length && m.every(y => seen[y])) out.push('place ' + n + ': ' + JSON.stringify(got) + ': ' + x + ' works nothing new'); m.forEach(y => { seen[y] = 1; }); });
    got.forEach(x => { last[x] = 1; });
    const each = JSON.parse($('const E = tickEachAll_(' + JSON.stringify(line) + '); return JSON.stringify(E.map(x => tickRot_(E, E.indexOf(x), "2026-12-05 12:30", ' + JSON.stringify({ ticks }) + ').row.name));'));
    if (JSON.stringify(each) !== JSON.stringify(got)) out.push('place ' + n + ': each pick ' + JSON.stringify(each) + ' is not the line\'s ' + JSON.stringify(got));
  }
  EX.forEach(([x]) => { if (!last[x]) out.push(x + ' never comes up in a whole turn'); });
  return out;
}
module.exports = { fail: 'an exercise pick works nothing new, a row never comes up, or its items differ from the line', pass: 'each pick works something new, every row comes up, each item the line\'s pick',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'muscles ignored', code: 'const __p = pickRank_; pickRank_ = (r, o) => __p(r, Object.assign({}, o, { muscles: [] }));' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('exercise-balance: ' + x)); console.log('exercise-balance: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
