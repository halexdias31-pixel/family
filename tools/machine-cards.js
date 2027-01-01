#!/usr/bin/env node
/* @step fast — data/machine/cards.json (the minted cards, read from the Ledger by the deploy) -> data/questions.json: each new paper's rows appended */
/* @family. — tools/machine-cards.js NEW PAPERS REACH THE SITE BY THEMSELVES (L11). tools/gen.js (shape paper-pdfs) --words mints the cards of a crawled
   paper no row holds yet (its document row and one row a part, by the one id scheme) and sends them with their words to the Ledger, their
   source (backend/library-machine.gs). The deploy and the papers run (.github/workflows/pages.yml, papers.yml) read them back from it
   (`?cards=machine`) to data/machine/cards.json (git-ignored) before this step. A row is added only when its id is new and its paper holds
   no row: no existing id or row ever changes. No file, nothing done. because: word:derive (least work: code does it, not a person) */
'use strict';
const WHY = require('./lib/status-why.js');
const fs = require('fs'), path = require('path');
const IM = require('./lib/import.js');
const FILE = path.join(__dirname, '..', 'data', 'machine', 'cards.json'), HAS = path.join(__dirname, '..', 'data', 'machine', 'has.json');

/* the file's rows, then each new card whose paper is new and whose id is unused */
function merged(rows, made) {
  const papers = new Set(rows.map(r => r.paper_id)), ids = new Set(rows.map(r => r.row_id));
  /* a set moved whole to its right id (settings questionAliases.papers) is never added again under its old id from a card the Ledger has not moved yet */
  const moved = (require('./lib/one-settings.js').values().questionAliases || {}).papers || {};
  const fresh = made.filter(r => r && typeof r.row_id === 'string' && typeof r.paper_id === 'string' && /^[PW]-/.test(r.paper_id) && !moved[r.paper_id.slice(2)] && !papers.has(r.paper_id) && !ids.has(r.row_id) && ids.add(r.row_id));
  return rows.concat(fresh);
}
/* A HELD CARD'S `lib_has` FOLLOWS THE LEDGER (`?cards=has`, backend/library-machine.gs libMachineHas_): a row whose words are not here keeps a
   `lib_has`; where the Ledger now holds other fields (an import added its key), it says those. Only a row that has `lib_has` (or a question with no words here), only a list the
   Ledger gives that still holds the row's words (`html`), never a word itself. */
/* A QUESTION WITH NO WORDS HERE AND NO lib_has (1 Jan: 115 STA KS1 rows, committed before lib_has, never in the public files, so every phone
   asked the backend for them): it takes the Ledger's list like a held card; a row whose words are here (html, or any shown field) is left. */
const wordless = r => r.kind === 'question' && !['html', 'question_text', 'text', 'stem'].some(f => typeof r[f] === 'string' && /\S/.test(r[f]));
function withHas(rows, has) {
  let n = 0; rows.forEach(r => { if (!r || (!Object.prototype.hasOwnProperty.call(r, 'lib_has') && !wordless(r))) return; const h = has && typeof has[r.row_id] === 'string' ? has[r.row_id].split(/\s+/).filter(t => t && t[0] !== '~').join(' ') : has && has[r.row_id]; /* the names only: what the words say of being shown (~) is not a detail */
    if (typeof h !== 'string' || !/(^| )html( |$)/.test(h) || h === String(r.lib_has || '').trim()) return; r.lib_has = h; n++; });
  return n;
}
/* A WHOLE PAPER READ AS ONE CARD (owner's recording, 20 Dec: "Equation of a line (AQA)" one card "1(a)", 0 of 73, every question run together):
   a paper whose only question row carries all its marks, where that row is a part ("1(a)": a part has fellows), a worksheet's (every sheet
   prints many questions) or more marks than one question holds (over 40). Its rows are set broken for the deploy until the reader makes the
   paper again whole (tools/gen/paper-pdfs.js); an essay paper of one question within 40 marks is left as it is. */
/* A CARD WITH NO WORDS IS NEVER OFFERED (owner, 22 Dec: 396 GL Assessment 11+ cards shown blank): a paper's question whose card names no detail
   holding words (its lib_has empty: the Ledger holds none) and that carries none of its own is lost, whatever else it has; a generated question
   (Q-GEN-, its words made by the site) and a mark scheme's twin (same_as) are not paper words. Pure. */
