#!/usr/bin/env node
/* @family. — tools/spec-read.js THE SPEC READER (26 Nov, step 1 of "a country's spec document goes in, the tree comes out MECHANICALLY": no AI,
   deterministic code). A source is a government document stored as its text (data/curriculum/<country>/sources/<subject>-<doc>.tsv,
   one row per run of type: page, top, left, size, bold, text — pdftohtml's own reading of the PDF, made by tools/gen.js from its card (shape pdf-text); the manifest there
   keeps each PDF's address, sha256 and date). A LAYOUT (sources/manifest.json `layouts`) is data, not code: which lines are headings at which depth (by
   size, bold, indent, words), where the content begins and ends, what opens and closes a run of statements, what a statement looks like
   (a bullet or a number), and the level markers (a year heading, bold = Higher, the document's own level). read() turns a source into
   { headings, statements } with every heading's ref exactly as printed, every statement under its heading, each with its levels; tree() turns
   a subject's readings into a topic tree by formula (tools/spec-tree.js). Run by tools/build.js before one-curriculum: it writes the country's
   the manifest headings, the generated tree, docs/curriculum-diff-<country>.md and docs/curriculum-gaps.md (tools/spec-tree.js), and checks
   determinism (same source, same bytes), that every statement is matched to a generator or listed, and `--prove` breaks each. because: world:dfe */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ROOT, main } = require('./lib/gen.js');

const DIR = 'data/curriculum';
const SRC = 'sources';

const sha = b => crypto.createHash('sha256').update(b).digest('hex');

/* ---- THE COUNTRY'S SOURCES ---- */
function manifest(country) { return JSON.parse(fs.readFileSync(path.join(ROOT, DIR, country, SRC, 'manifest.json'), 'utf8')); }
function layouts(country) { return manifest(country).layouts; } /* the manifest's own `layouts` */
function countries() {
  const abs = path.join(ROOT, DIR);
  return fs.readdirSync(abs).sort().filter(c => fs.existsSync(path.join(abs, c, SRC, 'manifest.json')));
}
const sourceText = (country, file) => fs.readFileSync(path.join(ROOT, DIR, country, SRC, file), 'utf8');

/* ---- THE READER ---- */
const norm = s => String(s).replace(/\s+/g, ' ').trim();
/* A WORD PRINTED TWICE RUNNING IS SAID ONCE (the DfE GCSE single science prints "distinguish between it and and the term specific latent
   heat"): exactly twice, a word of two letters or more, in a statement (a formula's letters three times over, "sin sin sin", are left as read). because: world:dfe */
