/* @family. — tools/checks/kind-ratchet.js NO KIND BY NAME (owner: a new feature is mostly lines in data/settings/kinds.json; buttons and tags
   work the same everywhere): tools/kind-audit.js finds code naming a kind id (x.kind === 'question', a case over a kind, a list of kind ids);
   each place must be in tools/kind-ratchet.json `allow` ('file id': count), and an entry above what the code has fails too, so the list
   only shrinks. A rule of tools/ci.js. */
'use strict';
const A = require('../kind-audit.js');
function run(text, tracked, plant) {
  const files = A.trackedFiles(), allow = JSON.parse(text('tools/kind-ratchet.json')).allow, have = {}, out = [];
  if (plant) Object.assign(files, plant.files);
  A.audit(files).forEach(x => { const k = x.at.split(':')[0] + ' ' + x.id; (have[k] = have[k] || []).push(x); });
  Object.keys(have).forEach(k => { if (have[k].length > (allow[k] || 0)) out.push('kind by name: ' + have[k].map(x => x.at + ' ' + x.text).join(', ') + ' (move it into a kinds.json property; allowed ' + (allow[k] || 0) + ')'); });
  if (!plant) Object.keys(allow).forEach(k => { if ((have[k] || []).length < allow[k]) out.push('tools/kind-ratchet.json allows ' + allow[k] + ' for ' + k + ' but the code has ' + (have[k] || []).length + ': lower it'); });
  return out;
}
module.exports = { run, breaks: [
  { what: 'a kind compared by name', files: { 'js/x-kind.js': "const f = x => x.kind === 'question' ? 1 : 0;" } },
  { what: 'a switch over a kind', files: { 'js/x-kind.js': "function f(x) { switch (x.kind) { case 'person': return 1; } }" } },
  { what: 'a list of kind ids', files: { 'backend/x-kind.gs': "const f = r => ['person', 'tutor'].indexOf(S(r.kind)) >= 0;" } }],
  fail: 'code names a kind id outside tools/kind-ratchet.json: put the difference in a kinds.json property the one core reads', pass: 'no kind named in code beyond the shrinking allowlist' };
