/* @family. — tools/lib/kinds-src.js ONE SETTINGS FILE (owner, 4 Dec, Mark 2 step 1): every kind, cell, stored and ledger kind, the site's
   facets, the question engine, the tiers and the posts are in data/settings/kinds.json, one object. Every tool reads it here, never by hand. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const KINDS = 'data/settings/kinds.json';
/* kindsJson(): kinds.json, fresh each call. */
const kindsJson = root => JSON.parse(fs.readFileSync(path.join(root || ROOT, KINDS), 'utf8'));
module.exports = { KINDS, kindsJson };