const once = t => String(t).replace(/(^|\s)([A-Za-z]{2,}) \2(?=$|[\s,.;:])/g, (m, a, w, at, all) => {
  const before = all.slice(0, at).split(/\s+/).pop(), after = all.slice(at + m.length).trim().split(/[\s,.;:]+/)[0];
  return before === w || after === w ? m : a + w; });
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', n: 'ⁿ', '+': '⁺', '-': '⁻' };
/* Rows -> lines: runs on one page within `tol` of each other's top are one line (their spans kept, in order). */
function lines(text, L) { return linesAll(furniture(text), L); }
function linesAll(text, L) {
  const minSize = L.minSize || 0, tol = L.lineTol == null ? 3 : L.lineTol, out = [];
  let small = null; // a small run waiting for its pair: the two halves of a printed fraction stand one above the other at one left
  text.split('\n').forEach(row => {
    if (!row) return;
    const f = row.split('\t'), r = { p: +f[0], top: +f[1], left: +f[2], size: +f[3], b: f[4] === '1', t: f.slice(5).join('\t') };
    const l = out[out.length - 1];
    if (r.size < minSize) {
      /* MATHS IN SMALL TYPE IS KEPT (sweep, 4 Dec: "(such as 3.5 and or 0.375 and )"): a stacked pair at one left is a fraction, said
         numerator/denominator; a small number or letter raised after a number is its power (10ⁿ); any other small mark (a footnote
         number) is dropped, keeping the space printed with it so the words either side stay two words. because: world:dfe */
      const t = r.t.trim(), pair = small && small.p === r.p && Math.abs(small.left - r.left) <= 3 && Math.abs(small.top - r.top) > tol && Math.abs(small.top - r.top) < 30;
      if (l && pair) { const [a, b] = small.top < r.top ? [small, r] : [r, small]; l.spans.push({ t: ' ' + a.t.trim() + '/' + b.t.trim(), size: l.size, b: false }); small = null; return; }
      if (l && small) l.cut = true;
      const last = l && l.spans[l.spans.length - 1];
      if (l && last && l.p === r.p && r.top < l.top - 1 && /\d\s*$/.test(last.t) && /^[0-9n+\-]{1,2}$/.test(t)) { last.t = last.t.replace(/\s+$/, '') + [...t].map(c => SUP[c]).join(''); small = null; return; }
      if (/^[0-9]+$/.test(t)) { small = r; if (l) l.cut = l.cut || /^\s|\s$/.test(r.t); return; }
      small = null; if (l) l.cut = /^\s|\s$/.test(r.t); return; }
    small = null;
    if (l && l.p === r.p && Math.abs(l.top - r.top) <= tol) { const prev = l.spans[l.spans.length - 1].t;
      /* two runs of one line printed apart are two words: a word's end and the next word's start never touch (sweep, 4 Dec: "improperfractions") */
      if (l.cut || /([⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ⁺⁻]|\d\/\d+)$/.test(prev) && /^[A-Za-z0-9]/.test(r.t) || (/([A-Za-z]{2}|[)])$/.test(prev) && /^([A-Za-z]{2}|\()/.test(r.t))) r.t = ' ' + r.t; l.cut = false; l.spans.push(r); return; }
    if (l) l.cut = false;
    out.push({ p: r.p, top: r.top, left: r.left, size: r.size, spans: [r] });
  });
  out.forEach(l => {
    l.text = norm(l.spans.map(s => s.t).join(''));
    const solid = l.spans.filter(s => s.t.trim());
    l.bold = solid.length > 0 && solid.every(s => s.b);
    l.someBold = solid.some(s => s.b && /[A-Za-z]/.test(s.t));
    const words = solid.filter(s => /[A-Za-z]/.test(s.t));
    l.wordsBold = words.length > 0 && words.every(s => s.b);
    l.size = Math.max(...solid.map(s => s.size));
  });
  return out.filter(l => l.text);
}
/* A PAGE'S HEADER AND FOOTER ARE NOT ITS TEXT (25 Dec: "… varieties of English – key stage 4 7", the running head and page number read as a
   statement's tail), found by geometry, not words, on the stored runs of every size: a printed line (the runs of one page at one top) that is
   first or last on its page, at one top on three pages or more with one text (a bare page number counts as one text), with nothing on any
   page printed beyond it (above a header, below a footer) but other such lines. Its runs are left out before lines are read. because: world:dfe */
function furniture(text) {
  const rows = text.split('\n'), at = new Map();
  rows.forEach((row, i) => { if (!row) return; const f = row.split('\t'), t = f.slice(5).join('\t').trim(); if (!t) return;
    const k = f[0] + '|' + Math.round(+f[1]), x = at.get(k) || at.set(k, { p: f[0], top: Math.round(+f[1]), t: [], rows: [] }).get(k); x.t.push(t); x.rows.push(i); });
  const pages = new Map(); at.forEach(x => { x.text = x.t.join(' '); (pages.get(x.p) || pages.set(x.p, []).get(x.p)).push(x); });
  const key = x => x.top + '|' + (/^\d+$/.test(x.text) ? '#' : x.text), groups = new Map();
  pages.forEach(pl => { const tops = pl.map(x => x.top), lo = Math.min(...tops), hi = Math.max(...tops);
    pl.forEach(x => { if (x.top !== lo && x.top !== hi) return; const k = key(x), g = groups.get(k) || groups.set(k, { top: x.top, head: x.top === lo, xs: [], pages: new Set() }).get(k); g.xs.push(x); g.pages.add(x.p); }); });
  const drop = new Set(), all = [...at.values()];
  const many = x => { const g = groups.get(key(x)); return !!g && g.pages.size >= 3; };
  groups.forEach(g => { if (g.pages.size < 3) return;
    if (!all.some(x => (g.head ? x.top < g.top : x.top > g.top) && !many(x))) g.xs.forEach(x => x.rows.forEach(i => drop.add(i))); });
  return drop.size ? rows.filter((r, i) => !drop.has(i)).join('\n') : text;
}
/* Does a line meet a rule's `if`: size (a number or [min, max]), bold, left [min, max], text (a pattern). */
function meets(l, c) {
  const inR = (v, x) => Array.isArray(x) ? v >= x[0] && v <= x[1] : v === x;
  if (c.size != null && !inR(l.size, c.size)) return false;
  if (c.bold != null && l.bold !== c.bold) return false;
  if (c.left != null && !inR(l.left, c.left)) return false;
  if (c.text != null && !new RegExp(c.text).test(l.text)) return false;
  if (c.notText != null && new RegExp(c.notText).test(l.text)) return false;
  return true;
}
const ruleOf = (l, L) => (L.lines || []).find(r => meets(l, r.if || {})) || null;
const fmt = (f, m) => f.replace(/\$(\d)/g, (x, i) => m[+i] || '');

