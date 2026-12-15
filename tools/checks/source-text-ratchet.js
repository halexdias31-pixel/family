/* @family. — tools/checks/source-text-ratchet.js A CHECK PROVES BEHAVIOUR, NOT SPELLING (14 Dec: checks that demand a line of site code by its
   exact text break on every rename and prove nothing a run would not). Counts, in tools/checks/*.js, each positive source-text assertion:
   `!/…/.test(v)`, `v.indexOf(…) === -1` or `< 0` or `!v.includes(…)` where v holds a site file read as text (read('js/…') or read('backend/…')), and `!/…/.test(read('js/…'))` inline (widened 15 Dec). Guards that forbid a pattern (no `!`) are not
   counted. ALLOW only goes down (15 Dec: 0, then 7 once reads behind a plant were counted), and at 0 none is allowed: a check runs the code on made-up records, with its planted break failing that run, or a
   branch nothing reaches is deleted. A rule of tools/ci.js. */
'use strict';
const ALLOW = 0;
const INLINE = /!\s*\/(?:[^/\\\n]|\\.)+\/[gimsuy]*\.test\(\s*(?:read|text)\(\s*'(?:js|backend)\//g, IDX = /\b(\w+)\.indexOf\((?:'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|[^()'"]|\([^()]*\))*\)\s*(?:===?\s*-1|<\s*0)|!\s*(\w+)\.includes\(/g;
/* A VARIABLE HOLDING A SITE FILE: assigned any expression that reads one (directly, or behind a plant: `p ? p.x : read('js/…')`, `p.x || read(…)`, `read(…).replace(…)`; widened 15 Dec) */
const READ = /\b(\w+)\s*=(?![=>])((?:(?!,\s*\w+\s*=(?![=>]))[^;\n])*)/g, SRC = /\b(?:read|text)\(\s*'(?:js|backend)\//, POS = /!\s*\/(?:[^/\\\n]|\\.)+\/[gimsuy]*\.test\(\s*(\w+)\s*\)/g;
function count(files) {
  const at = {};
  Object.keys(files).forEach(f => { const t = files[f], vars = new Set(); let m, n = 0; READ.lastIndex = 0; POS.lastIndex = 0;
    while ((m = READ.exec(t))) if (SRC.test(m[2])) vars.add(m[1]); if (!vars.size) return; while ((m = POS.exec(t))) if (vars.has(m[1])) n++;
    INLINE.lastIndex = 0; IDX.lastIndex = 0; while ((m = IDX.exec(t))) if (vars.has(m[1] || m[2])) n++; if (n) at[f] = n; });
  Object.keys(files).forEach(f => { const t = files[f]; let m, n = 0; INLINE.lastIndex = 0; while ((m = INLINE.exec(t))) n++; if (n) at[f] = (at[f] || 0) + n; });
  return at;
}
function run(text, tracked, plant) {
  const files = {}; (plant ? Object.keys(plant.files) : tracked.filter(f => /^tools\/checks\/[^/]+\.js$/.test(f) && f !== 'tools/checks/source-text-ratchet.js')).forEach(f => { files[f] = plant ? plant.files[f] : text(f); });
  const at = count(files), n = Object.keys(at).reduce((s, f) => s + at[f], 0), max = plant ? 0 : ALLOW, out = [];
  if (n > max) out.push(n + ' check(s) demand site code by its exact text, above the ' + max + ' allowed (' + Object.keys(at).sort((a, b) => at[b] - at[a]).slice(0, 6).map(f => f + ' ' + at[f]).join(', ') + '): run the code on made-up records instead');
  if (!plant && n < ALLOW) out.push('only ' + n + ' left: lower ALLOW in tools/checks/source-text-ratchet.js from ' + ALLOW + ' to ' + n + ' (at 0, none is allowed)');
  return out;
}
module.exports = { run, count, breaks: [{ what: 'a check that demands a line by its text', files: { 'tools/checks/x-src.js': "const sh = read('js/shell.js'); if (!/const best = ok\\.sort\\(/.test(sh)) out.push('x');" } },
  { what: 'a line demanded by indexOf', files: { 'tools/checks/x-idx.js': "const v = read('js/view.js'); if (v.indexOf('const best = ok.sort(') === -1) out.push('x');" } },
  { what: 'a line demanded by indexOf < 0', files: { 'tools/checks/x-lt.js': "const v = read('js/view.js'); if (v.indexOf('const best') < 0) out.push('x');" } },
  { what: 'a line demanded of a read behind a plant (a ? b : read)', files: { 'tools/checks/x-tern.js': "const v = plant && plant.v != null ? plant.v : read('js/view.js'); if (!/const best/.test(v)) out.push('x');" } },
  { what: 'a line demanded of a read behind a plant (a || read)', files: { 'tools/checks/x-or.js': "const v = plant.v || read('backend/items.gs'); if (v.indexOf('const warn') < 0) out.push('x');" } },
  { what: 'a line demanded by an inline read', files: { 'tools/checks/x-in.js': "if (!/const best/.test(read('js/view.js'))) out.push('x');" } }],
  fail: 'a check demands a line of site code by its exact text', pass: 'no check demands site code by its exact text' };
