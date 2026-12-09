/* @family. — tools/checks/label-senses.js EACH LABEL ITS SOURCE'S WORD (data/settings/owner.json decisions, words and labels: each word carries its Wikidata
   sense where one exists; a word without one is listed as a gap): every kinds.json facet label (its words.json `field-<name>`, through aliases) is either a word with its
   one sense in settings.json `senses` (a Wikidata lexeme sense, L…-S…) or listed in settings.json `labelGaps`; a listed one that now has a
   sense is taken off the list. So the gaps are said, and none is added unseen. Planted: a sense dropped. because: world:wikidata+should.word */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const R = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
  const K = R('data/settings/kinds.json').kinds, W = R('data/settings/words.json'), S = R('data/settings/settings.json'), words = W.words || W;
  const sen = Object.assign({}, S.senses.value), gaps = (S.labelGaps || {}).value || [], out = [];
  if (plant && plant.drop) delete sen[plant.drop];
  Object.keys(sen).forEach(w => { if (!/^L\d+-S\d+$/.test(sen[w])) out.push('the sense of "' + w + '" is not a lexeme sense: ' + sen[w]); });
  const seen = new Set();
  Object.keys(K).forEach(k => (K[k].facets || []).forEach(f => { let L = 'field-' + f.field; if (words[L] === undefined && (W.aliases || {})[L]) L = W.aliases[L]; if (words[L] === undefined || seen.has(L)) return; seen.add(L);
    const w = typeof words[L] === 'string' ? words[L] : words[L] && words[L].en ? words[L].en : L, one = String(w).trim().toLowerCase(), has = !!(sen[one] || sen[L]);
    if (!has && gaps.indexOf(L) < 0) out.push(k + '.' + f.field + ': the label "' + L + '" (' + w + ') has no sense and is not listed as a gap');
    if (has && gaps.indexOf(L) >= 0) out.push('"' + L + '" has its sense now: take it off labelGaps'); }));
  gaps.forEach(L => { if (!seen.has(L)) out.push('labelGaps lists "' + L + '", which is no facet label'); });
  if (JSON.stringify(gaps) !== JSON.stringify([...gaps].sort()) || new Set(gaps).size !== gaps.length) out.push('labelGaps is not sorted and each once');
  return out;
}
module.exports = { fail: 'a facet label has no sense and is not listed as a gap', pass: 'every facet label its word\'s one Wikidata sense, or a listed gap',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a sense dropped', drop: 'grade' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('label-senses: ' + x)); console.log('label-senses: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