/* read(text, layout) -> { headings: [{ ref, text, depth, kind, parent, levels }], statements: [{ ref, code, text, levels }] }.
   A heading's ref is its ancestors' prefixes then its own text, joined by the layout's `join` (" – "); a year heading's prefix is its
   `prefix` format ("Y$1 "); kind is `skill` (under a `skills` heading), `cite` (statements directly under it) or `group`. */
function read(text, L, levelOrder) {
  const ls = lines(text, L), H = [], ST = [], join = L.join == null ? ' – ' : L.join;
  const begin = L.begin ? new RegExp(L.begin) : null, end = L.end ? new RegExp(L.end) : null, bullet = new RegExp(L.statement.start);
  let on = !begin, stack = [], open = !L.opens, cur = null, last = null, ctx = { levels: L.levels.all || null };
  const close = () => { cur = null; };
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i];
    if (!on) { if (begin.test(l.text) && (L.beginBold == null || l.bold === L.beginBold)) on = true; else continue; }
    if (end && end.test(l.text) && l.bold === (L.endBold == null ? l.bold : L.endBold)) break;
    const r = ruleOf(l, L);
    if (r && r.role === 'skip') continue;
    if (r && r.role === 'open') { open = true; close(); continue; }
    if (r && (r.role === 'close' || r.role === 'aside')) { open = r.role === 'aside' ? open : false; close(); if (r.role === 'aside') stack = stack.filter(h => h.depth < r.depth).concat([{ depth: r.depth, aside: true }]); continue; }
    if (r && (r.role === 'heading' || r.role === 'skills' || r.role === 'context')) {
      /* A heading printed over two lines: the next line by the same rule, just below, is its tail. */
      if (last && last.rule === r && last.line.p === l.p && l.top - last.line.top <= (L.wrapGap || 30) && last.h && !last.h.stmts) {
        last.h.text = norm(/[A-Za-z]-$/.test(last.h.text) ? last.h.text + l.text : last.h.text + ' ' + l.text); last.h.ref = norm(last.h.pre + last.h.text); if (r.prefix) last.h.pfx = fmt(r.prefix, [last.h.text]); last.line = l; continue;
      }
      stack = stack.filter(h => h.depth < r.depth);
      const up = stack.filter(h => !h.aside), listed = up.filter(h => h.list), m = new RegExp((r.if && r.if.text) || '^.*$').exec(l.text) || [l.text];
      const pre = up.map(h => h.pfx).join('');
      const h = { depth: r.depth, text: l.text, pre, ref: norm(pre + l.text), pfx: r.prefix ? fmt(r.prefix, [l.text].concat(m.slice(1))) : '',
        skill: r.role === 'skills' || up.some(x => x.skill), group: r.kind === 'group', list: r.role !== 'context' && r.list !== false,
        parent: listed.length ? listed[listed.length - 1].ref : '', stmts: 0 };
      if (r.role === 'context' && L.levels.year) ctx.levels = m[1] && L.levels.year[m[1]] ? [L.levels.year[m[1]]] : null;
      stack.push(h); if (h.list) H.push(h);
      last = { rule: r, line: l, h }; close(); open = !L.opens; continue;
    }
    last = null;
    const top = stack.filter(h => !h.aside && h.list), head = top.length ? top[top.length - 1] : null;
    if (!head || head.skill || head.group || stack.length && stack[stack.length - 1].aside || !open) continue;
    const bm = bullet.exec(l.text);
    if (bm) {
      const lv = (L.levels.bold && l.wordsBold) ? L.levels.bold : ctx.levels;
      cur = { ref: head.ref, num: bm[1] || '', text: norm(l.text.slice(bm[0].length)), left: l.left, levels: lv, allBold: l.wordsBold, anyBold: l.someBold };
      cur.h = head; head.stmts++; ST.push(cur); continue;
    }
    /* a statement's later lines sit right of its start, or (`statement.flush`: a numbered paragraph, GCSE geography) at its start's left */
    if (cur && (l.left > cur.left + 3 || (L.statement.flush && l.left >= cur.left - 3))) {
      cur.text = norm(cur.text + ' ' + l.text);
      if (L.levels.bold) { cur.anyBold = cur.anyBold || l.someBold; cur.allBold = cur.allBold && (l.wordsBold || !/[A-Za-z]/.test(l.text)); cur.levels = cur.allBold ? L.levels.bold : ctx.levels; }
    }
  }
  /* Statement codes: the layout's strand letter of the statement's top heading, then its number (GCSE maths N1). */
  ST.forEach(s => {
    if (L.statement.code && s.num) { const strand = s.ref.split(join)[0]; const c = (L.statement.code[strand] || ''); s.code = c ? c + s.num : ''; }
    s.levels = order(s.levels || [], levelOrder);
  });
  H.forEach(h => {
    h.kind = h.skill ? 'skill' : (h.stmts && !h.group ? 'cite' : 'group');
    h.levels = order([].concat(...ST.filter(s => s.ref === h.ref).map(s => s.levels)), levelOrder);
  });
  const heads = H.map(h => ({ ref: h.ref, text: h.text, depth: h.depth, kind: h.kind, parent: h.parent || '', levels: h.levels }));
  const stmts = ST.map(s => { const o = { ref: s.ref, text: once(s.text), levels: s.levels }; if (s.code) o.code = s.code; if (L.levels.bold && s.anyBold && !s.allBold) o.part = L.levels.bold[0]; return o; });
  return { headings: heads, statements: stmts };
}
const order = (a, lv) => { const u = [...new Set(a)]; return lv ? lv.filter(x => u.includes(x)).concat(u.filter(x => !lv.includes(x)).sort()) : u.sort(); };