function noWords(rows) {
  return rows.filter(r => r && r.kind === 'question' && r.active !== 'False' && r.paper_id && !/^Q-GEN-/.test(r.row_id || '') && !r.same_as
    && !String(r.lib_has || '').trim() && !String(r.html || '').trim()).map(r => r.row_id);
}
/* A SHARED START WITH NO WORDS IS NEVER OFFERED (live walk, 1 Jan: STA KS2 2018 Paper 2's starts over Q5 and Q21 and OCR J247 Nov 2020's over
   19c, active cards with no detail holding words, drawn as empty cards; the reader's pack retiring them (tools/gen/paper-pdfs.js heldEmptyStems)
   had not landed): a paper's shared start (kind preamble) whose card names no detail holding words, and carries no words, figure or diagram of
   its own, is set broken for this deploy; it asks nothing, so its paper stays whole (wholeOrNone reads questions only). Pure. */
function emptyStems(rows) {
  /* (a start's `figure` names a diagram a part of its question holds, js/learn.js learnWords_: it draws only where one does; STA KS2 2018 P2's
     start over 21 named "hexagons" and no part of 21 held a diagram) */
  const drawn = new Set(rows.filter(r => r && r.active !== 'False' && /\bdiagram\b/.test(String(r.lib_has || ''))).map(r => r.paper_id + '|' + r.question));
  return rows.filter(r => r && r.kind === 'preamble' && r.active !== 'False' && r.paper_id && !String(r.lib_has || '').trim() && !String(r.html || '').trim() && !(r.figure && drawn.has(r.paper_id + '|' + r.question)) && !r.diagram).map(r => r.row_id);
}
/* A QUESTION WITH NO MARKS TOTAL OR NO SCHEME IS NEVER OFFERED (coordinator, 26 Dec: every deploy red, the live walk met a paper with questions
   with no marks total and no Mark scheme): a question row of a paper with no marks of its own (a shared start, its number's parts beside it, asks
   nothing and is spared), or with no scheme (lib_has `answer`) where its paper's other questions have one; wholeOrNone then withholds the paper */
function noMarksOrScheme(rows) {
  const Q = rows.filter(r => r && r.kind === 'question' && r.active !== 'False' && r.paper_id && /^Q-/.test(r.row_id || '') && !/^Q-GEN-/.test(r.row_id) && !r.same_as);
  const key = r => r.paper_id + '|' + r.question, parts = new Set(Q.filter(r => r.part).map(key)), has = r => /\banswer\b/.test(String(r.lib_has || ''));
  const schemed = new Set(Q.filter(has).map(r => r.paper_id));
  const start = r => !r.part && !(+r.marks > 0) && parts.has(key(r));
  return Q.filter(r => !start(r) && (!(+r.marks > 0) || (schemed.has(r.paper_id) && !has(r)))).map(r => r.row_id);
}
function wholeAsOne(rows) {
  const by = new Map(), total = new Map();
  rows.forEach(r => { if (!r) return; if (r.kind === 'document') total.set(r.paper_id, +r.total_marks || 0);
    else if (r.kind === 'question' && r.active !== 'False') by.set(r.paper_id, (by.get(r.paper_id) || []).concat([r])); });
  const out = [];
  by.forEach((a, p) => { if (a.length !== 1) return; const r = a[0], m = +r.marks || 0;
    if (m > 1 && (r.part || /^W-/.test(p) || m > 40) && (!total.get(p) || m >= total.get(p))) out.push(r.row_id); });
  return out;
}
/* A RETIRED SOURCE'S SETS, KEPT AND NEVER OFFERED (owner, 22 Dec: every company worksheet retired now): each row of a set whose source
   (its paper id's W-<source>- or P-<source>- prefix) is retired (data/settings/settings.json contentSources, `retired`) is made inactive for this build;
   the rows stay where they are held (the Ledger, data/questions.json), so taking the source's `retired` out brings them back. */
