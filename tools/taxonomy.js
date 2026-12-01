#!/usr/bin/env node
/* @step fast — the one-taxonomy check (rule 1.75, owner 21 Nov): data/settings/taxonomy.json -> js/find-finder.js TAXONOMY; a History paper or topic part outside it, or a subject case in the engine, fails the build */
/* @family. — tools/taxonomy.js THE ONE-TAXONOMY CHECK (rule 1.75, owner 21 Nov: ONE LIBRARY SHAPE BY TAXONOMY; unify batch 3 job L).
   Each subject's levels live in data/settings/taxonomy.json; this writes them into js/find-finder.js (TAXONOMY), whose one engine
   `taxonomyRead_` reads them. A child would notice a paper or card no menu reaches, so this fails the build if a History past paper
   (data/questions.json) names a board, level, spec or component outside the taxonomy, a History topic holds a part outside it, the
   boards leave the order AQA, Edexcel, OCR, or a subject case (a quoted subject name, HTOP_PARTS, a hand histKind/histPart reader)
   comes back in the Find/library code. tools/build.js runs it before the bundle. because: derived */
'use strict';
const SD = require('./lib/site-data.js');
const fs = require('fs'), path = require('path');
const { ROOT, S, blockInto, writeIfChanged, main } = require('./lib/gen.js');
const TAX_FILE = path.join(ROOT, 'data/settings/taxonomy.json');
const ENGINE = 'js/find-finder.js';
const WATCHED = ['js/history-topics.js', 'js/find-history.js', ENGINE];
const BLOCK_RE = /(\/\* TAXONOMY:start[^\n]*\n)[\s\S]*?(\/\* TAXONOMY:end \*\/)/;
const BOARD_ORDER = ['AQA', 'Edexcel', 'OCR'];

function taxonomy() { const t = JSON.parse(fs.readFileSync(TAX_FILE, 'utf8')); delete t._note; return t; }

const VIEW_FILE = path.join(ROOT, 'data/settings/views/uk.json');
function viewTrees() {
  const v = JSON.parse(fs.readFileSync(VIEW_FILE, 'utf8')).subjects || {}, o = {};
  Object.keys(v).forEach(s => { o[s] = {}; v[s].forEach(r => { o[s][r.id] = [r.name, r.heading || '']; }); });
  return o;
}
function derivedTopics() {
  const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/concepts.json'), 'utf8')).concepts, rows = JSON.parse(fs.readFileSync(VIEW_FILE, 'utf8')).subjects.maths;
  const p = [], key = {}, of = {}, R = {}; rows.forEach(r => { R[r.id] = r; });
  C.forEach(c => { const v = [c.rests || [], c.under || []], k = JSON.stringify(v); if (key[k] == null) { key[k] = p.length; p.push(v); } of[c.id] = key[k]; });
  const n = {}; rows.forEach(r => { const ix = [...new Set((r.concepts || []).map(c => of[c]).filter(i => i != null))]; if (ix.length) n[r.id] = ix; });
  const strand = id => { let r = R[id]; while (r && r.heading && R[r.heading]) r = R[r.heading]; return r ? r.name : ''; };
  const tally = {}; C.forEach(c => (c.statements || []).forEach(s => (c.rests || []).forEach(top => { const st = strand(s.replace(/^uk:/, '')); if (top && st) { const m = tally[top] = tally[top] || {}; m[st] = (m[st] || 0) + 1; } })));
  const uk = {}; Object.keys(tally).sort().forEach(top => { uk[top] = Object.keys(tally[top]).sort((a, b) => tally[top][b] - tally[top][a] || (a < b ? -1 : 1))[0]; });
  /* THE NEEDS ORDER (owner 30 Nov): every name Find shows at a topic level, in the web's order (tools/concept-web.js `order`), never by count */
  const ord = {}; C.forEach(c => { const nm = c.label || c.name; if (c.order != null && ord[nm] == null) ord[nm] = c.order; });
  ord['Not yet linked'] = C.length;
  return { p, n, uk, ord };
}
/* THE ENGINE GETS THE LEVELS, NOT A SUBJECT'S IDEA REPORT (Maths.ideas, tools/lib/ideas.js): that is build-time data, checked by tools/one-idea.js. */
function write(t) {
  t = JSON.parse(JSON.stringify(t));
  Object.keys(t).forEach(k => { if (t[k]) delete t[k].ideas; });
  /* FIND SWITCHES TO THE VIEW (docs/concept-web.md; owner, 29 Nov): a subject's topic tree is its concept-web country view's rows (id -> [name, heading]),
     data/settings/views/uk.json, never taxonomy.json's stored copy; Find's Topic and the levels below it are read off it. */
  const view = viewTrees();
  Object.keys(t).forEach(k => { if (t[k] && t[k].dfe && view[k.toLowerCase()]) t[k].dfe = view[k.toLowerCase()]; });
  /* FIND'S TOPICS ARE DERIVED (owner, 29 Nov): `topics` = { p: [rests, under] tag lists (tools/concept-web.js topicTags), n: view node id -> p
     indexes, uk: top topic -> the UK strand most of its statements sit in, a label beside the derived name, never the structure }. */
  Object.keys(t).forEach(k => { if (t[k] && t[k].dfe && k === 'Maths') t[k].topics = derivedTopics(); });
  /* THE BULK IS DATA, NOT CODE (1 Dec: 300 KB of it rode in bundle/later.js): each subject's `dfe`, `ideaNames` and `topics` go to
     data/taxonomy-bulk.json, fetched with the library index (library.js `taxonomyBulk_`); the engine keeps the shape. Built on deploy. */
  const BULK = ['dfe', 'ideaNames', 'topics'], bulk = {};
  Object.keys(t).forEach(k => BULK.forEach(f => { if (t[k] && t[k][f] !== undefined) { (bulk[k] = bulk[k] || {})[f] = t[k][f]; delete t[k][f]; } }));
  fs.writeFileSync(path.join(ROOT, 'data/taxonomy-bulk.json'), JSON.stringify(bulk));
  const file = path.join(ROOT, ENGINE), src = fs.readFileSync(file, 'utf8');
  writeIfChanged(file, blockInto(src, '/* TAXONOMY:start', '/* TAXONOMY:end */', 'const TAXONOMY = ' + JSON.stringify(t) + ';\n',
    () => { throw new Error('taxonomy: no TAXONOMY block in ' + ENGINE); }));
}

