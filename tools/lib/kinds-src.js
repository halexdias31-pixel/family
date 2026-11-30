/* @family. — tools/lib/kinds-src.js THE KINDS ARE SEVERAL FILES (owner, 30 Nov: no hotspot files): data/settings/kinds.json holds the rest, and its
   `kinds` is the glob "data/settings/kinds/*.json", one file per kind: NNN-<kind>.json, its number its place
   in the kinds' order (steps of 10, so a new kind slots between without renaming). Every tool reads kinds.json here, as one object, never by hand. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const KINDS = 'data/settings/kinds.json';
/* kindFiles(): each kind's file, found by the glob; none found is a throw. */
function kindFiles(root) {
  const dir = path.join(root || ROOT, 'data/settings/kinds');
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : [];
  if (!names.length) throw new Error('tools/lib/kinds-src.js: no data/settings/kinds/*.json');
  return names.map(f => 'data/settings/kinds/' + f);
}
/* kindsJson(): kinds.json with its `kinds` glob filled, each kind keyed by its file name less its number, in the files' order, fresh each call. */
function kindsJson(root) {
  const o = JSON.parse(fs.readFileSync(path.join(root || ROOT, KINDS), 'utf8'));
  if (o.kinds !== 'data/settings/kinds/*.json') throw new Error('tools/lib/kinds-src.js: kinds.json `kinds` is not the glob data/settings/kinds/*.json');
  o.kinds = Object.fromEntries(kindFiles(root).map(f => [path.basename(f, '.json').replace(/^\d+-/, ''), JSON.parse(fs.readFileSync(path.join(root || ROOT, f), 'utf8'))]));
  return o;
}
module.exports = { KINDS, kindFiles, kindsJson };
