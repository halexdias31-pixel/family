/* @family. — tools/checks/pill-hug.js EVERY PILL HUGS WHAT IT HOLDS (owner, 14 Dec: the question's words and "Write…" stretched the whole card):
   in css/*.css no rule that reaches a pill (.pill, .words, .ans, a button, a typed place inside a card's row) makes it the row's width (width or
   flex-basis 100%, or a flex that grows), but a picture, a played file and a drawing surface, which fill. And the cards stand side by side on a
   wide screen: #s-stuff a grid of columns at least --measure wide. Planted: the words full width; the typed place growing; one column. because: owner */
'use strict';
const PILL = /(^|[\s>,(])(?:\.pill|\.words|\.ans|button)(?![\w-])/, FILL = /figure|\.play|\.ans-draw|\.ans-pad|img|svg|iframe|video|canvas|\.chess/;
function rules(src) { return src.replace(require('../lib/gen.js').COMMENT_RE, '').replace(require('./css-literals.js').ROOT_RE, '').split('}').map(b => b.split('{')).filter(p => p.length === 2).map(([sel, body]) => ({ sel: sel.trim(), body })); }
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let css = (tracked || []).filter(f => /^css\/[^/]+\.css$/.test(f)).map(f => read(f)).join('\n');
  if (p === 'words') css += '\n.card .words { width: 100%; }'; if (p === 'grow') css += '\n.card > div > .ans { flex: 1 1 auto; }'; if (p === 'column') css = css.replace(/#s-stuff \{ display: grid;[^}]*\}/, '#s-stuff { display: block; }');
  rules(css).forEach(r => { const pills = r.sel.split(',').filter(s => PILL.test(s) && !FILL.test(s)); if (!pills.length) return;
    if (/(?:^|;)\s*(?:width|flex-basis)\s*:\s*100%/.test(r.body)) out.push(pills.join(',').trim() + ': a pill made the row\'s width');
    const f = /(?:^|;)\s*flex\s*:\s*([^;]+)/.exec(r.body), g = /(?:^|;)\s*flex-grow\s*:\s*([^;]+)/.exec(r.body);
    if ((f && /^\s*[1-9]/.test(f[1])) || (g && /^\s*[1-9]/.test(g[1]))) out.push(pills.join(',').trim() + ': a pill that grows to the row\'s end'); });
  if (!/#s-stuff\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(auto-fill,\s*minmax\(min\(100%,\s*var\(--measure\)\)/.test(css)) out.push('#s-stuff is not a grid of phone-wide columns');
  return out;
}
module.exports = { run, fail: 'a pill stretches past what it holds, or the cards stand in one narrow column on a wide screen', pass: 'every pill hugs what it holds; cards side by side on a wide screen',
  breaks: [{ what: 'the words full width', p: 'words' }, { what: 'the typed place growing', p: 'grow' }, { what: 'one column', p: 'column' }] };
