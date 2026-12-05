#!/usr/bin/env node
/* @step fast — data/texts (the Prayers work) -> backend/docket-gen-texts.gs, the texts a Docket item points at by id. because: should.once */
/* @family. — tools/docket-texts.js A PRAYER IS SAID ONCE (refactor round 1, 5 Dec): a Docket item that is a prayer keeps its name as its title
   and points at its chapter of the work "Prayers" (data/texts/prayers) by id, `prayers/<chapter>`; the backend shows the whole text from here
   (backend/store-docket.gs docketItemOf_). Read through tools/lib/texts.js, the one reader of texts. */
'use strict';
const fs = require('fs'), path = require('path');
const T = require('./lib/texts.js'), { ROOT } = require('./lib/gen.js');
const OUT = path.join(ROOT, 'backend/docket-gen-texts.gs');
/* the works a Docket item may point at. */
const WORKS = ['prayers'];
/* { 'prayers/<chapter>': { say, text } }: a chapter's name (its first line in the Docket) and its lines. */
function texts() {
  const out = {};
  WORKS.forEach(w => T.books(w).forEach(b => { const L = T.chapters(b);
    (b.parts || []).forEach(([say, id], i) => { if (!Array.isArray(L[i])) throw new Error('docket-texts: ' + w + ' has no chapter ' + id);
      out[w + '/' + id] = { say: String(say), text: L[i].join('\n') }; }); }));
  return out;
}
function run() {
  fs.writeFileSync(OUT, '/* @family. — docket-gen-texts.gs BUILT by tools/docket-texts.js from data/texts (never edit; never committed). */\n'
    + 'const DOCKET_TEXTS = ' + JSON.stringify(texts()) + ';\n');
}
module.exports = { run, texts, WORKS };
module.exports.io = { reads: ['data/texts/index.json', 'data/texts/prayers/*.json'], writes: ['backend/docket-gen-texts.gs'] };
if (require.main === module) run();
