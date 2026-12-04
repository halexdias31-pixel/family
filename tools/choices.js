#!/usr/bin/env node
/* @family. — tools/choices.js EVERY FREE CHOICE IS SAID ONCE (owner, 3 Dec). data/settings/settings.json `choices` holds each way the facts leave open:
   each entry has a `way`, a `because` naming a fact in axioms.json or a world:<source> in settings.json `sources`, `at`, the file whose code applies it,
   and `uses`, the text of that code. Fails on a missing part, an unknown because, or a `choices:<id>` mark that is not once in `at`, on the line
   of code holding `uses` or on the comment line just above it (a mark anywhere else, or beside code that no longer uses the way, is caught).
   because: keeper (the keeper says each way the facts leave open) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
/* A LINE'S CODE: the line without its comments (block, line, or # in YAML). */
const codeOf = (l, yml) => (yml ? l.replace(/(^|\s)#.*$/, '') : l.replace(/\/\*.*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/, '$1')).trim();
function faults(C, A, S, read) {
  const bad = [];
  Object.keys(C).filter(k => k[0] !== '_').forEach(k => {
    const c = C[k];
    if (!c.way) bad.push(`${k}: no way`);
    if (!(c.because in A || c.because in S)) bad.push(`${k}: because ${c.because} names no fact or source`);
    if (!c.uses) bad.push(`${k}: no uses (the code that applies it)`);
    const text = c.at && read(c.at);
    if (text == null) { bad.push(`${k}: ${c.at} is no file`); return; }
    const L = text.split('\n'), yml = /\.ya?ml$/.test(c.at), mark = new RegExp(`choices:${k.replace(/-/g, '\\-')}(?![\\w-])`);
    const at = L.map((l, i) => (mark.test(l) ? i : -1)).filter(i => i >= 0);
    if (at.length !== 1) { bad.push(`${k}: ${c.at} marks choices:${k} ${at.length} times, not once`); return; }
    const i = at[0], near = [L[i], codeOf(L[i], yml) ? null : L[i + 1]].filter(l => l != null);
    if (!c.uses || !near.some(l => codeOf(l, yml).includes(c.uses))) bad.push(`${k}: ${c.at}:${i + 1} marks choices:${k} beside no code using ${JSON.stringify(c.uses)}`);
  });
  return bad;
}
function prove() {
  const A = { keeper: {} }, S = {}, c = { x: { way: 'w', because: 'keeper', at: 'f.js', uses: 'const N = 3' } };
  const files = t => f => (f === 'f.js' ? t : null);
  if (faults(c, A, S, files('/* choices:x */\nconst N = 3;\n')).length) throw new Error('choices --prove: a mark above its code was flagged');
  if (faults(c, A, S, files('const N = 3; /* choices:x */\n')).length) throw new Error('choices --prove: a mark on its code line was flagged');
  if (!faults(c, A, S, files('const N = 3;\nfoo();\n/* choices:x */\n')).length) throw new Error('choices --prove: a mark at the end of the file was not caught');
  if (!faults(c, A, S, files('/* choices:x */\n/* const N = 3 */\n')).length) throw new Error('choices --prove: a mark beside a comment only was not caught');
  if (!faults(c, A, S, files('/* choices:x */\nconst N = 3;\n/* choices:x */\n')).length) throw new Error('choices --prove: a mark twice was not caught');
  if (!faults({ y: c.x }, A, S, files('/* choices:y-z */\nconst N = 3;\n')).length) throw new Error('choices --prove: a longer id was taken for the mark');
  if (!faults({ x: Object.assign({}, c.x, { because: 'nobody' }) }, A, S, files('/* choices:x */\nconst N = 3;\n')).length) throw new Error('choices --prove: an unknown because was not caught');
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const R = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const O = require('./lib/one-settings.js'), C = O.choices();
  const bad = faults(C, R('data/settings/axioms.json'), O.sources(), f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return null; } });
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log(`choices: ${Object.keys(C).filter(k => k[0] !== '_').length} free choices, each said once and marked beside the code that applies it`);
}
module.exports = { faults };
// @check --prove
