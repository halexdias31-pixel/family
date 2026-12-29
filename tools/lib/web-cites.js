/* @family. — tools/lib/web-cites.js A STEP'S PUBLIC SOURCE, AND QUESTIONS LINKED TO STEPS BY RULE (owner, 25-26 Dec: everything derived).
   A step's optional `cites` names nodes of a curriculum tree (data/curriculum/uk/<subject>.json: the DfE programme of study and GCSE
   subject content, each node with its printed source). A question is linked to a step by one rule, never by hand: each of its `dfe` nodes
   walks up its tree's parents to the nearest node a step cites; that step holds the question. Faults: a cite naming no node; a node cited by
   two steps (two routes for one statement). `cites` is never in a step's record, so a source never moves a step. */
'use strict';
const WC = require('./web-core.js');
const UK = 'data/curriculum/uk/', TREES = require('fs').readdirSync(require('path').join(__dirname, '..', '..', UK)).filter(f => f.endsWith('.json')).sort().map(f => UK + f), TREE = TREES.join(', '); /* every subject tree a step may cite */
function index(read, steps) {
  const node = new Map(), by = new Map(), faults = [];
  TREES.forEach(f => (JSON.parse(read(f)).nodes || []).forEach(n => node.set(n.id, n)));
  steps.forEach(s => (s.cites || []).forEach(c => { const at = (s.file || '') + ': ' + JSON.stringify(WC.norm(s.claim));
    if (!node.has(c)) return faults.push(at + ' cites ' + c + ', which no node of ' + TREE + ' is');
    if (by.has(c)) return faults.push(c + ' is cited by two steps; one statement, one step');
    by.set(c, WC.key(s.claim)); }));
  const stepOf = id => { const seen = new Set(); while (id && !seen.has(id)) { if (by.has(id)) return by.get(id); seen.add(id); id = (node.get(id) || {}).parent; } return null; };
  return { faults, stepOf, by, node };
}
/* questions -> { step key: [row ids] }, and how many matched none */
function link(I, questions) {
  const out = {}; let none = 0;
  questions.forEach(q => { const ks = [...new Set(String(q.dfe || '').split(/\s+/).filter(Boolean).map(I.stepOf).filter(Boolean))];
    if (!ks.length) return none++; ks.forEach(k => (out[k] = out[k] || []).push(q.row_id)); });
  return { steps: out, none };
}
module.exports = { TREE, TREES, index, link };
