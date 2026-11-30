/* @family. — tools/lib/kinds-src.js KINDS.JSON IS SEVERAL FILES (owner, 30 Nov: no hotspot files): data/settings/kinds.json holds the short parts,
   and each long part's value is a glob, "data/settings/<dir>/*.json" (`kinds` is data/settings/kinds/, `posts` data/settings/kinds-posts/, ...),
   one file per entry: NNN-<entry>.json, its number its place in the part's order (steps of 10, so a new entry slots between without renaming).
   Every tool reads kinds.json here, as one object, never by hand. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const KINDS = 'data/settings/kinds.json';
const GLOB = /^(data\/settings\/[\w.-]+)\/\*\.json$/;
/* pieceFiles(dir): each entry's file in data/settings/<dir>, found by the glob; none found is a throw. */
function pieceFiles(dir, root) {
  const d = path.join(root || ROOT, dir);
  const names = fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.json')).sort() : [];
  if (!names.length) throw new Error('tools/lib/kinds-src.js: no ' + dir + '/*.json');
  return names.map(f => dir + '/' + f);
}
const kindFiles = root => pieceFiles('data/settings/kinds', root);
/* kindsJson(): kinds.json with every glob part filled, each entry keyed by its file name less its number, in the files' order, fresh each call. */
function kindsJson(root) {
  const o = JSON.parse(fs.readFileSync(path.join(root || ROOT, KINDS), 'utf8'));
  if (o.kinds !== 'data/settings/kinds/*.json') throw new Error('tools/lib/kinds-src.js: kinds.json `kinds` is not the glob data/settings/kinds/*.json');
  for (const [k, v] of Object.entries(o)) {
    const m = typeof v === 'string' && GLOB.exec(v);
    if (m) o[k] = Object.fromEntries(pieceFiles(m[1], root).map(f => [path.basename(f, '.json').replace(/^\d+-/, ''), JSON.parse(fs.readFileSync(path.join(root || ROOT, f), 'utf8'))]));
  }
  return o;
}
module.exports = { KINDS, kindFiles, pieceFiles, kindsJson };
