/* @family. — tools/checks/guest-door.js A GUEST'S ADDRESS WAITS FOR THE BACKEND'S REPLY (audit walk, 29 Dec: atfamily.co.uk/#type=Place, opened
   fresh as a guest, came up on the first step with its address dropped, because places come in the backend's reply and the first paint had
   none). js/shell.js paintPath_ drops a step that holds nothing (doorTaken_) only once guestIn_ says that reply, or its failure, is in.
   Planted: the wait dropped from the drop; a guest's wait never ending. because: word:shows */
'use strict';
const vm = require('vm');
const AT = '#type=Place';
/* THE GUEST'S PAGE, the backend's reply 3 s late (a cold backend): once it is in, the address still names Place. Planted (nowait): the wait taken out of the drop. */
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, delay: () => 3000, ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 3000,
    js: plant === 'nowait' ? (t => t.replace('STUFF.filters.length && guestIn_() && ', 'STUFF.filters.length && ')) : undefined });
  try { await new Promise(r => setTimeout(r, 1500)); return await pg.evaluate(() => ({ hash: location.hash })); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let S = read('js/shell.js');
  if (p === 'never') S = S.replace("const guestIn_ = () => !!(USER || window.PAYLOAD_IN", "const guestIn_ = () => !!(USER");
  if (p !== 'never') { const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'nowait' }])[p === 'nowait' ? 1 : 0];
    if (!g || g.error) out.push('the guest page did not open: ' + ((g && g.error) || ''));
    else if (!/type=Place/.test(g.hash)) out.push('a guest opening ' + AT + ', its places still on their way, was moved to "' + g.hash + '"'); }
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
if (require.main === module && !process.argv.includes('--page')) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('guest-door: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('guest-door: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
}
