/* @family. — tools/lib/schema-text.js THE ONE SCHEMA, READ IN ONE PLACE (One schema, 12 Dec; docs: the fold of schema.json into settings.json).
   The schema is settings.json `oneSchema`; every tool asks here: object() a fresh copy of it, text(read) its text through a check's reader
   (ci serves PATH, its old file's path, from settings.json, so a planted edit and its read see one file), reader(read) that serving. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const PATH = 'data/settings/schema.json', SETTINGS = 'data/settings/settings.json', KEY = 'oneSchema';
const fsRead = root => f => fs.readFileSync(path.join(root || ROOT, f), 'utf8');
/* the schema lives in settings.json `oneSchema` (build-only); its old path is served as its text, laid out by JSON.stringify(…, null, 1) */
const valueOf = read => JSON.parse(read(SETTINGS))[KEY].value;
const served = read => JSON.stringify(valueOf(read), null, 1) + '\n';
/* through any reader: ci's serves PATH itself; a check's own disk reader (or a map of files) has no such file, so the schema comes from its
   settings.json, or the checkout's */
const text = read => { if (!read) return served(fsRead()); let t = null; try { t = read(PATH); } catch (e) { t = null; }
  if (t) return t; const disk = fsRead(); return served(f => { let x = null; try { x = read(f); } catch (e) { x = null; } return x || disk(f); }); };
const object = root => valueOf(fsRead(root));
/* a reader that serves PATH from settings.json and every other path as it is (tools/lib/words-file.js reader uses it) */
const reader = read => f => (f === PATH ? served(read) : read(f));
/* A CHECK'S PLANTED EDIT, made on the object, never on the text's layout: edit(t, fn) parses t, lets fn change it, and gives it back as text. */
const edit = (t, fn) => { const j = JSON.parse(t); fn(j); return JSON.stringify(j, null, 1) + '\n'; };
/* a key put first in an object (as a planted line at its top: a later key of the same name still wins) */
const first = (o, k, v) => { const c = Object.assign({}, o); Object.keys(c).forEach(x => delete o[x]); if (!(k in c)) o[k] = v; Object.assign(o, c); return o; };
/* the actions' tags (schema.json actions.value): the one with a word, and an edit that puts a tag before it */
const tag = (j, word) => (j.actions.value || []).find(a => a.word === word);
const before = (j, word, add) => { const L = j.actions.value, i = L.findIndex(a => a.word === word); L.splice(i, 0, add); };
module.exports = { PATH, KEY, text, object, served, reader, edit, first, tag, before };
