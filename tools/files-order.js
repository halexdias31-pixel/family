#!/usr/bin/env node
/* @step fast — every js/*.js into index.html's FILES in dependency order (owner, 30 Nov: no hand list) */
/* @family. — tools/files-order.js THE SCRIPTS' ORDER, DERIVED (owner, 30 Nov: no hand list): index.html's window.FILES is every js/*.js, found
   by the glob, in dependency order. A file comes after every file that defines a name its LOAD-TIME code reads: its top-level statements
   (not the bodies of the functions and callbacks it only declares), an IIFE's body. The bodies of the functions that load-time
   code calls (those make loops, so they only rank: of the files ready, the one whose load reaches fewest files goes first, so the file
   that starts the app goes last). Ties fall A–Z. A loop is a throw naming the files and names. The bundles and the ?dev loader both take FILES in this order. because: should.once (the order follows from the files, not a person) */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, writeIfChanged, main } = require('./lib/gen.js');
const acorn = require('acorn');
const idsIn = (n, add) => { if (!n || typeof n !== 'object') return; if (n.type === 'Identifier') return add(n.name); for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => idsIn(x, add)); else if (v && typeof v === 'object' && k !== 'loc') idsIn(v, add); } };

/* THE NAMES A NODE READS, skipping nested functions unless `deep`; an IIFE's function is always entered (it runs now). */
function reads(node, deep) {
  const out = new Set(), calls = new Set();
  out.calls = calls;
  (function go(n, parent) {
    if (!n || typeof n.type !== 'string') return;
    const fn = /Function/.test(n.type);
    if (fn && n !== node && !deep && !(parent && parent.type === 'CallExpression' && parent.callee === n)) return;
    if (n.type === 'Identifier') { out.add(n.name); if (parent && parent.type === 'CallExpression' && parent.callee === n) calls.add(n.name); return; }
    if (n.type === 'MemberExpression') { go(n.object, n); if (n.computed) go(n.property, n); return; }
    if (n.type === 'Property' && !n.computed) { go(n.value, n); return; }
    if (n.type === 'MethodDefinition' || n.type === 'PropertyDefinition') { if (n.computed) go(n.key, n); go(n.value, n); return; }
    for (const k of Object.keys(n)) { if (k === 'type' || k === 'loc' || k === 'start' || k === 'end') continue;
      const v = n[k]; if (Array.isArray(v)) v.forEach(x => go(x, n)); else if (v && typeof v === 'object') go(v, n); }
  })(node, null);
  return out;
}
/* EACH FILE: the names it defines at top level, its functions' bodies (name -> names read), and what its load-time code reads. */
function parse(file) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true });
  const defs = new Set(), fns = {}, load = new Set();
  load.calls = new Set();
  for (const s of ast.body) {
    if (s.type === 'FunctionDeclaration') { defs.add(s.id.name); fns[s.id.name] = reads(s.body, false); continue; }
    if (s.type === 'ClassDeclaration') defs.add(s.id.name);
    if (s.type === 'VariableDeclaration') s.declarations.forEach(d => {
      if (d.id.type === 'Identifier') { defs.add(d.id.name); if (d.init && /Function/.test(d.init.type)) { fns[d.id.name] = reads(d.init.body, false); return; } }
      else idsIn(d.id, n => defs.add(n));
      if (d.init) { const r = reads(d.init, false); r.forEach(x => load.add(x)); r.calls.forEach(x => load.calls.add(x)); }
    }); else { const r = reads(s, false); r.forEach(x => load.add(x)); r.calls.forEach(x => load.calls.add(x)); }
  }
  return { file, defs, fns, load };
}
function order() {
  const files = fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).sort().map(f => 'js/' + f);
  const P = files.map(parse), owner = {}, body = {};
  P.forEach(p => { p.defs.forEach(n => { (owner[n] = owner[n] || []).push(p.file); }); Object.assign(body, Object.fromEntries(Object.entries(p.fns).map(([k, v]) => [k, v]))); });
  const need = {};
  P.forEach(p => {
    /* WHAT ITS LOAD TOUCHES: the names its load code reads, and the names read by every function that code calls, followed through their calls. */
    const seen = new Set(p.load), called = new Set(), todo = [...p.load.calls];
    while (todo.length) { const n = todo.pop(); if (called.has(n) || !body[n]) continue; called.add(n); body[n].forEach(x => seen.add(x)); body[n].calls.forEach(x => todo.push(x)); }
    need[p.file] = new Map();
    seen.forEach(n => (owner[n] || []).forEach(f => { if (f !== p.file && !p.defs.has(n)) need[p.file].set(f, (need[p.file].get(f) || []).concat(n)); }));
  });
  const out = [];
  while (out.length < files.length) {
    const next = files.find(f => !out.includes(f) && [...need[f].keys()].every(g => out.includes(g)));
    if (!next) throw new Error('files-order: a loop among ' + files.filter(f => !out.includes(f)).map(f => f + ' (needs ' + [...need[f]].filter(([g]) => !out.includes(g)).map(([g, ns]) => g + ': ' + ns.slice(0, 3).join(',')).join('; ') + ')').join(' | '));
    out.push(next);
  }
  return { out, need };
}
function run() {
  const { out } = order(), names = out.map(f => path.basename(f, '.js'));
  const html = path.join(ROOT, 'index.html'), src = fs.readFileSync(html, 'utf8');
  const re = /window\.FILES = \[[^\]]*\];/;
  if (!re.test(src)) throw new Error('files-order: no window.FILES in index.html');
  /* LOADED ON DEMAND (owner, 25 Dec: never raise the first screen's budget): a file whose first comment says @lazy is left out of the first
     bundle and asked for when a card first needs it (window.LATER and LAZY: tools/bundle.js bundle/lazy.js; js/shell.js lazyJs_). */
  const lazy = out.filter(f => /@lazy\b/.test(fs.readFileSync(f, 'utf8').split('*/')[0])).map(f => path.basename(f, '.js')), list = a => '[' + a.map(n => "'" + n + "'").join(', ') + ']';
  const w = writeIfChanged(html, src.replace(re, () => 'window.FILES = ' + list(names) + ';').replace(/window\.LATER = \[[^\]]*\];/, () => 'window.LATER = ' + list(lazy) + ';').replace(/window\.LAZY = \[[^\]]*\];/, () => 'window.LAZY = ' + list(lazy) + ';'));
  console.log('files-order: ' + names.length + ' files in dependency order' + (w ? ' (wrote index.html)' : ''));
}
module.exports = { order, run };
main(module, run);
module.exports.io = { reads: ['index.html#page', 'js/**', '!js/finder-tags.js', '!js/shared.js#tag_of'], writes: ['index.html#files'] };
