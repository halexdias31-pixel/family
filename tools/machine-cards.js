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
const FILE = path.join(__dirname, '..', 'data', 'machine', 'cards.json');

/* the file's rows, then each new card whose paper is new and whose id is unused */
function merged(rows, made) {
  const papers = new Set(rows.map(r => r.paper_id)), ids = new Set(rows.map(r => r.row_id));
  const fresh = made.filter(r => r && typeof r.row_id === 'string' && typeof r.paper_id === 'string' && /^[PW]-/.test(r.paper_id) && !papers.has(r.paper_id) && !ids.has(r.row_id) && ids.add(r.row_id));
  return rows.concat(fresh);
}
function prove() {
  const out = merged([{ row_id: 'D-P-A', paper_id: 'P-A' }], [{ row_id: 'Q-A-1', paper_id: 'P-A' }, { row_id: 'Q-B-1', paper_id: 'P-B' }, { row_id: 'Q-B-1', paper_id: 'P-B' }]);
  if (out.map(r => r.row_id).join() !== 'D-P-A,Q-B-1') throw new Error('machine-cards --prove: a held paper was added to, or an id twice');
}
function run() {
  prove();
  if (!fs.existsSync(FILE)) { console.log('machine-cards: no minted cards here'); return; }
  const q = IM.cards('questions'), rows = merged(q.rows, JSON.parse(fs.readFileSync(FILE, 'utf8')));
  if (rows.length !== q.rows.length) IM.writeCards('questions', rows, q.style);
  console.log('machine-cards: ' + (rows.length - q.rows.length) + ' new row(s) of new papers added');
}
if (require.main === module) run();
module.exports = { run, merged };
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = { reads: ['data/machine/*.json'], writes: ['data/questions.json#machine'] };