function retiredIds(rows, ids) {
  const pre = (ids || []).flatMap(id => ['W-' + id + '-', 'P-' + id + '-', 'T-' + id + '-']); /* (its sheets, W-, its dated sets, P-: Corbett's 5-a-day, and its practice tests, T-: GL Assessment's 11+) */ let n = 0;
  rows.forEach(r => { if (r && typeof r.paper_id === 'string' && pre.some(p => r.paper_id.startsWith(p)) && r.active !== 'False') { r.active = 'False'; n++; } });
  return n;
}
function prove() {
  const w = wholeAsOne([{ kind: 'document', paper_id: 'W-X', total_marks: '73' }, { kind: 'question', paper_id: 'W-X', row_id: 'Q-X-1a', part: 'a', marks: '73' },
    { kind: 'question', paper_id: 'P-E', row_id: 'Q-E-1', marks: '30' }, { kind: 'question', paper_id: 'P-F', row_id: 'Q-F-1', marks: '2' }, { kind: 'question', paper_id: 'P-F', row_id: 'Q-F-2', marks: '9' }]);
  if (w.join() !== 'Q-X-1a') throw new Error('machine-cards --prove: a whole paper read as one card was not found, or a sound paper was');
  /* planted: Q-M-2 no marks, Q-M-3 no scheme beside schemed parts; Q-M-1 (a shared start over 1a) and Q-M-1a sound */
  const nm = noMarksOrScheme([{ row_id: 'Q-M-1', kind: 'question', paper_id: 'P-M', question: '1' }, { row_id: 'Q-M-1a', kind: 'question', paper_id: 'P-M', question: '1', part: 'a', marks: '2', lib_has: 'html answer' },
    { row_id: 'Q-M-2', kind: 'question', paper_id: 'P-M', question: '2', lib_has: 'html answer' }, { row_id: 'Q-M-3', kind: 'question', paper_id: 'P-M', question: '3', marks: '1', lib_has: 'html' }]);
  if (nm.join() !== 'Q-M-2,Q-M-3') throw new Error('machine-cards --prove: a question with no marks total or no scheme was offered, or a sound one withheld');
  const rs = [{ row_id: 'Q-A-1', lib_has: 'html' }, { row_id: 'Q-A-2', lib_has: 'html answer' }, { row_id: 'Q-A-3' }, { row_id: 'Q-A-4', lib_has: 'html answer' }];
  if (withHas(rs, { 'Q-A-1': 'html answer', 'Q-A-2': 'html answer', 'Q-A-3': 'html answer', 'Q-A-4': '' }) !== 1 || rs[0].lib_has !== 'html answer' || rs[2].lib_has !== undefined || rs[3].lib_has !== 'html answer')
    throw new Error('machine-cards --prove: a card\'s lib_has did not follow the Ledger, or changed where it should not');
  const out = merged([{ row_id: 'D-P-A', paper_id: 'P-A' }], [{ row_id: 'Q-A-1', paper_id: 'P-A' }, { row_id: 'Q-B-1', paper_id: 'P-B' }, { row_id: 'Q-B-1', paper_id: 'P-B' }]);
  if (out.map(r => r.row_id).join() !== 'D-P-A,Q-B-1') throw new Error('machine-cards --prove: a held paper was added to, or an id twice');
  const rr = [{ paper_id: 'W-CBM-x', active: 'True' }, { paper_id: 'P-AQA-1', active: 'True' }, { paper_id: 'W-XYZ-y' }];
  if (retiredIds(rr, ['CBM']) !== 1 || rr[0].active !== 'False' || rr[1].active !== 'True' || rr[2].active === 'False') throw new Error('machine-cards --prove: a retired source\'s set was offered, or another set retired');
  /* (a retired publisher's practice tests too, T-: the GL Assessment 11+ sets, owner 22 Dec) */
  const tt = [{ paper_id: 'T-GL-11P-maths-8', active: 'True' }, { paper_id: 'T-GLX-1', active: 'True' }];
  if (retiredIds(tt, ['GL']) !== 1 || tt[0].active !== 'False' || tt[1].active !== 'True') throw new Error('machine-cards --prove: a retired publisher\'s practice test was offered, or another retired');
}
/* DERIVED ONCE A DEPLOY (deploy speed, 26 Dec: pages.yml runs this before the public words, then the build ran it again on the same files):
   the key of everything it reads and writes is kept in data/machine/derived.txt after a run; a run whose key is the same does nothing, since
   it would write nothing new. Any input or output changed since (a Ledger file, the questions, a status, this code), and it runs whole. */
const DERIVED = path.join(__dirname, '..', 'data', 'machine', 'derived.txt');
const KEYED = ['data/machine/cards.json', 'data/machine/has.json', 'data/machine/sums.json', 'data/machine/papers-hidden.json', 'data/questions.json',
  'data/question-status.json', 'data/settings/settings.json', 'tools/machine-cards.js', 'tools/lib/import.js',
  'tools/lib/sources.js', 'tools/lib/paper-hidden.js', 'js/shared-lost.js'];
