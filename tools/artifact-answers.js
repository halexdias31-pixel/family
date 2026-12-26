#!/usr/bin/env node
/* @family. — tools/artifact-answers.js NO ANSWER IN WHAT PAGES SERVES (owner, 24 Dec: no key leaves the server; 26 Dec: data/gen/keys was
   served publicly): every .json file under the built site (default _site) is read and any answering field (tools/lib/public-words.js
   answerFields: key, accept, the hidden fields) with a value fails, as does any data/gen/keys path. Run by the deploy on its artifact. */
'use strict';
const fs = require('fs'), path = require('path');
function scan(root) {
  const PW = require('./lib/public-words.js'), ans = PW.answerFields(), out = [];
  (function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const f = path.join(d, e.name), rel = path.relative(root, f).split(path.sep).join('/');
    if (e.isDirectory()) { if (rel === 'data/gen/keys') out.push(rel + '/ is served'); return walk(f); }
    if (!/\.json$/.test(e.name) || /^data\/settings\//.test(rel)) return; /* the settings name the answer fields, they hold none */ let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (err) { return; }
    const hit = PW.answersIn(j, ans, rel); if (hit.length) out.push(rel + ': ' + hit.length + ' answer field(s), e.g. ' + hit[0]); }); })(root);
  return out;
}
module.exports = { scan };
if (require.main === module) { const root = process.argv[2] || '_site', f = scan(root); f.slice(0, 20).forEach(x => console.error('artifact-answers: ' + x));
  console.log('artifact-answers: ' + (f.length ? f.length + ' file(s) serve answers' : 'no answer in ' + root)); process.exit(f.length ? 1 : 0); }
