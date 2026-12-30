/* @family. — tools/checks/card-lazy-draw.js A CARD OFF SCREEN IS LAID OUT WHEN IT NEARS (Read walk, 30 Dec: Sahih al-Bukhari's 98 cards took 8 s to
   draw, their words already in at 3 s). Read from css/*.css: the card rule skips drawing a card out of view (content-visibility: auto) and keeps
   its last drawn size (contain-intrinsic-size: auto …), and no later rule draws every card again. Planted: the property taken out; a later rule
   drawing every card. because: should.now */
'use strict';
const CARD_GUESS_MAX = 400; /* px: past the p90 card at phone width is no guess (measured live, 30 Dec; css/030-card.css) */
function faults(read, plant) {
  let css = ['css/010-tokens.css', 'css/020-base.css', 'css/030-card.css'].map(f => read(f)).join('\n');
  if (plant === 'out') css = css.replace('#s-stuff article.card:nth-of-type(n+4) { content-visibility: auto;', '#s-stuff article.card:nth-of-type(n+4) {');
  if (plant === 'every') css += '\narticle.card { content-visibility: auto; }';
  if (plant === 'tall') css = css.replace('contain-intrinsic-size: auto calc(var(--space) * 25);', 'contain-intrinsic-size: auto var(--board-max);');
  if (plant === 'all') css += '\n#s-stuff article.card { content-visibility: visible; }';
  const rules = css.replace(require('../lib/gen.js').COMMENT_RE, '').split('}').map(b => b.split('{')).filter(x => x.length === 2).map(([sel, b]) => ({ s: sel.trim(), b })), out = []; /* as tools/checks/tag-tops.js reads them */
  const own = rules.findIndex(r => /^#s-stuff article\.card:nth-of-type\(n\+\d\)$/.test(r.s) && /content-visibility:\s*auto/.test(r.b) && /contain-intrinsic-size:\s*auto\b/.test(r.b));
  if (own === -1) out.push('a card off screen is drawn at once (the cards after the first few want content-visibility: auto and contain-intrinsic-size: auto …)');
  /* THE PLACEHOLDER CLOSE TO A REAL CARD (live-check 30 Dec: a 70vh placeholder made the page jump while scrolling, and a tap hit the wrong card): the token it names is px, no taller than CARD_GUESS_MAX */
  if (own !== -1) { const n = /contain-intrinsic-size:\s*auto\s+calc\(var\(--space\)\s*\*\s*([\d.]+)\)/.exec(rules[own].b), sp = /--space:\s*([\d.]+)rem/.exec(css), px = n && sp ? +n[1] * +sp[1] * 16 : null;
    if (px == null || px > CARD_GUESS_MAX) out.push('a card not yet drawn holds ' + (px == null ? (/contain-intrinsic-size:([^;]*)/.exec(rules[own].b) || [])[1] : px + 'px') + ', not a typical card\'s height: the page jumps while drawing and a tap lands on another card'); }
  rules.forEach((r, i) => { if (i !== own && /\.card\b/.test(r.s) && /content-visibility:/.test(r.b)) out.push('"' + r.s + '" changes which cards are drawn at once'); });
  return out;
}
module.exports = { fail: 'every card is drawn at once, in view or not', pass: 'a card off screen is drawn only as it nears',
  run: (read, t, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the placeholder a screen tall again', p: 'tall' }, { what: 'every card drawn lazily again', p: 'every' }, { what: 'the property taken out', p: 'out' }, { what: 'a later rule drawing every card', p: 'all' }] };
