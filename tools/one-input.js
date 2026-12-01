#!/usr/bin/env node
/* @step fast — every text box drawn by js/cards-render.js, its autocomplete from the schema's `means` (owner, 1 Dec); a box built elsewhere fails on a rise over main */
/* @family. — tools/one-input.js EVERY BOX FROM THE ONE PLACE (owner, 1 Dec): a text box is drawn by js/cards-render.js, where its autocomplete
   comes from the schema field's `means` (acOf_, js/form.js), and js/shell-hold.js quietens the rest. A box built anywhere else (`<input`,
   `<textarea`, createElement('input')) can carry a meaning nobody derived, so each is named here; a file picker (type file) has no meaning
   to fill and is let be. The count may only fall: the baseline is a scan of main's js/, never a stored number; a rise fails the build. because: once */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const HOME = 'cards-render.js', MADE = /^(kinds|core|finder-tags)\.js$/;
function scan(read = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')) {
  const out = [];
  fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.js$/.test(f) && f !== HOME && !MADE.test(f)).forEach(f => {
    let src = ''; try { src = read(f); } catch (e) { return; }
    src.split('\n').forEach((l, i) => {
      if (!/<input\b|<textarea\b|createElement\(\s*['"](input|textarea)['"]\s*\)/.test(l)) return;
      const near = src.split('\n').slice(i, i + 3).join(' ');
      if (/type\s*=\s*['"]file['"]|\.type\s*=\s*['"]file['"]/.test(near)) return;
      out.push('js/' + f + ':' + (i + 1) + '  ' + l.trim().slice(0, 100));
    });
  });
  return out;
}
function main() {
  const f = scan();
  f.forEach(x => console.log(x));
  let base = null;
  /* NO main TO COMPARE WITH IS SAID, never read as "main has 0" (audit 1 Dec, item 3: the Pages runner had no origin/main, so its build failed where a local one passed). */
  try { require('child_process').execSync('git rev-parse --verify -q origin/main', { cwd: ROOT, stdio: 'ignore' }); }
  catch (e) { return 'one-input: no origin/main to compare with; fetch it first (git fetch origin main)'; }
  try { const { execSync } = require('child_process');
    /* NO MAIN HERE (the Pages runner's one-commit checkout has no origin/main): no baseline, not a baseline of nothing. */
    execSync('git rev-parse --verify -q origin/main', { cwd: ROOT, stdio: 'ignore' });
    base = scan(n => execSync('git show origin/main:js/' + n, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).length; } catch (e) { base = null; }
  console.log('one-input: ' + f.length + ' box(es) built outside ' + HOME + (base == null ? '' : ' (main has ' + base + ')'));
  return base != null && f.length > base ? 'one-input: a box was built outside ' + HOME + '; draw it there, so its autocomplete is derived' : '';
}
function run() { const bad = main(); if (bad) throw new Error(bad); }
if (require.main === module) { const bad = main(); if (bad) { console.log(bad); process.exitCode = 1; } }
module.exports = { run, scan };
