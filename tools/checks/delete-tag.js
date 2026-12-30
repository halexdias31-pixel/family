/* @family. — tools/checks/delete-tag.js × DELETE ON ONE'S OWN (owner, 26 Dec: "+ Upload and × Delete (the viewer's own)"; walk-signed, 30 Dec:
   js/view.js taskDelete_ was built but no tag reached it). On a signed-in made-up page (tools/lib/site-browser.js): one's own task wears the ×
   tag, a library card never does, and tapping it takes the task off the screen. Planted: the tag taken out of settings; the tap doing nothing. */
'use strict';
const PLANTS = {
  out: t => t.replace("(!t.own || ownTask_(x))", "(!t.own || (t.tap !== 'delete' && ownTask_(x)))"),
  dead: t => t.replace("if (t === 'delete') { const x", "if (t === 'delete') { return; const x") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'family', at: '', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 4000, js: plant ? PLANTS[plant] : undefined });
  try { return await pg.evaluate(async () => { DETAIL_PAINT_++; const all = stuffTasksBuild_(), own = all.find(x => x._sign !== 'new' && ownTask_(x)), lib = all.find(x => !ownTask_(x));
      const row = x => { const d = document.createElement('div'); d.innerHTML = actsPart_(x); return d; };
      const has = x => !!(x && row(x).querySelector('[data-do="card-tool"][data-t="delete"]'));
      const r = { own: !!own, lib: !!lib, ownTag: has(own), libTag: has(lib), gone: null };
      if (own) { const k = pickKey_(own), b = document.createElement('button'); b.dataset.do = 'card-tool'; b.dataset.t = 'delete'; b.dataset.k = k; document.body.appendChild(b); b.click(); await new Promise(z => setTimeout(z, 1500)); DETAIL_PAINT_++; r.how = [own.kind, !!own.sharedId, typeof madeMine_ === 'function' && madeMine_(own)];
        r.gone = stuffTasksBuild_().filter(x => pickKey_(x) === k).every(isDeleted_); }
      return r; }); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'out' }, { plant: 'dead' }])[{ '': 0, out: 1, dead: 2 }[plant || '']], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.own) out.push('the made-up person has no task of their own to delete');
  if (g.own && !g.ownTag) out.push('one\'s own task wears no × Delete');
  if (g.libTag) out.push('a card not one\'s own wears × Delete');
  if (g.own && !g.gone) out.push('× Delete tapped and the task is still there');
  return out;
}
module.exports = { fail: 'one\'s own task cannot be deleted from its card', pass: 'one\'s own task wears × Delete and it takes the task away',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the tag taken out', p: 'out' }, { what: 'the tap doing nothing', p: 'dead' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
