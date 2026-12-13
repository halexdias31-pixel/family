#!/usr/bin/env node
/* @family. — tools/schema-report.js HOW FAR THE DATA IS FROM THE ONE SCHEMA (docs/schema-plan.md step 2; read-only). Runs tools/lib/schema.js over
   (a) the repo's built library items (js/kinds.js, after `node tools/build.js --fast`) and, given `--ledger <file>`, (b) a read of the Ledger's
   `things` tab saved as JSON ({ values: [[id, kind, words, goal, set, time, fields], ...] }, as the Sheets values API returns it; keep that file
   outside the repository). Prints violations by kind, field and rule, with a few examples by shape only (letters a, digits 9): no names, no ids.
   Usage: node tools/schema-report.js [--ledger <file>] [--json] */
'use strict';
const fs = require('fs'), path = require('path'), V = require('./lib/schema.js');
const ROOT = path.join(__dirname, '..');
function repoRows() {
  const ks = fs.readFileSync(path.join(ROOT, 'js/kinds.js'), 'utf8'), a = ks.indexOf('{');
  const K = JSON.parse(ks.slice(a, ks.indexOf('\n', a)).replace(/;\s*$/, '')).kinds, rows = [];
  Object.keys(K).forEach(k => (K[k].items || []).forEach(x => rows.push({ kind: k === 'person' ? 'person' : 'task', row: x })));
  return rows;
}
function ledgerRows(file) {
  const v = JSON.parse(fs.readFileSync(file, 'utf8')).values || [];
  return v.slice(1).map(V.ledgerRow).filter(Boolean);
}
function print(name, t) {
  console.log('\n## ' + name + ': ' + t.rows + ' rows, ' + t.bad + ' with a violation, ' + V.total(t) + ' violations');
  console.log('| kind | field | rule | count | examples (shape) |\n|---|---|---|---:|---|');
  Object.keys(t.by).sort((a, b) => t.by[b].n - t.by[a].n || (a < b ? -1 : 1)).forEach(k => { const [kind, f, r] = k.split('\t');
    console.log('| ' + kind + ' | ' + f + ' | ' + r + ' | ' + t.by[k].n + ' | ' + t.by[k].ex.map(s => '`' + s.replace(/\|/g, '/') + '`').join(' ') + ' |'); });
}
if (require.main === module) {
  const M = V.load(), args = process.argv.slice(2), li = args.indexOf('--ledger'), out = { repo: V.tally(M, repoRows()) };
  if (li !== -1) out.ledger = V.tally(M, ledgerRows(args[li + 1]));
  if (args.indexOf('--json') !== -1) console.log(JSON.stringify(out, null, 1));
  else { print('Repo library (js/kinds.js items)', out.repo); if (out.ledger) print('Ledger things (task and person rows)', out.ledger); }
}
module.exports = { repoRows, ledgerRows };
