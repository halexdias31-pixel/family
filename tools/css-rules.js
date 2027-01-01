#!/usr/bin/env node
/* A tools/ci.js rule (tools/checks/css-rules.js) — layout bugs impossible by design (owner, 30 Nov: no browser check): css/*.css read for fixed sizes, literal sizes, clipped text, unbounded pills, covers over the answer, tracks that do not wrap, more than one text size, fills or borders on tappables, anything that opens in place (details, toggles, hover reveals); reports */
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
     breaks mid-word   overflow-wrap: anywhere or word-break: break-all on any rule (a label read "Lesso n").
     no wrap in a track  display: grid or flex with no min-width: 0 and no overflow-wrap anywhere in the rule's children rule.
   A declaration that is meant may say so on its own line: a `css-ok: <reason>` comment after it. Out: one line per finding, then
   `css-rules: N findings` per rule; --fail exits 1 on any. Read by tools/build.js. because: should.grow (a person sees every page laid out the same) */
'use strict';
const DECL_SRC = /(--[\w-]+)\s*:\s*([^;]+);/, VAR_ANY = /var\([^)]*\)/g, VAR_NAME = /var\((--[\w-]+)\)/g, NOT_SEL = /:not\([^)]*\)/g, HTML_COMMENT = /<!--[\s\S]*?-->/g;
const OPEN_COMMENT_RE = /\/\*[\s\S]*$/; /* said once (tools/ssot-audit.js) */
const CONST_MARK_RE = /^const MARK_ = .*$/m; /* said once (tools/ssot-audit.js) */
const VAR_RE = /^var\((--[\w-]+)\)$/; /* said once (tools/ssot-audit.js) */
const INHERIT_INITIAL_RE = /^(inherit|initial|unset)$/; /* said once (tools/ssot-audit.js) */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'css');

