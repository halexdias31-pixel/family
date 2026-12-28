/* @family. — tools/lib/schema-text.js THE ONE SCHEMA, READ IN ONE PLACE (One schema, 12 Dec; docs: the fold of schema.json into settings.json).
   Every tool that reads the schema from disk asks here: object() a fresh copy of it, text(read) its text through a check's reader (ci serves
   the path, so a planted edit and its read see one file). PATH is where checks and io lists name it. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const PATH = 'data/settings/schema.json';
const text = read => (read ? read(PATH) : fs.readFileSync(path.join(ROOT, PATH), 'utf8'));
const object = root => JSON.parse(root ? fs.readFileSync(path.join(root, PATH), 'utf8') : text());
module.exports = { PATH, text, object };
