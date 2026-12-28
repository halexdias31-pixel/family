/* @family. — tools/checks/grades-derived.js EACH GRADE SCALE FROM ITS SOURCE (owner, 7 Dec: no typed option lists): the regulators' and awarding
   bodies' scales live in data/settings/settings.json gradeScales only, each citing its source; no other settings file types a list or table of grades;
   and every grade a library row carries is in its scale: a regulated level's from settings.json gradeScales, a publisher's (band_type grade) the
   set its own rows carry, as its importer read them. because: should.once+world */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function faults(plant) {
  const out = [], G = require('../lib/one-settings.js').values().gradeScales || {}; /* settings.json gradeScales (was grade-scales.json) */
  Object.keys(G).forEach(k => { if (!G[k].source || !/^https:\/\//.test(G[k].cite || '') || !(G[k].grades || []).length) out.push('grade scale ' + k + ' names no source and citation'); });
  const all = new Set([].concat(...Object.values(G).map(s => s.grades)));
  const typed = [];
  const scan = (o, p) => { if (Array.isArray(o)) { if (o.length >= 3 && o.every(x => typeof x === 'string' && all.has(x)) && o.some(x => /^[A-E]\*?$|^[DMP]\*?$/.test(x))) typed.push(p); o.forEach((v, i) => scan(v, p + '[' + i + ']')); }
    else if (o && typeof o === 'object') { const ks = Object.keys(o); if (ks.length >= 5 && ks.filter(k => all.has(k)).length >= 5 && ks.some(k => /[A-E]/.test(k))) typed.push(p); ks.forEach(k => scan(o[k], p + '.' + k)); } };
  ['schema.json', 'settings.json', 'facets.json'].forEach(f => { const file = path.join(ROOT, 'data/settings', f); if (!fs.existsSync(file)) return; let j = JSON.parse(fs.readFileSync(file, 'utf8')); if (f === 'settings.json') { j = Object.assign({}, j); delete j.gradeScales; } /* the scales' own home */
    if (plant && plant.typed && f === 'settings.json') j = Object.assign({}, j, { planted: { grades: { 'A*': 8.5, A: 7, B: 6, C: 4.5, D: 3, E: 2 } } }); /* the schema is settings.json oneSchema, scanned with it */ scan(j, f); });
  typed.forEach(p => out.push(p + ' types a list or table of grades (data/settings/settings.json gradeScales holds the sources\' scales)'));
  /* a publisher's own scale: the grades its rows carry, never a typed list */
  const pub = {};
  fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8').split('\n').forEach(l => { if (!/"band_type":"grade"/.test(l)) return; const c = /"company":"([^"]*)"/.exec(l), v = /"band_value":"([^"]*)"/.exec(l); if (c && v) (pub[c[1]] = pub[c[1]] || new Set()).add(v[1]); });
  if (plant && plant.stray) (pub['1st Class Maths'] = pub['1st Class Maths'] || new Set()).add('Gold');
  Object.keys(pub).forEach(c => [...pub[c]].filter(v => !/^\d+$/.test(v) && !all.has(v)).forEach(v => out.push(c + ' carries grade ' + JSON.stringify(v) + ', which is neither on a source\'s scale nor a number its site ranks by')));
  return out;
}
module.exports = { fail: 'a grade scale is typed by hand, or a grade is on no scale', pass: 'each grade scale from its source (regulators\' cited, publishers\' from their own rows); none typed',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a grade table typed in kinds.json', typed: true }, { what: 'a publisher grade on no scale', stray: true }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('grades-derived: ' + x)); console.log('grades-derived: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
