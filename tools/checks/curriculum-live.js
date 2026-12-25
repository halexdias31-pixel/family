/* @family. — tools/checks/curriculum-live.js THE LIVE CURRICULUM IS THE PIPELINE'S, NEVER A HAND COPY (25 Dec, owner.json: nothing hand-made):
   each country's live tree (data/settings/curriculum/<country>/<subject>.json) is exactly what tools/spec-tree.js makes from the stored
   government documents and settings.json curriculumRules (the generated tree switched live, `budget` aside: it is measured), and
   data/settings/concepts.json is exactly what tools/concept-web.js makes from them. A hand edit to either fails here; change the sources or
   the rules and run those two tools. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const out = [], have = f => (plant && plant.live && plant.live[f] != null ? plant.live[f] : read(f));
  const ST = require('../spec-tree.js'), b = ST.build({ skipMeasure: true }), noBudget = t => { const c = JSON.parse(t); delete c.budget; return JSON.stringify(c); };
  Object.keys(b.decisions).forEach(c => {
    const d = b.decisions[c];
    if (!d.switched) out.push(c + ': the generated tree is not live (' + d.why.join('; ') + ')');
    Object.keys(d.per).forEach(sub => { const f = d.per[sub].e.file, want = b.files[f];
      if (want && noBudget(have(f)) !== noBudget(want)) out.push(f + ': not the file tools/spec-tree.js makes (a hand edit?)'); });
  });
  const CW = require('../concept-web.js');
  if (have(CW.OUT) !== CW.render(CW.data())) out.push(CW.OUT + ': not the file tools/concept-web.js makes (a hand edit?)');
  return out;
}
const edit = (f, fn) => () => { const t = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', '..', f), 'utf8')); fn(t); return JSON.stringify(t, null, 1) + '\n'; };
module.exports = { run, fail: 'make the live curriculum with tools/spec-tree.js and tools/concept-web.js, never by hand',
  pass: 'the live curriculum trees and the concept web are the pipeline\'s own output',
  breaks: [
    { what: 'a statement renamed by hand in the live maths tree', get live() { return { 'data/settings/curriculum/uk/maths.json': edit('data/settings/curriculum/uk/maths.json', t => { t.nodes[3].name += ' (by hand)'; })() }; } },
    { what: 'a template mapped by hand in the live science tree', get live() { return { 'data/settings/curriculum/uk/science.json': edit('data/settings/curriculum/uk/science.json', t => { const k = Object.keys(t.templates)[0]; t.templates[k] = t.templates[k].concat('hcf'); })() }; } },
    { what: 'a concept renamed by hand', get live() { return { 'data/settings/concepts.json': edit('data/settings/concepts.json', t => { t.concepts[0].name += ' (by hand)'; })() }; } },
  ] };
