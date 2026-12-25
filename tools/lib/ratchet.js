/* @family. — tools/lib/ratchet.js A RATCHET FAILS ONLY GOING UP (25 Dec: a count that fell failed too, so two PRs side by side turned main red).
   A check whose count fell below its stored ceiling passes and says so here, as an edit; tools/ratchet-lower.js applies them on main
   (.github/workflows/ratchet-lower.yml), so the ceilings come down by themselves. */
'use strict';
const lows = [];
const setAt = (o, path, to) => { let x = o; path.slice(0, -1).forEach(k => { x = x[k]; }); x[path[path.length - 1]] = to; };
module.exports = {
  /* a ceiling kept in a json file at path (an array of keys) */
  json(file, path, to) { lows.push({ file, edit: t => { const ind = (t.match(/\n( +)"/) || [, ' '])[1], j = JSON.parse(t); setAt(j, path, to); return /\n/.test(t.trim()) ? JSON.stringify(j, null, ind) + '\n' : JSON.stringify(j) + '\n'; } }); },
  /* a ceiling typed in a script: the first match of re, whose group 1 is the number */
  js(file, re, to) { lows.push({ file, edit: t => t.replace(re, (m, n) => m.replace(n, String(to))) }); },
  /* a lone `const ALLOW = n` in the check itself */
  allow(file, to) { this.js(file, /const ALLOW = (\d+)/, to); },
  take() { return lows.splice(0); }
};
