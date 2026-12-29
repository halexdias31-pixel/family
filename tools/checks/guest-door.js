/* @family. — tools/checks/guest-door.js A GUEST'S ADDRESS WAITS FOR THE BACKEND'S REPLY (audit walk, 29 Dec: atfamily.co.uk/#type=Place, opened
   fresh as a guest, came up on the first step with its address dropped, because places come in the backend's reply and the first paint had
   none). js/shell.js paintPath_ drops a step that holds nothing (doorTaken_) only once guestIn_ says that reply, or its failure, is in.
   Planted: the wait dropped from the drop; a guest's wait never ending. because: word:shows */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let S = read('js/shell.js');
  if (p === 'nowait') S = S.replace('STUFF.filters.length && guestIn_() && ', 'STUFF.filters.length && ');
  if (p === 'never') S = S.replace("const guestIn_ = () => !!(USER || window.PAYLOAD_IN", "const guestIn_ = () => !!(USER");
  if (!/&& !said && STUFF\.filters\.length && guestIn_\(\) && [^\n]*doorTaken_\(tasks\)/.test(S)) out.push('js/shell.js: a step leaves the address before a guest\'s records are in (doorTaken_ not behind guestIn_)');
  const m = /const guestIn_ = [^\n]*\n/.exec(S); if (!m) return out.concat('js/shell.js: guestIn_ not found');
  const at = (user, win, store) => { const b = { USER: user, window: win, STORE: store }; vm.runInNewContext(m[0] + 'this.r = guestIn_();', b); return b.r; };
  if (at(null, {}, { said: null })) out.push('a guest\'s first paint, the reply still on its way, already drops a step');
  if (!at(null, { PAYLOAD_IN: true }, { said: null })) out.push('a guest whose reply is in never drops an empty step');
  if (!at(null, {}, { said: { w: 'no-connection' } })) out.push('a guest whose reply failed never drops an empty step');
  if (!at({ personId: 'P1' }, {}, { said: null })) out.push('a signed-in person (busy covers their wait) is held by the guest\'s wait');
  return out;
}
module.exports = { run, fail: 'a guest\'s address drops a step before its records come', pass: 'a guest\'s address waits for the backend\'s reply before it drops a step',
  breaks: [{ what: 'the wait dropped', p: 'nowait' }, { what: 'the wait never ends', p: 'never' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('guest-door: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('guest-door: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
