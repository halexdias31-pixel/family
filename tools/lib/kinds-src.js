/* @family. — tools/lib/kinds-src.js ONE SETTINGS FILE (owner, 4 Dec, Mark 2 step 1): every kind, cell, stored and ledger kind, the site's
   facets, the question engine, the tiers and the posts are in data/settings/kinds.json, one object. Every tool reads it here, never by hand. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const KINDS = 'data/settings/kinds.json'; /* its old name, kept as the kinds' name in tools/lib/site-data.js json(); the object is schema.json's `model` */
/* kindsJson(): kinds.json, fresh each call. */
/* AN ACTIVITY THAT DEFINES ITS ITEMS (owner, 10 Dec: everything is a task; kinds.json activities.<a> with `is`: question, icon, video) is read by
   every tool as a kind of that name (its rows are tasks carrying the activity, js/shell.js recOf_); `kindsRaw` is the file as written. */
const ACT_ONLY_ = ['shelf', 'say', 'library', 'store', 'tab', 'name', 'order', 'file', 'prefix', 'key', 'private', 'slices', 'joined', 'because', 'skip', 'newer', 'facetsRead', 'collection', 'writings'];
/* THE PARTS A KIND DECLARES IN THE SCHEMA (schema.json kinds.<k>): laid on the kinds as every tool reads them. */
const PARTS = ['sheet', 'list', 'order', 'with', 'facts', 'sample', 'source', 'items', 'ask', 'verbs'];
const layOn = (j, S) => { Object.keys((S || {}).kinds || {}).forEach(k => PARTS.forEach(p => { const v = (S.kinds[k] || {})[p]; if (v !== undefined && (j.kinds || {})[k]) j.kinds[k][p] = JSON.parse(JSON.stringify(v)); })); return j; };
const kindsRaw = root => require('./kinds-text.js').json(root ? f => fs.readFileSync(path.join(root, f), 'utf8') : undefined);
const kindsJson = root => { const j = kindsRaw(root), A = j.activities || {};
  /* WHAT THE SITE HOLDS IT AS IS DERIVED (owner, 14 Dec, One schema; settings.json holds: thing, record): a kind the Finder finds (its own
     `find`) is a thing; one it never offers is a record. Never typed per kind. */
  Object.keys(j.kinds || {}).forEach(k => { const K = j.kinds[k]; if (K && !('is' in K)) j.kinds[k] = Object.assign({ is: K.find ? 'thing' : 'record' }, K); });
  /* WHO EACH KIND IS FOR IS THE SCHEMA'S (docs/schema-plan.md step 5): data/settings/schema.json sees.audience, laid on as it is read. */
  { const S = root ? JSON.parse(fs.readFileSync(path.join(root, 'data/settings/schema.json'), 'utf8')) : undefined; /* WHERE A KIND'S ROWS ARE KEPT AND HOW ITS LIST IS LAID OUT ARE THE SCHEMA'S (One schema, 14 Dec): schema.json kinds.<k> `sheet` (its tab and
       owner columns), `list` (its own list's name, header row, save and most) and `order` (the details its items sort by), laid on first */
    layOn(j, S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')));
    require('./schema.js').findInto(j, S); require('./schema.js').audienceInto(j, S); require('./schema.js').canInto(j, S); require('./schema.js').fieldsInto(j, S); require('./schema.js').showInto(j, S); require('./schema.js').idInto(j, S); require('./schema.js').columnsInto(j, S); require('./schema.js').listInto(j, S); }
  Object.keys(A).filter(a => a !== 'say' && A[a] && A[a].is && !(j.kinds || {})[a]).forEach(a => { j.kinds[a] = Object.fromEntries(Object.entries(A[a]).filter(([p]) => ACT_ONLY_.indexOf(p) === -1)); });
  /* AN ACTIVITY OF A STORED KIND'S NAME (a booking, owner 10 Dec: its card and letter said on the activity) lays its own parts under the kind's. */
  Object.keys(A).filter(a => a !== 'say' && A[a] && !A[a].is && (j.kinds || {})[a]).forEach(a => { j.kinds[a] = Object.assign(Object.fromEntries(Object.entries(A[a]).filter(([p]) => ACT_ONLY_.indexOf(p) === -1 && p !== 'shared')), j.kinds[a]); });
  /* A DECLARED FIELD'S TYPE IS THE SCHEMA'S (docs/schema-plan.md step 3b): list.details entries take it from data/settings/schema.json. */
  require('./schema.js').formFields(j.kinds, require('./schema.js').load(root ? JSON.parse(fs.readFileSync(path.join(root, 'data/settings/schema.json'), 'utf8')) : undefined));
  return j; };
module.exports = { KINDS, kindsJson, kindsRaw, PARTS, layOn };