function paperProblems(t, rows) {
  const bad = [];
  Object.keys(t).forEach(subj => {
    const T = t[subj], Q = T.questions;
    if (!Q) return;
    const boards = Q.boards.map(b => b.board), known = boards.filter(b => BOARD_ORDER.includes(b));
    if (known.join() !== BOARD_ORDER.filter(b => known.includes(b)).join()) bad.push(subj + ': boards out of order (AQA, Edexcel, OCR): ' + boards.join(', '));
    const specs = {};
    Q.boards.forEach(b => b.specs.forEach(s => { specs[b.board + '|' + s.code] = { level: s.level, comps: new Set(s.components.map(c => c.code)) }; }));
    rows.filter(d => d && d.subject === T.subject && d.kind === 'document' && S(d.active) === 'True').forEach(d => {
      const code = S(d.spec_code), s = specs[S(d.exam_board) + '|' + code.split('/')[0]];
      if (!s) bad.push(d.row_id + ': board/spec ' + d.exam_board + ' ' + code + ' not in the taxonomy');
      else if (s.level !== S(d.level)) bad.push(d.row_id + ': level ' + d.level + ' is not the spec\'s ' + s.level);
      else if (!s.comps.has(code)) bad.push(d.row_id + ': component ' + code + ' not in the taxonomy');
    });
  });
  return bad;
}

function topicProblems(t) {
  const bad = [], H = t.History;
  if (!H || !H.library) return ['History: no library levels in the taxonomy'];
  const dir = path.join(ROOT, 'data/library/history'), parts = H.library.parts;
  JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).forEach(id => {
    const top = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
    if (top.timeline && !parts.timeline) bad.push('history topic ' + id + ': a timeline, but no timeline part');
    Object.keys(top).filter(k => Array.isArray(top[k]) && k !== 'spec' && !parts[k]).forEach(k => bad.push('history topic ' + id + ': part "' + k + '" not in the taxonomy'));
  });
  return bad;
}

/* NO SUBJECT CASE IN THE ENGINE: a subject's name reaches the code only through TAXONOMY. */
function codeProblems(t, read) {
  const bad = [], subjects = Object.keys(t).map(k => t[k].subject);
  WATCHED.forEach(f => {
    read(f).replace(BLOCK_RE, '').split('\n').forEach((line, i) => {
      if (/^\s*(\/\*|\*)/.test(line)) return;
      subjects.forEach(s => { if (line.includes("'" + s + "'") || line.includes('"' + s + '"')) bad.push(f + ':' + (i + 1) + ': subject "' + s + '" named in code'); });
      if (/HTOP_PARTS|^\s*hist(Kind|Part)\s*:\s*\{\s*of:/.test(line)) bad.push(f + ':' + (i + 1) + ': a hand-built history level');
    });
  });
  return bad;
}

function run() {
  const t = taxonomy();
  write(t);
  const rows = SD.questions();
  const bad = [].concat(paperProblems(t, rows), topicProblems(t), codeProblems(t, f => fs.readFileSync(path.join(ROOT, f), 'utf8')));
  const papers = rows.filter(d => d && d.subject === 'History' && d.kind === 'document' && S(d.active) === 'True').length;
  if (bad.length) { console.error('taxonomy: ' + bad.length + ' problem(s):\n  ' + bad.slice(0, 40).join('\n  ')); throw new Error('taxonomy check failed'); }
  console.log('taxonomy: ' + Object.keys(t).length + ' subject(s) as data; ' + papers + ' History papers and every topic part inside it; no subject case in the engine');
}
module.exports = { run, paperProblems, topicProblems, codeProblems, taxonomy };
main(module, run);
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/taxonomy.json", "data/settings/views/*.json", "data/settings/concepts.json", "data/library/history/**"], "writes": ["js/find-finder.js#taxonomy", "data/taxonomy-bulk.json"]};