function inputsKey(read) {
  const h = require('crypto').createHash('sha256');
  KEYED.forEach(f => { const b = read(f); h.update(f + '\0' + (b == null ? '-' : b.length + ':') + '\0'); if (b != null) h.update(b); });
  return h.digest('hex');
}
const readRoot_ = f => { try { return fs.readFileSync(path.join(__dirname, '..', f)); } catch (e) { return null; } };
function run() {
  prove();
  const was = (readRoot_('data/machine/derived.txt') || '').toString().trim();
  if (was && was === inputsKey(readRoot_)) { console.log('machine-cards: derived already from these same files this run, nothing to do'); return; }
  derive_();
  fs.mkdirSync(path.dirname(DERIVED), { recursive: true }); fs.writeFileSync(DERIVED, inputsKey(readRoot_));
}
function derive_() {
  if (!fs.existsSync(FILE) && !fs.existsSync(HAS)) { const q = IM.cards('questions'), off = retiredIds(q.rows, require('./lib/sources.js').load().retired()); if (off) IM.writeCards('questions', q.rows, q.style); console.log('machine-cards: no minted cards here; ' + off + ' row(s) of retired sources made inactive'); return; }
  const q = IM.cards('questions'), rows = fs.existsSync(FILE) ? merged(q.rows, JSON.parse(fs.readFileSync(FILE, 'utf8'))) : q.rows;
  const had = fs.existsSync(HAS) ? withHas(rows, JSON.parse(fs.readFileSync(HAS, 'utf8'))) : 0, off = retiredIds(rows, require('./lib/sources.js').load().retired());
  if (rows.length !== q.rows.length || had || off) IM.writeCards('questions', rows, q.style);
  WHY.fresh(); /* (the rows it made inactive now judged by no rule: tools/lib/status-why.js) */
  console.log('machine-cards: ' + off + ' row(s) of retired sources made inactive');
  /* A QUESTION THAT CAN NOT BE SHOWN WHOLE IS NEVER OFFERED (owner, 15 Dec): each row the Ledger's words say so of (js/shared-lost.js lostIds_)
     set broken in data/question-status.json for this deploy, so its slice carries it and js/learn.js learnRowsNow_ never offers it. */
  if (fs.existsSync(HAS)) { const L = require('../js/shared-lost.js'), lost = L.lostIds_(rows, JSON.parse(fs.readFileSync(HAS, 'utf8')), ((require('./lib/schema-text.js').object().activities.question || {}).answer || {}).lostGlyphs), sf = path.join(__dirname, '..', 'data', 'question-status.json');
    const st = JSON.parse(fs.readFileSync(sf, 'utf8')); let b = 0; const hasOf = JSON.parse(fs.readFileSync(HAS, 'utf8')); /* (its cause the ~marks its words carry: which reader fault withholds it, 30 Dec) */
    lost.forEach(id => { const m = String(hasOf[id] || '').split(/\s+/).filter(t => t.charAt(0) === '~').sort().join(' ');
      if (WHY.broken(st, id, 'lost: ' + (m || 'a figure its question draws'))) b++; });
    if (b) fs.writeFileSync(sf, JSON.stringify(st)); console.log('machine-cards: ' + b + ' question(s) that can not be shown whole set broken'); }
  { const sf = path.join(__dirname, '..', 'data', 'question-status.json'), st = JSON.parse(fs.readFileSync(sf, 'utf8')), none = noWords(rows).concat(emptyStems(rows)); let b = 0;
    none.forEach(id => { if (WHY.broken(st, id, 'no words')) b++; });
    if (b) fs.writeFileSync(sf, JSON.stringify(st)); console.log('machine-cards: ' + none.length + ' question(s) with no words set broken (' + b + ' new)'); }
  { const sf = path.join(__dirname, '..', 'data', 'question-status.json'), st = JSON.parse(fs.readFileSync(sf, 'utf8')), one = wholeAsOne(rows); let b = 0;
    one.forEach(id => { if (WHY.broken(st, id, 'whole paper read as one card')) b++; });
    if (b) fs.writeFileSync(sf, JSON.stringify(st)); console.log('machine-cards: ' + one.length + ' whole paper(s) read as one card set broken (' + b + ' new)'); }
  { const sf = path.join(__dirname, '..', 'data', 'question-status.json'), st = JSON.parse(fs.readFileSync(sf, 'utf8')), nm = noMarksOrScheme(rows); let b = 0;
    nm.forEach(id => { if (WHY.broken(st, id, 'no marks total or no scheme')) b++; });
    if (b) fs.writeFileSync(sf, JSON.stringify(st)); console.log('machine-cards: ' + nm.length + ' question(s) with no marks total or no scheme set broken (' + b + ' new)'); }
  /* A PAPER IS OFFERED WHOLE OR NOT AT ALL (owner, 25 Dec: nothing half-made shows; live walk: 1MA1 Nov 2021 2H offered 24 of its 38 rows,
     its question 3's stem as a card of its own with all its parts withheld): a paper any of whose questions is broken has every row set
     broken for this deploy, so no step offers what is left of it; it comes back whole once nothing of it is broken */
  { const sf = path.join(__dirname, '..', 'data', 'question-status.json'), st = JSON.parse(fs.readFileSync(sf, 'utf8')), w = wholeOrNone(rows, st.status);
    w.more.forEach(id => { WHY.broken(st, id, 'its paper has a question withheld'); }); if (w.more.length) fs.writeFileSync(sf, JSON.stringify(st));
    console.log('machine-cards: ' + w.half.size + ' paper(s) with a question withheld not offered at all (' + w.more.length + ' more row(s) set broken)'); }
  /* A PAPER THE NIGHTLY WALK FAILED IS NOT OFFERED (owner, 25 Dec: nothing half-made shows; tools/lib/paper-hidden.js): its rows set broken for
     this deploy while its words are as they were walked (data/machine/papers-hidden.json, the walk's file, fetched by pages.yml) */
  { const HF = path.join(__dirname, '..', 'data', 'machine', 'papers-hidden.json'), SF = path.join(__dirname, '..', 'data', 'machine', 'sums.json');
    if (fs.existsSync(HF) && fs.existsSync(SF)) { const H = require('./lib/paper-hidden.js'), hid = H.hiddenNow(JSON.parse(fs.readFileSync(HF, 'utf8')), rows, JSON.parse(fs.readFileSync(SF, 'utf8')));
      const sf = path.join(__dirname, '..', 'data', 'question-status.json'), st = JSON.parse(fs.readFileSync(sf, 'utf8')); let b = 0;
      rows.forEach(r => { if (hid.has(r.paper_id) && /^Q-/.test(String(r.row_id || '')) && WHY.broken(st, r.row_id, 'its paper failed the walk')) b++; });
      if (b) fs.writeFileSync(sf, JSON.stringify(st));
      const all = new Set(rows.filter(r => r.kind === 'document' && r.active !== 'False').map(r => r.paper_id));
      console.log('machine-cards: past papers shown ' + [...all].filter(p => !hid.has(p)).length + ', hidden ' + hid.size + ' (failed the walk, words unchanged since; ' + b + ' row(s) set broken)'); } }
  console.log('machine-cards: ' + had + ' card(s) lib_has brought up to the Ledger');
  console.log('machine-cards: ' + (rows.length - q.rows.length) + ' new row(s) of new papers added');
}
/* the rows to withhold so no paper is offered in part: { half: papers with a broken question, more: their rows not yet broken } */
function wholeOrNone(rows, status) {
  const on = r => r.active !== 'False' && /^Q-/.test(String(r.row_id || '')) && r.paper_id;
  const half = new Set(rows.filter(r => on(r) && r.kind === 'question' && status[r.row_id] === 'broken').map(r => r.paper_id));
  return { half, more: rows.filter(r => on(r) && half.has(r.paper_id) && status[r.row_id] !== 'broken').map(r => r.row_id) };
}
if (require.main === module) run();
module.exports = { run, inputsKey, KEYED, wholeOrNone, noMarksOrScheme, merged, withHas, wholeAsOne, noWords, emptyStems, retiredIds };
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = { reads: ['data/machine/*.json', 'js/shared-lost.js', 'data/settings/settings.json#contentSources'], writes: ['data/questions.json#machine', 'data/questions.json#retired', 'data/questions.json#lib_has', 'data/question-status.json#lost', 'data/question-status.json#one', 'data/question-status.json#marks'] };
