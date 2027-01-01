/* @family. — tools/gen/concept-labels.js A SHAPE OF tools/gen.js: for each Wikidata item the card's `reads` file names (data/formula-concepts.json
   `lines`), its English label and aliases (what tools/checks/formula-concepts.js matches the line's name against), the classes it is an instance
   of (P31: a disambiguation page is never a concept) and its label in each of the card's `langs` (site language -> Wikidata language codes,
   the first that has one). One SPARQL query; no label is typed or machine-written. because: world:wikidata */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
module.exports = async c => {
  const lines = Object.assign({}, ...c.reads.map(f => { const j = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); return j.lines || j.names || {}; })), ids = [...new Set(Object.values(lines))].sort();
  const codes = [...new Set(['en'].concat(...Object.values(c.langs)))];
  const q = 'SELECT ?i ?p ?v WHERE { VALUES ?i { ' + ids.map(i => 'wd:' + i).join(' ') + ' } { ?i rdfs:label ?v BIND("label" AS ?p) } UNION { ?i skos:altLabel ?v BIND("alias" AS ?p) } UNION { ?i wdt:P31 ?v BIND("is" AS ?p) } }';
  const r = await fetch(c.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/sparql-results+json', 'User-Agent': 'family-site-build/1.0 (static site build)' }, body: 'query=' + encodeURIComponent(q) });
  if (!r.ok) throw new Error('concept-labels: ' + r.status);
  const items = {}; ids.forEach(i => (items[i] = { en: [], is: [], labels: {} }));
  (await r.json()).results.bindings.forEach(b => { const o = items[b.i.value.split('/').pop()], v = b.v, l = v['xml:lang'];
    if (b.p.value === 'is') o.is.push(v.value.split('/').pop());
    else if (l === 'en') o.en.push(v.value);
    else if (b.p.value === 'label' && codes.includes(l)) o.labels[l] = v.value; });
  Object.values(items).forEach(o => { o.en = [...new Set(o.en)].sort(); o.is = [...new Set(o.is)].sort();
    const by = o.labels; o.labels = {}; Object.keys(c.langs).forEach(s => { const k = c.langs[s].find(x => by[x]); if (k) o.labels[s] = by[k]; }); });
  return { _about: 'BUILT by tools/gen.js (card world:wikidata data/concept-labels.json): each formula concept\'s Wikidata names; never edit.', source: c.endpoint, licence: 'CC0 1.0', items };
};
