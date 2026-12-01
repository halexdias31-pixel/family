#!/usr/bin/env node
/* @step fast — data/questions.json + data/question-status.json -> data/q/index.json and one slice per subject/level/source (1 Dec: a screen downloads only what it shows) */
/* @family. — tools/split-library.js A SCREEN DOWNLOADS ONLY WHAT IT SHOWS (1 Dec, the 27 MB file on the owner's iPhone): data/questions.json and
   data/question-status.json -> data/q/index.json (every paper's card, the papers that hold questions, and one entry per slice) and one file per
   slice, data/q/<subject>/<level>/<source>.json, with that slice's question rows and their status. A slice is Find's own first facets read off the
   row's paper card (subject, level, source = exam board, else company, else @family); never a hand list. Built on deploy, not committed. because: derived */
'use strict';
const fs = require('fs'), path = require('path');
/* WHERE THE INDEX GOES: the question kind's own fact (kinds.json question `sheet.lib.slices`), which the page reads too; the slices sit beside it. */
const ROOT = path.join(__dirname, '..');
const INDEX = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/kinds/question.json'), 'utf8')).sheet.lib.slices;
const OUT = path.join(ROOT, path.dirname(INDEX)), REL = path.dirname(INDEX) + '/';
const slug = s => String(s == null || s === '' ? 'any' : s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'any';
/* THE FACETS A SLICE IS CUT BY, read off a card: the client reads the same names from index.json, so the two never drift. */
const FACETS = { subject: c => c.subject || '', level: c => c.level || c.band_value || '', source: c => c.exam_board || c.company || '@family' };
function split(rows, status) {
  const cards = new Map(), slices = {}, held = new Set();
  rows.forEach(r => { if (r && r.kind === 'document') cards.set(r.paper_id, r); });
  rows.forEach(r => {
    if (!r || r.kind === 'document') return;
    const c = cards.get(r.paper_id) || {};
    const f = Object.fromEntries(Object.entries(FACETS).map(([k, of]) => [k, String(of(c))]));
    const key = [f.subject, f.level, f.source].map(slug).join('/');
    const s = slices[key] || (slices[key] = Object.assign({ file: REL + key + '.json', rows: [], status: {} }, f));
    s.rows.push(r);
    if (status[r.row_id]) s.status[r.row_id] = status[r.row_id];
    if (String(r.active) === 'True' && r.kind === 'question') held.add(r.paper_id);
  });
  return { cards: [...cards.values()], held: [...held].sort(), slices };
}
function run() {
  const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8'));
  let status = {}; try { status = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/question-status.json'), 'utf8')).status || {}; } catch (e) { /* none yet */ }
  const { cards, held, slices } = split(rows, status);
  fs.rmSync(OUT, { recursive: true, force: true });
  const index = { cards, held, slices: [] };
  Object.values(slices).forEach(s => {
    const body = JSON.stringify({ rows: s.rows, status: s.status });
    fs.mkdirSync(path.dirname(path.join(ROOT, s.file)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, s.file), body);
    index.slices.push({ file: s.file, subject: s.subject, level: s.level, source: s.source, n: s.rows.length, bytes: body.length });
  });
  index.slices.sort((a, b) => a.file < b.file ? -1 : 1);
  /* THE TEXTBOOKS' ANIMATIONS (1.8 MB of SVG, 1 Dec) go to one file per book, data/q/tb/<book>.json, fetched when a chapter is opened;
     the rows the boot reads keep everything else (data/q/textbooks.json, named in index.slim so the client reads it there). */
  const tb = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/textbooks.json'), 'utf8')), svg = {};
  const slim = tb.map(r => {
    if (!r || !r.anim || !r.html) return r;
    const b = String(r.book_id).trim(), f = 'data/q/tb/' + slug(b) + '.json';
    (svg[f] = svg[f] || {})[String(r.anim).trim()] = r.html;
    return Object.assign({}, r, { html: '', svg_in: f, svg_is: /^\s*<svg class="sa[ "]/.test(r.html) });
  });
  fs.mkdirSync(path.join(OUT, 'tb'), { recursive: true });
  Object.entries(svg).forEach(([f, m]) => fs.writeFileSync(path.join(ROOT, f), JSON.stringify(m)));
  fs.writeFileSync(path.join(OUT, 'textbooks.json'), JSON.stringify(slim));
  index.slim = { textbooks: REL + 'textbooks.json' };
  /* EACH PAPER'S SLICE (its place in index.slices) and, for a generated set, the file of its words (tools/gen-questions.js, data/gen/<set>.json),
     so the page finds both by the paper's id and never works out a path itself. */
  const at = {};
  index.slices.forEach((s, i) => { (slices[s.file.slice(REL.length, -5)] || { rows: [] }).rows.forEach(r => { at[r.paper_id] = i; }); });
  index.at = at;
  const genDir = path.join(ROOT, 'data/gen');
  index.gen = Object.fromEntries((fs.existsSync(genDir) ? fs.readdirSync(genDir) : []).filter(f => /\.json$/.test(f)).map(f => [f.slice(0, -5), 'data/gen/' + f]));
  fs.writeFileSync(path.join(ROOT, INDEX), JSON.stringify(index));
  const big = index.slices.reduce((m, s) => Math.max(m, s.bytes), 0);
  console.log('split-library: ' + index.slices.length + ' slices, index ' + (fs.statSync(path.join(ROOT, INDEX)).size >> 10) + ' KB, largest slice ' + (big >> 10) + ' KB');
}
module.exports = { run, split, FACETS, slug };
module.exports.io = { reads: ['data/questions.json', 'data/question-status.json', 'data/textbooks.json', 'data/settings/kinds/question.json', 'data/gen/*.json'], writes: ['data/q/**'] };
if (require.main === module) run();
