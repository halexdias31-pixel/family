#!/usr/bin/env node
/* @step fast — js/ in index.html's order -> bundle/*.js because: should.once (made by code, not a person) */
/* @family. — tools/bundle.js ONE FILE PER BATCH, SO A RETURN VISIT RE-ASKS 3 URLS, NOT ~56 (owner, 12 Nov, history 1211). */
/* Concatenates js/ in index.html's FILES order into bundle/first.js (EAGER), bundle/later.js (LATER less LAZY) and bundle/lazy.js (LAZY); OFF never. And style.css -> style.min.css. */
/* The js/ files stay the source; edit those. tools/build.js runs this after the generators. */
'use strict';
const CUSTOM_PROP = /--([\w-]+):\s*([^;]+);/g;
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'bundle');
const CSS = require('./lib/css-src.js');

function list_(html, name) {
  const m = new RegExp('window\\.' + name + '\\s*=\\s*\\[([\\s\\S]*?)\\]').exec(html);
  if (!m) throw new Error('index.html has no window.' + name + ' list');
  return [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]);
}

/* THE SAME THREE LISTS index.html AND data.js's batchFiles_ WORK OUT, each in FILES' order (that list is the load order). */
function batches() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const FILES = list_(html, 'FILES'), LATER = list_(html, 'LATER'), LAZY = list_(html, 'LAZY'), OFF = list_(html, 'OFF');
  const on = f => OFF.indexOf(f) === -1;
  return {
    first: FILES.filter(f => LATER.indexOf(f) === -1 && on(f)),
    later: FILES.filter(f => LATER.indexOf(f) !== -1 && LAZY.indexOf(f) === -1 && on(f)),
    lazy: FILES.filter(f => LAZY.indexOf(f) !== -1 && on(f)),
  };
}

/* THE PHONE IS SENT THE CODE, NOT ITS NOTES (17 Nov): js/ is more comment than code, so each file goes out with its comments and indents dropped. */
/* acorn's tokens are kept byte for byte (strings, templates, regexes untouched); only the gaps between them change, a newline kept as a newline so ASI reads as before. */
function lean(src) {
  const acorn = require('acorn'), out = [];
  let at = 0;
  const gap = g => /\n/.test(g) ? '\n' : (g ? ' ' : '');
  for (const t of acorn.tokenizer(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, allowReturnOutsideFunction: true })) {
    out.push(gap(src.slice(at, t.start)), src.slice(t.start, t.end));
    at = t.end;
  }
  return out.join('').replace(/^\n+/, '');
}