/* EVERY SOURCE OF A COUNTRY, read: { <subject>: { <doc>: reading } }, in the manifest's order. */
function readAll(country, opt) {
  opt = opt || {};
  const M = opt.manifest || manifest(country), LY = opt.layouts || layouts(country), out = {};
  Object.keys(M.docs).forEach(k => {
    const d = M.docs[k], L = LY.layouts[d.layout];
    if (!L) throw new Error('spec-read: ' + k + ' names layout ' + d.layout + ', which the manifest layouts do not have');
    const text = opt.text && opt.text[k] != null ? opt.text[k] : sourceText(country, d.file);
    (out[d.subject] = out[d.subject] || {})[d.doc] = read(text, L, LY.levels && LY.levels[d.subject]);
  });
  return out;
}

/* THE HEADINGS FILE (<country>/sources/manifest.json `headings`), from the readings: per subject, per document, cite / groups / skills as printed. A year
   document's group is a section's heading itself, every year it appears (the layout's `groupText`). */
function headingsFile(country, R, about) {
  const LY = layouts(country), M = manifest(country), out = { about };
  Object.keys(R).forEach(sub => {
    out[sub] = {};
    Object.keys(R[sub]).forEach(doc => {
      const r = R[sub][doc], key = Object.keys(M.docs).find(k => M.docs[k].subject === sub && M.docs[k].doc === doc), L = LY.layouts[M.docs[key].layout];
      const cite = [], groups = [], skills = [], add = (a, x) => { if (!a.includes(x)) a.push(x); };
      r.headings.forEach(h => {
        if (h.kind === 'skill') add(skills, h.ref);
        else if (h.kind === 'cite') { add(cite, h.ref); if (L.groupText) add(groups, h.text); }
        else add(groups, h.ref);
      });
      out[sub][doc] = { cite, groups, skills };
    });
  });
  return out;
}

function run() { return require('./spec-tree.js').run(); }
module.exports = { run, read, readAll, lines, linesAll, furniture, headingsFile, countries, manifest, layouts, sourceText, sha, DIR, SRC };
main(module, () => {
  const a = process.argv.slice(2);
  if (a[0] === '--dump') { const R = readAll(a[1] || 'uk'); console.log(JSON.stringify(a[2] ? R[a[2]][a[3]] : R, null, 1)); return; }
  return run();
});
