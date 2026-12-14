/* @family. — tools/checks/ssot-ratchet.js ONE FACT, ONE PLACE, AND NEVER MORE COPIES (standing orders: fewer sources of truth; track the count):
   tools/ssot-audit.js counts the facts written in more than one place; this fails when that count is above tools/ssot-ratchet.json `max`.
   Going down never fails: lower `max` to the new count in the same PR. A rule of tools/ci.js. */
'use strict';
const A = require('../ssot-audit.js');
function run(text, tracked, plant) {
  const files = A.trackedFiles(), max = JSON.parse(text('tools/ssot-ratchet.json')).max;
  if (plant) Object.assign(files, typeof plant.files === 'function' ? plant.files(files) : plant.files);
  const n = A.audit(files).length;
  return n > max ? ['ssot: ' + n + ' duplicate facts, more than the ratchet ' + max + ' (node tools/ssot-audit.js --write; see docs/ssot-report.md)'] : [];
}
module.exports = { run, breaks: [{ what: 'a settings entry\'s fetched names stated again by hand (its _generated mark taken off)', files: f => { const j = JSON.parse(f['data/settings/settings.json']); delete j.sourceNames._generated; return { 'data/settings/settings.json': JSON.stringify(j, null, 1) }; } }, { what: 'a fetched value typed again in a settings entry no card fills', files: f => { const j = JSON.parse(f['data/settings/settings.json']); j.planted = { value: { source: ['register-api.ofqual.gov.uk', 'www.gov.uk/government/collections/national-curriculum'] } }; return { 'data/settings/settings.json': JSON.stringify(j, null, 1) }; } }, { what: 'a list written twice', files: { 'tools/x1.js': "const A = ['alpha', 'beta', 'gamma'];", 'tools/x2.js': "const B = ['gamma', 'alpha', 'beta'];" } }, { what: 'one words.json text under a second key, its case aside', files: f => { const j = JSON.parse(f['data/settings/words.json']);
    j.words['planted-undo'] = String(j.words.undo).toLowerCase() + '.'; return { 'data/settings/words.json': JSON.stringify(j, null, 1) }; } }, { what: 'one function written twice', files: { 'tools/x3.js': 'function F(a, b) { const out = []; for (const x of a) { if (b.includes(x)) out.push(x * 2); else out.push(x + 1); } return out.filter(Boolean).sort(); }', 'tools/x4.js': 'function G(p, q) { const out = []; for (const x of p) { if (q.includes(x)) out.push(x * 2); else out.push(x + 1); } return out.filter(Boolean).sort(); }' } }, { what: 'a name stated in two data files', files: { 'data/settings/x1.json': '{"label": "Planted Board GCSE Maths"}', 'data/settings/x2.json': '{"name": "Planted Board GCSE Maths"}' } }],
  fail: 'a fact is written in a new second place: derive it from the first (node tools/ssot-audit.js --list 20)', pass: 'no more duplicate facts than the ratchet' };
