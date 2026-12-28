/* @family. — tools/lib/words-file.js THE SITE'S WORDS, read where they live: settings.json `words` (was data/settings/words.json). Every tool
   and check still names them by that old path, WORDS, so a reader is one line: of(read) the object ({ languages, words, aliases }), text(read)
   it as the old file's text (tools/ci.js serves that path from it, so a check's planted text and its read see one file). */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const WORDS = 'data/settings/words.json', SETTINGS = 'data/settings/settings.json';
const fsRead = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const of = read => JSON.parse((read || fsRead)(SETTINGS)).words.value;
const text = read => JSON.stringify(of(read), null, 1) + '\n';
/* a reader that serves WORDS from settings.json and every other path as it is */
const reader = read => require('./schema-text.js').reader(f => (f === WORDS ? text(read) : read(f))); /* and the schema's old path (tools/lib/schema-text.js) */
module.exports = { WORDS, of, text, reader, fsRead };
