/* @family. — tools/checks/shapes-old.js THE OLD SHAPES ARE COUNTED (backend/store-shapes.gs `?shapes=old`): over the made-up Ledger
   (tools/lib/worker-fixture.js) every count answers a number, nothing of anyone's is in the answer, and an old row added is counted. So a
   reader kept for a retired job's rows is taken out only once the live Ledger answers 0 for its shape. Planted: an agreement row; a Docket
   row with an old `order`. because: should.safe */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
async function ask(plant) {
  const W = require('../worker-test.js'), F = require('../lib/worker-fixture.js'), BV = require('../lib/backend-vm.js');
  const { google } = await import(path.join(ROOT, 'worker/src/google.mjs'));
  const tabs = F.tabs(); const B0 = BV.load({ google: google({ book: { ss: null }, props: new Map(), cache: new Map(), outbox: [] }), console: { log() {} } }); tabs.lib_questions = F.libTab(B0.$);
  const g = await W.gasSide(google, tabs, false, plant || '');
  return JSON.parse(g.call('GET', { shapes: 'old' }, 0));
}
/* AN OLD ROW WRITTEN STRAIGHT INTO THE MADE-UP THINGS TAB, as a sheet edited by hand would hold it. */
const PLANT_ROW = (kind, data, id) => "{ const s = findSheet_(sheetFor_(TAB.things)), h = tabHead_(s); s.appendRow(h.map(c => c === 'kind' ? '" + kind + "' : c === 'id' ? '" + (id || kind + '-planted') + "' : c === 'fields' ? '" + data + "' : '')); }";
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--ask'], { encoding: 'utf8', timeout: 120000, env: Object.assign({}, process.env, { SHAPES_PLANT: (plant && plant.code) || '' }) });
  let a = null; try { a = JSON.parse(String(r.stdout).trim().split('\n').pop()); } catch (e) { return ['?shapes=old did not answer: ' + String(r.stderr || '').slice(-300)]; }
  const out = [];
  Object.keys(a).forEach(k => { const v = a[k]; if (!(typeof v === 'number' || (v && typeof v === 'object' && Object.values(v).every(n => typeof n === 'number' || (n && typeof n === 'object'))))) out.push(k + ' answers ' + JSON.stringify(v) + ', not a count'); });
  ['agreementRows', 'lessonFlatMoney', 'docketOrder', 'docketKeys', 'docketCounts', 'qualRowsUnmoved', 'jobsNoSlotCodes', 'taskOldKeys'].forEach(k => { if (!(k in a)) out.push(k + ' is not counted'); });
  const n = v => (typeof v === 'number' ? v : Object.values(v || {}).reduce((t, x) => t + (typeof x === 'number' ? x : 0), 0));
  if (plant && plant.want) return n(a[plant.want]) > 0 ? [plant.want + ' counts ' + JSON.stringify(a[plant.want]) + ': the old row is still in the Ledger'] : out; /* caught: a counted old row is what the live answer would show */
  return out;
}
module.exports = { fail: 'the old shapes are not counted', pass: 'every old shape is counted, numbers only',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'an agreement row in the things tab', want: 'agreementRows', code: PLANT_ROW('agreement', '{}') },
    { what: 'a Docket row with an old order', want: 'docketOrder', code: PLANT_ROW('task', '{"order":1,"title":"x","list":"Docket","person_id":["P001"]}', 'docket-row-x') },
    { what: 'a task still holding a retired key (a person, place or room keeps its own)', want: 'taskOldKeys', code: PLANT_ROW('task', '{"max_students":3}', 'task-planted') }] };
if (require.main === module && process.argv[2] === '--ask') ask(process.env.SHAPES_PLANT).then(a => { console.log(JSON.stringify(a)); }, e => { console.error(e); process.exit(1); });
else if (require.main === module) { const f = faults(); f.forEach(x => console.error('shapes-old: ' + x)); console.log('shapes-old: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
