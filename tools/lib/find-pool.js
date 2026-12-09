/* @family. — tools/lib/find-pool.js WHAT FIND CAN SURFACE (owner, 30 Nov: coverage counts only what a student can reach in Find).
   Find's pool is data/questions.json: an active `question` row, not broken in data/question-status.json. A generated row's id is
   `<the tree's gen.row_prefix><template>-<8 hex>-…` and its `dfe` names the statements it answers. reach(node, tpl) is true only when such a row exists.
   unmapped(): the subjects no source maps onto the one subject list (tools/subjects.js) — a stray tag. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

let memo = null;
function pool() {
  if (memo) return memo;
  const status = (J('data/question-status.json').status) || {}, byNode = {}, subjectOf = {};
  fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8').split('\n').forEach(l => {
    const m = require('./patterns.js').ROW_ID_JSON.exec(l); if (!m || require('./patterns.js').INACTIVE_JSON.test(l)) return;
    const s = /"subject":"([^"]*)"/.exec(l); if (s && s[1]) (subjectOf[s[1]] = subjectOf[s[1]] || []).push(m[1]);
    if (!require('./patterns.js').KIND_QUESTION_JSON.test(l) || status[m[1]] === 'broken') return;
    const g = /^(.+)-[0-9a-f]{8}(-|$)/.exec(m[1]), d = require('./patterns.js').DFE_JSON.exec(l);
    if (g && d) d[1].split(/[\s,]+/).filter(Boolean).forEach(n => (byNode[n] = byNode[n] || new Set()).add(g[1]));
  });
  return (memo = { byNode, subjectOf });
}
/* A TEMPLATE REACHES A STATEMENT when a row `<the tree's gen.row_prefix><template>-<8 hex>…` names it. */
const reach = (node, tpl, prefix) => !!(pool().byNode[node] && pool().byNode[node].has((prefix || 'Q-GEN-') + tpl));

/* THE SUBJECTS NO SOURCE MAPS (tools/subjects.js: Ofqual's list, and each other name mapped onto it mechanically). */
function unmapped() { return new Set(require('../subjects.js').build().unmapped); }

/* EVERY TEMPLATE A TREE BINDS, at a level it generates at, with whether Find holds a question from it. */
function bound() {
  const cdir = path.join(ROOT, 'data/settings/curriculum'), out = [];
  fs.readdirSync(cdir).filter(c => fs.statSync(path.join(cdir, c)).isDirectory()).forEach(country =>
    fs.readdirSync(path.join(cdir, country)).filter(f => /\.json$/.test(f)).forEach(f => {
      const t = JSON.parse(fs.readFileSync(path.join(cdir, country, f), 'utf8'));
      if (!t.templates || !(t.gen && (t.gen.level || []).length)) return;
      Object.keys(t.templates).forEach(node => (t.templates[node] || []).forEach(tpl =>
        out.push({ at: `${country}/${f}`, node, tpl, reached: reach(node, tpl, t.gen.row_prefix) })));
    }));
  return out;
}
module.exports = { pool, reach, unmapped, bound };
