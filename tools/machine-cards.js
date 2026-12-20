#!/usr/bin/env node
/* @step fast — data/machine/cards.json (the minted cards, read from the Ledger by the deploy) -> data/questions.json: each new paper's rows appended */
/* @family. — tools/machine-cards.js NEW PAPERS REACH THE SITE BY THEMSELVES (L11). tools/gen.js (shape paper-pdfs) --words mints the cards of a crawled
   paper no row holds yet (its document row and one row a part, by the one id scheme) and sends them with their words to the Ledger, their
   source (backend/library-machine.gs). The deploy and the papers run (.github/workflows/pages.yml, papers.yml) read them back from it
   (`?cards=machine`) to data/machine/cards.json (git-ignored) before this step. A row is added only when its id is new and its paper holds
   no row: no existing id or row ever changes. No file, nothing done. because: word:derive (least work: code does it, not a person) */
'use strict';
const fs = require('fs'), path = require('path');
const IM = require('./lib/import.js');
const FILE = path.join(__dirname, '..', 'data', 'machine', 'cards.json'), HAS = path.join(__dirname, '..', 'data', 'machine', 'has.json');

/* the file's rows, then each new card whose paper is new and whose id is unused */
function merged(rows, made) {
  const papers = new Set(rows.map(r => r.paper_id)), ids = new Set(rows.map(r => r.row_id));
  const fresh = made.filter(r => r && typeof r.row_id === 'string' && typeof r.paper_id === 'string' && /^[PW]-/.test(r.paper_id) && !papers.has(r.paper_id) && !ids.has(r.row_id) && ids.add(r.row_id));
  return rows.concat(fresh);
}
/* A HELD CARD'S `lib_has` FOLLOWS THE LEDGER (`?cards=has`, backend/library-machine.gs libMachineHas_): a row whose words are not here keeps a
   `lib_has`; where the Ledger now holds other fields (an import added its key), it says those. Only a row that has `lib_has`, only a list the
   Ledger gives that still holds the row's words (`html`), never a word itself. */
function withHas(rows, has) {
  let n = 0; rows.forEach(r => { if (!r || !Object.prototype.hasOwnProperty.call(r, 'lib_has')) return; const h = has && typeof has[r.row_id] === 'string' ? has[r.row_id].split(/\s+/).filter(t => t && t[0] !== '~').join(' ') : has && has[r.row_id]; /* the names only: what the words say of being shown (~) is not a detail */
    if (typeof h !== 'string' || !/(^| )html( |$)/.test(h) || h === String(r.lib_has || '').trim()) return; r.lib_has = h; n++; });
  return n;
}
function prove() {
  const rs = [{ row_id: 'Q-A-1', lib_has: 'html' }, { row_id: 'Q-A-2', lib_has: 'html answer' }, { row_id: 'Q-A-3' }, { row_id: 'Q-A-4', lib_has: 'html answer' }];
  if (withHas(rs, { 'Q-A-1': 'html answer', 'Q-A-2': 'html answer', 'Q-A-3': 'html answer', 'Q-A-4': '' }) !== 1 || rs[0].lib_has !== 'html answer' || rs[2].lib_has !== undefined || rs[3].lib_has !== 'html answer')
    throw new Error('machine-cards --prove: a card\'s lib_has did not follow the Ledger, or changed where it should not');
  const out = merged([{ row_id: 'D-P-A', paper_id: 'P-A' }], [{ row_id: 'Q-A-1', paper_id: 'P-A' }, { row_id: 'Q-B-1', paper_id: 'P-B' }, { row_id: 'Q-B-1', paper_id: 'P-B' }]);
  if (out.map(r => r.row_id).join() !== 'D-P-A,Q-B-1') throw new Error('machine-cards --prove: a held paper was added to, or an id twice');
}
function run() {
  prove();
  if (!fs.existsSync(FILE) && !fs.existsSync(HAS)) { console.log('machine-cards: no minted cards here'); return; }
  const q = IM.cards('questions'), rows = fs.existsSync(FILE) ? merged(q.rows, JSON.parse(fs.readFileSync(FILE, 'utf8'))) : q.rows;
  const had = fs.existsSync(HAS) ? withHas(rows, JSON.parse(fs.readFileSync(HAS, 'utf8'))) : 0;
  if (rows.length !== q.rows.length || had) IM.writeCards('questions', rows, q.style);
  /* A QUESTION THAT CAN NOT BE SHOWN WHOLE IS NEVER OFFERED (owner, 15 Dec): each row the Ledger's words say so of (js/shared-lost.js lostIds_)
     set broken in data/question-status.json for this deploy, so its slice carries it and js/learn.js learnRowsNow_ never offers it. */
  if (fs.existsSync(HAS)) { const L = require('../js/shared-lost.js'), lost = L.lostIds_(rows, JSON.parse(fs.readFileSync(HAS, 'utf8')), ((require('../data/settings/schema.json').activities.question || {}).answer || {}).lostGlyphs), sf = path.join(__dirname, '..', 'data', 'question-status.json');
    const st = JSON.parse(fs.readFileSync(sf, 'utf8')); let b = 0; lost.forEach(id => { if (st.status[id] !== 'broken') { st.status[id] = 'broken'; b++; } });
    if (b) fs.writeFileSync(sf, JSON.stringify(st)); console.log('machine-cards: ' + b + ' question(s) that can not be shown whole set broken'); }
  console.log('machine-cards: ' + had + ' card(s) lib_has brought up to the Ledger');
  console.log('machine-cards: ' + (rows.length - q.rows.length) + ' new row(s) of new papers added');
}
if (require.main === module) run();
module.exports = { run, merged, withHas };
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = { reads: ['data/machine/*.json', 'js/shared-lost.js'], writes: ['data/questions.json#machine', 'data/questions.json#lib_has', 'data/question-status.json#lost'] };
