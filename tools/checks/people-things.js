/* @family. — tools/checks/people-things.js PEOPLE KEPT AS THINGS ARE PEOPLE (owner, 12 Dec: signed in, a person card shared with him, kept as a
   person row of the things tab, was on no screen; and a "Sign out" card sorted among the people):
   1. backend/store-lessons.gs personThingsFor_ sends a things-tab person (not a place) to each viewer its set names, and to nobody else;
   2. backend/doget.gs builds the payload with it (getPersonThings_), and js/shell.js reads it as the person kind's rows (DATA.persons);
   3. signed in, the Sign in/out item is not one of the people (js/shell.js stuffItemsFill_). Made-up rows only.
   Planted: the set ignored; the read dropped; the sign item kept signed in. because: persons */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let gp = read('backend/store-lessons.gs'), dg = read('backend/doget.gs'), sh = read('js/shell.js');
  if (p === 'set') gp = gp.replace(".map(S).indexOf(me) !== -1)", '.length >= 0)');
  if (p === 'read') dg = dg.replace('  getPersonThings_(meAsked, payload);\n', '');
  if (p === 'sign') sh = sh.replace('if (!USER && (K.find || {}).self) { const si = signItem_(', 'if ((K.find || {}).self) { const si = signItem_(');
  const at = gp.indexOf('function personThingsFor_('), end = gp.indexOf('\n}\n', at) + 2;
  if (at < 0 || end < 0) return ['backend/store-lessons.gs has no personThingsFor_'];
  const ctx = { S: v => (v == null ? '' : String(v).trim()), PLACE_GOAL_: 'place', jsonOr_: (v, d) => { try { return JSON.parse(v); } catch (e) { return d; } },
    itemJson_: v => { try { return JSON.parse(v); } catch (e) { return v; } } };
  ctx.placeJoinPure_ = r => { const o = ctx.jsonOr_(r.fields, {}) || {}, w = ctx.itemJson_(r.words); if (w !== undefined && w !== '') o.name = w; return o; };
  ctx.lessonRowsOf_ = (img, kind) => img.rows.filter(r => ctx.S(r.kind) === kind && ctx.S(r.id) && ctx.S(r.id)[0] !== '~'); ctx.personRows_ = img => ctx.lessonRowsOf_(img, 'person');
  vm.runInNewContext(gp.slice(at, end) + '\nthis.f = personThingsFor_;', ctx);
  const rows = [{ kind: 'person', id: 'PX1', words: '"Zed"', fields: '{"handle":"zed1"}', set: '["PX1","PA"]' },
    { kind: 'person', id: 'PX2', words: '"Yan"', set: '["PX2","PB"]' }, { kind: 'person', id: 'PL1', goal: 'place', words: '"Hall"', set: '["PL1","PA"]' }];
  const a = ctx.f(rows, 'PA').map(r => r.person_id), b = ctx.f(rows, '').length;
  if (a.join() !== 'PX1') out.push('a things-tab person is not sent to exactly the viewers its set names (got ' + a.join() + ')');
  if (b) out.push('a guest is sent things-tab people');
  if (ctx.f(rows, 'PA')[0] && ctx.f(rows, 'PA')[0].first_name !== 'Zed') out.push('a things-tab person has no name');
  if (!/^  getPersonThings_\(meAsked, payload\);$/m.test(dg)) out.push('backend/doget.gs does not send the things-tab people');
  if (/if \(\(K\.find \|\| \{\}\)\.self\) \{ const si = signItem_\(/.test(sh)) out.push('signed in, the Sign out item is one of the people');
  return out;
}
module.exports = { run, fail: 'a person kept as a thing is not among the people, or Sign out is', pass: 'a things-tab person reaches those its set names, and Sign out is no person once signed in',
  breaks: [{ what: 'set ignored', p: 'set' }, { what: 'read dropped', p: 'read' }, { what: 'sign item kept', p: 'sign' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('people-things: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('people-things: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
