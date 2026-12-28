#!/usr/bin/env node
/* @family. — tools/data-check-audit.js CHECKS THAT GUARD STORED DATA THE SCHEMA COULD REFUSE (owner, 12 Dec "One schema": checks made
   unnecessary because the schema refuses bad data at save and import are deleted). Counts the rules in tools/checks/ that only guard the values of
   stored rows, each tagged `guards: 'rows'` in its module.exports (a check that tests what a builder, the marker or the page does is not one,
   though it may read data). Each such rule exists because a row could be saved or imported wrong; a new check that only guards rows must say so; once the schema (data/settings/schema.json via tools/lib/schema.js, the library's
   tools/lib/library-schema.js at import) refuses that row, the rule is deleted. Comments are skipped.
   tools/checks/data-check-ratchet.js holds the count to tools/data-check-ratchet.json `max`, only ever down. `node tools/data-check-audit.js [--list]`. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const { stripComments } = require('./ssot-audit.js');
const TAG = /\bguards:\s*'rows'/;
function audit(files) { return Object.keys(files).filter(f => /^tools\/checks\/[^/]+\.js$/.test(f) && f !== 'tools/checks/data-check-ratchet.js' && TAG.test(stripComments(files[f]))).sort(); }
function trackedFiles() { const out = {}; fs.readdirSync(path.join(ROOT, 'tools/checks')).filter(f => /\.js$/.test(f)).forEach(f => { out['tools/checks/' + f] = fs.readFileSync(path.join(ROOT, 'tools/checks', f), 'utf8'); }); return out; }
module.exports = { audit, trackedFiles };
if (require.main === module) { const a = audit(trackedFiles()); if (process.argv.includes('--list')) a.forEach(f => console.log(f)); console.log('data checks: ' + a.length + ' rules guard stored rows'); }
