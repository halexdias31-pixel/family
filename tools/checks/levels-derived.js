/* @family. — tools/checks/levels-derived.js ONE LEVEL LADDER (owner, 6 Dec: fewer sources of truth, docs/ssot.md D4): the rung and key stages of a
   level the school years name (data/settings/isced.json school.uk: an exam that ends a stage, or a stage with none) are derived at build
   (tools/cards-gen.js), never typed in settings.json levels; and the levels both sides get are byte-identical to the typed table they replace
   (tools/fixtures/levels.sha256). because: should.once */
'use strict';
function faults(plant) {
  const fs = require('fs'), path = require('path'), crypto = require('crypto'), ROOT = path.join(__dirname, '..', '..'), out = [];
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).levels.value.list, I = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).iscedLevels.value.school.uk;
  const named = new Set(I.years.map(y => I.exams[y.stage] || y.stage));
  const list = plant && plant.typed ? S.map(e => (e.level === 'GCSE' ? Object.assign({}, e, { rung: 3 }) : e)) : S;
  list.filter(e => named.has(e.level) && (e.rung !== undefined || e.stages !== undefined)).forEach(e => out.push('settings.json levels types the rung or stages of ' + e.level + ' (the school years say them)'));
  const core = fs.existsSync(path.join(ROOT, 'js/settings.js')) ? fs.readFileSync(path.join(ROOT, 'js/settings.js'), 'utf8') : '', m = /const SHARED_SETTINGS = (\{.*\});/.exec(core);
  if (!m) return out.concat(['js/settings.js has no SHARED_SETTINGS (run the fast build)']);
  let lv = JSON.stringify(JSON.parse(m[1]).levels); if (plant && plant.moved) lv = lv.replace('"rung":4', '"rung":5');
  const h = crypto.createHash('sha256').update(lv).digest('hex'), want = fs.readFileSync(path.join(ROOT, 'tools/fixtures/levels.sha256'), 'utf8').trim();
  if (h !== want) out.push('the levels both sides get moved: ' + h.slice(0, 12) + ', proven ' + want.slice(0, 12));
  return out;
}
module.exports = { fail: 'the level ladder is typed twice or moved', pass: 'the school levels derived from the school years, the table byte-identical', run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a rung typed again', typed: true }, { what: 'a rung moved', moved: true }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('levels-derived: ' + x)); console.log('levels-derived: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
