#!/usr/bin/env node
/* @step fast — data/settings/qgen.json + every data/curriculum/<country>/<subject>.json -> data/questions.json: each mapped template's fixed ten as @family questions, one set per country sub-topic (owner 25 Nov), words in data-private; first, so every later step sees them */
/* @family. — tools/gen-questions.js THE GENERATED QUESTIONS, WRITTEN (owner, 25 Nov: "generated questions are first-class @family questions").
   data/settings/qgen.json and every country file data/curriculum/<country>/<subject>.json -> data/questions.json: each bound
   template's fixed set (tools/lib/qgen.js emit) as ordinary rows, one @family question set per country sub-topic (P-FAM-GEN-*), the words in data-private/questions.json where this machine has it.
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
/* EVERY QUESTION'S NODES ARE LIVE (29 Dec): a node id that left its tree is an alias of the node now holding its sources (tools/spec-tree.js);
   an id that left with no alias is read as its idea's node (the tree's `ideas`, the tagger's own map, tools/lib/curriculum.js nodesOf), else as the nearest node above it, so no
   question, kept or not, names an id no tree holds. tools/checks/dfe-live.js */
function live(E) {
  const al = {}, ideas = {}, on = new Set();
  (E || require('./lib/curriculum.js').entries()).forEach(e => { const T = e.T || {}; Object.assign(al, T.alias || {}); Object.assign(ideas, T.ideas || {}); (T.nodes || []).forEach(n => on.add(n.id)); });
  /* else the nearest node its id names above it (dfe.sc.p.magnet.fields: dfe.sc.p.magnet), else as it is */
  const up = x => { for (let y = x.replace(/\.[^.]*$/, ''); y.includes('.'); y = y.replace(/\.[^.]*$/, '')) if (on.has(y)) return y; return x; };
  return (d, r) => String(d || '').split(/\s+/).filter(Boolean).map(x => on.has(x) ? x : al[x] || (on.has(ideas[(r || {}).idea_id]) ? ideas[r.idea_id] : up(x))).filter((x, i, a) => a.indexOf(x) === i).join(' ');
}
function merged(rows, made, E) {
  const now = new Set(made.map(r => r.row_id)), to = live(E), fix = r => (r.dfe && to(r.dfe, r) !== r.dfe ? Object.assign({}, r, { dfe: to(r.dfe, r) }) : r);
  const old = rows.filter(r => mine(r) && !now.has(r.row_id)).map(r => fix(Object.assign({}, r, { active: 'False' })));
  return rows.filter(r => !mine(r)).map(fix).concat(made, old);
}

/* THE WORDS OF EACH ACTIVE SET (owner 30 Nov, S2): computed from the templates, one public file a set, data/gen/<set>.json; never stored in the
   library. An id no longer made leaves its file: its last words go to data-private first (where this machine has it), to be imported like any
   kept question, so a saved answer still shows what the child saw. */
const path = require('path');
const GEN_DIR = path.join(__dirname, '..', 'data', 'gen');
function writeSets(rows, words) {
  /* WHAT MARKS A QUESTION GOES APART (owner, 24 Dec: marking happens on the server, no card needs its answer on the phone): each set's key
     fields (tools/lib/public-words.js answerFields, read off the schema) are written to data/gen/keys/<set>.json, which only the backend reads
     (backend/post-marks.gs); data/gen/<set>.json, the words a phone loads, holds none. tools/checks/server-marks.js */
  const KEYS = require('./lib/public-words.js').answerFields(), KEY_DIR = path.join(GEN_DIR, 'keys');
  /* in the key's place, what the phone needs of it (js/shared-mark-one.js markAsks_, the server's own code): the keypad, the pad, can not be marked yet */
  const box = { module: undefined, WORDS_FILE: {} }; require('vm').runInNewContext(['js/shared-lost.js', 'js/shared-marking.js', 'js/mark-draw.js', 'js/shared-mark-one.js'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n') + '\nthis.asks = markAsks_;', box);
  const QA = require('./lib/schema-text.js').object().activities.question.answer;
  const by = {}, keys = {};
  rows.filter(r => r.kind === 'question').forEach(r => { const w = words[r.row_id] || {}, pub = {}, key = {};
    Object.keys(w).forEach(f => { (KEYS.has(f) ? key : pub)[f] = w[f]; }); const asks = box.asks(w, QA); if (asks) pub.asks = asks;
    (by[r.paper_id] = by[r.paper_id] || {})[r.row_id] = pub; if (Object.keys(key).length) (keys[r.paper_id] = keys[r.paper_id] || {})[r.row_id] = key; });
  [GEN_DIR, KEY_DIR].forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); });
  const old = require('./lib/site-data.js').genWords();
  let n = 0;
  const put = (f, o) => { const txt = JSON.stringify(o) + '\n'; if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== txt) { fs.writeFileSync(f, txt); n++; } };
  Object.keys(by).forEach(pid => { put(path.join(GEN_DIR, pid + '.json'), by[pid]); put(path.join(KEY_DIR, pid + '.json'), keys[pid] || {}); });
  [GEN_DIR, KEY_DIR].forEach(d => fs.readdirSync(d).filter(f => f.endsWith('.json') && !by[f.slice(0, -5)]).forEach(f => { fs.unlinkSync(path.join(d, f)); n++; }));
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
module.exports.io = {"reads": ["data/settings/settings.json#qgen", "data/settings/settings.json#qgenDerived", "data/settings/settings.json#qgenFacts", "data/settings/settings.json#qgenRanges", "data/settings/qgen-english.json", "data/settings/settings.json#englishWeb", "data/curriculum/*/*.json", "js/shared-lost.js", "js/shared-marking.js", "js/mark-draw.js", "js/shared-mark-one.js"], "writes": ["data/questions.json#gen", "data/gen/*.json", "data/gen/keys/*.json", "data-private/questions.json#gen"]};
