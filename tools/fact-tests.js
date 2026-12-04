#!/usr/bin/env node
/* @family. — tools/fact-tests.js EVERY RULE DECIDED ONE WAY (owner, 4 Dec: no reader is left a choice). tools/lib/fact-tests.js holds one
   predicate per rule id; this fails when a key names no rule of data/settings/axioms.json, when a rule's planted break passes or its near
   miss faults, and prints each rule still with no predicate (the work left). --prove plants a key naming no rule and a predicate that lets
   its break through, and must catch both. because: should.oneway (the same goal by one rule, never one more rule) */
'use strict';
const fs = require('fs'), path = require('path');
const A = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/settings/axioms.json'), 'utf8'));
const facts = Object.keys(A).filter(k => k[0] !== '_' && k !== 'base' && k !== 'senses');
const ids = facts.flatMap(f => A[f].parts ? Object.keys(A[f].parts).map(p => f + '.' + p) : [f]);
function faults(RULES) {
  const out = [];
  Object.entries(RULES).forEach(([id, r]) => {
    if (!ids.includes(id)) out.push(id + ': names no rule in axioms.json');
    if (typeof r.screen !== 'function') out.push(id + ': no predicate');
    if (!(r.breaks || []).length || !(r.near || []).length) out.push(id + ': needs one planted break and one near miss');
    (r.breaks || []).forEach((a, i) => { if (!r.screen(...a).length) out.push(id + ': break ' + i + ' passed'); });
    (r.near || []).forEach((a, i) => { const f = r.screen(...a); if (f.length) out.push(id + ': near miss ' + i + ' faulted: ' + f[0]); });
  });
  return out;
}
const { RULES } = require('./lib/fact-tests.js');
if (process.argv.includes('--prove')) {
  const P = Object.assign({}, RULES, { 'world.zz': RULES['should.now'], 'should.now': Object.assign({}, RULES['should.now'], { screen: () => [] }) });
  const f = faults(P), miss = [['world.zz', 'a key naming no rule'], ['should.now: break', 'a break let through']].filter(([w]) => !f.some(l => l.includes(w)));
  if (miss.length) { console.error('fact-tests --prove: missed ' + miss.map(m => m[1]).join(', ')); process.exit(1); }
}
const bad = faults(RULES), open = ids.filter(id => !RULES[id]);
bad.forEach(l => console.error('fact-tests: ' + l));
console.log('fact-tests: ' + Object.keys(RULES).length + ' of ' + ids.length + ' rule(s) decided in code; still open: ' + open.join(', ') + '; ' + bad.length + ' problem(s)');
if (bad.length) process.exit(1);
// @check --prove (tools/check.js runs it in CI)
