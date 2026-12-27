/* @family. — tools/checks/new-task-last.js THE NEW TASK IS A BLANK TASK AT THE BOTTOM (owner, 26 Dec, as Google Tasks: making a task is never
   a button; it is a blank task already there, waiting, the last of your tasks). On a signed-in made-up page (tools/lib/site-browser.js): the
   New task card is the last record of its kind (js/shell.js stuffTasksBuild_) and the last row of the Docket order (js/learn.js listRows_),
   and its card holds its own typed box (data-sign=new), never a <button>. Planted: put first again; drawn as a button. because: word:shows */
'use strict';
const PLANTS = {
  first: t => t.replace("let at = out.length; while (at > 0 && out[at - 1].kind !== nt.kind) at--;", "let at = out.findIndex(x => x.kind === nt.kind);")
    .replace(".map(([o]) => listRowOf_(o)).concat(top);", ".map(([o]) => listRowOf_(o)); return top.concat(r0_);").replace("return got.filter(o => !gone(o))", "const r0_ = got.filter(o => !gone(o))"),
  button: t => t.replace("pill_('answer', { html: pill_('line', { html: pill_('box', { attrs: { value: '', autocomplete: 'off' }, data: { k: NEW_TASK_ID, sign: 'new' }", "'<button>+</button>', pill_('answer', { html: pill_('line', { html: pill_('box', { attrs: { value: '', autocomplete: 'off' }, data: { k: NEW_TASK_ID + 'x', sign: 'x' }")
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'family', at: '', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 4000, js: plant ? PLANTS[plant] : undefined });
  try { return await pg.evaluate(() => { DETAIL_PAINT_++; const all = stuffTasksBuild_(), out = [];
      all.forEach((x, i) => { if (x._sign !== 'new') return; const after = all.slice(i + 1).filter(y => y.kind === x.kind); if (after.length) out.push(x.kind + ': ' + after.length + ' after it'); });
      const one = all.filter(x => x.kind === (all.find(y => y._sign === 'new') || {}).kind), rows = typeof listRows_ === 'function' ? listRows_(one) : one;
      if (rows.length && rows[rows.length - 1]._sign !== 'new' && rows.some(x => x && x._sign === 'new')) out.push('not the last Docket row');
      const nt = all.find(x => x._sign === 'new'), d = document.createElement('div'); d.innerHTML = nt ? signCard_(nt) : '';
      return { has: !!nt, out, box: !!d.querySelector('[data-sign="new"]'), button: !!d.querySelector('button') }; }); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'first' }, { plant: 'button' }])[{ '': 0, first: 1, button: 2 }[plant || '']], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.has) out.push('no New task card for a signed-in person');
  g.out.forEach(o => out.push('the New task card is not last (' + o + ')'));
  if (g.has && !g.box) out.push('the New task card has no typed box of its own');
  if (g.button) out.push('the New task card is drawn as a button');
  return out;
}
module.exports = { fail: 'the New task card is not a blank task at the bottom', pass: 'the New task card is a blank typed task, last of the list',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'put first again', p: 'first' }, { what: 'drawn as a button', p: 'button' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
