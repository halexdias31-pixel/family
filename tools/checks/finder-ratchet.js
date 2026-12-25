/* @family. — tools/checks/finder-ratchet.js THE FINDER FULLY DERIVED (owner, 13 Dec: "have as many checks as you like to keep everything
   from increasing in arbitrariness and SSOTness"): the Finder's steps should be the details the schema declares for the kinds in view, read
   from the item and ordered by counts alone. Four counts, each only down (above ALLOW fails; below it passes and tools/ratchet-lower.js lowers it on main):
   `hand` every facet entry written by hand in a kinds.json `facets` list; `fn` those read by a function (read.by fn, e.g. tickDetail_.day);
   `flags` per-facet special flags (school, primary, money, cut, active, attempt, and code naming the subject facet) that belong as schema
   field types; `renamed` a facet whose name is not its field's (read.by row from another column: a hand-picked name); `top` a detail typed into the first split (js/shell.js topSplit_); `tie` the Finder breaking a tie by kinds.json file order (js/shell.js stepOrder_), whose target is 0. A rule of tools/ci.js. */
'use strict';
const RATCHET = require('../lib/ratchet.js');
const ALLOW = { hand: 0, fn: 0, flags: 0, tie: 0, renamed: 0, top: 0 }; /* 13 Dec; `top` 22 Dec: the first split's typed details (2 -> 0, js/shell.js SYSTEM_WORDS_) */
const FLAGS = ['school', 'primary', 'money', 'cut', 'active', 'attempt'];
const TOP = /const topSplit_ = rows => \{[^\n]*/g, QUOTED = /\[\s*'[^']+'(?:\s*,\s*'[^']+')*\s*\]/g;
const SUBJ = /f\.detail\s*[!=]==\s*'subject'/g, TIE = /const stepOrder_ = [\s\S]*?\.map\(x => x\[0\]\);(?: \};)?/g;
function count(kindsText, shellText) {
  const n = { hand: 0, fn: 0, flags: 0, tie: 0, renamed: 0, top: 0 }; let k; try { k = JSON.parse(kindsText); } catch (e) { return null; }
  (function walk(o) { if (!o || typeof o !== 'object') return; Object.keys(o).forEach(a => { const b = o[a];
    if (a === 'facets' && Array.isArray(b)) b.forEach(f => { if (!f || typeof f !== 'object') return; n.hand++; if (f.read && f.read.by === 'fn') n.fn++; if (f.read && f.read.by === 'row' && f.read.col && f.read.col !== f.detail) n.renamed++; FLAGS.forEach(g => { if (g in f) n.flags++; }); });
    else walk(b); }); })(k);
  n.flags += (shellText.match(SUBJ) || []).length; n.tie = (shellText.match(TIE) || []).filter(d => /a\[1\]\s*-\s*b\[1\]/.test(d)).length;
  n.top = (shellText.match(TOP) || []).reduce((t, d) => t + [].concat(...(d.match(QUOTED) || []).map(l => l.match(/'[^']+'/g))).length, 0); /* a detail typed into the first split */ return n;
}
function run(text, tracked, plant) {
  const F = (plant && plant.files) || {}, rd = f => (f in F ? F[f] : text(f)), n = count(require('../lib/kinds-text.js').text(rd), rd('js/shell.js')), out = [];
  if (!n) return ['data/settings/kinds.json does not parse'];
  Object.keys(ALLOW).forEach(c => { if (n[c] > ALLOW[c]) out.push('Finder ' + c + ': ' + n[c] + ', more than the ' + ALLOW[c] + ' allowed (derive it from the schema instead)');
    else if (!plant && n[c] < ALLOW[c]) RATCHET.js('tools/checks/finder-ratchet.js', new RegExp('const ALLOW = \\{[^}]*\\b' + c + ': (\\d+)'), n[c]); });
  return out;
}
const fs = require('fs'), path = require('path'), R = f => { try { return fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8'); } catch (e) { return ''; } };
const K = require('../lib/kinds-text.js').text(R), S = R('js/shell.js');
const addFacet = f => { try { const k = JSON.parse(K); (k.kinds.task.facets = k.kinds.task.facets || []).push(f); return JSON.stringify(k); } catch (e) { return K; } };
module.exports = { run, breaks: [
  { what: 'a hand facet entry', files: { 'data/settings/kinds.json': addFacet({ detail: 'planted' }) } },
  { what: 'a facet read by a function', files: { 'data/settings/kinds.json': addFacet({ detail: 'planted', read: { by: 'fn', col: 'tickDetail_.planted' } }) } },
  { what: 'a hand-picked name for a field', files: { 'data/settings/kinds.json': addFacet({ detail: 'plantedName', read: { by: 'row', col: 'planted' } }) } },
  { what: 'a per-facet flag', files: { 'data/settings/kinds.json': addFacet({ detail: 'planted', money: true }) } },
  { what: 'the first split typed', files: { 'js/shell.js': S.replace('const topSplit_ = rows => { const fs = SYSTEM_WORDS_()', "const topSplit_ = rows => { const fs = ['kind', 'activity']") } },
  { what: 'a tie broken by file order', files: { 'js/shell.js': S + "\nconst stepOrder_ = () => F.sort((a, b) => n(a) - n(b) || a[1] - b[1]).map(x => x[0]);" } }],
  count: () => count(K, S),
  fail: 'the Finder grew more hand-picked: declare the detail in data/settings/schema.json and let the Finder derive it', pass: 'the Finder no more hand-picked than before' };
