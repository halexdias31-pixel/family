#!/usr/bin/env node
/* @step fast — a css rule must win by its selector, not its place: ties over main's count fail (owner, 30 Nov) */
/* @family. — tools/css-order.js A RULE WINS BY ITS SELECTOR, NOT ITS PLACE (owner, 30 Nov): the stylesheet's pieces (css/*.css) still join in their
   number order, and that order still decides some ties. This finds each one: two rules in the same @media/@supports context, whose
   selectors have the same subject (the rightmost compound, the element they style) and the same specificity, setting the same property to
   different values: whichever comes later wins, by position alone. Each is written to docs/css-order.md (git-ignored). The build fails only
   when a change adds a tie over main's count (main's css/ read from git), so the ties retire as they are touched and none is added; when
   none is left, the numbers can go. Usage: node tools/css-order.js [--count] because: word:child+word:become (should asks that a child taught grows as much as possible) */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { ROOT, report, main } = require('./lib/gen.js');
const OUT = 'docs/css-order.md';

/* THE RULES OF ONE TEXT: {ctx, sel, decls: {prop: value}, at} for every style rule, comments dropped, @media/@supports as context. */
function rules(src, file) {
  const s = src.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')), out = [];
  const lineAt = i => s.slice(0, i).split('\n').length;
  (function block(a, z, ctx) {
    let i = a;
    while (i < z) {
      const open = s.indexOf('{', i); if (open < 0 || open >= z) return;
      const head = s.slice(i, open).trim();
      let d = 1, j = open + 1;
      for (; j < z && d; j++) { const c = s[j]; if (c === '"' || c === "'") { const e = s.indexOf(c, j + 1); j = e < 0 ? z : e; } else if (c === '{') d++; else if (c === '}') d--; }
      const body = s.slice(open + 1, j - 1);
      if (/^@(media|supports|layer|container)/.test(head)) block(open + 1, j - 1, ctx + ' ' + head.replace(/\s+/g, ' '));
      else if (head && head[0] !== '@' && !/^(from|to|\d+%)/.test(head)) {
        const decls = {};
        body.split(';').forEach(x => { const k = x.indexOf(':'); if (k > 0) { const p = x.slice(0, k).trim().toLowerCase(); if (/^[-a-z]+$/.test(p)) decls[p] = x.slice(k + 1).trim(); } });
        splitTop(head).forEach(sel => out.push({ ctx: ctx.trim(), sel: sel.replace(/\s+/g, ' ').trim(), decls, at: file + ':' + lineAt(i + (s.slice(i, open).length - s.slice(i, open).trimStart().length)) }));
      }
      i = j;
    }
  })(0, s.length, '');
  return out;
}
/* A SELECTOR LIST'S MEMBERS: commas outside brackets. */
function splitTop(t) {
  const out = []; let d = 0, a = 0;
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; else if (c === ',' && !d) { out.push(t.slice(a, i)); a = i + 1; } }
  out.push(t.slice(a)); return out.map(x => x.trim()).filter(Boolean);
}
/* SPECIFICITY [ids, classes, types]: :where() counts nothing, :is()/:not()/:has() their highest argument. */
function spec(sel) {
  let id = 0, cl = 0, ty = 0, t = sel;
  t = t.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '');
  t = t.replace(/:(is|not|has|matches)\(((?:[^()]|\([^()]*\))*)\)/g, (m, f, a) => { const b = splitTop(a).map(spec).sort(cmp).pop() || [0, 0, 0]; id += b[0]; cl += b[1]; ty += b[2]; return ''; });
  t = t.replace(/\[[^\]]*\]/g, () => { cl++; return ''; });
  t = t.replace(/::?[-\w]+(\([^)]*\))?/g, (m) => { if (m.startsWith('::') || /^:(before|after|first-line|first-letter)$/.test(m)) ty++; else cl++; return ''; });
  (t.match(/#[-\w]+/g) || []).forEach(() => id++);
  (t.match(/\.[-\w]+/g) || []).forEach(() => cl++);
  (t.replace(/[#.][-\w]+/g, ' ').match(/(^|[\s>+~])([a-zA-Z][-\w]*)/g) || []).forEach(() => ty++);
  return [id, cl, ty];
}
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
/* THE SUBJECT: the rightmost compound, its parts sorted so `.a.b` and `.b.a` are one. */
const subject = sel => { const flat = sel.replace(/\((?:[^()]|\([^()]*\))*\)/g, m => m.replace(/[\s>+~,]/g, '')), parts = flat.split(/\s*[\s>+~]\s*/).filter(Boolean); const last = parts[parts.length - 1] || '';
  return (last.match(/(::?[-\w]+(\([^)]*\))?|[#.][-\w]+|\[[^\]]*\]|^[a-zA-Z*][-\w]*)/g) || [last]).sort().join(''); };

function ties(files, readOf) {
  const all = files.flatMap(f => rules(readOf(f), f)), by = new Map(), out = [];
  all.forEach((r, i) => { r.i = i; const k = r.ctx + '\u0000' + subject(r.sel) + '\u0000' + spec(r.sel).join(','); (by.get(k) || by.set(k, []).get(k)).push(r); });
  for (const list of by.values()) {
    if (list.length < 2) continue;
    const last = {};
    for (const r of list) for (const [p, v] of Object.entries(r.decls)) {
      const was = last[p];
      if (was && was.v !== v) out.push({ prop: p, a: was.r, b: r, va: was.v, vb: v });
      last[p] = { v, r };
    }
  }
  return out;
}
const pieces = () => fs.readdirSync(path.join(ROOT, 'css')).filter(f => f.endsWith('.css')).sort().map(f => 'css/' + f);
function mainCount() {
  try {
    const ls = execFileSync('git', ['ls-tree', '--name-only', 'origin/main', 'css/'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().split('\n').filter(f => f.endsWith('.css')).sort();
    return ties(ls, f => execFileSync('git', ['show', 'origin/main:' + f], { cwd: ROOT, maxBuffer: 1 << 28 }).toString()).length;
  } catch (e) { return null; }
}
function run() {
  const T = ties(pieces(), f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  if (process.argv.includes('--count')) { console.log(T.length); return; }
  const md = ['# CSS ties decided by file order (generated by tools/css-order.js; do not edit)', '',
    'Each: two rules, same context, same subject, same specificity, same property, different values; the later wins by position. Fix one by giving',
    'the rule that must win a selector that says why (a state class, a parent), or by joining the two.', '', '**Count: ' + T.length + '**', '',
    ...T.map(t => '- `' + t.prop + '`: `' + t.a.sel + '` (' + t.a.at + ') `' + t.va.slice(0, 40) + '` vs `' + t.b.sel + '` (' + t.b.at + ') `' + t.vb.slice(0, 40) + '`' + (t.a.ctx ? ' in ' + t.a.ctx : ''))].join('\n') + '\n';
  fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, OUT), md);
  const was = mainCount();
  console.log('css-order: ' + T.length + ' ties decided by file order' + (was != null ? ' (main ' + was + ')' : '') + ' -> ' + OUT);
  report('css-order', was != null && T.length > was ? ['ties rose ' + was + ' -> ' + T.length + ': a new rule wins only by where it sits (' + OUT + ')'] : [], 'new order-decided tie(s)');
}
module.exports = { run, ties, rules, spec, subject };
main(module, run);
module.exports.io = { reads: ['css/**'], writes: ['docs/css-order.md'] };
