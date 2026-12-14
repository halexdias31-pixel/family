/* @family. — tools/checks/refs-one.js A SUBJECT, LEVEL OR TIER BY ITS ID (tools/lib/refs.js; owner, 9 Dec: ids defined once, every data file
   points to the id): every id content.json, expected-papers.json and sources.json write resolves to its one definition, and shows its name
   ("english-language" is English Language). Planted: a definition renamed (the id it gave is gone) must be caught. because: owner */
'use strict';
function faults(read) {
  const R = require('../lib/refs.js'), out = [];
  const one = (kind, v, at) => { try { R.name(kind, v, read); } catch (e) { out.push(at + ': ' + e.message); } };
  const J = f => JSON.parse(read(f));
  J('data/settings/settings.json').contentPipeline.value.families.forEach(f => { const c = f.card || {}; R.FIELDS.forEach(k => { if (c[k] != null) one(k, c[k], f.family + ' ' + k); });
    if (c.band_type === 'stage' && c.band_value != null) one('level', c.band_value, f.family + ' band_value'); });
  J('data/settings/settings.json').expectedPapers.value.forEach(e => { one('subject', e.subject, e.spec + ' subject'); one('level', e.level, e.spec + ' level'); });
  (J('data/settings/settings.json').contentSources.value.sources || []).forEach(s => ((s.days || {}).pages || []).forEach(p => (p.series || []).forEach(x => { if (x.tier != null) one('tier', x.tier, s.id + ' ' + x.code + ' tier'); })));
  if (R.name('subject', 'english-language', read) !== 'English Language') out.push('english-language does not show as English Language');
  return out;
}
module.exports = { fail: 'a data file points to a subject, level or tier id nothing defines', pass: 'every subject, level and tier id resolves to its one definition',
  run: (read, tracked, plant) => faults(plant ? f => (f === plant.file ? read(f).split(plant.from).join(plant.to) : read(f)) : read),
  breaks: [{ what: 'Functional Skills L2 renamed in settings.json', file: 'data/settings/settings.json', from: '"level":"Functional Skills L2"', to: '"level":"Functional Skills Level 2"' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('refs-one: ' + x)); const b = module.exports.breaks.map(x => module.exports.run(read, null, x).length);
  console.log('refs-one: ' + (f.length ? 'FAIL' : 'ok') + '; plants caught: ' + b.join(',')); process.exit(f.length ? 1 : 0); }
