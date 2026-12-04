#!/usr/bin/env node
/* @step — data/settings/qgen.json + every data/settings/curriculum/<country>/<subject>.json -> data/questions.json: each mapped template's ladder (one question per complexity level, to its top) as @family questions, one set per country sub-topic (owner 25 Nov), words in data-private; first, so every later step sees them */
/* @family. — tools/gen-questions.js THE GENERATED QUESTIONS, WRITTEN (owner, 25 Nov: "generated questions are first-class @family questions").
   data/settings/qgen.json and every country file data/settings/curriculum/<country>/<subject>.json -> data/questions.json: each bound
   template's ladder (tools/lib/qgen.js emit) as ordinary rows, one @family question set per country sub-topic (P-FAM-GEN-*), the words in data-private/questions.json where this machine has it.
   A pure function of the two tables: run twice, nothing changes; edit a template or its node and its questions get new ids; revert and the
   old ids come back. A question no longer made stays, inactive (and its words stay), so an answer saved under it keeps what the child saw.
   Run first by tools/build.js; held by tools/one-gen.js. because: word:derive (least work: code does it, not a person) */
'use strict';
const fs = require('fs');
const { main } = require('./lib/gen.js');
const L = require('./lib/lib-full.js');
const IM = require('./lib/import.js');
const QG = require('./lib/qgen.js');

const mine = r => String(r.paper_id || '').startsWith(QG.SET_PREFIX);

/* THE FILE'S ROWS WITH THE GENERATED ONES PUT AFRESH: the rest untouched and in place, then the sets, then any old question kept inactive. */
function merged(rows, made) {
  const now = new Set(made.map(r => r.row_id));
  const old = rows.filter(r => mine(r) && !now.has(r.row_id)).map(r => Object.assign({}, r, { active: 'False' }));
  return rows.filter(r => !mine(r)).concat(made, old);
}

/* THE WORDS OF EACH ACTIVE SET (owner 30 Nov, S2): computed from the templates, one public file a set, data/gen/<set>.json; never stored in the
   library. An id no longer made leaves its file: its last words go to data-private first (where this machine has it), to be imported like any
   kept question, so a saved answer still shows what the child saw. */
const path = require('path');
const GEN_DIR = path.join(__dirname, '..', 'data', 'gen');
function writeSets(rows, words) {
  const by = {};
  rows.filter(r => r.kind === 'question').forEach(r => { (by[r.paper_id] = by[r.paper_id] || {})[r.row_id] = words[r.row_id]; });
  if (!fs.existsSync(GEN_DIR)) fs.mkdirSync(GEN_DIR, { recursive: true });
  const old = {};
  fs.readdirSync(GEN_DIR).filter(f => f.endsWith('.json')).forEach(f => { try { Object.assign(old, JSON.parse(fs.readFileSync(path.join(GEN_DIR, f), 'utf8'))); } catch (e) { /* a broken file is rewritten */ } });
  let n = 0;
  Object.keys(by).forEach(pid => {
    const f = path.join(GEN_DIR, pid + '.json'), txt = JSON.stringify(by[pid]) + '\n';
    if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== txt) { fs.writeFileSync(f, txt); n++; }
  });
  fs.readdirSync(GEN_DIR).filter(f => f.endsWith('.json') && !by[f.slice(0, -5)]).forEach(f => { fs.unlinkSync(path.join(GEN_DIR, f)); n++; });
  const left = {}; Object.keys(old).filter(id => !(id in words)).forEach(id => { left[id] = old[id]; });
  return { n, left };
}

function run() {
  const q = IM.cards('questions'), e = QG.emit(undefined, undefined, q.rows);
  e.rows.forEach(r => { if (r.kind === 'question') delete r.lib_pending; });   /* its words are always here */
  const rows = merged(q.rows, e.rows);
  const before = JSON.stringify(q.rows), after = JSON.stringify(rows);
  if (before !== after) IM.writeCards('questions', rows, q.style);
  const sets = writeSets(e.rows, e.words);
  let wrote = 0;
  if (!L.ABSENT && fs.existsSync(L.privatePath('questions'))) {
    /* only an id no longer made keeps stored words; an active generated id's are made, so none are stored for it */
    const words = IM.words('questions');
    Object.keys(sets.left).forEach(id => { if (!words[id]) { words[id] = sets.left[id]; wrote++; } });
    Object.keys(e.words).forEach(id => { if (words[id]) { delete words[id]; wrote++; } });
    if (wrote) IM.writeWords('questions', words);
  }
  const qs = e.rows.filter(r => r.kind === 'question');
  console.log('gen-questions: ' + qs.length + ' generated questions in ' + (e.rows.length - qs.length) + ' @family sets, '
    + rows.filter(r => mine(r) && r.active === 'False' && r.kind === 'question').length + ' older one(s) kept inactive; '
    + (before === after ? 'data/questions.json unchanged' : 'data/questions.json written') + ', ' + sets.n + ' set file(s) written' + (wrote ? ', ' + wrote + ' private word entr(ies) changed' : ''));
}

main(module, run);
module.exports = { run, merged, mine };
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/qgen.json", "data/settings/qgen-derived.json", "data/settings/qgen-ranges.json", "data/settings/qgen-english.json", "data/settings/qgen-facts.json", "data/settings/curriculum/*/*.json", "!data/settings/curriculum/*/headings.json"], "writes": ["data/questions.json#gen", "data/gen/*.json", "data-private/questions.json#gen"]};
