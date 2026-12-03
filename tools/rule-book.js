#!/usr/bin/env node
/* @step fast — tools/rule-book.js THE RULE BOOK (owner, 3 Dec): every rule in one readable page, docs/rules.md, built from where each rule is said.
   Under each brute fact (data/settings/axioms.json order): its words, then each rule whose `because:` tag cites it (js/, css/, backend/ comments and the
   consequences in docs/root-plan.md), one plain line each with file:line. Then the world sources, the base words, and tags that cite nothing known.
   Nothing is copied by hand: the page is built on deploy, not committed (docs/.gitignore). because: should.once (each rule said in one place; this only reads them) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = 'docs/rules.md';
const io = { reads: ['js/**', 'css/**', 'backend/**', 'docs/root-plan.md', 'data/settings/axioms.json', 'data/settings/sources.json'], writes: [OUT] };

function walk_(dir) {
  const p = path.join(ROOT, dir);
  if (!fs.existsSync(p)) return [];
  return fs.readdirSync(p, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk_(dir + '/' + e.name)
    : /\.(js|gs|css|html)$/.test(e.name) ? [dir + '/' + e.name] : []);
}

/* PLAIN WORDS: drop code (backticked code, names ending _, calls, file paths), comment marks and the owner/date stamps. */
function plain_(s) {
  return s.replace(/`([^`]*)`/g, (m, x) => /[()._=<>{}\[\]\/#]/.test(x) ? '' : x)
    .replace(/\/\*|\*\/|<!--|-->|^\s*\/\/|^\s*\*/g, ' ')
    .replace(/\b[\w.-]+\/[\w./*-]+/g, '').replace(/\b\w+\.(js|json|gs|css|md|html)\b/g, '')
    .replace(/\b\w+_\b(\(\))?/g, '').replace(/\b\w+\(\)/g, '').replace(/§/g, '')
    .replace(/\((owner|Claude)[^)]*\)/g, '').replace(/\(\s*[,;:]?\s*\)/g, '')
    .replace(/\s+([,.;:])/g, '$1').replace(/\s+/g, ' ').trim().replace(/^[-:;,.—\s]+/, '');
}
const short_ = s => { s = s.replace(/\s+/g, ' ').trim(); const m = /^(.{20,220}?[.!?])(\s|$)/.exec(s); return m ? m[1] : s.length > 220 ? s.slice(0, 217).replace(/\s\S*$/, '') + '…' : s; };
const cap_ = s => s ? s[0].toUpperCase() + s.slice(1) : s;

/* WHAT THE RULE SAYS: the reason in brackets after its tag, else the comment it sits in (from the comment's start up to the tag). */
function lineOf_(lines, i, at) {
  const L = lines[i], after = L.slice(at);
  const br = /^because:\s*[\w:+,\- ]*?\s*\(([^)]*(\([^)]*\)[^)]*)*)\)/.exec(after);
  if (br && plain_(br[1])) return cap_(short_(plain_(br[1])));
  let start = i, text = L.slice(0, at);
  const open = Math.max(text.lastIndexOf('/*'), text.lastIndexOf('<!--'), text.lastIndexOf('//'));
  if (open >= 0) text = text.slice(open);
  else for (let j = i - 1; j >= 0 && i - j < 12; j--) { text = lines[j] + ' ' + text; start = j; if (/\/\*|<!--/.test(lines[j])) { text = text.slice(Math.max(text.lastIndexOf('/*'), text.lastIndexOf('<!--'))); break; } }
  return cap_(short_(plain_(text)));
}

function build() {
  const A = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/axioms.json'), 'utf8'));
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/sources.json'), 'utf8'));
  const facts = Object.keys(A).filter(k => A[k] && typeof A[k] === 'object' && !Array.isArray(A[k]) && A[k].says);
  const defines = require('./base-words.js').defines(A);
  /* A FACT IN PARTS (should): each part starts where its words are in the says; a word defined there belongs to the part it is defined in. because: should.word */
  const partAt = f => Object.entries(A[f].parts || {}).map(([p, at]) => [f + '.' + p, A[f].says.indexOf(at)]).sort((a, b) => a[1] - b[1]);
  const partOf = (f, w) => { const i = A[f].says.search(new RegExp('\\b' + w.replace(/-/g, ' ') + '\\w* \\(that is', 'i')), ps = partAt(f).filter(([, at]) => at <= i);
    return A[f].parts && i >= 0 && ps.length ? ps[ps.length - 1][0] : f; };
  const word = {}; Object.entries(defines).forEach(([w, f]) => { word[w.replace(/ /g, '-')] = partOf(f, w.replace(/ /g, '-')); });
  const parts = {}; facts.forEach(f => { parts[f] = partAt(f).map(([id]) => id); });
  const base = new Set((A.base || []).map(w => w.replace(/ /g, '-')));
  const worlds = Object.keys(S).filter(k => k.startsWith('world:'));
  const by = {}, add = (k, r) => (by[k] = by[k] || []).push(r);
  /* one tag -> each place it belongs: a fact, a world source, the base words, or nowhere */
  const file_ = (ids, r) => {
    const homes = new Set();
    ids.forEach(id => {
      if (facts.includes(id) || facts.some(f => parts[f].includes(id))) homes.add(id);
      else if (id.startsWith('world:') && worlds.includes(id)) homes.add(id);
      else if (id.startsWith('word:') && word[id.slice(5)]) homes.add(word[id.slice(5)]);
      else if (id.startsWith('word:') && base.has(id.slice(5))) homes.add('base');
    });
    if (!homes.size) homes.add('none');
    homes.forEach(h => add(h, r));
  };
  ['js', 'css', 'backend'].flatMap(walk_).sort().forEach(f => {
    const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
    lines.forEach((L, i) => {
      const re = /because:\s*([\w:+\-]+(?:\.[\w-]+)?(?:\s*\+\s*[\w:.\-]*[\w-])*)/g; let m;
      while ((m = re.exec(L))) file_(m[1].split(/\s*\+\s*/).map(s => s.replace(/[,.;]+$/, '')), { text: lineOf_(lines, i, m.index), at: f + ':' + (i + 1) });
    });
  });
  const rp = 'docs/root-plan.md';
  if (fs.existsSync(path.join(ROOT, rp))) fs.readFileSync(path.join(ROOT, rp), 'utf8').split('\n').forEach((L, i) => {
    const m = /^- `([\w-]+)`(.*)$/.exec(L);
    if (!m || !facts.includes(m[1])) return;
    const words = (m[2].match(/\bword:[\w-]+|\bworld:[\w-]+/g) || []);
    const text = m[2].replace(/\bword:[\w-]+|\bworld:[\w-]+/g, '').replace(/\*\*/g, '').replace(/\[checks:[^\]]*\]/g, '').replace(/^[\s+—-]+/, '');
    file_([m[1]].concat(words), { text: 'Consequence: ' + short_(plain_(text)), at: rp + ':' + (i + 1) });
  });

  const out = ['# The rule book', '', 'Every rule the site follows, under the brute fact it follows from. Built from the code each time the site is built; nothing here is typed by hand, so to change a rule, change it where it is said (the place after each line).', ''];
  const counts = [];
  const list_ = rs => (rs || []).forEach(r => out.push('- ' + (r.text || '(no words beside the tag)') + ' — ' + r.at));
  out.push('## Counts', '');
  const sections = facts.map(f => [f, 'Fact: ' + f]).concat(worlds.map(w => [w, 'World source: ' + w.slice(6)]), [['base', 'Base words (not defined further)'], ['none', 'Citing nothing known']]);
  const all_ = f => [f].concat(parts[f]).reduce((n, k) => n + (by[k] || []).length, 0);
  sections.forEach(([k, t]) => { counts.push([k, facts.includes(k) ? all_(k) : (by[k] || []).length]); (parts[k] || []).forEach(p => counts.push([p, (by[p] || []).length])); });
  counts.forEach(([k, n]) => out.push('- ' + k + ': ' + n));
  out.push('');
  facts.forEach(f => {
    out.push('## Fact: ' + f + ' (' + all_(f) + ' rules)', '', '> ' + A[f].says, '', '*Said by: ' + (A[f].source || '') + '*', '');
    parts[f].forEach(p => { out.push('### ' + p + ' (' + (by[p] || []).length + ' rules)', '', '> ' + A[f].parts[p.slice(f.length + 1)] + ' …', ''); list_(by[p]); out.push(''); });
    if (parts[f].length && (by[f] || []).length) out.push('### ' + f + ', in no part (' + by[f].length + ')', '');
    list_(by[f]); out.push('');
  });
  out.push('## World sources', '');
  worlds.forEach(w => {
    const s = S[w], about = typeof s === 'string' ? s : (s && (s.says || s.what || s.name)) || '';
    out.push('### ' + w.slice(6) + ' (' + (by[w] || []).length + ' rules)', '');
    if (about) out.push(String(about), '');
    list_(by[w]); out.push('');
  });
  out.push('## Base words (' + (by.base || []).length + ' rules)', '', 'Rules citing a word the facts take as understood: ' + (A.base || []).join(', ') + '.', '');
  list_(by.base); out.push('');
  out.push('## Citing nothing known (' + (by.none || []).length + ' rules; this list should be empty)', '');
  list_(by.none); out.push('');
  return { text: out.join('\n'), counts };
}

function run() {
  const { text, counts } = build();
  fs.writeFileSync(path.join(ROOT, OUT), text);
  console.log('rule-book: ' + OUT + ' — ' + counts.map(([k, n]) => k + ' ' + n).join(', '));
}
module.exports = { io, run, build };
if (require.main === module) run();
