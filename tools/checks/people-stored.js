/* @family. — tools/checks/people-stored.js PEOPLE KEPT AS THINGS ARE PEOPLE (owner, 12 Dec: signed in, a person card shared with him, kept as a
   person row of the things tab, was on no screen; and a "Sign out" card sorted among the people):
   1. backend/store-places.gs personRowsFor_ sends a stored person (not a place) to each viewer its set names, and to nobody else;
   2. backend/doget.gs builds the payload with it (getPersonRows_), and js/shell.js reads it as the person kind's rows (DATA.persons);
   3. signed in, the Sign in/out item is not one of the people (js/shell.js stuffTasksFill_). Made-up rows only.
   Planted: the set ignored; the read dropped; the sign item kept signed in. because: persons */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let gp = read('backend/store-places.gs'), dg = read('backend/doget.gs'), sh = read('js/shell.js');
  if (p === 'set') gp = gp.replace(".map(S).indexOf(me) !== -1)", '.length >= 0)');
  if (p === 'read') dg = dg.replace('  getPersonRows_(meAsked, payload); mark(\'personRows\');\n', '');
  if (p === 'sign') sh = sh.replace('if (!USER && kindSignsIn_(k)) { const si = signTask_(', 'if (kindSignsIn_(k)) { const si = signTask_(');
  const at = gp.indexOf('function personRowsFor_('), end = gp.indexOf('\n}\n', at) + 2;
  if (at < 0 || end < 0) return ['backend/store-places.gs has no personRowsFor_'];
  const ctx = { S: v => (v == null ? '' : String(v).trim()), PLACE_GOAL_: 'place', jsonOr_: (v, d) => { try { return JSON.parse(v); } catch (e) { return d; } },
    taskJson_: v => { try { return JSON.parse(v); } catch (e) { return v; } } };
  ctx.placeJoinPure_ = r => { const o = ctx.jsonOr_(r.extras, {}) || {}, w = ctx.taskJson_(r.words); if (w !== undefined && w !== '') o.name = w; return o; };
  ctx.storeRowsOf_ = (img, kind) => img.rows.filter(r => ctx.S(r.kind) === kind && ctx.S(r.id) && ctx.S(r.id)[0] !== '~'); ctx.personRows_ = img => ctx.storeRowsOf_(img, 'person');
  vm.runInNewContext(gp.slice(at, end) + '\nthis.f = personRowsFor_;', ctx);
  const rows = [{ kind: 'person', id: 'PX1', words: '"Zed"', extras: '{"handle":"zed1"}', set: '["PX1","PA"]' },
    { kind: 'person', id: 'PX2', words: '"Yan"', set: '["PX2","PB"]' }, { kind: 'person', id: 'PL1', goal: 'place', words: '"Hall"', set: '["PL1","PA"]' }];
  const a = ctx.f(rows, 'PA').map(r => r.person_id), b = ctx.f(rows, '').length;
  if (a.join() !== 'PX1') out.push('a stored person is not sent to exactly the viewers its set names (got ' + a.join() + ')');
  if (b) out.push('a guest is sent things-tab people');
  if (ctx.f(rows, 'PA')[0] && ctx.f(rows, 'PA')[0].first_name !== 'Zed') out.push('a stored person has no name');
  /* THE PAYLOAD SENDS THEM, run (tools/lib/backend-vm.js on an empty book): doget.gs getBuild_ hands its payload to getPersonRows_ */
  { const V = require('../lib/backend-vm.js'), bk = V.book(), gi = dg.indexOf('function getBuild_('), gb = gi < 0 ? '' : dg.slice(gi, dg.indexOf('\n}\n', gi) + 2);
    const B = V.load({ google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
      PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
      LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
    bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
    const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows); const t = bk.tabs[n]; t.getName = () => n; t.setFrozenRows = () => {}; t.getMaxColumns = () => 26; t.getMaxRows = () => 1000; t.insertColumnsAfter = () => {}; };
    const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
    ['events_log', 'items', 'rooms'].forEach(n => mk(n, [V.HEAD[n]])); mk('tasks', [V.HEAD.tasks]);
    let got; try { B.$(gb); got = B.$('(() => { getPersonRows_ = (m, pl) => { pl.persons = ["sent"]; }; clearCache(); return JSON.stringify(getBuild_({}, false, null, () => null, () => {}).payload.persons); })()'); } catch (e) { got = 'threw: ' + e.message; }
    if (got !== '["sent"]') out.push('backend/doget.gs getBuild_ does not send the things-tab people (getPersonRows_): ' + got); }
  if (/if \(kindSignsIn_\(k\)\) \{ const si = signTask_\(/.test(sh)) out.push('signed in, the Sign out item is one of the people');
  return out;
}
module.exports = { run, fail: 'a person kept as a thing is not among the people, or Sign out is', pass: 'a stored person reaches those its set names, and Sign out is no person once signed in',
  breaks: [{ what: 'set ignored', p: 'set' }, { what: 'read dropped', p: 'read' }, { what: 'sign item kept', p: 'sign' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('people-stored: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('people-stored: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
