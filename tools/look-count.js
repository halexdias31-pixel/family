#!/usr/bin/env node
/* @family. — tools/look-count.js HOW MANY LOOKS THE SITE USES (owner, 15 Dec, again: everything should look the same, in colour, size and
   alignment): the distinct values the site's css rules (css/*.css, outside :root) and the inline styles written in js/ (style="…" text) use
   for each of colour, font size, font weight, border radius, padding and gap, each var() resolved to what :root says (its light-screen
   reading, the dark one being the same tokens swapped). Fewer is the aim: every card and tag drawing on the same few tokens. tools/checks/
   look-count.js holds each count at tools/look-count.json. `node tools/look-count.js` prints the counts; `--list` each category's values. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const COMMENT = require('./lib/gen.js').COMMENT_RE, { ROOT_RE } = require('./checks/css-literals.js'), DECL = new RegExp(require('./css-rules.js').DECL_SRC.source, 'g');
const CAT = { colour: /^(color|background(-color)?|border(-(top|right|bottom|left))?(-color)?|outline(-color)?|fill|stroke|caret-color|accent-color|text-decoration-color|box-shadow)$/,
  'font-size': /^font-size$/, 'font-weight': /^font-weight$/, radius: /^border(-(top|bottom)-(left|right))?-radius$/, padding: /^padding(-(top|right|bottom|left|block|inline)(-(start|end))?)?$/, gap: /^(row-|column-)?gap$/ };
const COLOUR = /#[0-9a-f]{3,8}\b|(?:rgba?|hsla?|color-mix)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|\b(?:currentColor|transparent|white|black|red|blue|green|grey|gray)\b/gi;
function tokens(css) { const T = {}; (css.replace(COMMENT, '').match(new RegExp(ROOT_RE.source)) || [''])[0].replace(DECL, (m, k, v) => { if (!(k in T)) T[k] = v.trim(); return m; }); return T; }
function resolve(v, T, d) { return (d || 0) > 12 ? v : v.replace(/var\((--[\w-]+)(?:\s*,\s*([^()]*))?\)/g, (m, k, f) => (k in T ? '(' + resolve(T[k], T, (d || 0) + 1) + ')' : f != null ? f : m)); }
const norm = v => { let t = v.replace(/\s+/g, ' ').replace(/\s*!important/, '').trim(), was;
  do { was = t; t = t.replace(/(?<![\w-])\((\s*[^()\s,]+\s*)\)/g, '$1').replace(/(?<![\w-])\(\s*((?:calc|color-mix|min|max|env)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))\s*\)/g, '$1'); } while (t !== was);
  return t; };
function decls(text, out, where) {
  text.replace(COMMENT, '').replace(ROOT_RE, '').replace(/([^{}]*)\{([^{}]*)\}/g, (m, sel, body) => { body.split(';').forEach(d => { const x = /^\s*([\w-]+)\s*:\s*(.+?)\s*$/.exec(d); if (x && !/^--/.test(x[1])) out.push({ prop: x[1].toLowerCase(), value: x[2], where }); }); return m; });
}
function inline(text, out, where) {
  (text.match(/style=\\?"([^"\\]*)\\?"/g) || []).forEach(s => { const body = s.replace(/^style=\\?"|\\?"$/g, '');
    body.split(';').forEach(d => { const x = /^\s*([\w-]+)\s*:\s*([^'`$]+?)\s*$/.exec(d); if (x && !/^--/.test(x[1])) out.push({ prop: x[1].toLowerCase(), value: x[2], where }); }); });
}
function count(read, files) {
  const css = files.filter(f => /^css\/[^/]+\.css$/.test(f)).sort(), js = files.filter(f => /^js\/[^/]+\.js$/.test(f) && f !== 'js/kinds.js');
  const T = tokens(css.map(read).join('\n')), D = [];
  css.forEach(f => decls(read(f), D, f)); js.forEach(f => inline(read(f), D, f));
  const by = {}; Object.keys(CAT).forEach(c => { by[c] = new Map(); });
  D.forEach(d => Object.keys(CAT).forEach(c => { if (!CAT[c].test(d.prop)) return; const r = norm(resolve(d.value, T));
    if (c === 'colour') { (r.match(COLOUR) || []).forEach(v => { const k = norm(v).toLowerCase(); (by[c].get(k) || by[c].set(k, []).get(k)).push(d.where + ' ' + d.prop); }); return; }
    (by[c].get(r) || by[c].set(r, []).get(r)).push(d.where + ' ' + d.prop); }));
  const counts = {}; Object.keys(by).forEach(c => { counts[c] = by[c].size; });
  return { counts, by };
}
const tracked = () => require('child_process').execSync('git ls-files css js', { cwd: ROOT }).toString().split('\n').filter(Boolean);
module.exports = { count, CAT, tracked };
if (require.main === module) { const r = count(f => fs.readFileSync(path.join(ROOT, f), 'utf8'), tracked());
  if (process.argv.includes('--list')) Object.keys(r.by).forEach(c => { console.log('== ' + c + ' ' + r.by[c].size); [...r.by[c]].forEach(([v, w]) => console.log('  ' + v + '   (' + w.length + ': ' + [...new Set(w)].slice(0, 3).join(', ') + ')')); });
  console.log(JSON.stringify(r.counts)); }
