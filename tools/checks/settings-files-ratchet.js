/* @family. — tools/checks/settings-files-ratchet.js ONE SCHEMA PLUS THE OWNER'S OWN VALUES (owner, 12 Dec "One schema": the settings files
   become one schema plus the owner's own values). Counts the files (json, tsv) under data/settings/ (owner.json, the owner's one document, always
   stays its own); fails when the count is above tools/settings-files-ratchet.json `max`. Fold a file into settings.json or schema.json, or
   move a file that is data rather than settings out of data/settings/, and the ceiling comes down (tools/ratchet-lower.js). A rule of tools/ci.js. */
'use strict';
const R = require('../lib/ratchet.js');
function run(text, tracked, plant) {
  const WORDS = require('../lib/words-file.js').WORDS; /* a view of settings.json words, not a file */
  const files = (tracked || []).filter(f => f !== WORDS && /^data\/settings\/.+\.(json|tsv)$/.test(f)).concat(plant ? plant.files : []);
  const max = JSON.parse(text('tools/settings-files-ratchet.json')).max, n = new Set(files).size;
  if (!plant && n < max) R.json('tools/settings-files-ratchet.json', ['max'], n);
  return n > max ? ['settings files: ' + n + ' files under data/settings/, more than the ratchet ' + max + ': put the values in settings.json or schema.json'] : [];
}
module.exports = { run, breaks: [{ what: 'a new settings file', files: ['data/settings/planted.json'] }],
  fail: 'a new settings file: the values belong in settings.json or schema.json', pass: 'no more settings files than the ratchet' };
