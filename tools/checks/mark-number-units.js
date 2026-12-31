/* @family. — tools/checks/mark-number-units.js A NUMBER IN WORDS, AN AMOUNT IN ANOTHER UNIT, A NUMBER AFTER A LETTER (owner, 31 Dec), through
   the site's one marker (js/shared-mark-one.js markOne_, as tools/checks/key-self.js loads it):
   - a number written in words scores ("twelve" for 12, "three point five" for 3.5, "twenty-one" for 21, and in each reading language: "doze",
     "doce", and British "one hundred and five", its "and" CLDR's English %%and rule), but "not twelve" does not;
   - the same amount in another unit scores where equal ("3500 cm" for 35 m, "2 h" for 120 min), "35 cm" for 35 m does not;
   - a unit written out is the unit it names ("two metres" is not 2 km, "two thousand metres" is);
   - "x2+2" for 2x + 2 is wrong (x2 is not 2x), "2x+2" right.
   The words and sizes are data/number-units.json (Unicode CLDR, tools/number-units-records.js), each source cited with its sha256.
   Planted: the number words emptied; the unit sizes made all one; x2 read as 2x again. because: owner */
'use strict';
const CASES = [['12', 'twelve', true], ['12', 'not twelve', false], ['3.5', 'three point five', true], ['21', 'twenty-one', true], ['12', 'doze', true], ['12', 'doce', true],
  ['12', 'thirteen', false], ['105', 'one hundred and five', true], ['105', 'one hundred and six', false], ['178 m', 'one hundred and seventy-eight metres', true], ['35 m', '3500 cm', true], ['35 m', '35 cm', false], ['120 min', '2 h', true], ['35 m', '35 kg', false], ['2 km', 'two metres', false], ['2 km', 'two thousand metres', true]];
const ALG = [['x2+2', false], ['2x+2', true], ['2+x2', false]];
function run(read, tracked, plant) {
  const out = [], NU = JSON.parse(read('data/number-units.json'));
  Object.entries(NU.sources || {}).forEach(([k, s]) => { if (!/^https:\/\//.test(s.url || '') || String(s.sha256 || '').length !== 64 || !s.fetched) out.push('data/number-units.json: ' + k + ' has no address, sha256 or date'); });
  const R = f => {
    if (plant && plant.p === 'nowords' && f === 'data/number-units.json') { const J = JSON.parse(read(f)); Object.values(J.words).forEach(w => { w.n = {}; }); return JSON.stringify(J); }
    if (plant && plant.p === 'noand' && f === 'data/number-units.json') { const J = JSON.parse(read(f)); J.words.en.join = []; return JSON.stringify(J); }
    if (plant && plant.p === 'oneunit' && f === 'data/number-units.json') { const J = JSON.parse(read(f)); Object.keys(J.units).forEach(u => { J.units[u] = ['one', 1]; }); return JSON.stringify(J); }
    if (plant && plant.p === 'x2' && f === 'js/shared-marking.js') return read(f).replace('if (NA(given) && !NA(m[2])) return', 'if (false) return');
    return read(f); };
  let mark; try { mark = require('./key-self.js').marker(R, null); } catch (e) { return ['the marker does not load: ' + e.message]; }
  CASES.forEach(([k, g, want]) => { const got = mark.of({ marks: 1, answer: '<b>' + k + '</b>', accept: k, html: 'Work it out.' }, g);
    if (got !== want) out.push('"' + g + '" for ' + k + ' is marked ' + got + ', not ' + want); });
  const X = { marks: 1, answer: '2x+2', accept: '', html: 'Simplify <i>x</i> + <i>x</i> + 2' };
  ALG.forEach(([g, want]) => { const got = mark.of(X, g); if (got !== want) out.push('"' + g + '" for 2x + 2 is marked ' + got + ', not ' + want); });
  return out;
}
module.exports = { run, fail: 'the one marker reads a number in words, another unit or a number after a letter not as the owner decided',
  pass: '"twelve" scores for 12, "3500 cm" for 35 m, "x2+2" is wrong for 2x + 2 (and "not twelve", "35 cm" stay wrong)',
  breaks: [{ what: 'the number words emptied', p: 'nowords' }, { what: 'every unit the same size', p: 'oneunit' }, { what: 'English without its joining and', p: 'noand' }, { what: 'x2 read as 2x', p: 'x2' }] };
