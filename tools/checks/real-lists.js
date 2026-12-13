/* @family. — tools/checks/real-lists.js ONE VALUE IS ONE VALUE (owner, 13 Dec: Science › KS2 › Question offered the paper "KS1, Animals,
   including humans": the paper's name was cut at its commas, so every paper of that name answered one value "Animals", the KS1 ones too).
   A detail that holds several values is an array end to end (data/settings/schema.json `list`, tools/lib/schema.js listFields: the library
   build, tools/lib/clean.js lists; the Ledger, backend LIST_FIELDS and job lists-real-13dec), and nothing after splits a value at commas:
     (1) no reader in the site, the backend or the library build splits a detail at commas: a split on "," beside a list detail's name or in
         the facet readers (js/shell.js facetRead_, schoolWords_, the value counter); the one reader of the committed files' comma text is
         tools/lib/clean.js lists;
     (2) the KS2 case: the facet reader answers "Animals, including humans" as one value, a list each of its items, a record's own topics
         their first; the library build sends a KS1 and a KS2 paper of that name with levels and topics as arrays, the idea's comma kept.
   Planted: facetRead_ splitting a string at commas again; the build joining topics. because: should.once+word:word */
'use strict';
const vm = require('vm'), path = require('path');
const SCAN = f => (/^js\/[^/]+\.js$/.test(f) && !/^js\/(kinds|settings|core|topic-order|shared)\.js$/.test(f)) || (f.indexOf('backend/') === 0 && f.slice(-3) === '.gs' && !/^backend\/(access-job-|cards-gen|00-gen|constants)/.test(f)) || /^tools\/(split-library|lib\/topic-of|lib\/clean)\.js$/.test(f);
/* STILL TO GO, A RATCHET (may only go down): person-list-13dec made a task's person_id a declared list and a quote's subjects, dates and
   slots go as arrays; left: a lesson's `subject` stored as one comma string ("Maths, Physics", schema `word`) cut for its price
   (backend/post-booking.gs lessonPrice_) until a job makes it a list. */
