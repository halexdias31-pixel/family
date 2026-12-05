/* @family. — tools/lib/texts.js THE ONE READER OF TEXTS (owner, 5 Dec, Mark 2 step 12): data/texts/index.json lists each text (a work: the Bible,
   the Apostolic Fathers, ...), its books (`works`, each a file) in order, and each book's chapters (`parts`); a book's file holds `chapters`,
   each a list of lines. work › book › chapter › lines, read here and nowhere else. because: site.form (every thing has one parent only) */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT } = require('./gen.js');
const DIR = 'data/texts';
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, DIR, f), 'utf8'));
const index = () => read('index.json');
/* a work by its id. */
const work = id => (index().texts || []).find(t => t.id === id) || null;
/* its books, in the work's own order. */
const books = id => ((work(id) || {}).works || []).slice();
/* a book's chapters, each a list of lines. */
const chapters = b => read(b.file).chapters || [];
module.exports = { DIR, index, work, books, chapters };
