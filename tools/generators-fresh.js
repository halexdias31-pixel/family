#!/usr/bin/env node
/* @family. — tools/generators-fresh.js THE GENERATORS STILL RUN, AND WHAT THEY MADE IS STORED (4 Dec: a shape change in the definitions broke
   spec-tree and gen-questions for days, silently, as neither ran in CI). Runs the generated questions in memory (tools/gen-questions.js's
   own steps, nothing written) and the spec tree (tools/spec-tree.js --hash); fails if either throws, or if data/questions.json is not what
   the generator makes now (regenerate: node tools/spec-tree.js && node tools/gen-questions.js). because: should.true */
'use strict';
const { main } = require('./lib/gen.js');
function run() {
  const IM = require('./lib/import.js'), QG = require('./lib/qgen.js'), GQ = require('./gen-questions.js');
  require('./spec-tree.js').build({ skipMeasure: true });
  const q = IM.cards('questions'), e = QG.emit(undefined, undefined, q.rows);
  e.rows.forEach(r => { if (r.kind === 'question') delete r.lib_pending; });
  const rows = GQ.merged(q.rows, e.rows);
  if (JSON.stringify(rows) !== JSON.stringify(q.rows)) throw new Error('generators-fresh: data/questions.json is stale; run node tools/spec-tree.js && node tools/gen-questions.js and commit');
  console.log('generators-fresh: spec tree and ' + e.rows.length + ' generated rows made; data/questions.json current');
}
module.exports = { run };
main(module, run);
// @check (tools/check.js runs it in CI)
