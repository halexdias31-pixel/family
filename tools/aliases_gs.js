#!/usr/bin/env node
/* @step fast — question-aliases.json -> js/qaliases.js (cards-gen copies it on) because: word:derive (least work: a copy is work that helps nobody) */
/* WRITES data/settings/question-aliases.json into js/qaliases.js; tools/cards-gen.js copies it and qAliasMine_ to the backend. tools/build.js runs it. */
const fs = require('fs'), path = require('path');
const { ROOT, blockInto, writeIfChanged } = require('./lib/gen.js');
const JS = path.join(ROOT, 'js', 'qaliases.js');
const B = '/* ---------- QALIAS (generated) ---------- */\n', E = '/* ---------- END QALIAS ---------- */\n';

function mapSrc() {
  const Q = require('./lib/one-settings.js').values().questionAliases || {}, a = Q.aliases || {};
  const slim = {}, moved = {};
  Object.keys(Q.papers || {}).sort().forEach(k => { moved[k] = Q.papers[k]; });
  Object.keys(a).sort().forEach(k => { slim[k] = a[k].slot === undefined ? { to: a[k].to } : { to: a[k].to, slot: a[k].slot, of: a[k].of }; });
  return 'const QALIAS = ' + JSON.stringify(slim) + ';\n' + 'const QMOVED = ' + JSON.stringify(moved) + ';\n';
}
function want() {
  const js = blockInto(fs.readFileSync(JS, 'utf8'), B, E, mapSrc());
  return { js };
}
function run() {
  const wrote = writeIfChanged(JS, want().js);
  console.log('aliases_gs: ' + (wrote ? 'wrote' : 'unchanged') + ' js/qaliases.js');
}
module.exports = { want, run };
if (require.main === module) run();
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/settings.json"], "writes": ["js/qaliases.js"]};
