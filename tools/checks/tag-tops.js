/* @family. — tools/checks/tag-tops.js EVERY TAG IN A ROW SHARES THE SAME TOP EDGE (owner, 14 Dec: "12", "0" and "of 1" floated mid-height beside a
   tall text tag, and the text tag's paragraphs stood apart). Read from css/*.css: a card's row lines its tags up at the top (align-items:
   flex-start); no rule moves one tag of a row off that line (align-self, a top margin, a relative offset, vertical-align); a text tag's
   paragraphs have no margins (the line gap is the token's alone); the typed place has no margin of its own, so it stands a tag's height.
   Planted: the row centred; one tag offset; paragraphs apart again. because: owner */
'use strict';
const NO_MARGIN = /margin:\s*0\b/; /* a rule that clears its margin */
function run(read, tracked, plant) {
  const p = plant && plant.p; let css = (tracked || []).filter(f => /^css\/[^/]+\.css$/.test(f)).map(f => read(f)).join('\n');
  if (p === 'centred') css = css.replace('.chips, .card > div { display: flex; flex-wrap: wrap; align-items: flex-start;', '.chips, .card > div { display: flex; flex-wrap: wrap; align-items: center;');
  if (p === 'offset') css += '\n.card > div > .pill[data-f="got"] { margin-top: var(--space); }';
  if (p === 'apart') css = css.replace('.words > *, .ans p, .ans textarea { margin: 0; }', '.words > * + * { margin-top: var(--space); }');
  const t = css.replace(require('../lib/gen.js').COMMENT_RE, ''), out = [], rules = t.split('}').map(b => b.split('{')).filter(x => x.length === 2).map(([s, b]) => ({ s: s.trim(), b }));
  const row = rules.find(r => r.s.split(',').map(x => x.trim()).includes('.card > div'));
  if (!row || !/align-items:\s*flex-start/.test(row.b)) out.push('a card\'s row does not line its tags up at the top');
  rules.filter(r => /\.card > div > /.test(r.s) || /\.card > div \./.test(r.s)).forEach(r => {
    if (/align-self:\s*(?!flex-start|start|auto)/.test(r.b) || /(?:^|;)\s*margin(?:-top)?\s*:\s*(?=\S)(?!0(?:[\s;]|$))/.test(r.b) || /vertical-align:\s*(?!top|baseline)/.test(r.b) || /(?:^|;)\s*top:/.test(r.b))
      out.push(r.s.slice(0, 80) + ': moves a tag off its row\'s top line'); });
  if (!rules.some(r => r.s.split(',').map(x => x.trim()).includes('.words > *') && NO_MARGIN.test(r.b)) || rules.some(r => /^\.words > \* \+ \*/.test(r.s) && /margin/.test(r.b))) out.push('a text tag\'s paragraphs stand apart');
  if (!rules.some(r => /\.ans p, \.ans textarea/.test(r.s) && NO_MARGIN.test(r.b))) out.push('the typed place keeps a margin of its own');
  return out;
}
module.exports = { run, fail: 'a tag in a row is not on its row\'s top line', pass: 'every tag in a row shares the same top edge',
  breaks: [{ what: 'the row centred', p: 'centred' }, { what: 'one tag offset', p: 'offset' }, { what: 'paragraphs apart again', p: 'apart' }] };
