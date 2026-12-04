/* @family. — tools/checks/rebuild.js THE SITE REBUILDS FROM THE FACTS (owner, 3 Dec: if he lost everything, the facts plus his data would
   rebuild the same site). Fails unless (a) branch-only is 0 (tools/branch-only.js count); (b) every consequence bullet in docs/root-plan.md
   names its check (`[checks: …]`, never `none`); (c) every literal or choice in js/, css/, backend/ traces by `because:` to a brute fact or a
   world: source (tools/arbitrary-scan.js and tools/because.js both 0); (d) every tracked file in data/ is named by one card (`data` of a
   settings.json `sources` or axioms.json entry, a file or glob) with its source, its generator, or `keeper` when hand-made. Until each count is 0, CEIL
   holds the count it may not exceed: a ratchet; Whole-site rule run by tools/check.js. These facts and the records rebuild this same site. because: should.true */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '../..');
/* THE RATCHET (3 Dec counts): each may only fall, and the target of each is 0. */
const CEIL = { branch: 0, unchecked: 0, untraced: 0, data: 0 };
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
  const data = dataUntraced(tracked);
  return (base = { branch, unchecked, untraced, data });
}
/* (d) ONE "WHERE IT'S FROM" CARD per data file (owner, 4 Dec): a data file is traced only when a card's `data` in settings.json `sources` or axioms.json
   names it (a file, folder or glob) with its job: `fixed: <why>`, the keeper (hand-made by the keeper, said in words), `backend: <how>`, or a generator that exists. */
/* a glob's * is any run of one path part's letters, as tools/checks/outside-facts.js reads it. */
const glob = g => new RegExp('^' + g.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + '$');
const jobOk = j => /^(fixed|backend): \S/.test(j) || /\bkeeper\b/.test(j) || fs.existsSync(path.join(ROOT, j));
function dataUntraced(tracked, extra, cards) {
  const S = [];
  [require('../lib/one-settings.js').sources(rd), (() => { try { return JSON.parse(rd('data/settings/axioms.json')); } catch (e) { return {}; } })()].forEach(O => {
    Object.keys(O).forEach(k => Object.entries((O[k] && O[k].data) || {}).forEach(([g, j]) => S.push({ re: glob(g), ok: jobOk(j) }))); });
  (cards || []).forEach(([g, j]) => S.push({ re: glob(g), ok: jobOk(j) }));
  return tracked.concat(extra || []).filter(f => /^data\//.test(f)).filter(f => { const p = f.split('/');
    for (let i = p.length; i > 1; i--) if (S.some(c => c.ok && c.re.test(p.slice(0, i).join('/')))) return false; return true; }).length;
}
module.exports = {
  run: (text, tracked, plant) => {
    const P = parts(tracked), pl = plant || {}, out = [];
    const n = { branch: P.branch + (pl.branch || 0), unchecked: P.unchecked.length + (pl.bullet ? 1 : 0), untraced: P.untraced + (pl.literal || 0),
      data: pl.data ? dataUntraced(tracked, [pl.data], pl.card && [pl.card]) : P.data };
    /* a plant must raise its part above the real count; the real site must stay at or under each ceiling */
    const real = { branch: P.branch, unchecked: P.unchecked.length, untraced: P.untraced, data: P.data };
    Object.keys(CEIL).forEach(k => { if (n[k] > (plant ? real[k] : CEIL[k])) out.push(k + ': ' + n[k] + ' (may not exceed ' + CEIL[k] + ')'); });
    const left = Object.keys(CEIL).filter(k => n[k] > 0).map(k => k + ' ' + n[k]);
    if (!plant && left.length) console.log('rebuild: not yet whole: ' + left.join(', ') + (P.unchecked.length ? '; e.g. ' + P.unchecked[0] : ''));
    return out;
  },
  breaks: [{ what: 'a branch-only decision more', branch: 1 }, { what: 'a consequence with no check', bullet: true },
    { what: 'an untagged literal', literal: 1 }, { what: 'a data file nothing makes', data: 'data/planted-by-hand-xyz.json' },
    { what: 'a card naming a generator that does not exist', data: 'data/planted-xyz.json', card: ['data/planted-xyz.json', 'tools/gone-xyz.js'] }],
  fail: 'a part of the site the facts and data could not rebuild',
  pass: 'no part further from rebuilding than the ratchet allows'
};