const LIT = /(?:^|[\s(,])-?\d*\.?\d+(px|rem|em|ch|vw|vh|pt)\b/;
const tokenOnly = v => !LIT.test(v.replace(VAR_ANY, ''));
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
/* A RADIUS IS A PILL'S WHEN IT RESOLVES (through the tokens) to more than a tap: every box it sits on becomes a disc as it grows. */
let TOK = null;
let READ = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const tokens = () => TOK || (TOK = (() => { const t = {}; fs.readdirSync(DIR).filter(f => /\.css$/.test(f)).forEach(f => { const re = new RegExp(DECL_SRC.source, 'g'); let m; let src = ''; try { src = READ(f); } catch (e) { return; } while ((m = re.exec(src))) if (!(m[1] in t)) t[m[1]] = m[2].replace(OPEN_COMMENT_RE, '').trim(); }); return t; })());
function remOf(v, d = 0) {
  if (d > 20) return NaN; v = String(v).trim();
  const w = /^var\((--[\w-]+)(?:,\s*([^)]*))?\)$/.exec(v); if (w) return remOf(tokens()[w[1]] != null ? tokens()[w[1]] : (w[2] || ''), d + 1);
  const n = /^(-?\d*\.?\d+)(rem|px)$/.exec(v); if (n) return n[2] === 'px' ? +n[1] / 16 : +n[1];
  const c = /^calc\(\s*(var\([^)]*\)|[\d.]+r?e?m?p?x?)\s*\/\s*([\d.]+)\s*\)$/.exec(v); if (c) return remOf(c[1], d + 1) / +c[2];
  const t = /^calc\(\s*(var\([^)]*\)|[\d.]+r?e?m?p?x?)\s*\*\s*([\d.]+)\s*\)$/.exec(v); if (t) return remOf(t[1], d + 1) * +t[2]; /* a size as so many gaps (--target) */
  return NaN;
}
const huge = v => { const r = remOf(v.split(/\s+/)[0]); return r > 4; };
const shapedOne = r => r.decls.some(d => d.p === 'border-radius' && !d.ok);
function check(read = f => fs.readFileSync(path.join(DIR, f), 'utf8'), rootRead = f => fs.readFileSync(path.join(ROOT, f), 'utf8')) {
  READ = read; TOK = null;
  const found = [];
  const files = fs.readdirSync(DIR).filter(f => /\.css$/.test(f)).sort();
  const all = [];
  files.forEach(f => { let src = ''; try { src = read(f); } catch (e) { return; } rules(src).forEach(r => all.push(Object.assign({ file: 'css/' + f }, r))); });
  const say = (r, rule, d) => found.push({ rule, at: r.file + ':' + r.line, sel: r.sel.replace(/\s+/g, ' ').slice(0, 90), d: d ? d.p + ': ' + d.v : '' });
  all.forEach(r => {
    const has = p => r.decls.find(d => d.p === p);
    r.decls.forEach(d => {
      if (d.ok) return;
      if (/^(width|height|max-width|max-height)$/.test(d.p) && !tokenOnly(d.v)) say(r, 'fixed size', d);
      if (/^(padding|margin|gap|row-gap|column-gap|border-radius|font-size|line-height|top|right|bottom|left)(-|$)/.test(d.p) && !/^font$/.test(d.p) && !tokenOnly(d.v)) say(r, 'literal size', d);
      if ((d.p === 'white-space' && /nowrap/.test(d.v)) || (d.p === 'text-overflow' && /ellipsis/.test(d.v))) say(r, 'clipped text', d);
      /* NEVER MID-WORD (owner, 3 Dec: a pill read "Lesso n"): a word breaks only when it alone is wider than the line. because: persons */
      if ((d.p === 'overflow-wrap' || d.p === 'word-wrap') && /anywhere/.test(d.v) || d.p === 'word-break' && /break-all|break-word/.test(d.v)) say(r, 'breaks mid-word', d);
      if (d.p === 'position' && /absolute|fixed/.test(d.v) && /(\.qwhole|\.qp-|\.ans-|answer|question|\.mc-)/.test(r.sel)) say(r, 'over the answer', d);
    });
    const rad = has('border-radius');
    if (rad && !rad.ok && huge(rad.v)) {
      const h = ['height', 'max-height'].map(has).find(Boolean);
      if (!h || !/var\(/.test(h.v)) say(r, 'round, unbounded', rad);
    }
    /* WORDS CLEAR OF A ROUND EDGE (owner, 1 Dec): a rule that rounds its corners and pads its sides pads at least as much as it rounds. */
    const pad = has('padding') || has('padding-inline') || has('padding-left');
    if (rad && pad && !rad.ok && !pad.ok && /(^|[\s,>])(input|textarea|select)\b|-in\b|-box\b|sign-type|many-sum/.test(r.sel)) {
      const parts = pad.v.replace(require('./lib/gen.js').COMMENT_RE, '').trim().split(/\s+(?![^(]*\))/);
      const side = pad.p === 'padding' ? (parts[1] != null ? parts[1] : parts[0]) : pad.p === 'padding-inline' ? parts[0] : parts[0];
      const rr = remOf(rad.v.split(/\s+/)[0]), x = side === '0' ? 0 : remOf(side);
      if (rr > 0 && x >= 0 && x < rr - 1e-6) say(r, 'words on the curve', pad);
    }
    const disp = has('display');
    if (disp && !disp.ok && /^(inline-)?(grid|flex)$/.test(disp.v)) {
      const base = r.sel.split(',').map(x => x.trim());
      const kid = all.some(o => o.sel.split(',').some(x => base.some(b => x.trim().startsWith(b + ' >') || x.trim().startsWith(b + '>'))) && o.decls.some(d => d.p === 'min-width' && /^0/.test(d.v)));
      const own = /minmax\(0/.test((has('grid-template-columns') || {}).v || '');
      if (!kid && !own) say(r, 'no wrap in a track', disp);
    }
  });
  /* THE SMALLEST DIFFERENCE (owner, 2 Dec): one text size, the base (--fs-text); a tappable is a pill: a thin edge, filled only when
     chosen. because: word:clearly (smallest difference a person still sees clearly) */
  const BASE = /^(var\(--fs-text\)|inherit)$/, sizes = new Set(); let small = 0, bold = 0, tick = 0;
  const TAP = /(^|[\s>+~])(button|summary|a)(?=[\[:.#\s>+~]|$)|\[data-do|\[aria-pressed|\[role="button"\]/;
  all.forEach(r => r.decls.forEach(d => {
    if (d.ok) return;
    const sz = d.p === 'font-size' ? d.v : d.p === 'font' && !INHERIT_INITIAL_RE.test(d.v) ? d.v.split('/')[0].trim().split(/\s+/).pop() : null;
    /* the root may scale the one size to the viewing distance (tokens --root-size): one size per screen. because: word:large */
    if (sz != null && /^html$/.test(r.sel) && sz === 'var(--root-size)') return;
    /* ONE SMALLER SIZE (owner, 4 Dec): an item's details, `smaller`, on one rule under .card. because: site.form */
    if (sz === 'smaller' && /\.card\b/.test(r.sel) && !small++) return;
    if (sz != null) { if (r.file !== APPROVED_.file) sizes.add(sz); if (!BASE.test(sz)) say(r, 'not the base size', d); }
    if (!r.sel.split(',').some(x => TAP.test(x.trim()))) return;
    /* A CHOICE IS A PILL (owner, 2 Dec): its edge is the thin edge line (--hair, --act); only the chosen pill is filled. because: word:clearly+word:covers */
    const chosen = r.sel.split(',').every(x => /\[aria-pressed="true"\]|\[data-do="unfilter"\]/.test(x));
    if (/^background(-color|-image)?$/.test(d.p) && !/^(none|transparent|inherit)$/.test(d.v) && !(chosen && d.v === 'var(--act)')) say(r, 'fill on a tappable', d);
    if (/^border(-(top|right|bottom|left|width|style))?$/.test(d.p) && !/^(0|none|var\(--hair\) solid var\(--act\))$/.test(d.v)) say(r, 'border on a tappable', d);
  }));
  /* NO SHIFT (site.form, owner 4 Dec: nothing moves or changes size but on a choice): no transform, transition or animation but none. because: site.form */
  /* (the NO SHIFT rule is lifted: owner, 5 Dec, "no more rules about animations"; short, minimal motion is the press, the hover and a new screen coming in.) */
  /* ONE PICTURE SIZE (site.form, owner 4 Dec): every image or figure the column's width at its own shape; no rule sizes a picture otherwise. because: site.form */
  if (!all.some(r => /^img, svg$/.test(r.sel.trim()) && r.decls.some(d => d.p === 'width' && d.v === '100%'))) say({ file: 'css/', line: 0, sel: 'img, svg' }, 'a second picture size', null);
  all.forEach(r => { if (/(^|[\s,>])(img|svg)\b/.test(r.sel) && !/^img, svg$/.test(r.sel.trim()) && !/ans-pad/.test(r.sel)) r.decls.forEach(d => { if (!d.ok && /^(width|max-width|height|max-height)$/.test(d.p)) say(r, 'a second picture size', d); }); });
  if (sizes.size > 1) say({ file: 'css/', line: 0, sel: '*' }, 'more than one size', { p: 'font-size', v: [...sizes].join(', ') });
  /* FORM (owner, 3 Dec): every thing shown is one pill, the same shape and the same size of word, and no marks over a pill or row say what it is.
     So one rule alone shapes a pill (the only border-radius, on button and .pill alike), no rule sets a weight, and no rule styles a heading or a
     label element (h1–h6, b, strong, legend, caption, th). because: site.form (every thing the site shows is a pill) */
  const shaped = all.filter(r => r.decls.some(d => d.p === 'border-radius' && !d.ok));
  if (shaped.length !== 1 || !/(^|,)\s*button\b/.test(shaped[0].sel) || !/\.pill\b/.test(shaped[0].sel)) shaped.slice(1).concat(shaped.length ? [] : [{ file: 'css/', line: 0, sel: '(none)' }]).forEach(r => say(r, 'a second pill shape', { p: 'border-radius', v: 'one rule, on button and .pill' }));
  /* THE SIX SEEN RULES (owner, 4 Dec): how every person sees each pill the site shows. because: site.form
     a second scheme  one light screen only (owner, 6 Dec: light and dark), in css/010-tokens.css, every value in it derived: no literal colour, and no
                      second prefers-color-scheme block
     not at the left  nothing centred or pushed right: no text-align, justify, place or align-self of center/right/end, no auto margin but the body's
     stays put        no sticky or fixed part but the one path row (#s-stuff > p.chips:first-child)
     a second slant   no italic but a title (cite) or Greek or Hebrew in Latin letters ([lang$="-Latn"]); no weight but inherit (above) */
  { const src = files.map(f => { try { return read(f); } catch (e) { return ''; } }).join('\n').replace(require('./lib/gen.js').COMMENT_RE, ''), blocks = src.match(/@media[^{]*prefers-color-scheme[^{]*\{[^{}]*\{[^{}]*\}\s*\}/g) || [];
    if ((src.match(/prefers-color-scheme/g) || []).length > 1 || blocks.some(b => /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\(/i.test(b))) say({ file: 'css/', line: 0, sel: '@media' }, 'a second scheme', null); }
  all.forEach(r => r.decls.forEach(d => { if (d.ok) return;
    if ((/^(text-align|justify-content|justify-items|justify-self|place-content|place-items|place-self|align-self|text-align-last)$/.test(d.p) && /center|right|end\b/.test(d.v) && !/flex-start|start/.test(d.v)) || (/^margin(-left|-inline-start|-inline)?$/.test(d.p) && /\bauto\b/.test(d.v) && !/^body$/.test(r.sel.trim()))) say(r, 'not at the left', d);
    if (d.p === 'position' && /sticky|fixed/.test(d.v) && r.sel.trim() !== '#s-stuff > p.chips:first-child') say(r, 'stays put', d);
    if (d.p === 'font-style' && /italic|oblique/.test(d.v) && !r.sel.split(',').every(x => /^(cite|\[lang\$="-Latn"\])$/.test(x.trim()))) say(r, 'a second slant', d); }));
  /* ONE GAP, ONE PAGE WIDTH, ONE LINE HEIGHT (owner, 4 Dec): how every person sees each pill the site shows. because: site.form
     a second gap          a margin or gap other than 0 or --space (the body's auto centring apart)
     a second page width   the column (--measure) a phone's width in CSS px (320-430), the body held to it, the same on every screen (owner, 14 Dec)
     a second line height  a line-height but the one pill rule's var(--pill-line), or that rule without it */
  all.forEach(r => r.decls.forEach(d => { if (d.ok) return;
    if (/^(margin|gap|row-gap|column-gap)(-|$)/.test(d.p) && !(/^body$/.test(r.sel.trim()) && d.p === 'margin') && d.v.split(/\s+/).some(x => !/^(0|var\(--space\)|!important)$/.test(x))) say(r, 'a second gap', d);
    if (/^body$/.test(r.sel.trim()) && /^(max-)?(width|inline-size)$/.test(d.p) && d.v !== 'var(--measure)') say(r, 'a second page width', d);
    if (d.p === 'line-height' && !(d.v === 'var(--pill-line)' && shapedOne(r))) say(r, 'a second line height', d); }));
  { const m = /^(\d+)px$/.exec(String(tokens()['--measure'] || '').trim()); if (!m || +m[1] < 320 || +m[1] > 430) say({ file: 'css/010-tokens.css', line: 0, sel: ':root' }, 'a second page width', { p: '--measure', v: String(tokens()['--measure']) }); }
  { const one = all.filter(r => r.decls.some(d => d.p === 'border-radius' && !d.ok)); if (one.length === 1 && !one[0].decls.some(d => d.p === 'line-height' && d.v === 'var(--pill-line)')) say(one[0], 'a second line height', { p: 'line-height', v: 'missing on the one pill rule' }); }
  /* ONE PILL END, ONE FIGURE WIDTH (visual patch, 4 Dec: the sweep saw a laptop's 60px pill with 22px ends, and digit pills 57-60px wide): how every
     person sees each pill on every screen and width. because: site.form
     a second pill end     --pill set to anything but half a one-line pill (its line, padding and edge), so ends stop being round as words grow
     a second figure width the one pill rule without tabular figures, or another rule setting font-variant-numeric */
  all.forEach(r => r.decls.forEach(d => { if (d.ok) return;
    if (d.p === 'font-variant-numeric' && !(d.v === 'tabular-nums' && shapedOne(r))) say(r, 'a second figure width', d); }));
  files.forEach(f => { let src = ''; try { src = read(f); } catch (e) { return; } const re = /(^|[\s;{])--pill\s*:\s*([^;]+);/g; let m;
    while ((m = re.exec(src))) { const v = m[2].replace(OPEN_COMMENT_RE, '').replace(/\s+/g, ' ').trim();
      if (v !== 'calc(var(--pill-line) / 2 + var(--space) + var(--hair))') say({ file: 'css/' + f, line: src.slice(0, m.index).split('\n').length, sel: ':root' }, 'a second pill end', { p: '--pill', v }); } });
  { const one = all.filter(shapedOne); if (one.length === 1 && !one[0].decls.some(d => d.p === 'font-variant-numeric' && d.v === 'tabular-nums')) say(one[0], 'a second figure width', { p: 'font-variant-numeric', v: 'missing on the one pill rule' }); }
  /* EVERY THING SEEN IS THE ONE PILL (owner, 4 Dec: "why is writing my name in a rectangle?"): the one shaped rule draws each kind a person sees,
     the place they type in (input, textarea: every one the front end writes), the words they read (.words), a figure (figure) and the drawing
     surface (.ans-draw) with the choices; and no other rule gives any of them its own edge, ends, padding or fill (only the chosen fill). because: site.form */
  if (shaped.length === 1) {
    const one = shaped[0].sel.split(',').map(x => x.trim()), keyOf = x => x.replace(NOT_SEL, '');
    let drawn = []; try { drawn = fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.js$/.test(f) && f !== 'cards-render.js').map(f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n').match(/<(input|textarea|figure)\b/g) || []; } catch (e) {}
    const need = [...new Set(['button', 'a[href]', '.pill', 'input', 'textarea', '.words', 'figure', '.ans-draw'].concat(drawn.map(t => t.slice(1))))];
    need.filter(k => !one.some(x => keyOf(x) === k)).forEach(k => say(shaped[0], 'not the one pill', { p: 'selector', v: k + ' is not drawn by the one pill rule' }));
    const kinds = need.map(k => k.replace(/[.[\]]/g, m => '\\' + m)), hit = new RegExp('(^|[\\s>+~,(])(' + kinds.join('|') + ')(?=[\\[:.#\\s>+~),]|$)');
    all.forEach(r => { if (r === shaped[0] || r.sel.split(',').every(x => /\[aria-pressed="true"\]|:focus-visible/.test(x))) return;
      const own = r.sel.split(',').map(x => x.trim()).filter(x => hit.test(x) && !/\s/.test(x.replace(NOT_SEL, '')));
      if (own.length) r.decls.forEach(d => { if (!d.ok && /^(border(-.*)?|padding(-.*)?|background(-color)?|box-shadow|outline)$/.test(d.p)) say(r, 'not the one pill', d); }); });
  }
  all.forEach(r => { r.decls.forEach(d => { if (d.p === 'font-weight' && !d.ok && !(r.sel.trim() === '*' && d.v === 'inherit') && !(d.v === 'bold' && r.sel.split(',').every(x => /^(\.card > p:first-child|\.item)$/.test(x.trim())) && !bold++)) say(r, 'a second weight of word', d); /* ONE BOLD (owner, 4 Dec): an item's title. because: site.form */ });
    if (r.sel.split(',').some(x => /(^|[\s>+~])(h[1-6]|b|strong|legend|caption|th)(?=[\[:.#\s>+~]|$)/.test(x.trim()))) say(r, 'a heading or label', null); });
  /* SEEN AND TOUCHED (owner, 1 Dec): text and action stand out from the background by 4.5:1 in each scheme the person may set (WCAG 2.2 1.4.3),
     and the target is a fingertip, 44 CSS px (WCAG 2.5.5). because: word:covers */
  const all_ = files.map(f => { try { return read(f); } catch (e) { return ''; } }).join('\n');
  const light = {}; const lm = /prefers-color-scheme:\s*light\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(all_);
  if (lm) { const re = new RegExp(DECL_SRC.source, 'g'); let m; while ((m = re.exec(lm[1]))) light[m[1]] = m[2].trim(); }
  const hex = (v, over, d = 0) => { if (d > 20 || v == null) return null; v = String(v).trim(); const h = /^#([0-9a-f]{6})$/i.exec(v); if (h) return h[1];
    const w = VAR_RE.exec(v); return w ? hex(over[w[1]] != null ? over[w[1]] : tokens()[w[1]], over, d + 1) : null; };
  const lum = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const at = { file: 'css/010-tokens.css', line: 0, sel: ':root' };
  if (tokens()['--act'] != null) [{}].forEach((over, i) => ['--ink', '--act', '--muted'].filter(k => tokens()[k] != null).forEach(k => {
    const a = hex('var(' + k + ')', over), b = hex('var(--bg)', over);
    if (!a || !b || ratio(a, b) < 4.5) say(at, 'low contrast', { p: k + (i ? ' (light)' : ''), v: a && b ? ratio(a, b).toFixed(2) + ':1' : 'not a colour' });
  }));
  /* THE FILL IS DERIVED, NOT CHOSEN (fact persons: sees clearly only what is not the same as what is around it; WCAG 2.2): in each scheme --act is
     the generated fill (tools/bundle.js fills: the --fill-hue kept, its lightness the nearest that stands 4.5:1 from that scheme's page), never a
     typed colour. because: persons+world:standards (a person sees clearly only what stands out) */
  if (tokens()['--act'] != null) [['', {}, '--fill-dark']].forEach(([w, over, f]) => {
    const v = over['--act'] != null ? over['--act'] : tokens()['--act'];
    if (String(v).trim() !== 'var(' + f + ')' || tokens()['--fill-hue'] == null) say(at, 'fill not derived', { p: '--act' + w, v: String(v) }); });
  /* AN EDGE (a field, a drawing surface) stands out 3:1 from the background (WCAG 2.2 1.4.11). because: word:clearly (smallest difference a person still sees clearly) */
  if (tokens()['--act'] != null) [{}].forEach((over, i) => { const a = hex('var(--act)', over), b = hex('var(--bg)', over);
    if (!a || !b || ratio(a, b) < 3) say(at, 'low contrast', { p: '--act' + (i ? ' (light)' : ''), v: a && b ? ratio(a, b).toFixed(2) + ':1' : 'not a colour' }); });
  /* UNDER THE STATUS BAR (owner, 3 Dec: his @handle at the top showed faded): with viewport-fit=cover the page runs under the phone's status bar,
     where the browser fades what lies beneath, so the first thing shown must start below the safe area. because: persons (sees clearly only what stands out) */
  let page = ''; try { page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); } catch (e) {}
  if (/viewport-fit=cover/.test(page)) { const b = all.find(r => /^body$/.test(r.sel.trim()) && r.decls.some(d => d.p === 'padding'));
    const pad = b && b.decls.find(d => d.p === 'padding').v;
    if (!pad || !/--safe-top/.test(pad) || !/--safe-bottom/.test(pad)) found.push({ rule: 'under the status bar', at: b ? b.file + ':' + b.line : 'css/', sel: 'body', d: 'padding: ' + (pad || '') }); }
  if (tokens()['--target'] != null && !(remOf('var(--target)') * 16 >= 44)) say(at, 'small target', { p: '--target', v: tokens()['--target'] });
  /* A TAP TARGET NEVER CUT BELOW A FINGERTIP (owner, 4 Dec, WCAG 2.5.8): no rule whose last part is a tappable (a button, link, pill or [data-do])
     sets its height or width to less than --target; and the words on a filled pill (--bg on --act) stand 4.5:1 too (WCAG 1.4.3). because: persons */
  all.forEach(r => { if (!r.sel.split(',').some(x => /(^|[\s>+~])(button|a\[href\]|\.pill|\[data-do[^\]]*\])[^\s>+~]*$/.test(x.trim()))) return;
    r.decls.forEach(d => { if (!d.ok && /^(min-|max-)?(height|width)$/.test(d.p) && !/^(var\(--target\)|auto|none|100%|max-content|fit-content)$/.test(d.v)) say(r, 'small target', d); }); });
  if (tokens()['--act'] != null) { const a = hex('var(--bg)', {}), b = hex('var(--act)', {});
    if (!a || !b || ratio(a, b) < 4.5) say(at, 'low contrast', { p: '--bg on --act', v: a && b ? ratio(a, b).toFixed(2) + ':1' : 'not a colour' }); }
  /* ONE SPACING UNIT (owner, 3 Dec): a gap, padding or margin is a whole number of --space (or 0, auto, the safe area); each spacing token
     is --space or --space times a whole number. because: persons+should.once (a person touches with a fingertip; each rule said in one place) */
  all.forEach(r => r.decls.forEach(d => { if (!d.ok && /^(padding|margin|gap|row-gap|column-gap)(-|$)/.test(d.p) && offUnit(d.v)) say(r, 'off the unit', d); }));
  SPACE.filter(t => t !== '--space' && !/^--safe-/.test(t) && tokens()[t] != null && !/^(var\(--space\)|calc\(var\(--space\) \* \d+\))$/.test(tokens()[t]))
    .forEach(t => say({ file: 'css/010-tokens.css', line: 0, sel: ':root' }, 'off the unit', { p: t, v: tokens()[t] }));
  /* FORM, SEEN (owner, 3 Dec): two colours (the page, --bg, and the fill, --act: a filled pill and an unfilled one's edge and words), one face,
     one width share (the whole column; the body alone holds the column to the measure), nothing wider than the column (no sideways scroll), no
     icon or emoji (a pill says what it is in words), and the "@f." mark a pill like every other. because: site.form */
  const COLOUR = /^(color|background(-color)?|border(-(top|right|bottom|left))?(-color)?|outline(-color)?|fill|stroke|text-decoration-color|caret-color|accent-color|box-shadow|text-shadow|column-rule(-color)?)$/;
  const LITC = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(|\b(red|blue|green|white|black|gr[ae]y|yellow|orange|purple|pink|silver|gold|navy|teal)\b/i;
  const chain = (t, d = 0) => { if (t === '--bg' || t === '--act') return 'two'; const v = tokens()[t]; if (v == null || d > 20) return ''; const w = VAR_RE.exec(String(v).trim()); return w ? chain(w[1], d + 1) : (LITC.test(v) ? 'other' : ''); };
  all.forEach(r => r.decls.forEach(d => { if (d.ok || !COLOUR.test(d.p)) return;
    const vars = [...d.v.matchAll(VAR_NAME)].map(m => m[1]);
    if (LITC.test(d.v.replace(VAR_ANY, ' ')) || vars.some(t => chain(t) === 'other')) say(r, 'a third colour', d); }));
  all.forEach(r => r.decls.forEach(d => { if (d.ok) return;
    if (d.p === 'font-family' || (d.p === 'font' && !INHERIT_INITIAL_RE.test(d.v) && !/var\(--font\)/.test(d.v))) say(r, 'a second face', d);
    if (/^(width|max-width|min-width|inline-size|max-inline-size|min-inline-size|flex-basis)$/.test(d.p) && !/^(auto|100%|0|none|fit-content|var\(--target\))$/.test(d.v) && !(/^body$/.test(r.sel) && d.v === 'var(--measure)')) say(r, 'a second width share', d);
    if ((/^overflow(-x|-inline)?$/.test(d.p) && /scroll|auto/.test(d.v)) || (d.p === 'white-space' && /^(pre|nowrap)$/.test(d.v)) || /\d(vw|svw|lvw|dvw)\b/.test(d.v) && /width|inline-size|^left|^right|margin/.test(d.p)) say(r, 'sideways scroll', d);
    /* ONE MARK (owner, 4 Dec): a tick before a done item's title, and a part-done one's (owner, 5 Dec: not done, part done, done). because: site.form */
    if (d.p === 'content' && !/^(none|normal|''|"")$/.test(d.v) && !(d.v === '"\\2713\\00a0"' && r.sel.split(',').every(x => /^\.(card|item)\[aria-pressed="(true|mixed)"\]/.test(x.trim())) && !tick++)) say(r, 'an icon', d); }));
  if (all.some(r => /(^|,)\s*pre\b/.test(r.sel) && r.decls.some(d => d.p === 'white-space' && /pre-wrap/.test(d.v))) === false) say({ file: 'css/', line: 0, sel: 'pre' }, 'sideways scroll', { p: 'white-space', v: 'pre lines do not wrap' });
  files.forEach(f => { let src = ''; try { src = read(f); } catch (e) { return; } if (/@font-face/.test(src.replace(require('./lib/gen.js').COMMENT_RE, ''))) say({ file: 'css/' + f, line: 0, sel: '@font-face' }, 'a second face', null); });
  let html = ''; try { html = rootRead('index.html'); } catch (e) {}
  if (html && !/class="pill logo">@f\.</.test(html)) say({ file: 'index.html', line: 0, sel: '#topbar' }, 'the mark not a pill', null);
  /* ONE FONT (owner, 4 Dec: no brand font): the page loads no typeface of its own, and the path's root pill is words, never a picture. because: site.form */
  const bare = html.replace(HTML_COMMENT, '').replace(require('./lib/gen.js').COMMENT_RE, '');
  if (/as=["\\]*font|fonts\.(googleapis|gstatic)|@font-face|font-family|\.woff2?\b|\.[ot]tf\b/.test(bare)) say({ file: 'index.html', line: 0, sel: 'font' }, 'a second face', null);
  let shell = ''; try { shell = rootRead('js/shell.js'); } catch (e) {}
  const mark = (shell.match(CONST_MARK_RE) || [''])[0];
  if (shell && (!mark || /html:|<svg|<img|innerHTML/.test(mark.replace(/\/\*.*$/, '')))) say({ file: 'js/shell.js', line: 0, sel: 'MARK_' }, 'a picture in a path pill', null);
  let words = ''; try { words = JSON.stringify(require('./lib/words-file.js').of().words || {}); } catch (e) {}
  [['index.html', html.replace(HTML_COMMENT, '')], ['data/settings/words.json', words]].forEach(([f, t]) => (t.match(new RegExp(ICON.source, 'gu')) || []).forEach(c => say({ file: f, line: 0, sel: '' }, 'an icon', { p: 'mark', v: c })));
  return found;
}
/* AN ICON OR EMOJI: a bullet, a tick or cross, an arrow, a geometric or dingbat sign, a pictograph. because: site.form (every pill says what it is in words) */
const ICON = /[\u2022\u2190-\u21FF\u2600-\u27BF\u25A0-\u25FF\u2B00-\u2BFF\uFE0F]|[\u{1F000}-\u{1FAFF}]/u;
const SPACE = ['--space', '--apart', '--far', '--pill-side', '--safe-top', '--safe-right', '--safe-bottom', '--safe-left'];
/* OFF THE ONE UNIT: anything left once 0, auto, env(), the spacing tokens, whole numbers and calc() are taken out. */
function offUnit(v) {
  let w = v.replace(/env\([^()]*(\([^()]*\))?[^()]*\)/g, ' ').replace(VAR_NAME, (m, t) => (SPACE.indexOf(t) !== -1 ? ' ' : ' BAD '));
  w = w.replace(/calc|auto|!important/g, ' ').replace(/[()+*\s-]/g, ' ').replace(/\b\d+\b/g, ' ');
  return /\S/.test(w);
}
/* NOTHING OPENS IN PLACE (should, 2 Dec: the site changes what it shows only as what follows from a person's choice): every change on screen is a
   choice that narrows the view, as a chip does, so no <details>/<summary>, no fold or toggle state, and no rule that shows a thing on hover.
   css/*.css, js/*.js and index.html are read; any finding fails, with no baseline. because: should.once (the site derives all that follows from the facts; a change after which it does not is not made) */
const REVEAL_JS = [
  /* TAPS ONLY (owner, 4 Dec): every act is a tap on a pill; no long-press, swipe, drag, double tap or hover (the drawing surface's pen is a place to make marks in, learn.js). because: site.form */
  [/addEventListener\(\s*'(contextmenu|touchstart|touchmove|touchend|dragstart|drag|drop|dblclick|mouseover|mouseenter|mouseleave|mouseout|wheel)'|\bdraggable=|\bswipe/i, 'not a tap'],
  /* ONE FEEDBACK (owner, 4 Dec): a tap fills its pill at once and that is all; waiting and results are the one reply pill, never a spinner, toast, bar or pop-up. because: site.form */
  [/\b(window\.)?(alert|confirm|prompt)\(\s*['"`]|\bshowModal\(|<dialog\b|\btoast\b|\bsnackbar|new Notification\(|role="alert"/i, 'a second feedback'],
[/<\/?(details|summary)\b/, '<details> or <summary>'], [/tag:\s*'(details|summary)'/, 'a details group'],
  [/addEventListener\(\s*'toggle'/, 'a toggle listener'], [/classList\.toggle\(/, 'a toggled class'], [/<\/?select\b|(tag|kind):\s*'select'/, 'a <select> drop-down (a chip row instead)'],
  [/classList\.(add|remove)\(\s*'(open|closed|is-open|collapsed|expanded|shown|folded)'/, 'an open/closed class'],
  /* NO MORE, NO PAGES (should, 2 Dec: every choice the site offers is a choice about the things themselves): a long row is grouped into runs (shell.js runsOf_). */
  [/data-do="(more|show-more|page|next-page|prev-page|load-more)"|text_\('(more|show-more|load-more|next-page|older|newer)'\)|\bSTUFF\.(more|page)\b/, 'a More or paging control (group the row instead)']];
function reveals(read = f => fs.readFileSync(path.join(ROOT, f), 'utf8')) {
  const out = [], files = fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.js$/.test(f)).map(f => 'js/' + f).concat('index.html');
  files.forEach(f => { let src = ''; try { src = read(f); } catch (e) { return; }
    src.split('\n').forEach((l, i) => REVEAL_JS.forEach(([re, what]) => { if (re.test(l)) out.push({ rule: 'opens in place', at: f + ':' + (i + 1), sel: what, d: '' }); })); });
  fs.readdirSync(DIR).filter(f => /\.css$/.test(f)).forEach(f => { let src = ''; try { src = read('css/' + f); } catch (e) { return; }
    rules(src).forEach(r => { const at = 'css/' + f + ':' + r.line;
      if (r.sel.split(',').some(x => /(^|[\s>+~(])(details|summary)\b|\[open\]|\.(is-open|open|closed|collapsed|expanded)\b/.test(x))) out.push({ rule: 'opens in place', at, sel: r.sel, d: '' });
      /* a hover state and a keyframe are no longer findings (owner, 5 Dec: "no more rules about animations"; every tappable thing shows a hover and a press). */ }); });
  return out;
}
/* THE FOUR TYPES' OWN RULES (owner, 4 Dec: path, choice, item, done) are not counted as more looks. */
const TYPE_ = /^(#s-stuff > p\.chips:(first-child > \*|has\(\+ \.card\))|\.card > (div > )?\.words|\.card > p:first-child, \.item|\.card\[aria-pressed="true"\] > p:first-child::before, \.item\[aria-pressed="true"\]::before(, \.card\[aria-pressed="mixed"\] > p:first-child::before, \.item\[aria-pressed="mixed"\]::before)?)$/;
/* THE ONE RAISE (owner, 5 Dec: item 20, the Docket and Learn redesign approved): the rules may rise ONCE, from main's 24 to 29, by the
   fewest the one shared card needs (css/020-base.css THE ONE CARD: its grid, its circle, the circle's half, a done card, a lesson card).
   Once main holds 29 this no longer applies and the count may only fall again. because: should (the owner's approval) */
const RAISED_ = { from: 24, to: 29 };
/* THE APPROVED LOOK (owner, 5 Dec: "they don't look like the demo" he approved; the Docket and Learn mock-ups, item 20): css/030-card.css
   draws the one card, the Next box, the day headings and the Undo bar as the mock-ups do. Its second colours (a dark card fill, its line, a
   lighter ink, a grey, a lesson's green, the Next and Undo fills), its smaller words, bold titles, 26 px circle (its fingertip kept by an
   ::after a target across), its done tick and its sticky Undo bar break the one-of-each rules by the owner's choice, so that file's findings
   of those rules are not counted; a cut, a cover or a mid-word break is still found there. The looks' cap rises once with it, by what the
   mock-ups need: tokens 20 to 37 (the 17 named looks in css/010-tokens.css), rules 29 to 45. Once main holds these, the counts only fall
   again. because: should (the owner's approval) */
const APPROVED_ = { file: 'css/030-card.css', keep: /^(clipped text|over the answer|breaks mid-word|opens in place|shown on hover)$/, tokens: { from: 20, to: 37 }, rules: { from: 29, to: 45 } };
/* THE SECOND RAISE (owner, 5 Dec: the animation rule lifted; every tappable thing a hand cursor, a hover and a press, a new screen fading in,
   the path's last pill ringed): two tokens (the hover fill, the quick time) and eight rules (with a question head's small pills and its bold words), in css/030-card.css. because: should (the owner's ask) */
const FEEL_ = { tokens: { from: 37, to: 39 }, rules: { from: 45, to: 53 } };
/* THE THIRD (owner, 5 Dec: Me's settings and the sign-in card drawn as the one filled card): one rule, every card filled. */
const EVERY_CARD_ = { rules: { from: 53, to: 54 } };
/* THE FOURTH (owner, 5 Dec: a question's topic the grey line under its bold words, as the mock-up's subline). */
const TOPIC_LINE_ = { rules: { from: 54, to: 55 } };
/* THE DEMO'S LAST (owner, 6 Dec, "do what you must"): three rules (a tutor's initial, the PIN's equal keys, the light screen's :root) and eight
   tokens (the dark and light roots, the generated fill on the light page, a lesson's hue as a root, and the four the light screen swaps); every value derived (tools/checks/derived.js). */
const DEMO_ = { tokens: { from: 39, to: 47 }, rules: { from: 55, to: 58 } };
/* DENSE TAGS (owner approved, 13 Dec: tags small and close everywhere, owner.json Cards): eleven tokens (the tag's type, padding, gap, edge,
   the card's inside and corner, a picture's height and corner, the tap's reach) one rule (the tap's hit area). */
const DENSE_ = { tokens: { from: 35, to: 46 }, rules: { from: 61, to: 62 } };
/* ONE LOOK FROM THE ROOT (owner, 14 Dec: every colour and size a root token, every pill hugging its words, several cards side by side on a wide
   screen): the rules' last raw values named on :root (css-literals max 0), the page as wide as three cards; one raise, then fewer again. */
const ONE_LOOK_ = { tokens: { from: 46, to: 55 }, rules: { from: 62, to: 67 } };
/* THE FACE (owner, 7 Dec: the tutor and place cards as his reference design): two rules (the card centred, its round photo); every value derived. */
const FACE_ = { rules: { from: 48, to: 50 } };
/* THE ONE SMALL ROW (owner, 7 Dec: the answer pill and the actions one compact row): one rule. */
const ROW_ONE_ = { rules: { from: 50, to: 51 } };
/* CHESS (owner, 8 Dec: two-player chess back on the one card, js/chess.js): five as counted (the board, its squares, a dark square, a black piece, a marked square); every value derived. */
const CHESS_ = { rules: { from: 51, to: 56 } };
/* EVERY PICTURE A PILL (owner, 10 Dec): one rule giving every picture the pill's one radius (css/020-base.css; tools/checks/pictures-pill.js). */
const PICTURES_ = { rules: { from: 56, to: 57 } };
/* PRINTED AS THE SITE (owner, 13 Dec: print and post is the site's own cards): one @media print rule, each paper from a new page (css/030-card.css). */
/* THE CALCULATOR (owner, 21 Dec: "the calculator looks awful… just needs to look better"): four rules (its width, its display, its key grid, a key's centred sign). */
const CALC_ = { rules: { from: 70, to: 73 } }; /* the one raise, now REELS (owner, 26 Dec): a reel a screen high, its picture filling it, a list of only reels snapping one to a screen (css/030-card.css); was the calculator 65 to 69 */
const PRINT_CARDS_ = { rules: { from: 57, to: 58 } };
/* THE ONE PENDING LOOK (owner, 13 Dec: every tap answers in the same frame; what is not ready is a blank tag outline, gently pulsing): three
   rules (the pending tag, its pulse, its stillness under reduced motion), in css/030-card.css; every value derived. */
const PAIR_ = { rules: { from: 69, to: 70 } }; /* the mark pair's one rule (owner, 21 Dec: "0" and "of 1" on two rows): css .pair, once */
const PENDING_ = { rules: { from: 58, to: 61 } };
/* MATHS IN A MATH FACE (owner, 22 Dec: the notation "looks goofy" in the body's type): one token (the math font stack) and one rule (`math`, js/shared-typeset.js mathml_). */
const MATH_ = { tokens: { from: 50, to: 51 }, rules: { from: 70, to: 71 } };
/* THE PAGE ZOOMS ONLY WHEN PINCHED (owner, 23 Dec: a tap zoomed an iPhone into a 14 px box): one token, a typed box's --tag-fs the reader's own size (css/020-base.css; tools/tap-still.js). */
const STILL_ = { tokens: { from: 51, to: 52 } };
/* THE FIRST CARDS DRAWN AT ONCE (30 Dec: lazy drawing saved seconds on long books but slowed a two-card screen): one rule, the lazy drawing
   moved off the card rule onto the cards after the first few (css/030-card.css; tools/checks/card-lazy-draw.js). */
const EAGER_ = { rules: { from: CALC_.rules.to, to: CALC_.rules.to + 1 } };
/* THE LOOKS COUNTED: custom properties declared, and rules, over css/*.css. */
function looks(read = f => fs.readFileSync(path.join(DIR, f), 'utf8')) { const names = new Set(); let n = 0;
  fs.readdirSync(DIR).filter(f => /\.css$/.test(f)).forEach(f => { let src = ''; try { src = read(f); } catch (e) { return; }
    (src.replace(require('./lib/gen.js').COMMENT_RE, '').match(/(^|[\s;{])--[\w-]+\s*:/g) || []).forEach(t => names.add(t.replace(/^[\s;{]/, '').replace(/\s*:$/, ''))); n += rules(src).filter(r => !TYPE_.test(r.sel) && r.sel.trim() !== ':root').length; });
  /* a token is one look however often it is set (the phone's light scheme sets the same ones again: owner, 25 Dec); a :root rule holds tokens, not a look */
  return { tokens: names.size, rules: n }; }
function main() {
  const f = check().concat(reveals()).filter(x => x.at.split(':')[0] !== APPROVED_.file || APPROVED_.keep.test(x.rule)), by = {};
  f.forEach(x => { by[x.rule] = (by[x.rule] || 0) + 1; if (!process.argv.includes('--quiet')) console.log(x.at + '  ' + x.rule + '  ' + x.sel + (x.d ? '  { ' + x.d + ' }' : '')); });
  console.log('css-rules: ' + f.length + ' findings' + (f.length ? ' (' + Object.keys(by).map(k => k + ' ' + by[k]).join(', ') + ')' : ''));
  if (process.argv.includes('--fail') && f.length) process.exitCode = 1;
  /* THE COUNT MAY ONLY FALL (owner, 30 Nov): the baseline is a scan of main's css/, never a stored number; any rise fails the build. */
  if (reveals().length) { console.log('css-rules: something opens in place; make it a choice that narrows the view (should)'); process.exitCode = 1; }
  try {
    const { execSync } = require('child_process');
    execSync('git rev-parse --verify -q origin/main', { cwd: ROOT, stdio: 'ignore' }); // a shallow deploy checkout has no origin/main: a missing file must not read as a baseline of 0
    const base = check(f => execSync('git show origin/main:css/' + f, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).length;
    if (f.length > base) { console.log('css-rules: count rose ' + base + ' → ' + f.length + '; fix the new finding at its source'); process.exitCode = 1; }
    else console.log('css-rules: main has ' + base + '; this has ' + f.length);
    /* ONE SET OF LOOKS (site.form, owner 4 Dec): the tokens (custom properties) and the rules may only become fewer. */
    const now = looks(), was = looks(f => execSync('git show origin/main:css/' + f, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
    const cap = was.rules === RAISED_.from ? RAISED_.to : was.rules === APPROVED_.rules.from ? APPROVED_.rules.to : was.rules === FEEL_.rules.from ? FEEL_.rules.to : was.rules === EVERY_CARD_.rules.from ? EVERY_CARD_.rules.to : was.rules === TOPIC_LINE_.rules.from ? TOPIC_LINE_.rules.to : was.rules === DEMO_.rules.from ? DEMO_.rules.to : was.rules === FACE_.rules.from ? FACE_.rules.to : was.rules === ROW_ONE_.rules.from ? ROW_ONE_.rules.to : was.rules === CHESS_.rules.from ? CHESS_.rules.to : was.rules === PICTURES_.rules.from ? PICTURES_.rules.to : was.rules === PRINT_CARDS_.rules.from ? PRINT_CARDS_.rules.to : was.rules === CALC_.rules.from ? CALC_.rules.to : was.rules === MATH_.rules.from && was.tokens === MATH_.tokens.from ? MATH_.rules.to : was.rules === EAGER_.rules.from ? EAGER_.rules.to : was.rules;
    const tcap = was.tokens === STILL_.tokens.from ? STILL_.tokens.to : was.tokens === ONE_LOOK_.tokens.from ? ONE_LOOK_.tokens.to : was.tokens === DENSE_.tokens.from ? DENSE_.tokens.to : was.tokens === APPROVED_.tokens.from ? APPROVED_.tokens.to : was.tokens === FEEL_.tokens.from ? FEEL_.tokens.to : was.tokens === DEMO_.tokens.from ? DEMO_.tokens.to : was.tokens === MATH_.tokens.from && was.rules === MATH_.rules.from ? MATH_.tokens.to : was.tokens; /* the approved look's one raise (APPROVED_) */ /* the one raise, once: main at the old count may rise to the new; after that, only fall. */
    const capP = was.rules === ONE_LOOK_.rules.from && was.tokens === ONE_LOOK_.tokens.from ? ONE_LOOK_.rules.to : was.rules === PENDING_.rules.from ? PENDING_.rules.to : was.rules === PAIR_.rules.from ? PAIR_.rules.to : was.rules === DENSE_.rules.from && was.tokens === DENSE_.tokens.from ? DENSE_.rules.to : cap; /* the pending look's one raise (PENDING_) */
    if (now.tokens > tcap || now.rules > capP) { console.log('css-rules: more looks than main (tokens ' + was.tokens + ' → ' + now.tokens + ', rules ' + was.rules + ' → ' + now.rules + ')'); process.exitCode = 1; }
    else console.log('css-rules: tokens ' + now.tokens + ', rules ' + now.rules + ' (main ' + was.tokens + ', ' + was.rules + ')');
  } catch (e) { console.log('css-rules: no origin/main to compare with'); }
}
function run() { process.exitCode = 0; main(); if (process.exitCode) { process.exitCode = 0; throw new Error('css-rules: the count rose (see above)'); } }
if (require.main === module) main();
if (require.main === module && process.argv.includes('--prove')) {
  const missed = ['var(--um7)', '0 3px', 'calc(var(--near) * 1.5)'].filter(v => !offUnit(v)).concat(['0 auto', 'var(--far) calc(var(--apart) + var(--safe-right))'].filter(offUnit));
  if (missed.length) { console.error('css-rules --prove: wrong on ' + missed.join(', ')); process.exitCode = 1; } else console.log('css-rules --prove: every planted spacing judged right');
  /* FORM, SEEN: each break planted in the base sheet must be named. */
  const PLANT = { 'a third colour': '.x { color: #ff0000; }', 'a second face': '.x { font-family: serif; }', 'a second width share': '.x { width: 50%; }',
    'sideways scroll': '.x { overflow-x: auto; }', 'an icon': '.x::before { content: "\\2713"; }',
    'not the one pill': '.sign-box, input { border: 2px solid var(--act); padding: 0 var(--near); }',
    'a second scheme': '@media (prefers-color-scheme: light) { :root { --bg: #fff; } }', 'not at the left': '.x { text-align: center; }',
    'stays put': '.x { position: fixed; }', 'a second slant': 'em { font-style: italic; }', 'a second weight of word': 'b { font-weight: bold; }',
    'a second gap': '.x { margin: 0 0 var(--far); }', 'a second line height': '.x { line-height: 1.2; }', 'a second page width': 'body { max-width: 70ch; }',
    'a second pill end': ':root { --pill: 22px; }', 'a second figure width': '.x { font-variant-numeric: proportional-nums; }', 'moves': '.x { transform: translateY(2px); }', 'a second picture size': '.fig img { max-width: 50%; }' };
  const base = f => fs.readFileSync(path.join(DIR, f), 'utf8');
  Object.keys(PLANT).forEach(k => { const got = check(f => base(f) + (f === '020-base.css' ? '\n' + PLANT[k] + '\n' : '')).some(x => x.rule === k);
    console.log((got ? 'caught   ' : 'MISSED   ') + k); if (!got) process.exitCode = 1; });
  { const a = looks(), b = looks(f => base(f) + (f === '010-tokens.css' ? '\n:root { --extra: 1px; }\n' : '')); const got = b.tokens > a.tokens && b.rules > a.rules;
    console.log((got ? 'caught   ' : 'MISSED   ') + 'more looks'); if (!got) process.exitCode = 1; }
  /* ONE FONT, SEEN: a typeface loaded by the page, or a picture in the path's root pill, must be named. */
  const ROOTP = { 'a second face': ['index.html', h => h.replace('</head>', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat"></head>')],
    'a picture in a path pill': ['js/shell.js', t => t.replace(CONST_MARK_RE, "const MARK_ = () => pill_('mark', { on: true, html: '<svg></svg>' });")] };
  Object.keys(ROOTP).forEach(k => { const [file, plant] = ROOTP[k]; const rr = f => { const t = fs.readFileSync(path.join(ROOT, f), 'utf8'); return f === file ? plant(t) : t; };
    const clean = !check(base, f => fs.readFileSync(path.join(ROOT, f), 'utf8')).some(x => x.rule === k), got = check(base, rr).some(x => x.rule === k);
    console.log((got && clean ? 'caught   ' : 'MISSED   ') + k + ' (page)'); if (!(got && clean)) process.exitCode = 1; });
  const JSP = { 'not a tap': "el.addEventListener('contextmenu', f);", 'a second feedback': "alert('saved');" };
  Object.keys(JSP).forEach(k => { const got = reveals(f => (f === 'js/sign.js' ? JSP[k] + '\n' : '') + fs.readFileSync(path.join(ROOT, f), 'utf8')).some(x => x.sel === k);
    console.log((got ? 'caught   ' : 'MISSED   ') + k); if (!got) process.exitCode = 1; });
}
module.exports = { check, reveals, run, offUnit, ICON, looks, rules, DECL_SRC, VAR_NAME };
// @check --prove (tools/check.js runs it in CI)
