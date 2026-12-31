/* @family. — tools/checks/kinds-guest.js THE HOME ROW HAS EVERY KIND A GUEST WILL SEE AT ITS FIRST PAINT (walk, 31 Dec: Place came 3.4 s late,
   put before Person under the finger): tools/kinds-guest.js keeps of the guest payload only each list's name and the details all its rows
   hold (never a value), and js/shell.js guestStubs_ stands one bare row for such a list on a guest's home until the payload is in, and
   nowhere else. Run on made-up payloads. Planted: a value kept; no stand-in drawn; a stand-in left once a step is chosen. because: should.still */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let T = read('tools/kinds-guest.js'), S = read('js/shell.js');
  if (p === 'value') T = T.replace("o[k] = Object.keys(d[k][0]).filter(f => d[k].every(r => held(r)(f))).sort();", 'o[k] = d[k];');
  if (p === 'none') S = S.replace(".map(n => Object.assign(Object.fromEntries(L[n].map(d => [d, true])), { _stub: true })); };", '.map(n => null).filter(Boolean); };');
  if (p === 'path') S = S.replace('window.PAYLOAD_KEPT || STUFF.base.length ||', 'window.PAYLOAD_KEPT ||');
  /* the tool's lists, on a made-up payload */
  const M = { exports: {} }; try { const body = T.slice(T.indexOf('\n') + 1, T.lastIndexOf('if (require.main')); vm.runInNewContext(body, { module: M, require: n => (n === 'fs' || n === 'path' ? require(n) : () => ''), __dirname: '/x', console }); } catch (e) { out.push('tools/kinds-guest.js does not load: ' + e.message); return out; }
  const L = M.exports.listsOf({ venues: [{ title: 'A Hall', bestRate: 20, note: '' }, { title: 'B Room', bestRate: 25 }], tutors: [], version: 'v1' });
  if (JSON.stringify(L) !== JSON.stringify({ venues: ['bestRate', 'title'] })) out.push('tools/kinds-guest.js listsOf: keeps ' + JSON.stringify(L) + ', not each list\'s name and the details all its rows hold (no value, no empty list)');
  if (JSON.stringify(L).indexOf('Hall') !== -1) out.push('tools/kinds-guest.js listsOf: a value of the payload is written into the site');
  /* the stand-ins, on a guest's home and on a path */
  const i = S.indexOf('const guestStubs_ = '), j = S.indexOf('\nfunction stuffTasksFill_', i), src = i === -1 || j === -1 ? '' : S.slice(i, j);
  const stubs = (base, payload) => { try { const C = { GUEST_LISTS: { venues: ['bestRate', 'title'] }, USER: null, window: { PAYLOAD_IN: payload, PAYLOAD_KEPT: false }, STUFF: { base }, DATA: {} };
    vm.runInNewContext(src + '\nthis.f = guestStubs_;', C); return C.f('person', { with: { lists: ['venues'] } }, undefined); } catch (e) { return 'error ' + e.message; } };
  const home = stubs([], false), path = stubs([{ detail: 'type', value: 'Place' }], false), inn = stubs([], true);
  if (!Array.isArray(home) || home.length !== 1 || home[0].bestRate == null || !home[0]._stub) out.push('js/shell.js guestStubs_: a guest\'s home has no stand-in for a list the deploy found rows in (' + JSON.stringify(home) + ')');
  if (!Array.isArray(path) || path.length) out.push('js/shell.js guestStubs_: a stand-in is drawn once a step is chosen (a bare card)');
  if (!Array.isArray(inn) || inn.length) out.push('js/shell.js guestStubs_: a stand-in stays once the payload is in');
  return out;
}
module.exports = { run, fail: 'a kind a guest will see is late on the home row', pass: 'the home row has every guest kind at its first paint',
  breaks: [{ what: 'a value kept', p: 'value' }, { what: 'no stand-in drawn', p: 'none' }, { what: 'a stand-in left once a step is chosen', p: 'path' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('kinds-guest: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('kinds-guest: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
