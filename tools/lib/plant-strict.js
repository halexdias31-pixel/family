/* @family. — tools/lib/plant-strict.js A PLANTED BREAK MUST APPLY (owner, 7 Dec: a plant whose search text was not in the bundle, which drops
   comments and indents, left the site unchanged, and the check's own failure to open the page was counted as "caught"). While `track(fn)` runs,
   every String.prototype.replace whose pattern is a literal string of at least MIN characters (a plant's search text, never a check's own
   tidying) is recorded as found or missed. tools/ci.js runs each break inside it and fails a break whose plant missed; tools/lib/site-browser.js
   fails a planted page whose plant was found in none of the site's scripts. because: should.true */
'use strict';
const MIN = 20, MARK = 'PLANT NOT APPLIED';
const orig = String.prototype.replace;
let depth = 0, found = new Set(), missed = new Set();
function replace(pat, rep) {
  if (depth && typeof pat === 'string' && pat.length >= MIN) { (this.indexOf(pat) === -1 ? missed : found).add(pat); }
  return orig.call(this, pat, rep);
}
/* fn run with replaces recorded: { out, missed: [patterns never found anywhere while it ran] } */
function track(fn) {
  const was = [found, missed]; found = new Set(); missed = new Set(); if (!depth++) String.prototype.replace = replace;
  let out, err;
  try { out = fn(); } catch (e) { err = e; }
  if (!--depth) String.prototype.replace = orig;
  const got = [...found], miss = [...missed].filter(p => !found.has(p)); [found, missed] = was;
  if (err) throw err;
  return { out, missed: miss, found: got };
}
/* a page's plant: applied to every script it rewrites; a pattern found in none of them is a plant that did not apply */
function pagePlant(js) {
  const seen = new Set(), miss = new Set();
  return { apply: t => { const r = track(() => js(t)); r.missed.forEach(p => miss.add(p)); r.found.forEach(p => seen.add(p)); return r.out; },
    missed: () => [...miss].filter(p => !seen.has(p)) };
}
module.exports = { track, pagePlant, MARK, MIN };
