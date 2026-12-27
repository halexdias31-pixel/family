/* @family. — tools/checks/new-task-own-card.js A NEW TASK IS ITS OWN CARD AT ONCE (live walk, iPhone 13, 27 Dec: typed into the blank New task
   card and Enter, the task stayed inside that card 20+ s and came as its own card only after a reload; as Google Tasks it is drawn straight
   away above the blank card, which is empty again). On a signed-in made-up page (tools/lib/site-browser.js) whose sends never answer: two
   tasks added in a row (js/sign.js newTaskAnswer_, view.js askPendingAdd_) are both rows of the Docket order (learn.js listRows_), in order,
   the blank card last, and the blank card says neither; the second is sent only once the first has answered. Planted: the new card not drawn until a reload; the blank card keeps the typed text.
   because: should.now */
'use strict';
const PLANTS = {
  reload: t => t.replace("mine = askPendingAdd_(k, v);", "mine = null;"),
  together: t => t.replace("Promise.resolve(before).then(() => saved_(", "Promise.resolve(true).then(() => saved_("),
  keeps: t => t.replace("pill_('line', { text: NEW_.said || { w: 'new-task-how' } })].concat(", "pill_('line', { text: NEW_.said || { w: 'new-task-how' } })].concat(NEW_.last ? [pill_('line', { text: NEW_.last })] : [], ")
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'family', at: '', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 4000, js: plant ? PLANTS[plant] : undefined });
  try { return await pg.evaluate(async () => { window.SENT_ = []; api = b => (b && b.words && SENT_.push(b.words), new Promise(() => {})); /* a send that never answers: what Enter draws is all there is */
      const add = t => { const b = document.createElement('input'); b.value = t; newTaskAnswer_(t, b); NEW_.busy = false; return b.value; };
      const left = [add('Walk the dog zq'), add('Feed the cat zq')]; await new Promise(r => setTimeout(r, 300));
      DETAIL_PAINT_++; const all = stuffTasksBuild_(), nt = all.find(x => x._sign === 'new');
      const one = all.filter(x => nt && x.kind === nt.kind), rows = listRows_(one), titles = rows.map(x => x._sign === 'new' ? '#new' : String(x.title || ''));
      const d = document.createElement('div'); d.innerHTML = nt ? signCard_(nt) : '';
      return { has: !!nt, titles: titles.filter(t => / zq$|^#new$/.test(t)), last: titles[titles.length - 1], card: d.textContent, left, sent: SENT_.slice() }; }); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'reload' }, { plant: 'keeps' }, { plant: 'together' }])[{ '': 0, reload: 1, keeps: 2, together: 3 }[plant || '']], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.has) return ['no New task card for a signed-in person'];
  if (g.titles.join('|') !== 'Walk the dog zq|Feed the cat zq|#new') out.push('two tasks added in a row are not their own cards at once, in order, above the blank card: ' + g.titles.join(', '));
  if (g.last !== '#new') out.push('the blank New task card is not last');
  if (/zq/.test(g.card) || g.left.some(Boolean)) out.push('the blank New task card keeps the typed text');
  if (g.sent.join('|') !== 'Walk the dog zq') out.push('a second add is sent before the first has answered, so they may be stored out of order: ' + g.sent.join(', '));
  return out;
}
module.exports = { fail: 'a new task is not its own card at once', pass: 'a new task is its own card at Enter, the blank card empty and last',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the new card not drawn until a reload', p: 'reload' }, { what: 'the blank card keeps the typed text', p: 'keeps' }, { what: 'both adds sent at once', p: 'together' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
