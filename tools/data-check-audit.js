#!/usr/bin/env node
/* @family. — tools/data-check-audit.js CHECKS THAT GUARD STORED DATA THE SCHEMA COULD REFUSE (owner, 12 Dec "One schema": checks made
   unnecessary because the schema refuses bad data at save and import are deleted). Counts the rules in tools/checks/ that read stored rows: a
   check file naming a path under data/ outside data/settings/ (data/questions.json, data/q/, data/texts/ ...). Each such rule exists because a
   row could be saved or imported wrong; once the schema (data/settings/schema.json via tools/lib/schema.js, the library's
   tools/lib/library-schema.js at import) refuses that row, the rule is deleted. Comments are skipped.
   tools/checks/data-check-ratchet.js holds the count to tools/data-check-ratchet.json `max`, only ever down. `node tools/data-check-audit.js [--list]`. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const { stripComments } = require('./ssot-audit.js');
const DATA = /['"`](?:\.\.\/)*data\/(?!settings\/)[\w.\-/]+/;
function audit(files) { return Object.keys(files).filter(f => /^tools\/checks\/[^/]+\.js$/.test(f) && f !== 'tools/checks/data-check-ratchet.js' && DATA.test(stripComments(files[f]))).sort(); }
function trackedFiles() { const out = {}; fs.readdirSync(path.join(ROOT, 'tools/checks')).filter(f => /\.js$/.test(f)).forEach(f => { out['tools/checks/' + f] = fs.readFileSync(path.join(ROOT, 'tools/checks', f), 'utf8'); }); return out; }
module.exports = { audit, trackedFiles };
if (require.main === module) { const a = audit(trackedFiles()); if (process.argv.includes('--list')) a.forEach(f => console.log(f)); console.log('data checks: ' + a.length + ' rules read stored rows'); }
