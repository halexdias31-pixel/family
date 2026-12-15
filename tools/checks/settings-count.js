/* @family. — tools/checks/settings-count.js ONE SCHEMA PLUS THE OWNER'S OWN VALUES (owner.json order of work: "the 40 settings files become one
   schema plus the owner's own values"): counts the json files git tracks under data/settings/ (subfolders included). The count may only go
   down: above ALLOW fails, below it fails too until ALLOW is lowered. A file folds into schema.json (shape, types, rules) or settings.json
   (the owner's values), or stays as named reference data; it never comes back. A rule of tools/ci.js. */
'use strict';
const ALLOW = 10;
const count = files => files.filter(f => /^data\/settings\/.+\.json$/.test(f) && f !== require('../lib/words-file.js').WORDS /* the words' old path, now settings.json words */).length;
function run(text, tracked, plant) {
  const files = (plant && plant.files) ? tracked.concat(plant.files) : tracked, n = count(files), out = [];
  if (n > ALLOW) out.push(n + ' json files under data/settings, more than the ' + ALLOW + ' allowed: fold the new one into data/settings/schema.json or settings.json');
  if (n < ALLOW) out.push('only ' + n + ' json files under data/settings: lower ALLOW in tools/checks/settings-count.js from ' + ALLOW + ' to ' + n);
  return out;
}
module.exports = { run,
  breaks: [{ what: 'a new settings file', files: ['data/settings/new-thing.json'] }],
  fail: 'the count of settings files went up (or went down without lowering ALLOW)',
  pass: 'settings files only go down, toward one schema plus the owner\'s own values' };
