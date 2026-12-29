/* @family. — tools/checks/resist-rule.js RESISTANCE IS ELECTRICAL ONLY WHERE IT IS (audit walk, 29 Dec: the curriculum rule `\bresistance\b`
   gave V=IR questions to "antibiotic resistance in bacteria" and "air resistance"). The rule in settings.json curriculumRules whose skills are
   the potential difference, current, resistance equation matches an electrical statement and none of the others. Planted: the plain word back. because: should.now */
'use strict';
const SAYS = [['describe the evidence for evolution, including fossils and antibiotic resistance in bacteria', false], ['identify the effects of air resistance, water resistance and friction', false],
  ['resistance to motion of air and water', false], ['current, potential difference and resistance in series and parallel circuits', true], ['measure the resistance of a wire', true]];
function run(read, tracked, plant) {
  const S = JSON.parse(read('data/settings/settings.json')), out = [], rules = [];
  (function walk(v) { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (Array.isArray(v.any) && Array.isArray(v.skills) && v.skills.some(k => /^eq-potential-difference-current-resistance/.test(k)) && v.any.some(a => /resistance/.test(a)) && !v.all) rules.push(v); Object.values(v).forEach(walk); } })(S.curriculumRules);
  if (!rules.length) return ['settings.json curriculumRules: the V=IR rule on "resistance" not found'];
  rules.forEach(r => { const any = r.any.map(a => (plant && /resistance/.test(a) && !/\^/.test(a) ? '\\bresistance\\b' : a)), none = (r.none || []).map(a => new RegExp(a, 'i'));
    const hit = t => any.some(a => new RegExp(a, 'i').test(t)) && !none.some(n => n.test(t));
    SAYS.forEach(([t, want]) => { if (hit(t) !== want) out.push('"' + t + '" ' + (want ? 'is not given' : 'is given') + ' the V=IR skills'); }); });
  return out;
}
module.exports = { run, fail: 'a non-electrical resistance is given V=IR questions', pass: 'only electrical resistance is given V=IR questions', breaks: [{ what: 'the plain word back' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('resist-rule: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('resist-rule: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
