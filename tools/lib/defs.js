/* @family. — tools/lib/defs.js EACH SUBJECT'S WEB, DERIVED FROM DEFINITIONS (owner, 1 Dec). Reads data/settings/definitions-<subject>.json (maths: the
   Peano premise and each concept's parts, the one hand input) and works out, by code alone:
   - needs: a concept needs its parts (you cannot learn a thing before what it is made of);
   - depth and order: a concept after all its parts (depth = 1 + its deepest part); among one depth, the one more concepts are built on first;
   - group: the concepts that share their deepest part (the genus they are made from), named by that part's name.
   Errors (returned, the step fails on them): a part that is no concept, a circular definition, a concept the premise does not reach.
   because: word:child+word:become (should asks that a child taught grows as much as possible) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const FILE = 'data/settings/definitions-maths.json';
/* EVERY SUBJECT WITH DEFINITIONS (found by file, no hand list): data/settings/definitions-<subject>.json */
const fileOf = sub => 'data/settings/definitions-' + (sub || 'maths') + '.json';
const subjects = () => fs.readdirSync(path.join(ROOT, 'data/settings')).map(f => (/^definitions-([a-z]+)\.json$/.exec(f) || [])[1]).filter(Boolean).sort();
function load(sub) { return JSON.parse(fs.readFileSync(path.join(ROOT, fileOf(sub)), 'utf8')); }

/* names: id -> name for every concept (the premise's own, the premises', the ideas'). */
function names(D, sub) {
  const out = { [D.premise.id]: D.premise.name }, rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  Object.keys(D.defs).forEach(id => { if (D.defs[id].name) out[id] = D.defs[id].name; });
  if (sub && sub !== 'maths') return out;
  rd('data/settings/premises.json').premises.forEach(p => { out[p.id] = p.name; });
  Object.assign(out, rd('data/settings/taxonomy.json').Maths.ideaNames);
  return out;
}

/* A part first: each concept after its parts. because: word:child+word:become (should asks that a child taught grows as much as possible) */
function derive(D, N, sub) {
  D = D || load(sub); N = N || names(D, sub);
  const P = D.premise.id, defs = { [P]: [] };
  Object.keys(D.defs).forEach(id => { defs[id] = D.defs[id].of || []; });
  const ids = Object.keys(defs), errors = [];
  ids.forEach(id => (defs[id] || []).forEach(p => { if (!(p in defs)) errors.push(id + ': its part ' + p + ' is no concept'); }));
  ids.forEach(id => { if (id !== P && !(defs[id] || []).length) errors.push(id + ': defined by nothing'); });
  /* depth by walking parts; a part met again on the same walk is a circle */
  const depth = {}, on = new Set();
  const dOf = (id, trail) => {
    if (depth[id] != null) return depth[id];
    if (on.has(id)) { errors.push('circular definition: ' + trail.concat(id).join(' -> ')); return 0; }
    on.add(id);
    const ps = (defs[id] || []).filter(p => p in defs);
    const d = ps.length ? 1 + Math.max(...ps.map(p => dOf(p, trail.concat(id)))) : 0;
    on.delete(id); return (depth[id] = d);
  };
  ids.forEach(id => dOf(id, []));
  /* reached from the premise: a concept whose every part is reached */
  const reached = new Set([P]);
  for (let grew = true; grew;) { grew = false; ids.forEach(id => { if (!reached.has(id) && defs[id].length && defs[id].every(p => reached.has(p))) { reached.add(id); grew = true; } }); }
  ids.filter(id => !reached.has(id)).forEach(id => errors.push(id + ': not reached from the premise ' + P));
  ids.forEach(id => { if (!(id in N)) errors.push(id + ': has no name in its source'); });
  const builtOn = {}; ids.forEach(id => defs[id].forEach(p => { builtOn[p] = (builtOn[p] || 0) + 1; }));
  const order = ids.slice().sort((a, b) => depth[a] - depth[b] || (builtOn[b] || 0) - (builtOn[a] || 0) || (a < b ? -1 : 1));
  /* genus: the deepest part; ties go to the part more concepts are built on, then the earlier in order */
  const at = {}; order.forEach((id, i) => { at[id] = i; });
  const genus = {}; ids.forEach(id => { const ps = defs[id].slice().sort((a, b) => depth[b] - depth[a] || (builtOn[b] || 0) - (builtOn[a] || 0) || at[a] - at[b]); if (ps.length) genus[id] = ps[0]; });
  const groups = {}; order.forEach(id => { const g = genus[id]; if (g) (groups[g] = groups[g] || { name: N[g], members: [] }).members.push(id); });
  return { premise: P, defs, names: N, depth, order, genus, groups, errors };
}

module.exports = { FILE, fileOf, subjects, load, names, derive };
