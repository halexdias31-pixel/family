/* @family. — tools/checks/door-row-alone.js ONE ROW WITH NO CARD ANYWHERE NEVER SINKS ITS PACK (1 Jan, papers runs 53101420135 and 53122754310:
   "Q-1MA1-SAM-3H-7c is not a card in data/questions.json", and the four papers packed beside it never landed). backend/library-machine.gs
   leaves out, and names in `skipped`, a row with no card of its own that is neither held nor public; the rest go in. The door's own block is
   run here on a pack of three. Planted: the block taken out; a held row left out too. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let src = R('backend/library-machine.gs');
  const m = /    \{ const loose = rows\.filter\([\s\S]*?\} \} \}\n/.exec(src);
  let block = m ? m[0] : '';
  if (p === 'gone') block = '';
  if (p === 'held') block = block.replace(" && !H[String(r.id)]", '');
  if (!block) return ['the machine door has no step leaving out a row with no card anywhere: one such row refuses its whole pack'];
  const rows = [{ id: 'Q-X-1', html: '<p>a</p>' }, { id: 'Q-X-2', html: '<p>b</p>' }, { id: 'Q-X-3', html: '<p>c</p>', card: '{}' }, { id: 'Q-X-4', html: '<p>d</p>' }];
  const skipped = [], H = { 'Q-X-1': { json: '{}' } };
  new Function('rows', 'H', 'skipped', 'libPublicIds_', 'LIB_FILES', block)(rows, H, skipped, () => ({ 'Q-X-4': 1 }), { questions: {} });
  if (skipped.join() !== 'Q-X-2') out.push('the rows left out are ' + (skipped.join(', ') || 'none') + ', not the one with no card anywhere (Q-X-2)');
  if (rows.map(r => r.id).join() !== 'Q-X-1,Q-X-3,Q-X-4') out.push('the rows that go in are ' + rows.map(r => r.id).join(', '));
  /* A PUBLIC FILE NOT READ (the day's fetches spent) leaves nothing out: the pack waits (busy) and is asked again */
  let b2 = block; if (p === 'unread') b2 = b2.replace(/ if \(pub\.unread\) return [^;]*\}\);/, '');
  const rows2 = [{ id: 'Q-X-2', html: '<p>b</p>' }], sk2 = [], unread = Object.defineProperty({}, 'unread', { value: 'quota', enumerable: false });
  const r2 = new Function('rows', 'H', 'skipped', 'libPublicIds_', 'LIB_FILES', 'errOf_', 'S', 'NOTE_MAX', b2 + '; return "went";')(rows2, {}, sk2, () => unread, { questions: {} }, (k, w) => ({ error: w }), String, 200);
  if (!(r2 && r2.error === 'busy') || sk2.length) out.push('a public file that could not be read leaves rows out as unknown (' + (sk2.join(', ') || 'none') + ') instead of waiting');
  /* and the reader of the public file says it was not read */
  const d = R('backend/library-drive.gs'), f = /function libPublicIds_\(def, memo\) \{[\s\S]*?\n\}\n/.exec(d);
  let fs_ = f ? f[0] : ''; if (p === 'said') fs_ = fs_.replace("got || Object.defineProperty(", "got || ({}) || (");
  const ids = fs_ ? new Function('fetchSiteThenRaw_', 'libIdOf_', 'LIB_FILES', fs_ + '; return libPublicIds_;')(() => ({ got: null, said: ['spent'] }), () => '', {})({ file: 'x.json' }, {}) : {};
  if (!ids.unread) out.push('a public file that could not be read is taken as an empty one');
  return out;
}
module.exports = { run, fail: 'one row with no card anywhere refuses its whole pack', pass: 'a row with no card anywhere is left out and named; the rest of its pack goes in',
  breaks: [{ what: 'the block taken out', p: 'gone' }, { what: 'a held row left out too', p: 'held' }, { what: 'an unread file taken as empty by the door', p: 'unread' }, { what: 'an unread file not said', p: 'said' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('door-row-alone: ' + x));
  miss.forEach(b => console.error('door-row-alone: break not caught: ' + b.what)); const bad = o.length || miss.length;
  console.log('door-row-alone: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
