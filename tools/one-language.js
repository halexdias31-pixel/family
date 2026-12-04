#!/usr/bin/env node
/* ONE LANGUAGE FOR FRONT AND BACK (owner, 4 Dec): logic both sides need lives once, in a js/ file the backend runs (backend/files.json),
   never as a .gs twin. Fails when a backend/*.gs function or arrow body is the same, spaces and comments aside, as one in js/; the
   SHARED block (tools/cards-gen.js writes it into both) is one source and is skipped. `--prove` plants a twin and fails unless it is caught.
   because: should.oneway (the site does a thing in one way for all its parts, by the same marks, said one time) */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const MIN_BODY = 24; // because: should.once (a short body shorter than this, e.g. `x => !x`, is a phrase, not logic: what a person needs to notice)

function bodies(src) {
  const s = src.replace(/\/\* SHARED:BEGIN[\s\S]*?SHARED:END \*\//g, ''), out = [];
  const re = /^\s*(?:function\s+(\w+)\s*\([^)]*\)\s*\{|(?:const|let|var)\s+(\w+)\s*=\s*(?:function\s*\([^)]*\)\s*\{|(?:\([^)]*\)|\w+)\s*=>\s*))/gm;
  let m;
  while ((m = re.exec(s))) {
    let i = re.lastIndex, end;
    const block = s[i - 1] === '{' || s[i] === '{';
    if (block) { if (s[i] === '{') i++; let d = 1; while (d && i < s.length) { const c = s[i++]; if (c === '{') d++; else if (c === '}') d--; } end = i; }
    else end = s.indexOf('\n', i) < 0 ? s.length : s.indexOf('\n', i);
    const body = s.slice(m.index, end).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').replace(/^\s*(?:function\s+\w+|(?:const|let|var)\s+\w+\s*=)/, '').replace(/\s+/g, '').replace(/;$/, '');
    if (body.length >= MIN_BODY) out.push({ name: m[1] || m[2], body });
  }
  return out;
}

function twins(gs, js) {
  const seen = new Map();
  for (const f of Object.keys(js)) for (const b of bodies(js[f])) if (!seen.has(b.body)) seen.set(b.body, b.name + ' (js/' + f + ')');
  const out = [];
  for (const f of Object.keys(gs)) for (const b of bodies(gs[f])) if (seen.has(b.body)) out.push(b.name + ' (backend/' + f + ') = ' + seen.get(b.body));
  return out;
}

const read = (dir, ext) => Object.fromEntries(fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith(ext)).map(f => [f, fs.readFileSync(path.join(ROOT, dir, f), 'utf8')]));

function prove() {
  const js = { 'a.js': 'const dkIso_ = m => new Date(m * 6e4).toISOString().slice(0, 16);\nfunction keep_(x) { return x == null ? \'\' : String(x); }\n' };
  if (!twins({ 'b.gs': 'const lsIso_ = m => new Date(m * 6e4).toISOString().slice(0, 16);\n' }, js).length) throw new Error('one-language --prove: an arrow twin was not caught');
  if (!twins({ 'b.gs': 'function keep2_(x) { return x == null ? \'\' : String(x); }\n' }, js).length) throw new Error('one-language --prove: a function twin was not caught');
  if (twins({ 'b.gs': '/* SHARED:BEGIN */\nfunction keep_(x) { return x == null ? \'\' : String(x); }\n/* SHARED:END */\n' }, js).length) throw new Error('one-language --prove: the SHARED block was flagged');
}

if (require.main === module) {
  prove();
  if (process.argv.includes('--prove')) { console.log('one-language --prove: planted twins caught, SHARED block kept'); process.exit(0); }
  const found = twins(read('backend', '.gs'), read('js', '.js'));
  if (found.length) { console.error('one-language: ' + found.length + ' .gs body(ies) duplicate js/ (use the js/ one, which backend/files.json runs, and delete the .gs copy):\n  ' + found.join('\n  ')); process.exit(1); }
  console.log('one-language: no backend .gs body duplicates one in js/');
}
module.exports = { bodies, twins };
// @check (tools/check.js runs it in CI)
