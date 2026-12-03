/* @family. — tools/checks/rebuild.js THE SITE REBUILDS FROM THE FACTS (owner, 3 Dec: if he lost everything, the facts plus his data would
   rebuild the same site). Fails unless (a) branch-only is 0 (tools/branch-only.js count); (b) every consequence bullet in docs/root-plan.md
   names its check (`[checks: …]`, never `none`); (c) every literal or choice in js/, css/, backend/ traces by `because:` to a brute fact or a
   world: source (tools/arbitrary-scan.js and tools/because.js both 0); (d) every tracked file in data/ is a source's (`data` of a
   data/settings/sources.json or axioms.json entry) or is written by a tool that names it. Until each count is 0, CEIL holds the count it may
   not exceed: a ratchet, lowered by hand as each part falls, never raised. Whole-site rule run by tools/check.js. because: should.auto+one-home */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '../..');
/* THE RATCHET (3 Dec counts): each may only fall, and the target of each is 0. */
const CEIL = { branch: 0, unchecked: 0, untraced: 0, data: 1494 };
const rd = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return ''; } };
let base = null;
function parts(tracked) {
  if (base) return base;
  const branch = require('../branch-only.js').count(ROOT).length;
  const unchecked = [];
  let inPass = false;
  rd('docs/root-plan.md').split('\n').forEach(l => {
    if (/^## /.test(l)) inPass = /Consequence pass/.test(l);
    else if (inPass && /^- /.test(l) && (!/\[checks: [^\]]+\]/.test(l) || /\[checks: none\]/.test(l))) unchecked.push(l.slice(0, 80));
  });
  const arb = +execFileSync(process.execPath, ['tools/arbitrary-scan.js', '--count'], { cwd: ROOT }).toString().trim().split('\n').pop();
  const untraced = arb + require('../because.js').here().length;
  return (base = { branch, unchecked, untraced, data: dataUntraced(tracked) });
}
/* (d) a data file is traced when a source names it (or a folder above it) as its `data`, or a tool names its path, a folder above it, or its file name. */
function dataUntraced(tracked, extra) {
  const tools = tracked.filter(f => /^tools\/.*\.(js|py)$/.test(f) && f !== 'tools/checks/rebuild.js').map(rd).join('\n'), S = new Set();
  ['data/settings/sources.json', 'data/settings/axioms.json'].forEach(f => { let O = {}; try { O = JSON.parse(rd(f)); } catch (e) {}
    Object.keys(O).forEach(k => Object.keys((O[k] && O[k].data) || {}).forEach(g => S.add(g))); });
  const named = p => S.has(p) || ["'", '"', '`'].some(q => tools.includes(q + p)) || tools.includes(p + '/') || tools.includes(p + "'");
  return tracked.concat(extra || []).filter(f => /^data\//.test(f)).filter(f => {
    const p = f.split('/');
    for (let i = p.length; i > 1; i--) if (named(p.slice(0, i).join('/'))) return false;
    return !tools.includes(path.basename(f));
  }).length;
}
module.exports = {
  run: (text, tracked, plant) => {
    const P = parts(tracked), pl = plant || {}, out = [];
    const n = { branch: P.branch + (pl.branch || 0), unchecked: P.unchecked.length + (pl.bullet ? 1 : 0), untraced: P.untraced + (pl.literal || 0),
      data: pl.data ? dataUntraced(tracked, [pl.data]) : P.data };
    /* a plant must raise its part above the real count; the real site must stay at or under each ceiling */
    const real = { branch: P.branch, unchecked: P.unchecked.length, untraced: P.untraced, data: P.data };
    Object.keys(CEIL).forEach(k => { if (n[k] > (plant ? real[k] : CEIL[k])) out.push(k + ': ' + n[k] + ' (may not exceed ' + CEIL[k] + ')'); });
    const left = Object.keys(CEIL).filter(k => n[k] > 0).map(k => k + ' ' + n[k]);
    if (!plant && left.length) console.log('rebuild: not yet whole: ' + left.join(', ') + (P.unchecked.length ? '; e.g. ' + P.unchecked[0] : ''));
    return out;
  },
  breaks: [{ what: 'a branch-only decision more', branch: 1 }, { what: 'a consequence with no check', bullet: true },
    { what: 'an untagged literal', literal: 1 }, { what: 'a data file nothing makes', data: 'data/planted-by-hand-xyz.json' }],
  fail: 'a part of the site the facts and data could not rebuild',
  pass: 'no part further from rebuilding than the ratchet allows'
};
