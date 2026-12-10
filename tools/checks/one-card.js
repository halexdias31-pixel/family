/* @family. — tools/checks/one-card.js ONE CARD FOR EVERY ITEM (owner, 7 Dec: "ONE card renderer for every item; delete every other card path"):
   in the site's code (js/, its bundle's sources), every call of the one card (view.js itemCard_) is inside js/shell.js card_, or is one of the
   named cards that draw no item (the sign-in form, "Nothing here yet", the load-failed notice, one's own fields as rows). A kind draws its
   photo, name and body by its data (kinds.json card `photo`, `name`, `first`, `body`), never a card of its own: no kind's card names a `face`.
   The Docket's task is drawn by it too (owner, 7 Dec: tickPills_ folded into card_); no item path is left outside it.
   tools/checks/body-content.js draws every kind held through card_. Planted: a tutor's card of its own back; a kind's `face` back. because: should.once */
'use strict';
/* where itemCard_ may be called: the one card, then the cards that draw no item, each by the function or line it is in */
const ALLOWED = [
  { file: 'js/shell.js', in: 'card_', why: 'the one card' },
  { file: 'js/sign.js', in: 'signCard_', why: 'the sign-in form: no item' },
  { file: 'js/shell.js', has: "w: 'nothing-here-yet'", why: 'nothing in view: no item' },
  { file: 'js/shell.js', has: "w: 'load-failed'", why: 'the load failed: no item' },
  { file: 'js/view.js', has: 'fieldsOf_(k).filter(G => cardValued_(x, G.f)).map(G => itemCard_(', why: "one's own fields, each a row to change: no item" },
  { file: 'js/view.js', has: "return itemCard_({ tags: [pill_('said', { text: { w: 'add-detail' } })]", why: 'the one add-a-detail control under the fields: no item' }];
const PLANTS = {
  face: t => t.replace('/* THE ONE CARD FOR EVERY ITEM', "const tutorCard_ = x => itemCard_({ look: 'face', title: esc(x.title) });\n/* THE ONE CARD FOR EVERY ITEM"),
  data: t => t.replace('"photoSay":', '"face": {"photo": ["image"]}, "photoSay":') };
function faults(read, plant) {
  const out = [], files = ['js/shell.js', 'js/view.js', 'js/learn.js', 'js/sign.js', 'js/store.js', 'js/access.js', 'js/core.js'];
  files.forEach(f => { let src; try { src = read(f); } catch (e) { return; } if (plant === 'face' && f === 'js/shell.js') src = PLANTS.face(src);
    const lines = src.split('\n');
    lines.forEach((l, i) => { if (!/itemCard_\(/.test(l) || /^const itemCard_ = /.test(l)) return;
      /* the function a line is in: the nearest top-level `const name =` or `function name(` at or above it */
      let fn = ''; for (let j = i; j >= 0; j--) { const m = /^(?:const|let|function)\s+([\w$]+)/.exec(lines[j]); if (m) { fn = m[1]; break; } }
      const ok = ALLOWED.some(a => a.file === f && (a.in ? a.in === fn : l.indexOf(a.has) !== -1));
      if (!ok) out.push(f + ':' + (i + 1) + ' (' + (fn || 'top level') + ') draws a card of its own, not through card_'); }); });
  let kinds = read('data/settings/kinds.json'); if (plant === 'data') kinds = PLANTS.data(kinds);
  const K = JSON.parse(kinds).kinds || {};
  Object.keys(K).forEach(k => { if ((K[k].card || {}).face) out.push('kind ' + k + "'s card names a face of its own (draw its photo, name and body by card data)"); });
  ['person'] /* a tutor and a place are persons (owner, 10 Dec) */.forEach(k => { const c = (K[k] || {}).card || {}; if (!c.photo || !c.name || !c.body) out.push('kind ' + k + "'s card does not name its photo, name and body as data"); });
  return out;
}
module.exports = {
  fail: 'an item is drawn by a card of its own', pass: 'every item is drawn by the one card (card_); photo, name and body are kind data',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: "a tutor's card of its own", p: 'face' }, { what: "a kind's card naming a face", p: 'data' }],
};
if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('one-card: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('one-card: a planted break was not caught');
  console.log('one-card: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
