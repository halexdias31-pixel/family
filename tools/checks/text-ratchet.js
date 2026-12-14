/* @family. — tools/checks/text-ratchet.js NO CHECK READS CODE BY ITS LOCAL NAMES (14 Dec: a check that finds a function by its text, or plants
   a break by searching for a line of code, ties that code's local variable names to the check, so renaming `items` to `tasks` broke seven
   checks that tested nothing about behaviour). Counts the string and regex literals in tools/checks/*.js that quote code naming a local
   `item` or `items` (a call's argument, a member read, a parameter list); each check should run the code on made-up records instead, or plant
   its break on something the fault itself names. ALLOW only goes down: above it fails, below it fails until ALLOW is lowered. A rule of tools/ci.js. */
'use strict';
const ALLOW = 14;
const LIT = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|(?<=[(,=:!&|?;{}[]\s*)\/(?![*/])(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[gimsuy]*/g;
const quotes = lit => { const s = lit.replace(/\\(.)/g, '$1');
  return /(?<![\w.$])items?(?=\s*[.,)[\]])|[(,]\s*items?\b(?!\s*:|-)/.test(s) && !/\.gs\b/.test(s) && !/^['"`][A-Za-z0-9 ,;:()'`.-]*['"`]$/.test(lit); };
function count(files) {
  const at = {};
  Object.keys(files).forEach(f => { const t = files[f].replace(require('../lib/gen.js').COMMENT_RE, ''); let m, n = 0; LIT.lastIndex = 0; while ((m = LIT.exec(t))) if (quotes(m[0])) n++; if (n) at[f] = n; });
  return at;
}
function run(text, tracked, plant) {
  const files = {}; (plant ? Object.keys(plant.files) : tracked.filter(f => /^tools\/checks\/[^/]+\.js$/.test(f) && f !== 'tools/checks/text-ratchet.js')).forEach(f => { files[f] = plant ? plant.files[f] : text(f); });
  const at = count(files), n = Object.keys(at).reduce((s, f) => s + at[f], 0), out = [];
  const where = Object.keys(at).sort((a, b) => at[b] - at[a]).slice(0, 6).map(f => f + ' ' + at[f]).join(', ');
  if (n > (plant ? 0 : ALLOW)) out.push(n + ' literal(s) in the checks quote code by its local item/items names, above the ' + (plant ? 0 : ALLOW) + ' allowed (' + where + '): run the code on made-up records instead');
  if (!plant && n < ALLOW) out.push('only ' + n + ' such literal(s) left: lower ALLOW in tools/checks/text-ratchet.js from ' + ALLOW + ' to ' + n);
  return out;
}
module.exports = { run, count,
  breaks: [{ what: 'a check that finds a function by its parameter', files: { 'tools/checks/x-text.js': "const re = /^function pathSteps_\\(items\\) \\{/m;" } },
    { what: 'a planted break that searches for a line naming items', files: { 'tools/checks/x-text.js': "const p = t => t.replace('const vals = detailValues(items, facet);', '');" } }],
  fail: 'a check reads code by its local item/items names', pass: 'checks that quote code by its local names only go down' };
