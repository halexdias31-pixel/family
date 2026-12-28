/* @family. — tools/lib/columns-paper.js A PAPER SET IN COLUMNS, ITS ANSWERS A KEY OF LETTERS (owner, 26 Dec: Brazil's papers through the one
   importer; any board with the same traits reuses this, chosen by data, never by its name). A source whose `read.layout` is "columns"
   (data/settings/settings.json contentSources) is read here instead of by the number-at-the-margin reader (tools/gen/paper-pdfs.js read):
     the question paper  by position (tools/columns-paper.py): each column top to bottom, each question from its number to the next, its
                         figures cut as pictures and set where they are printed, and, with `ocr: "merge"`, every line the text layer lacks
                         (text drawn as outlines) taken from the OCR where it reads sure. A line it can not read sure is left as the
                         placeholder the site already withholds (js/shared-lost.js LEARN_LOST_MARK_), so a question is never shown short;
     the answer key      read from the scheme's text by `read.key`, a pattern whose groups `q` (the question's number) and `a` (its answer,
                         a letter of its choices) say each answer ("QUESTÃO 1 – ALTERNATIVA A");
     the marks           `read.marks`, what each question is worth (every question the same: an olympiad's one point);
     a withdrawn one     `read.void`, a pattern for a key entry that withdraws its question (ENEM's "Anulado"): the question is withheld,
                         its words the placeholder the site withholds for, its key empty, never marked;
     the run             `read.first` its first number (ENEM's day 2 opens at 136), `read.count` how many.
   Out: the parts in the shape read() gives ({ place, id, marks, words, answer, ... }), and the figures kept beside the PDF in the shape the
   figure step reads (<pdf>.figs.json, v 6: tools/gen/paper-pdfs.js sheetFigs), so everything after is the one way every paper goes.
   tools/checks/columns-paper.js holds it, with planted breaks. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
/* THE PLACEHOLDER of a line the reader could not recover: the words the site withholds a question for (js/shared-lost.js LEARN_LOST_MARK_) */
const LOST_LINE = '[MISSING: a line the paper prints as a drawing, not read sure]';

/* the paper read by position, kept beside its PDF (<pdf>.cols.json) so a second run reads the same */
function readPaper(pdf, layout) {
  const keep = pdf + '.cols.json';
  try { const k = JSON.parse(fs.readFileSync(keep, 'utf8')); if (k.v === 9 && k.layout === JSON.stringify(layout)) return k; } catch (e) { /* not read yet */ }
  const lay = pdf + '.layout.json'; fs.writeFileSync(lay, JSON.stringify(layout));
  const r = spawnSync('python3', ['-I', path.join(ROOT, 'tools', 'columns-paper.py'), pdf, lay], { encoding: 'utf8', maxBuffer: Infinity });
  if (r.status) throw new Error('columns-paper: ' + String(r.stderr || '').trim().split('\n').pop());
  const out = Object.assign(JSON.parse(r.stdout), { layout: JSON.stringify(layout) });
  fs.writeFileSync(keep, JSON.stringify(out));
  return out;
}
/* THE KEY: question number -> its answer, from the scheme's text by the layout's pattern (groups q, a) */
function keyOf(text, layout) {
  const out = new Map(); if (!layout.key) return out;
  for (const m of String(text).matchAll(new RegExp(layout.key, 'g'))) { const q = +m.groups.q; if (!out.has(q)) out.set(q, m.groups.a.toUpperCase()); }
  return out;
}
/* A QUESTION'S WORDS: its lines, a line not recovered the placeholder (never silently dropped) */
const wordsOf = Q => Q.lines.concat(Q.withheld.length ? [LOST_LINE] : []).join('\n');
/* THE PLACEHOLDER of a question its board withdrew (`read.void`): withheld, never marked */
const VOID_LINE = '[MISSING: a question the board withdrew from its key, never marked]';
/* the parts, in read()'s shape: one part a question (its place its number), its id by the one scheme (Q-<paper less P->-<number>) */
function parts(paper, key, pid, layout) {
  const base = 'Q-' + pid.replace(/^[PW]-/, '') + '-', marks = +layout.marks || null;
  const voided = Q => !!layout.void && new RegExp(layout.void, 'i').test(key.get(Q.q) || '');
  return paper.questions.map(Q => voided(Q)
    ? { place: String(Q.q), id: base + Q.q, marks, sure: true, swallowed: false, words: Q.lines.concat([VOID_LINE]).join('\n'), answer: '', accept: '', read: true, void: true, withheld: Q.withheld.concat(['withdrawn by the board']) }
    : { place: String(Q.q), id: base + Q.q, marks, sure: true, swallowed: false, words: wordsOf(Q), answer: key.get(Q.q) || '', accept: '', read: true, withheld: Q.withheld });
}
/* read(qpPdf, msPdf, pid, layout, schemeText) -> got (an array of parts, with `facts` and `stems` as read() gives) */
function read(qpPdf, msPdf, pid, layout, schemeText) {
  const paper = readPaper(qpPdf, layout);
  /* the figures where the one figure step reads them (sheetFigs: <pdf>.figs.json, v 6) */
  fs.writeFileSync(qpPdf + '.figs.json', JSON.stringify({ v: 6, columns: true, figs: paper.figs }));
  /* (the scheme's text read once, kept beside it: <ms>.key.txt) */
  const text = schemeText != null ? schemeText : !msPdf ? '' : fs.existsSync(msPdf + '.key.txt') ? fs.readFileSync(msPdf + '.key.txt', 'utf8') : !fs.existsSync(msPdf) ? ''
    : (t => (fs.writeFileSync(msPdf + '.key.txt', t), t))(execFileSync('python3', ['-I', path.join(ROOT, 'tools', 'columns-paper.py'), '--text', msPdf], { encoding: 'utf8', maxBuffer: Infinity }));
  const got = parts(paper, keyOf(text, layout), pid, layout);
  got.facts = {}; got.stems = [];
  /* (the questions read must be the paper's own run, 1 to the last, with a key for each: else nothing of it is made) */
  got.short = got.some((g, i) => +g.place !== (+layout.first || 1) + i) || (layout.count && got.length !== +layout.count);
  return got;
}
module.exports = { read, keyOf, parts, wordsOf, readPaper, LOST_LINE, VOID_LINE };
