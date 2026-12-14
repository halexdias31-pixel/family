/* @family. — tools/checks/ink-one.js ONE INK AND ONE WEIGHT FOR EVERY TAG (owner, 14 Dec: number tags white bold, words light grey, actions blue
   bold, "Write…" dim grey, a figure's digits very dim): in css/*.css every text colour (color, fill of text) is the one ink, var(--ink) (or
   currentColor, inheriting it), and every weight the one weight, var(--weight). Tags differ only by what they say. Kept apart, by their own
   rule: a chosen tag (aria-pressed: the fill and the page swap, the one way a choice shows), a tag still coming (pending: no words yet), and the
   chess board's squares and pieces, which are a board, not tags. Planted: a grey tag; a bold tag; a figure's words in another fill. because: owner */
'use strict';
const KEPT = /\[aria-pressed="true"\]|\.pending\b|\.chess\b|\.chess-promo\b/;
function run(read, tracked, plant) {
  const p = plant && plant.p; let css = (tracked || []).filter(f => /^css\/[^/]+\.css$/.test(f)).map(f => read(f)).join('\n');
  if (p === 'grey') css += '\n.card > div > .words { color: var(--ink-mute); }'; if (p === 'bold') css += '\n.pill.name { font-weight: var(--bold); }'; if (p === 'fill') css = css.replace('svg text { fill: currentColor; }', 'svg text { fill: var(--ink-mute); }');
  const t = css.replace(require('../lib/gen.js').COMMENT_RE, '').replace(require('./css-literals.js').ROOT_RE, ''), out = [];
  t.split('}').map(b => b.split('{')).filter(x => x.length === 2).forEach(([s, b]) => { const sel = s.trim().replace(/^@media[^{]*$/, ''); if (!sel || KEPT.test(sel)) return;
    b.split(';').forEach(d => { const m = /^\s*(color|font-weight|fill)\s*:\s*(.+?)\s*$/.exec(d); if (!m) return; if (m[1] === 'fill' && !/\btext\b/.test(sel)) return;
      const ok = m[1] === 'font-weight' ? m[2] === 'var(--weight)' : /^(?:var\(--ink\)|currentColor|inherit|transparent)$/.test(m[2]);
      if (!ok) out.push(sel.slice(0, 70) + ': ' + m[1] + ' ' + m[2]); }); });
  return out;
}
module.exports = { run, fail: 'a tag has its own text colour or weight: use the one ink (--ink) and the one weight (--weight)', pass: 'one ink and one weight for every tag',
  breaks: [{ what: 'a grey tag', p: 'grey' }, { what: 'a bold tag', p: 'bold' }, { what: 'a figure\'s words in another fill', p: 'fill' }] };
