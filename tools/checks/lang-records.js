/* @family. — tools/checks/lang-records.js NO GRAMMAR RECORD FAMILY SHRINKS UNSEEN (1 Jan, #3714: the reflexive step's new filter, "seen in two
   persons, one not the third", was put by one text replace on `agree` and `pairs` too; 14 Spanish and 9 Portuguese verbs dropped from the
   agreement records and every check passed). Each language's grammar file (tools/lang-grammar-records.js) keeps at least the count of each
   family that tools/lang-record-floor.json holds; a rebuild that keeps fewer fails, and a floor is lowered only by hand, its reason in the
   commit. Planted: the #3714 slip (agree and pairs filtered as reflexives). because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
const size = v => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0);
const slip = G => { const refl = m => Object.keys(m).length > 1 && Object.keys(m).some(pn => !/^3/.test(pn));
  return Object.assign({}, G, ...['agree', 'pairs'].map(k => ({ [k]: Object.fromEntries(Object.entries(G[k] || {}).filter(([, m]) => refl(m))) }))); };
function run(read, tracked, plant) {
  const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/lang-record-floor.json'), 'utf8')), L = require('../lib/lang-engine.js').langs(), out = [];
  Object.keys(L).filter(c => L[c].ud).forEach(c => { if (!F[c]) { out.push(c + ': no floor in tools/lang-record-floor.json'); return; }
    let G = JSON.parse(fs.readFileSync(path.join(ROOT, L[c].grammar), 'utf8')); if (plant && plant.p === 'slip') G = slip(G);
    Object.keys(F[c]).forEach(k => { if (size(G[k]) < F[c][k]) out.push(c + ': ' + L[c].grammar + ' `' + k + '` keeps ' + size(G[k]) + ', fewer than its floor ' + F[c][k] + ' (a filter meant for another family?)'); }); });
  return out;
}
module.exports = { run, fail: "a grammar record family shrank", pass: "every grammar record family keeps at least its floor",
  breaks: [{ what: 'agree and pairs filtered as reflexives (#3714)', p: 'slip' }] };
if (require.main === module) { const f = run(); f.forEach(x => console.error('lang-records: ' + x));
  module.exports.breaks.forEach(b => { if (!run(null, null, b).length) { console.error('lang-records: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('lang-records: ' + (f.length ? 'FAIL' : 'ok')); }
