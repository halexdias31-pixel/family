#!/usr/bin/env node
/* @family. — tools/one-home.js ONE HOME PER RULE (owner, 3 Dec): a function whose body is in both js/ and backend/ fails; the rule lives
   once in js/shared*.js, which backend/files.json takes. Build-written SHARED:BEGIN…END copies are not counted. `--prove` plants a copy and
   fails unless caught. Run in CI (checks.yml). because: one-home */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
/* EACH NAMED FUNCTION'S BODY, comments and spaces gone; short bodies (under 80 characters) are too small to call a rule. */
function bodies(src) {
  src = src.replace(/\/\* SHARED:BEGIN[\s\S]*?SHARED:END \*\//g, '');
  const out = [], re = /function\s+([\w$]+)\s*\([^)]*\)\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    let d = 0, i = re.lastIndex - 1;
    for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && --d === 0) break; }
    const body = src.slice(re.lastIndex, i).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace(/\s+/g, '');
    if (body.length >= 80) out.push({ name: m[1], body });
  }
  return out;
}
function read(dir, test) {
  return fs.readdirSync(path.join(ROOT, dir)).filter(test)
    .map(f => ({ file: dir + '/' + f, src: fs.readFileSync(path.join(ROOT, dir, f), 'utf8') }));
}
function twice(js, gs) {
  const seen = new Map();
  js.forEach(f => bodies(f.src).forEach(b => seen.set(b.body, f.file + ' ' + b.name)));
  const out = [];
  gs.forEach(f => bodies(f.src).forEach(b => { if (seen.has(b.body)) out.push(f.file + ' ' + b.name + ' = ' + seen.get(b.body)); }));
  return out;
}
const js = read('js', f => /\.js$/.test(f) && !/^shared/.test(f)), gs = read('backend', f => /\.gs$/.test(f));
if (process.argv.indexOf('--prove') !== -1) {
  const planted = 'function planted_(a){ const x = a.map(v => v * 2).filter(Boolean); return x.length ? x.reduce((s, v) => s + v, 0) : null; }';
  const caught = twice(js.concat({ file: 'js/planted.js', src: planted }), gs.concat({ file: 'backend/planted.gs', src: planted }));
  if (!caught.length) { console.error('one-home --prove: a planted copy was missed'); process.exit(1); }
  console.log('one-home --prove: the planted copy was caught');
}
const found = twice(js, gs);
if (found.length) { console.error('one-home: a rule in both js/ and backend/ (move it to js/shared*.js):\n  ' + found.join('\n  ')); process.exit(1); }
console.log('one-home: no rule in both js/ and backend/');
// @check --prove (tools/check.js runs it in CI)
