/* @family. — tools/checks/one-look.js EVERYTHING LOOKS THE SAME (owner, 11 Dec, his iPhone on Task › Made by me: "Clearly there's a lack of
   visual refactoring so everything looks the same"): each one rule, read from source.
   - NO ID TAG: no Finder facet reads a person's id column as it is (made_by, person_id, …Id); a person is said by name (js/access.js madeByName_).
   - TOOLS DERIVED: Calculator, Read aloud, Draw and Ruler are `ask` in kinds.json's one row, and the card's row keeps an `ask` tool only where the
     item asks for an answer (js/view.js actsPart_, itemAct_).
   - ONE PILL: no CSS rule but the one pill rule (css/020-base.css) sizes a pill (padding, font size, line, height, edge colour); chosen is the fill alone.
   - ONE ROW: the add pill (Tasks +) stands in the one row of next choices beside Deleted (js/shell.js makePill_), never a row of its own.
   - DUE NOW FIRST: a time that passed before today sorts after today's and the overdue day-only tasks (js/shared-time.js tickRowCmp_, which js/learn.js listRows_ sorts by). because: site.form+should.once */
'use strict';
const ID_COL = /(^|_)(id|by)$|[a-z]Ids?$/i;
const PILL_ONE = s => /(^|[\s>+~])(button|a\[href\]|\.pill)(\[[^\]]*\]|:[\w-]+(\([^)]*\))?)*$/.test(s) || /\.chips[^]*>\s*\*$/.test(s); /* the thing the selector styles is a pill */
const PILL_SEL = { test: sel => sel.split(',').map(x => x.trim()).some(PILL_ONE) };
const SIZE = /(^|;|\{)\s*(padding|font-size|line-height|min-height|border-color)\s*:/;
const BASE = /^button, a\[href\], \.pill, input/;
function facets(o, out) { if (Array.isArray(o)) o.forEach(v => facets(v, out)); else if (o && typeof o === 'object') { if (o.field && o.read) out.push(o); Object.values(o).forEach(v => facets(v, out)); } return out; }
function faults(read, p) {
  const out = [];
  let kinds = read('data/settings/kinds.json'), view = read('js/view.js'), shell = read('js/shell.js'), learn = read('js/learn.js') + read('js/shared-time.js');
  const css = ['css/010-tokens.css', 'css/020-base.css', 'css/030-card.css'].map(f => [f, read(f)]);
  if (p === 'tools') view = view.replace("(!t.ask || itemAct_(x) === 'answer')", 'true');
  if (p === 'pill') css[2][1] += '\n#s-stuff > p.chips:first-child > * { padding: 0 var(--space); font-size: var(--fs-small); }\n';
  if (p === 'row') shell = shell.replace('.map(makePill_)', '.map(() => \'\')');
  if (p === 'order') learn = learn.replace('|| tickPassed_(a[0].m, d0) - tickPassed_(b[0].m, d0) ', '');
  let K; try { K = JSON.parse(kinds); } catch (e) { return ['kinds.json does not parse: ' + e.message]; }
  /* every facet as built (kinds.json and the schema fields' parts, tools/lib/site-data.js); the break: made by said as its id */
  facets(require('../lib/site-data.js').facets().concat(p === 'idtag' ? [{ field: 'author', read: { by: 'row', col: 'made_by' } }] : []), []).filter(f => f.read.by === 'row' && ID_COL.test(String(f.read.col || ''))).forEach(f => out.push('facet ' + f.field + ' says the id column ' + f.read.col + ' as it is: a person is said by name'));
  const acts = ((K.actions || {}).value) || [];
  ['read', 'draw'].forEach(t => { const a = acts.find(x => x.tap === t); if (!a || !a.ask) out.push('the ' + t + ' tool is not `ask` in kinds.json actions'); });
  if (!/!t\.ask \|\| itemAct_\(x\) === 'answer'/.test(view)) out.push('js/view.js actsPart_ does not keep an `ask` tool to items that ask for an answer');
  css.forEach(([f, t]) => t.replace(/\/\*[^]*?\*\//g, '').split('}').forEach(r => { const i = r.indexOf('{'); if (i < 0) return; const sel = r.slice(0, i).trim(), body = r.slice(i);
    if (PILL_SEL.test(sel) && SIZE.test(body) && !BASE.test(sel)) out.push(f + ': "' + sel.slice(0, 80) + '" sizes a pill apart from the one pill rule'); }));
  if (!/\.map\(makePill_\)/.test(shell)) out.push('js/shell.js: the add pill is not in the one row of next choices (makePill_)');
  if (/do: 'make', data: \{ k \}, text: say \}\)\] \}\)/.test(view)) out.push('js/view.js newPart_ still draws the add pill as a row of its own');
  if (!/tickPassed_\(a\[0\]\.m, d0\) - tickPassed_\(b\[0\]\.m, d0\)/.test(learn)) out.push('js/shared-time.js tickRowCmp_ does not put what is due now before times that passed');
  return out;
}
const breaks = [{ what: 'an id facet', p: 'idtag' }, { what: 'every tool on every card', p: 'tools' }, { what: 'a path pill sized apart', p: 'pill' }, { what: 'the add pill out of the row', p: 'row' }, { what: 'past times first', p: 'order' }];
module.exports = { fail: 'a thing looks out of place', pass: 'no id tag, tools derived, one pill, one row, due now first', run: (read, tr, p) => faults(read, p && typeof p === 'object' ? p.p : p), breaks };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('one-look: ' + x));
  const missed = breaks.filter(b => !faults(read, b.p).length); missed.forEach(b => console.error('one-look: planted ' + b.what + ' not caught'));
  console.log('one-look: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