/* ONE GLOBAL SCOPE, as the separate tags were. The newline before `;` survives a file ending in a line that needs one. */
function text(files) {
  return files.map(f => '/* js/' + f + '.js */\n' + lean(fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8')) + '\n;\n').join('');
}

/* THE SAME FOR style.css -> style.min.css (index.html loads it; ?dev loads style.css): comments and runs of space dropped outside quotes, nothing else. */
/* Beside index.html, not in bundle/, so its url('fonts/…') still points where it did. */
/* NO color-mix() SERVED (owner, 29 Nov: Safari 16.2+, children's older iPads): each `color-mix(in srgb, A p%, B)` whose colours resolve
   through :root to hex (or `transparent`) is written as plain hex / rgba in style.min.css; style.css keeps the mix as the source.
   One that names a colour only known on the page (`var(--tag)`) keeps the mix, after a plain fallback declaration (its second colour). */
function mixCss(src) {
  const root = ((/:root\s*\{([\s\S]*?)\n\}/.exec(src) || [])[1] || '').replace(require('./lib/gen.js').COMMENT_RE, ''), decl = {};
  for (const m of root.matchAll(CUSTOM_PROP)) if (!(m[1] in decl)) decl[m[1]] = m[2].trim();
  const rgb = (v, seen = 0, D = decl) => {
    v = String(v || '').trim();
    if (v === 'transparent') return [0, 0, 0, 0];
    let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
    if (m) { const h = m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1]; return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).concat(1); }
    m = /^var\(--([\w-]+)\)$/.exec(v);
    return m && seen < 8 && D[m[1]] ? rgb(D[m[1]], seen + 1, D) : null;
  };
  const out = c => (c[3] >= 1 ? '#' + c.slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('')
    : 'rgba(' + c.slice(0, 3).map(Math.round).join(',') + ',' + +c[3].toFixed(3) + ')');
  const RE = /color-mix\(in srgb,\s*((?:var\([^()]*(?:\([^()]*\))?[^()]*\)|[^,()]+))\s+(\d+(?:\.\d+)?)%,\s*((?:var\([^()]*(?:\([^()]*\))?[^()]*\)|[^,()]+))\)/g;
  const mix = D => (all, a, p, b) => {
    const A = rgb(a, 0, D), B = rgb(b, 0, D), w = +p / 100;
    if (!A || !B) return all;
    const al = A[3] * w + B[3] * (1 - w);
    if (!al) return 'transparent';
    return out([0, 1, 2].map(i => (A[i] * A[3] * w + B[i] * B[3] * (1 - w)) / al).concat(al));
  };
  /* THE LIGHT SCREEN (css/010-tokens.css, owner 6 Dec): its :root swaps a few roots; every mixed token is written again inside it, worked out
     from the light roots, so a flattened colour is never the dark screen's on a light page. */
  src = src.replace(/(@media[^{]*prefers-color-scheme:\s*light[^{]*\{\s*:root\s*\{)([^{}]*)\}/, (all, head, body) => {
    const D = Object.assign({}, decl); for (const m of body.matchAll(CUSTOM_PROP)) D[m[1]] = m[2].trim();
    const more = Object.keys(decl).filter(k => !new RegExp('--' + k + '\\s*:').test(body) && /color-mix\(/.test(decl[k])).map(k => ' --' + k + ': ' + (D[k] = decl[k].replace(RE, mix(D))) + ';').join(''); /* in order, each mix after the ones it names */
    return head + body.replace(RE, mix(D)).replace(/;?\s*$/, ';') + more + ' }'; });
  const fixed = src.replace(RE, mix(decl));
  /* what is left needs the page: a plain declaration first, so an older iPad keeps the second colour */
  return fixed.replace(/([;{]\s*)([\w-]+)\s*:\s*([^;{}]*color-mix\([^;{}]*);/g, (all, pre, prop, val) =>
    pre + prop + ': ' + val.replace(RE, (m, a, p, b) => b) + '; ' + prop + ': ' + val + ';');
}
function leanCss(src) {
  let out = '', i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; out += ' '; continue; }
    if (c === '"' || c === "'") { let j = i + 1; while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1; out += src.slice(i, j + 1); i = j + 1; continue; }
    if (/\s/.test(c)) { while (i < src.length && /\s/.test(src[i])) i++; out += ' '; continue; }
    out += c; i++;
  }
  return out.replace(/ ?([{};]) ?/g, '$1').replace(/;}/g, '}').trim() + '\n';
}

/* THE ONE SCALE (owner, 29 Nov): style.css names --base, --ratio and --finger once; every --uN (base x ratio^N, rem) and
   --fN (finger x ratio^N, px) and --tN (instant x ratio^N, ms: every duration) it uses is written here as a plain number between the generated:scale markers, so the
   served CSS needs no pow() (older iPads). N may be mN for a negative step. Returns true when it rewrote style.css. */
/* THE GREYS (owner, 29 Nov): `--greys: name pct, ...` with --white and --black, each written as plain hex (no color-mix() on older iPads). */
function greys(src) {
  const hexOf = k => { const m = src.match(new RegExp('--' + k + ':\\s*#([0-9a-fA-F]{6})\\s*;')); if (!m) throw new Error('style.css has no --' + k + ': #rrggbb'); return m[1]; };
  const g = src.match(/--greys:\s*([^;]+);/);
  if (!g) return [];
  const w = hexOf('white'), k = hexOf('black'), ch = (h, i) => parseInt(h.slice(i, i + 2), 16);
  return g[1].split(',').map(x => x.trim().split(/\s+/)).map(([name, pct]) => '  --' + name + ': #'
    + [0, 2, 4].map(i => Math.round(ch(w, i) * pct / 100 + ch(k, i) * (1 - pct / 100)).toString(16).padStart(2, '0')).join('') + ';');
}
/* THE FILL, DERIVED (fact `persons`: a person sees clearly only what is not the same as what is around it; world:standards, WCAG 2.2 1.4.3 and
   1.4.11): a filled pill's fill stands out from the page, and the page colour written on it stands out from the fill, by 4.5:1. Its hue is the one
   taste the owner gives (`--fill-hue: <n>`, the --hue-<n> kept); its lightness is moved, one step of a hundred at a time, away from the page until
   the ratio holds, so the dark scheme's fill (page --bg) and the light scheme's (page --white) are each the nearest to that hue that meets it. because: persons+world:standards (a person sees clearly only what stands out) */
const lum_ = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio_ = (a, b) => { const x = lum_(a), y = lum_(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function fillOf_(hue, page) {
  const rgb = [0, 2, 4].map(i => parseInt(hue.slice(i, i + 2), 16));
  const toward = lum_(page) > 0.5 ? 0 : 255;
  for (let t = 0; t <= 100; t++) { const h = rgb.map(v => Math.round(v + (toward - v) * t / 100).toString(16).padStart(2, '0')).join(''); if (ratio_(h, page) >= 4.5) return h; }
  return toward ? 'ffffff' : '000000';
}
function fills(src) {
  const n = (src.match(/--fill-hue:\s*(\d+)\s*;/) || [])[1]; if (n == null) return [];
  const hex = k => { const m = src.match(new RegExp('--' + k + ':\\s*#([0-9a-fA-F]{6})\\s*;')); if (!m) throw new Error('style.css has no --' + k + ': #rrggbb'); return m[1].toLowerCase(); };
  const hue = hex('hue-' + n);
  return ['  --fill-dark: #' + fillOf_(hue, hex('dark')) + ';', '  --fill-light: #' + fillOf_(hue, hex('light')) + ';']; /* the fill on each root page: the dark screen's and the light one's */
}
function scale() {
  const src = CSS.cssSrc();
  const num = k => { const m = src.match(new RegExp('--' + k + ':\\s*([\\d.]+)')); if (!m) throw new Error('style.css has no --' + k); return +m[1]; };
  const open = '/* generated:scale', close = '/* end generated:scale */';
  const a = src.indexOf(open), z = src.indexOf(close);
  if (a < 0 || z < 0) throw new Error('style.css has no generated:scale block');
  const head = src.indexOf('*/', a) + 2, rest = src.slice(0, a) + src.slice(z);
  const step = s => s[0] === 'm' ? -+s.slice(1) : +s, round = x => +x.toFixed(4);
  /* the scale's roots are asked for only when a step of theirs is used (the one set of looks uses none). */
  const base = () => num('base'), ratio = () => num('ratio'), finger = () => num('finger'), instant = () => num('instant');
  const used = k => [...new Set([...rest.matchAll(new RegExp('var\\(--' + k + '(m?\\d+)\\)', 'g'))].map(m => m[1]))].sort((p, q) => step(p) - step(q));
  const lines = [
    ...used('u').map(s => `  --u${s}: ${round(base() * Math.pow(ratio(), step(s)))}rem;`),
    ...used('f').map(s => `  --f${s}: ${round(finger() * Math.pow(ratio(), step(s)))}px;`),
    ...used('t').map(s => `  --t${s}: ${Math.round(instant() * Math.pow(ratio(), step(s)))}ms;`),
    ...greys(rest),
    ...fills(rest),
  ];
  const body = '\n' + lines.join('\n') + '\n  ';
  if (src.slice(head, z) === body) return false;
  /* THE BLOCK IS IN ONE PIECE: written back there, the rest of the piece as it stands. */
  const file = CSS.cssFiles().map(f => path.join(ROOT, f)).find(f => fs.readFileSync(f, 'utf8').includes(open));
  const p = fs.readFileSync(file, 'utf8'), pa = p.indexOf(open), pz = p.indexOf(close);
  if (pz < 0) throw new Error('bundle: the generated:scale block runs across css pieces');
  fs.writeFileSync(file, p.slice(0, p.indexOf('*/', pa) + 2) + body + p.slice(pz));
  return true;
}

function run() {
  const b = batches(), wrote = [];
  fs.mkdirSync(OUT, { recursive: true });
  for (const k of Object.keys(b)) {
    const file = path.join(OUT, k + '.js'), want = text(b[k]);
    let have = null;
    try { have = fs.readFileSync(file, 'utf8'); } catch (e) { /* not written yet */ }
    if (have !== want) { fs.writeFileSync(file, want); wrote.push('bundle/' + k + '.js'); }
  }
  if (scale()) wrote.push('css/ (scale)');
  /* style.css, BUILT FROM css/ (git-ignored): what ?dev and <noscript> load. */
  const full = CSS.cssSrc(), styleFile = path.join(ROOT, 'style.css');
  if (!fs.existsSync(styleFile) || fs.readFileSync(styleFile, 'utf8') !== full) { fs.writeFileSync(styleFile, full); wrote.push('style.css'); }
  const css = path.join(ROOT, 'style.min.css'), want = leanCss(mixCss(full));
  let have = null;
  try { have = fs.readFileSync(css, 'utf8'); } catch (e) { /* not written yet */ }
  if (have !== want) { fs.writeFileSync(css, want); wrote.push('style.min.css'); }
  console.log('bundle: ' + (wrote.join(', ') || 'unchanged') + ' (' + Object.keys(b).map(k => k + ' ' + b[k].length).join(', ') + ' files)');
  return { b, wrote };
}

module.exports = { run, batches };
if (require.main === module) run();
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["js/**", "index.html#files", "css/**"], "writes": ["bundle/**", "style.css", "style.min.css"]};
