/* @family. — tools/checks/qgen-derived-fresh.js THE STORED DERIVED TEMPLATES ARE WHAT THE RULES MAKE (13 Dec: a rules.json change that "changed
   no binding" by spec-tree's measure left data/settings/qgen-derived.json stale, and a fresh build would have switched off 620 physics questions):
   tools/spec-formulas.js build(), run on the current rules and sources, must give the committed file exactly. A change to rules.json, qgen.json
   or the stored sources that moves a binding shows here; regenerate (node tools/spec-formulas.js) and compare the questions before committing. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(text, tracked, plant) {
  const SF = require('../spec-formulas.js'), opt = {};
  if (plant && plant.drop) { const RU = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/curriculum/rules.json'), 'utf8'));
    RU.rules = RU.rules.filter(r => !(r.subject === 'science' && (r.any || []).includes(plant.drop))); opt.rules = RU; }
  const made = JSON.stringify(SF.build(opt)), held = JSON.stringify(require('../lib/qgen-store.js').read('derived'));
  if (made === held) return [];
  const a = JSON.parse(held), b = JSON.parse(made), gone = a.templates.filter(t => !b.templates.some(u => u.id === t.id)).map(t => t.id);
  return [SF.OUT + ' is not what tools/spec-formulas.js makes from the current rules (' + gone.length + ' template(s) would go' + (gone.length ? ': ' + gone.slice(0, 4).join(', ') : '') + ')'];
}
module.exports = { run, breaks: [{ what: 'a rule a derived equation is bound by dropped', drop: 'density' }],
  fail: 'the stored derived templates are stale: the rules no longer make them',
  pass: 'qgen-derived.json is exactly what the current rules and sources make' };
