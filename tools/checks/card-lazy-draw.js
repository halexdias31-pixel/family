/* @family. — tools/checks/card-lazy-draw.js A CARD OFF SCREEN IS LAID OUT WHEN IT NEARS (Read walk, 30 Dec: Sahih al-Bukhari's 98 cards took 8 s to
   draw, their words already in at 3 s). Read from css/*.css: the card rule skips drawing a card out of view (content-visibility: auto) and keeps
   its last drawn size (contain-intrinsic-size: auto …), and no later rule draws every card again. Planted: the property taken out; a later rule
   drawing every card. because: should.now */
'use strict';
function faults(read, plant) {
  let css = ['css/010-tokens.css', 'css/020-base.css', 'css/030-card.css'].map(f => read(f)).join('\n');
  if (plant === 'out') css = css.replace('article.card { content-visibility: auto;', 'article.card {');
  if (plant === 'all') css += '\n#s-stuff article.card { content-visibility: visible; }';
  const rules = css.replace(require('../lib/gen.js').COMMENT_RE, '').split('}').map(b => b.split('{')).filter(x => x.length === 2).map(([sel, b]) => ({ s: sel.trim(), b })), out = []; /* as tools/checks/tag-tops.js reads them */
  const own = rules.findIndex(r => r.s === 'article.card' && /content-visibility:\s*auto/.test(r.b) && /contain-intrinsic-size:\s*auto\b/.test(r.b));
  if (own === -1) out.push('a card off screen is drawn at once (article.card wants content-visibility: auto and contain-intrinsic-size: auto …)');
  rules.forEach((r, i) => { if (i !== own && /\.card\b/.test(r.s) && /content-visibility:\s*(?!auto)/.test(r.b)) out.push('"' + r.s + '" draws cards off screen again'); });
  return out;
}
module.exports = { fail: 'every card is drawn at once, in view or not', pass: 'a card off screen is drawn only as it nears',
  run: (read, t, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the property taken out', p: 'out' }, { what: 'a later rule drawing every card', p: 'all' }] };