const DEBT = { 'backend/post-booking.gs': 1 };
const SPLIT = /\.split\(\s*(?:','|", ?"|', '|\/[^/]*,[^/]*\/[a-z]*)\s*\)/;
function run(read, tracked, plant) {
  const out = [], txt = f => { let t = read(f); if (plant && plant.file === f) { if (t.indexOf(plant.from) === -1) return t; t = t.replace(plant.from, plant.to); } return t; };
  const names = require('../lib/schema.js').listFields().concat(['sharedWith']);
  /* beside a list detail's name, in a facet reader, or a person's id or a quote's subjects and slots (a task's people, a quote's
     parts: carried as lists end to end); the readers learn.js itemSetOf_, shared-levels.js levelsIn_ and shared-time.js taskOverlap_ */
  const nameRe = new RegExp('\\b(' + names.join('|') + '|pidOf_|pidsOf_|subjects?|slots|slotCodes|levelsIn_|itemSetOf_|taskOverlap_)\\b|facetRead_|schoolWords_|x\\[f\\.field\\]|x\\[facetCol_');
  /* (1) the readers */
  tracked.filter(SCAN).forEach(f => { const lines = txt(f).split('\n'); let inRead = false;
    lines.forEach((l, i) => { if (/^const facetRead_ = /.test(l)) inRead = true; else if (inRead && /^const /.test(l)) inRead = false;
      if (f === 'tools/lib/clean.js' && /^\s*has\.forEach\(k => \{ const v = k === 'topics'/.test(l)) return; /* the one reader of the committed comma text */
      if (f === 'js/shared-levels.js' && /^const levelAtoms_ = /.test(l)) return; /* its twin for levels: the committed text, never a list */
      if (/^\s*(\/\*|\*)/.test(l)) return;
      if (SPLIT.test(l) && (inRead || nameRe.test(l.slice(Math.max(0, l.search(SPLIT) - 160), l.search(SPLIT))))) out.push(f + ':' + (i + 1) + ' splits a detail at commas: ' + l.trim().slice(0, 140)); }); });
  { const by = {}; out.splice(0).forEach(x => { const f = x.split(':')[0]; (by[f] = by[f] || []).push(x); });
    Object.keys(by).forEach(f => { if (by[f].length > (DEBT[f] || 0)) by[f].forEach(x => out.push(x)); }); }
  /* (2a) the facet reader, as the page runs it */
  const sh = txt('js/shell.js'), a = sh.indexOf('const facetRead_ = '), b = sh.indexOf('\nconst ', a + 10);
  if (a < 0 || b < 0) out.push('js/shell.js has no facetRead_ to test');
  else { const ctx = { subjectSplit_: x => ({ subject: x.subject }) }; vm.createContext(ctx); vm.runInContext(sh.slice(a, b) + '\nthis.facetRead_ = facetRead_;', ctx);
    const R = (f, w, c) => JSON.stringify(Array.from(ctx.facetRead_(f, w, c)));
    const cases = [[[{ field: 'paperId' }, 'Animals, including humans'], ['Animals, including humans']],
      [[{ field: 'level' }, ['KS1', 'KS2']], ['KS1', 'KS2']],
      [[{ field: 'topic', primary: true }, ['Forces', 'Motion'], 'topics'], ['Forces']],
      [[{ field: 'topic', primary: true }, ['Forces', 'Animals, including humans'], 'topic'], ['Forces', 'Animals, including humans']]];
    cases.forEach(([args, want]) => { const got = R(...args); if (got !== JSON.stringify(want)) out.push('facetRead_ answers ' + JSON.stringify(args[1]) + ' as ' + got + ', not ' + JSON.stringify(want)); }); }
  /* (2b) the library build: two papers of one name, KS1 and KS2, and an idea whose name holds a comma */
  if (!plant || plant.file !== 'js/shell.js') {
    const L = require('../split-library.js'), C = require('../lib/clean.js');
    const rows = C.rows([{ row_id: 'D-P1', paper_id: 'P1', kind: 'document', name: 'Animals, including humans', subject: 'Science', key_stage: 'KS1', band_type: 'stage', band_value: 'KS1', company: '@family', active: 'True' },
      { row_id: 'D-P2', paper_id: 'P2', kind: 'document', name: 'Animals, including humans', subject: 'Science', key_stage: 'KS2, KS3', band_type: 'stage', band_value: 'KS2', company: '@family', active: 'True' },
      { row_id: 'Q-P1-1', paper_id: 'P1', kind: 'question', idea_id: 'i1', active: 'True' }, { row_id: 'Q-P2-1', paper_id: 'P2', kind: 'question', topics: 'Forces, Motion', active: 'True' }]).rows;
    const s = (plant && plant.build ? plant.build : x => x)(L.split(rows, {}, { sc: { ideaNames: { i1: 'Animals, including humans' } } }));
    const card = id => s.cards.find(c => c.paper_id === id) || {}, q = id => [].concat(...Object.values(s.slices).map(x => x.rows)).find(r => r.row_id === id) || {};
    const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) out.push('the build sends ' + what + ' as ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); };
    is('the KS1 paper\'s level', card('P1').level, ['KS1']); is('a two-stage paper\'s key stage', card('P2').key_stage, ['KS2', 'KS3']);
    is('a question\'s idea with a comma', q('Q-P1-1').topics, ['Animals, including humans']); is('a question\'s topics', q('Q-P2-1').topics, ['Forces', 'Motion']);
    is('the topics papers are about', s.topics, ['Animals, including humans', 'Forces']);
  }
  return out;
}
module.exports = { run, fail: 'a detail is split at commas, or a list leaves the build as a string', pass: 'every list detail an array; no reader splits a value at commas; "Animals, including humans" one value',
  breaks: [{ what: 'the people line splitting a task\'s person_id again', file: 'js/view.js', from: "people: listOf_(x.person_id),", to: "people: String(x.person_id || '').split(',').map(s => s.trim()).filter(Boolean)," },
    { what: 'facetRead_ splitting a string at commas', file: 'js/shell.js', from: "const l = (Array.isArray(w) ? w : [typeof w === 'string' ? w.trim() : w])", to: "const l = (Array.isArray(w) ? w : typeof w === 'string' ? w.split(',').map(t => t.trim()) : [w])" },
    { what: 'the build joining a question\'s topics', build: s => { Object.values(s.slices).forEach(x => x.rows.forEach(r => { if (Array.isArray(r.topics)) r.topics = r.topics.join(', '); })); return s; } }] };
if (require.main === module) {
  const fs = require('fs'), ROOT = path.join(__dirname, '../..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tr = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const f = run(rd, tr, null); f.forEach(x => console.error('real-lists: ' + x));
  module.exports.breaks.forEach(b => { if (!run(rd, tr, b).length) console.error('real-lists: a planted break was not caught: ' + b.what); });
  console.log('real-lists: ' + (f.length ? 'FAIL (' + f.length + ')' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
