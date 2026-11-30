#!/usr/bin/env node
/* @family. — tools/css-rules.js LAYOUT BUGS MADE IMPOSSIBLE BY DESIGN, CHECKED AS CODE (owner, 30 Nov: "no browser check at all, including for
   looks"). Every rule of css/*.css is read, and each declaration that can cut, spill or cover text is named:
     fixed size        width / height / max-width / max-height a literal length (px, rem, em, ch, vw) where a token or the content
                       should decide; a min- size is a floor and is allowed.
     literal size      padding, margin, gap, border-radius, font-size, line-height, top/right/bottom/left a literal length, not a token
                       (var(--…)); 0, auto, %, inherit and calc() of tokens are allowed.
     clipped text      white-space: nowrap or text-overflow: ellipsis: ellipsis never beats wrap.
     round, unbounded  a pill radius (--r-round or a literal over 99) on a rule that bounds no height with a token: a box that grows
                       with its words becomes a disc (the grey disc, 30 Nov).
     over the answer   position: absolute or fixed under a question, answer or card selector: nothing may sit on the answer area.
     no wrap in a track  display: grid or flex with no min-width: 0 and no overflow-wrap anywhere in the rule's children rule.
   A declaration that is meant may say so on its own line: a `css-ok: <reason>` comment after it. Out: one line per finding, then
   `css-rules: N findings` per rule; --fail exits 1 on any. Read by tools/build.js. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'css');

const LIT = /(?:^|[\s(,])-?\d*\.?\d+(px|rem|em|ch|vw|vh|pt)\b/;
const tokenOnly = v => !LIT.test(v.replace(/var\([^)]*\)/g, ''));
function rules(src) {
  const out = [], s = src.replace(/\/\*(?![\s\S]*?css-ok)[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(s))) {
    const sel = m[1].trim(); if (!sel || sel.startsWith('@')) continue;
    const line = s.slice(0, m.index + m[0].indexOf(m[1].trim())).split('\n').length;
    const decls = m[2].split(';').map(d => { const i = d.indexOf(':'); return i < 0 ? null : { p: d.slice(0, i).trim().toLowerCase(), v: d.slice(i + 1).trim(), ok: /css-ok/.test(d) }; })
      .filter(d => d && d.p && !d.p.startsWith('--'));
    out.push({ sel, line, decls });
  }
  return out;
}
function check() {
  const found = [];
  const files = fs.readdirSync(DIR).filter(f => /\.css$/.test(f)).sort();
  const all = [];
  files.forEach(f => rules(fs.readFileSync(path.join(DIR, f), 'utf8')).forEach(r => all.push(Object.assign({ file: 'css/' + f }, r))));
  const say = (r, rule, d) => found.push({ rule, at: r.file + ':' + r.line, sel: r.sel.replace(/\s+/g, ' ').slice(0, 90), d: d ? d.p + ': ' + d.v : '' });
  all.forEach(r => {
    const has = p => r.decls.find(d => d.p === p);
    r.decls.forEach(d => {
      if (d.ok) return;
      if (/^(width|height|max-width|max-height)$/.test(d.p) && !tokenOnly(d.v)) say(r, 'fixed size', d);
      if (/^(padding|margin|gap|row-gap|column-gap|border-radius|font-size|line-height|top|right|bottom|left)(-|$)/.test(d.p) && !/^font$/.test(d.p) && !tokenOnly(d.v)) say(r, 'literal size', d);
      if ((d.p === 'white-space' && /nowrap/.test(d.v)) || (d.p === 'text-overflow' && /ellipsis/.test(d.v))) say(r, 'clipped text', d);
      if (d.p === 'position' && /absolute|fixed/.test(d.v) && /\b(q-|qcard|question|answer|ans-|\.kc\b|\.card\b)/.test(r.sel)) say(r, 'over the answer', d);
    });
    const rad = has('border-radius');
    if (rad && !rad.ok && (/--r-round/.test(rad.v) || /\b\d{3,}px/.test(rad.v))) {
      const h = ['height', 'max-height'].map(has).find(Boolean);
      if (!h || !/var\(/.test(h.v)) say(r, 'round, unbounded', rad);
    }
    const disp = has('display');
    if (disp && !disp.ok && /^(inline-)?(grid|flex)$/.test(disp.v)) {
      const base = r.sel.split(',').map(x => x.trim());
      const kid = all.some(o => o.sel.split(',').some(x => base.some(b => x.trim().startsWith(b + ' >') || x.trim().startsWith(b + '>'))) && o.decls.some(d => d.p === 'min-width' && /^0/.test(d.v)));
      const own = /minmax\(0/.test((has('grid-template-columns') || {}).v || '');
      if (!kid && !own) say(r, 'no wrap in a track', disp);
    }
  });
  return found;
}
if (require.main === module) {
  const f = check(), by = {};
  f.forEach(x => { by[x.rule] = (by[x.rule] || 0) + 1; if (!process.argv.includes('--quiet')) console.log(x.at + '  ' + x.rule + '  ' + x.sel + (x.d ? '  { ' + x.d + ' }' : '')); });
  console.log('css-rules: ' + f.length + ' findings' + (f.length ? ' (' + Object.keys(by).map(k => k + ' ' + by[k]).join(', ') + ')' : ''));
  if (process.argv.includes('--fail') && f.length) process.exitCode = 1;
}
module.exports = { check };
