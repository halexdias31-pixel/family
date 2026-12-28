#!/usr/bin/env node
/* @family. — tools/arbitrary-audit.js WHAT IS STILL ARBITRARY IN THE CODE (owner, 13 Dec: "as many checks as you like to keep everything from
   increasing in arbitrariness"). Counts, file by file over the tracked js/*.js and backend/*.gs (comments, generated regions and one-off jobs
   skipped), four kinds of hand choice no other ratchet counts:
     words    a sentence typed in code (a capital, then words, at least two): what the page says belongs in data/settings/words.json (text_);
     numbers  a number typed in code beyond the plain ones (0-12, 100, 1000, 60, 24, 7 and their time units): a value belongs in settings.json;
     lists    a hand-typed list of three or more words (an array of string literals): a list belongs in the schema or settings;
     branches a branch on a named value (=== / !== / case against an activity, a category or a list value the schema declares): behaviour
              follows the details an item has, never a name.
     tables   (25 Dec audit) a number inside a module's own `const NAME_ = {…}` table: naming it once is not deriving it, so it is counted
              here unless its key ends `Src`/carries a sibling `<key>Src` naming its source;
     settings a number in data/settings/settings.json with no sibling `<key>Src` (or `_src`) stating where it comes from;
     tools    a number typed in tools/*.js or tools/lib/*.js (the checks' planted breaks are not counted).
   tools/checks/arbitrary-ratchet.js holds each count to tools/arbitrary-ratchet.json, only ever down. `node tools/arbitrary-audit.js [--list class]`. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const { stripGen, stripComments } = require('./ssot-audit.js');
const CLASSES = ['words', 'numbers', 'lists', 'branches', 'tables', 'settings', 'tools'];
const NUM = /(?<![\w.$])(?:\d+\.\d+|\d+e\d+|\d+)(?![\w.])/g;
const TOOL = f => /^tools\/(?:lib\/)?[^/]+\.js$/.test(f);
const PLAIN = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '24', '60', '100', '1000', '1e3', '6e4', '36e5', '864e5', '0.5']);
/* the core's sources, as tools/kind-audit.js reads them, less the generated ones */
const SOURCE = f => require('./kind-audit.js').SOURCE(f) && !/-gen(-[\w-]+)?\.gs$/.test(f) && !/^backend\/00-gen/.test(f);
/* the named values a branch could test: the activities and every list value the schema declares */
function named(read) {
  const S = JSON.parse(read('data/settings/schema.json')), out = new Set(Object.keys(S.activities || {}).filter(a => a !== 'say'));
  Object.values(S.lists || {}).forEach(l => [].concat(Array.isArray(l) ? l : []).forEach(v => typeof v === 'string' && v.length > 2 && out.add(v)));
  return out;
}
/* a module's own table: one line, `const NAME_ = { ... };` */
const TABLE_LINE = /^const [A-Z][A-Z0-9_]*_? = \{[^\n]*\};?$/gm;
const STR = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g;
/* strings, template literals and regex literals blanked, so only code is left to count numbers in */
const blank = t => t.replace(STR, '""').replace(/`(?:[^`\\]|\\.)*`/g, '""').replace(/\/(?![*/])(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[gimsuy]*/g, '/r/');
function countFile(t, N) {
  const raw = stripComments(stripGen(t)), c = { words: [], numbers: [], lists: [], branches: [], tables: [], settings: [], tools: [] };
  /* strings out of the way for the number scan; each literal kept for the word scan */
  /* A MODULE'S OWN TABLE names its words as it names its numbers (below): an identifier kept there (a folder's name, a stored answer) is named once. */
  const named = raw.replace(TABLE_LINE, '');
  let m; STR.lastIndex = 0; while ((m = STR.exec(named))) { const s = m[1] != null ? m[1] : m[2];
    if (/^[A-Z][a-z’']+(?: [A-Za-z’',&-]+){1,}[.!?…:]?$/.test(s) && !/\b(?:function|return|const)\b/.test(s)) c.words.push(s); }
  const bare = blank(raw);
  /* A MODULE'S OWN TABLE (owner, 14 Dec: "the constants in one token or settings table per module rather than loose"): the values of a
     top-level `const NAME_ = { ... };` (a name in capitals, an object of named values) are named once, so not counted; a loose number is. */
  const loose = bare.replace(TABLE_LINE, '');
  (bare.match(TABLE_LINE) || []).forEach(line => { const srcd = new Set((line.match(/(\w+)Src\s*:/g) || []).map(k => k.replace(/Src\s*:$/, '')));
    line.replace(/(\w+)\s*:\s*(-?[\d.e]+)(?=\s*[,}])/g, (_, k, n) => { if (!PLAIN.has(n.replace('-', '')) && !srcd.has(k)) c.tables.push(k + ': ' + n); }); });
  (loose.match(NUM) || []).filter(n => !PLAIN.has(n)).forEach(n => c.numbers.push(n));
  (named.match(/\[\s*(?:(?:'[^'\n]*'|"[^"\n]*")\s*,\s*){2,}(?:'[^'\n]*'|"[^"\n]*")\s*,?\s*\]/g) || []).forEach(l => c.lists.push(l.slice(0, 60)));
  const re = /(?:[!=]==?\s*(['"])([^'"\n]+)\1|(['"])([^'"\n]+)\3\s*[!=]==?|\bcase\s+(['"])([^'"\n]+)\5\s*:)/g;
  while ((m = re.exec(raw))) { const v = m[2] || m[4] || m[6]; if (N.has(v)) c.branches.push(v); }
  return c;
}
/* settings.json: every number whose object has no `<key>Src` or `_src` beside it */
function settingsNums(o, at, list) {
  if (Array.isArray(o)) o.forEach((v, i) => settingsNums(v, at + '[' + i + ']', list));
  else if (o && typeof o === 'object') { if (o._src) return list;
    Object.keys(o).forEach(k => { const v = o[k]; if (typeof v === 'number') { if (!PLAIN.has(String(v)) && !(k + 'Src' in o)) list.push(at + '.' + k + ': ' + v); } else settingsNums(v, at + '.' + k, list); }); }
  else if (typeof o === 'number' && !PLAIN.has(String(o))) list.push(at + ': ' + o);
  return list;
}
const toolNums = t => (blank(stripComments(t)).match(NUM) || []).filter(n => !PLAIN.has(n));
function items(read, f, N) {
  if (f === 'data/settings/settings.json') { const c = {}; CLASSES.forEach(k => { c[k] = []; }); const S = JSON.parse(read(f)); delete S[require('./lib/schema-text.js').KEY]; /* the schema's numbers are its shape (column places, limits it declares), not the owner's values */ c.settings = settingsNums(S, '', []); return c; }
  if (TOOL(f)) { const c = {}; CLASSES.forEach(k => { c[k] = []; }); c.tools = toolNums(read(f)); return c; }
  return countFile(read(f), N);
}
const PICK = f => SOURCE(f) || TOOL(f) || f === 'data/settings/settings.json';
function audit(read, tracked) {
  const N = named(read), out = {}; CLASSES.forEach(k => { out[k] = {}; });
  tracked.filter(PICK).sort().forEach(f => { const c = items(read, f, N); CLASSES.forEach(k => { if (c[k].length) out[k][f] = c[k].length; }); });
  return out;
}
const tracked = () => require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean);
const read = require('./lib/schema-text.js').reader(f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
module.exports = { audit, countFile, named, CLASSES, SOURCE, tracked, read };
if (require.main === module) { const a = audit(read, tracked()), i = process.argv.indexOf('--list');
  if (i > 0) { const k = process.argv[i + 1], N = named(read); tracked().filter(PICK).forEach(f => items(read, f, N)[k].forEach(x => console.log(f + ': ' + x))); }
  CLASSES.forEach(k => console.log(k + ': ' + Object.values(a[k]).reduce((s, n) => s + n, 0) + ' in ' + Object.keys(a[k]).length + ' files')); }
