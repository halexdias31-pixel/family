#!/usr/bin/env node
/* IDS NEVER CHANGE (owner, 1 Dec): every curriculum node id a question pointed at before this change (data/questions.json `dfe`, at the
   merge base with origin/main; on main, the commit before) is still a node or an `alias` of one in data/settings/curriculum/<country>/*.json.
   Red fails CI (.github/workflows/checks.yml). because: word:derive (least work: a copy is work that helps nobody) */
const { execFileSync } = require('child_process');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30 }).trim();
const CU = require('./lib/curriculum.js');

function known() {
  const ids = new Set();
  CU.entries().forEach(e => { e.T.nodes.forEach(n => ids.add(n.id)); Object.keys(e.T.alias || {}).forEach(a => { if (e.T.nodes.some(n => n.id === e.T.alias[a])) ids.add(a); }); });
  return ids;
}
function pointed(rows) { const s = new Set(); rows.forEach(r => String(r[CU.FIELD] || '').split(/\s+/).filter(Boolean).forEach(id => s.add(id))); return s; }
function lost(before, ids) { return [...before].filter(id => !ids.has(id)).sort(); }

function base() {
  const head = git('rev-parse', 'HEAD');
  let b = ''; try { b = git('merge-base', 'HEAD', 'origin/main'); } catch (e) { b = ''; }
  if (!b || b === head) { try { b = git('rev-parse', 'HEAD~1'); } catch (e) { return ''; } }
  return b;
}
function prove() {
  const ids = new Set(['a', 'b']);
  if (lost(new Set(['a', 'c']), ids).join() !== 'c') throw new Error('ids-kept --prove: a vanished id was not caught');
  if (lost(new Set(['a']), ids).length) throw new Error('ids-kept --prove: a kept id was flagged');
}

if (require.main === module) {
  prove();
  const b = base();
  if (!b) { console.log('ids-kept: no earlier commit to compare'); process.exit(0); }
  let before;
  try { before = pointed(JSON.parse(git('show', b + ':data/questions.json'))); } catch (e) { console.log('ids-kept: no questions at ' + b.slice(0, 8)); process.exit(0); }
  const gone = lost(before, known());
  if (gone.length) { console.error('ids-kept: ' + gone.length + ' node id(s) questions pointed at are gone (give each an `alias` to its node): ' + gone.slice(0, 30).join(', ')); process.exit(1); }
  console.log('ids-kept: all ' + before.size + ' node ids questions pointed at (at ' + b.slice(0, 8) + ') are nodes or aliases');
}
module.exports = { known, pointed, lost };
// @check (tools/check.js runs it in CI)
