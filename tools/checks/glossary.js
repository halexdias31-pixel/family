/* @family. — tools/checks/glossary.js ONE WORD PER IDEA (owner, 12 Dec; docs/glossary.md): a banned synonym (item, thing, facet, field,
   submission, reply, author, creator) counted as a word in tracked js/, backend/ and data/settings/words.json (camelCase split, so taskAct_
   counts as item). tools/glossary-ratchet.json `allow` holds each word's count; more than that fails, so new code says the chosen word. When a
   rename lowers a count, lower the number there too (a ratchet: it only goes down). Ledger tab and column names stay until their data job. */
'use strict';
const RATCHET = 'tools/glossary-ratchet.json';
const inScope = f => /^(js\/[^/]+\.js|backend\/[^/]+\.gs|data\/settings\/words\.json)$/.test(f);
function count(text, files, banned) {
  const have = {};
  /* the words' other languages repeat each English key: counted once, in English (owner, 22 Dec: any language). */
  const said = f => { const s = text(f); if (f !== 'data/settings/words.json') return s; try { const o = JSON.parse(s); delete o.translations; return JSON.stringify(o); } catch (e) { return s; } };
  files.forEach(f => { const t = said(f).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/);
    t.forEach(w => { const b = banned[w] ? w : (w.endsWith('s') && banned[w.slice(0, -1)] ? w.slice(0, -1) : (w.endsWith('ies') && banned[w.slice(0, -3) + 'y'] ? w.slice(0, -3) + 'y' : ''));
      if (b) have[b] = (have[b] || 0) + 1; }); });
  return have;
}
function run(text, tracked, plant) {
  const R = JSON.parse(text(RATCHET)), files = tracked.filter(inScope), read = plant ? f => (plant.files[f] != null ? text(f) + '\n' + plant.files[f] : text(f)) : text;
  const have = count(read, files, R.banned), out = [];
  Object.keys(R.banned).forEach(w => { if ((have[w] || 0) > (R.allow[w] || 0)) out.push('"' + w + '" is said ' + have[w] + ' times, above the ' + (R.allow[w] || 0) + ' allowed: say "' + R.banned[w] + '" (docs/glossary.md)'); });
  return out;
}
module.exports = { run, count, inScope, breaks: [
  { what: 'new item variables', files: { 'js/core.js': 'const itemNew_ = 1;'.repeat(5000) } },
  { what: 'new facets in comments', files: { 'backend/core.gs': '/* the facet */'.repeat(5000) } }],
  fail: 'a banned synonym was added: use the glossary word (docs/glossary.md, tools/glossary-ratchet.json)', pass: 'no banned synonym beyond the shrinking counts' };
if (require.main === module) { /* node tools/checks/glossary.js: print today's counts */
  const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), t = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const files = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(f => f && inScope(f) && fs.existsSync(path.join(ROOT, f)));
  console.log(JSON.stringify(count(t, files, JSON.parse(t(RATCHET)).banned)));
}
