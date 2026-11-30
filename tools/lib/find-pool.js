/* @family. — tools/lib/find-pool.js WHAT FIND CAN SURFACE (owner, 30 Nov: coverage counts only what a student can reach in Find).
   Find's pool is data/questions.json: an active `question` row, not broken in data/question-status.json. A generated row's id is
   `Q-GEN-<template>-<8 hex>-…` and its `dfe` names the statements it answers. reach(node, tpl) is true only when such a row exists.
   subjects(): the subjects the data names (taxonomy.json, expected-papers.json, textbooks.json) — a question's subject outside it is a stray tag. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

let memo = null;
function pool() {
  if (memo) return memo;
  const status = (J('data/question-status.json').status) || {}, byNode = {}, subjectOf = {};
  fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8').split('\n').forEach(l => {
    const m = /"row_id":"([^"]+)"/.exec(l); if (!m || /"active":"False"/.test(l)) return;
    const s = /"subject":"([^"]*)"/.exec(l); if (s && s[1]) (subjectOf[s[1]] = subjectOf[s[1]] || []).push(m[1]);
    if (!/"kind":"question"/.test(l) || status[m[1]] === 'broken') return;
    const g = /^Q-GEN-(.+?)-[0-9a-f]{8}(-|$)/.exec(m[1]), d = /"dfe":"([^"]*)"/.exec(l);
    if (g && d) d[1].split(/[\s,]+/).filter(Boolean).forEach(n => (byNode[n] = byNode[n] || new Set()).add(g[1]));
  });
  return (memo = { byNode, subjectOf });
}
const reach = (node, tpl) => !!(pool().byNode[node] && pool().byNode[node].has(tpl));

function subjects() {
  const s = new Set(), tax = J('data/settings/taxonomy.json');
  Object.keys(tax).filter(k => k[0] !== '_').forEach(k => { s.add(tax[k].subject || k); (tax[k].subjects || []).forEach(x => s.add(x)); });
  J('data/settings/expected-papers.json').forEach(p => p.subject && s.add(p.subject));
  J('data/textbooks.json').forEach(b => String(b.subject || '').split(/,\s*/).forEach(x => x.trim() && s.add(x.trim())));
  return s;
}

/* EVERY TEMPLATE A TREE BINDS, at a level it generates at, with whether Find holds a question from it. */
function bound() {
  const cdir = path.join(ROOT, 'data/settings/curriculum'), out = [];
  fs.readdirSync(cdir).filter(c => fs.statSync(path.join(cdir, c)).isDirectory()).forEach(country =>
    fs.readdirSync(path.join(cdir, country)).filter(f => /\.json$/.test(f)).forEach(f => {
      const t = JSON.parse(fs.readFileSync(path.join(cdir, country, f), 'utf8'));
      if (!t.templates || !(t.gen && (t.gen.level || []).length)) return;
      Object.keys(t.templates).forEach(node => (t.templates[node] || []).forEach(tpl =>
        out.push({ at: `${country}/${f}`, node, tpl, reached: reach(node, tpl) })));
    }));
  return out;
}
module.exports = { pool, reach, subjects, bound };
