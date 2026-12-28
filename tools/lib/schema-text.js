/* @family. — tools/lib/schema-text.js THE ONE SCHEMA, READ IN ONE PLACE (One schema, 12 Dec; docs: the fold of schema.json into settings.json).
   Every tool that reads the schema from disk asks here: object() a fresh copy of it, text(read) its text through a check's reader (ci serves
   the path, so a planted edit and its read see one file). PATH is where checks and io lists name it. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const PATH = 'data/settings/schema.json';
const text = read => (read ? read(PATH) : fs.readFileSync(path.join(ROOT, PATH), 'utf8'));
const object = root => JSON.parse(root ? fs.readFileSync(path.join(root, PATH), 'utf8') : text());
/* A CHECK'S PLANTED EDIT, made on the object, never on the text's layout: edit(t, fn) parses t, lets fn change it, and gives it back as text. */
const edit = (t, fn) => { const j = JSON.parse(t); fn(j); return JSON.stringify(j, null, 1) + '\n'; };
/* a key put first in an object (as a planted line at its top: a later key of the same name still wins) */
const first = (o, k, v) => { const c = Object.assign({}, o); Object.keys(c).forEach(x => delete o[x]); if (!(k in c)) o[k] = v; Object.assign(o, c); return o; };
/* the actions' tags (schema.json actions.value): the one with a word, and an edit that puts a tag before it */
const tag = (j, word) => (j.actions.value || []).find(a => a.word === word);
const before = (j, word, add) => { const L = j.actions.value, i = L.findIndex(a => a.word === word); L.splice(i, 0, add); };
module.exports = { PATH, text, object, edit, first, tag, before };
