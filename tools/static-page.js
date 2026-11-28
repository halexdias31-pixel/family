#!/usr/bin/env node
/* @family. — tools/static-page.js THE NOTHING-MOVES-BY-ITSELF CHECK (rule 1.75, owner 28 Nov, static-2: "Remove dynamic stuff where possible.
   Where not possible, keep it."). What a child would notice is the page moving when they did not ask: so every CSS transition, animation and
   @keyframes in style.css, and every scrollIntoView/scrollTo/scrollBy, scrollTop/scrollLeft write, Web Animation (.animate), smooth scroll
   and bare .focus() (no preventScroll) in js/, must be on data/settings/static-page.json's allow-list, each with its reason; an entry
   nothing matches is stale and fails too. `none` values (motion switched off) are free.
   --prove (each run): a fade and a @keyframes added to style.css, a scrollIntoView, an .animate() and a bare .focus() added to a js file,
   and a stale entry, each must be caught. Fails the build. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, read, main } = require('./lib/gen.js');

const CSS_RE = /(?:^|[;{\s])(?:transition|animation)(?:-[a-z-]+)?\s*:\s*([^;}]*)|@keyframes\b/g;
const JS_RE = /scrollIntoView\s*\(|\bscroll(?:To|By)\s*\(|\.scroll(?:Top|Left)\s*[+-]?=(?!=)|\.animate\s*\(|behavior\s*:\s*['"]smooth|\.focus\(\s*\)/;

/* COMMENTS BLANKED, line numbers kept. */
const uncomment = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
const uncommentJs = s => uncomment(s).split('\n').map(l => l.replace(/^\s*\/\/.*$/, '')).join('\n');

function scan(cssText, jsFiles, allow) {
  const bad = [], used = new Set();
  const raw = cssText.split('\n'), lines = uncomment(cssText).split('\n');
  lines.forEach((l, i) => {
    CSS_RE.lastIndex = 0;
    let m, hit = false;
    while ((m = CSS_RE.exec(l))) { if (m[0].startsWith('@') || !/^\s*none\b/.test(m[1] || '')) hit = true; }
    if (!hit) return;
    const e = (allow.css || []).findIndex(a => raw[i].includes(a.has));
    if (e === -1) bad.push('style.css:' + (i + 1) + ': motion not on the allow-list: ' + raw[i].trim().slice(0, 120));
    else used.add('css' + e);
  });
  Object.keys(jsFiles).forEach(f => {
    const raw = jsFiles[f].split('\n'), code = uncommentJs(jsFiles[f]).split('\n');
    code.forEach((l, i) => {
      if (!JS_RE.test(l)) return;
      const e = (allow.js || []).findIndex(a => a.file === f && raw[i].includes(a.has));
      if (e === -1) bad.push(f + ':' + (i + 1) + ': a scroll, animation or focus jump not on the allow-list: ' + raw[i].trim().slice(0, 120));
      else used.add('js' + e);
    });
  });
  (allow.css || []).forEach((a, i) => { if (!used.has('css' + i)) bad.push('static-page.json: css entry matches nothing (stale): ' + a.has); });
  (allow.js || []).forEach((a, i) => { if (!used.has('js' + i)) bad.push('static-page.json: js entry matches nothing (stale): ' + a.file + ' ' + a.has); });
  (allow.css || []).concat(allow.js || []).forEach(a => { if (!String(a.reason || '').trim()) bad.push('static-page.json: an entry without a reason: ' + a.has); });
  return bad;
}

function run() {
  const allow = read('data/settings/static-page.json');
  if (!allow) throw new Error('static-page: data/settings/static-page.json missing or broken');
  const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const js = {};
  fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).sort().forEach(f => { js['js/' + f] = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'); });
  const bad = scan(css, js, allow);
  /* --prove: each kind put back, and each must be caught */
  const k = Object.keys(js)[0], plus = add => Object.assign({}, js, { [k]: js[k] + '\n' + add + '\n' });
  const tries = [
    ['a fade added to style.css', () => scan(css + '\n.x { transition: opacity .2s ease; }\n', js, allow)],
    ['a @keyframes added to style.css', () => scan(css + '\n@keyframes x { to { opacity: 0; } }\n', js, allow)],
    ['a scrollIntoView added', () => scan(css, plus('el.scrollIntoView({ block: "nearest" });'), allow)],
    ['an .animate() added', () => scan(css, plus('el.animate([{ opacity: 0 }], 200);'), allow)],
    ['a bare .focus() added', () => scan(css, plus('el.focus();'), allow)],
    ['a stale allow entry', () => scan(css, js, Object.assign({}, allow, { js: (allow.js || []).concat([{ file: 'js/none.js', has: 'x', reason: 'r' }]) }))]
  ];
  tries.forEach(([name, f]) => {
    const caught = f().length > bad.length;
    console.log('  --prove ' + (caught ? 'caught' : 'MISSED') + ': ' + name);
    if (!caught) bad.push('--prove: ' + name + ' was not caught');
  });
  console.log('static-page: style.css and ' + Object.keys(js).length + ' js files: ' + (allow.css || []).length + ' kept CSS motions and ' +
    (allow.js || []).length + ' kept scrolls/focus, each with its reason (data/settings/static-page.json)');
  bad.forEach(b => console.log('  ' + b));
  if (bad.length) throw new Error('static-page: ' + bad.length + ' problem(s)');
}
module.exports = { run, scan };
main(module, run);
