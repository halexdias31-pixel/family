#!/usr/bin/env node
/* @family. — tools/fetch-science.js THE SCIENCE FACTS TABLES, FETCHED (owner, 30 Nov: "nothing hand-made"; coordinator: source tables from
   open structured data, never typed). Writes data/science/<table>.json, each with its `source` (the query or file it came from), `licence`
   and the rows, exactly as the source gives them; tools/spec-facts.js makes the questions from them. Sources:
     - Wikidata (CC0 1.0, https://www.wikidata.org/wiki/Wikidata:Licensing), by SPARQL: the sixty animals most written about (species, by
       sitelinks) in each class a primary curriculum names, their class; the parts of each human body system (a part of the human body whose name ends "system") and the system each is part of; where those animals live (P2974 habitat); what
       those animals eat (P1034 main food source) and whether each food is an animal or a plant (its taxon tree);
     - the GCSE science assessment objectives (Ofqual, GCSE subject level conditions and requirements for combined science, its
       "Assessment objectives" page; Open Government Licence v3.0): each objective's stem and the points it lists, the tutor-marked tasks' scheme;
     - CODATA recommended values (NIST, public domain as a work of the US government, https://physics.nist.gov/cuu/Constants/): the
       physical constants, value and unit.
   Run by hand or by CI when the tables should be refreshed (`node tools/fetch-science.js`); the build only reads the stored tables, so a
   build never waits on the network. because: world:wikidata */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'data', 'science');
const WD = 'https://query.wikidata.org/sparql', WD_LIC = 'CC0 1.0 (Wikidata: https://www.wikidata.org/wiki/Wikidata:Licensing)';
const UA = 'family-science-tables/1.0 (educational; contact via repository)';

const get = (url, args) => cp.execFileSync('curl', ['-sS', '-m', '120', '--retry', '4', '--retry-delay', '90', '--retry-all-errors', '-f', '-A', UA].concat(args || [], [url]), { maxBuffer: 1 << 28 }).toString();
function sparql(q) {
  const s = get(WD, ['-H', 'Accept: application/sparql-results+json', '--data-urlencode', 'query=' + q]);
  return JSON.parse(s).results.bindings.map(b => { const o = {}; Object.keys(b).forEach(k => { o[k] = b[k].value; }); return o; });
}
const qid = u => String(u).replace(/^.*\//, '');
const label = s => /^Q\d+$/.test(s) ? '' : s;   /* an item with no English label is left out */

/* THE CLASSES a primary programme of study names (fish, amphibians, reptiles, birds, mammals; insects) */
const CLASSES = { Q7377: 'mammal', Q5113: 'bird', Q10811: 'reptile', Q10908: 'amphibian', Q127282: 'fish', Q25371: 'fish', Q1390: 'insect' };
const Q = {
  /* one class at a time, down its taxon tree (the query service times out on all at once) */
  animals: c => `SELECT ?a ?n WHERE { ?a wdt:P171+ wd:${c} . hint:Prior hint:gearing "reverse" .
  ?a wikibase:sitelinks ?n FILTER(?n >= 40) ?a wdt:P105 wd:Q7432 } ORDER BY DESC(?n) LIMIT 60`,
  labels: ids => `SELECT ?a ?aLabel WHERE { VALUES ?a { ${ids.map(i => 'wd:' + i).join(' ')} }
  ?a rdfs:label ?aLabel FILTER(lang(?aLabel) = "en") }`,
  diet: ids => `SELECT ?a ?aLabel ?f ?fLabel WHERE { VALUES ?a { ${ids.map(i => 'wd:' + i).join(' ')} } ?a wdt:P1034 ?f.
  ?a rdfs:label ?aLabel FILTER(lang(?aLabel) = "en") ?f rdfs:label ?fLabel FILTER(lang(?fLabel) = "en") }`,
  kingdom: ids => `SELECT ?f ?k WHERE { VALUES ?f { ${ids.map(i => 'wd:' + i).join(' ')} } VALUES ?k { wd:Q729 wd:Q756 } ?f wdt:P171* ?k. }`,
  habitat: ids => `SELECT ?a ?aLabel ?h ?hLabel WHERE { VALUES ?a { ${ids.map(i => 'wd:' + i).join(' ')} } ?a wdt:P2974 ?h.
  ?a rdfs:label ?aLabel FILTER(lang(?aLabel) = "en") ?h rdfs:label ?hLabel FILTER(lang(?hLabel) = "en") }`,
  organs: `SELECT ?o ?oLabel ?s ?sLabel WHERE {
  ?s wdt:P361* wd:Q23852; rdfs:label ?sl. FILTER(lang(?sl) = "en" && STRENDS(?sl, " system"))
  ?o wdt:P361 ?s; wikibase:sitelinks ?n. FILTER(?n >= 15)
  ?o rdfs:label ?oLabel FILTER(lang(?oLabel) = "en") ?s rdfs:label ?sLabel FILTER(lang(?sLabel) = "en") }`,
};

function codata() {
  const url = 'https://physics.nist.gov/cuu/Constants/Table/allascii.txt', txt = get(url), rows = [];
  txt.split('\n').forEach(l => {
    const m = /^(\S.*?)\s{2,}(-?[\d. ]+(?:e-?\d+)?)(?:\.{3})?\s+(\(exact\)|[\d. ]+(?:e-?\d+)?)\s*(.*)$/.exec(l);
    if (m && !/^Quantity/.test(l)) rows.push({ name: m[1].trim(), value: m[2].replace(/ /g, ''), exact: m[3] === '(exact)', unit: m[4].trim() });
  });
  return { source: url, licence: 'Public domain (NIST, a work of the US government)', rows };
}

/* THE ASSESSMENT OBJECTIVES, read from the Ofqual PDF's text (pdftotext -layout): "AO1  Demonstrate ... of:  40%" then its points, each
   ending a line of its own, up to the next objective or the end of the table */
const AOPDF = 'https://assets.publishing.service.gov.uk/media/5d35b71aed915d0d083f29b7/gcse-subject-level-conditions-and-requirements-for-combined-science.pdf';
function objectives() {
  const tmp = path.join(require('os').tmpdir(), 'family-aos-' + process.pid + '.pdf');
  cp.execFileSync('curl', ['-sS', '-m', '120', '-f', '-o', tmp, AOPDF]);
  const txt = cp.execFileSync('pdftotext', ['-layout', tmp, '-']).toString(); fs.unlinkSync(tmp);
  const rows = []; let cur = null;
  txt.split('\n').forEach(l => {
    const m = /^\s*(AO\d)\s{2,}(.*?:)\s{2,}(\d+%)\s*$/.exec(l);
    if (m) { cur = { ao: m[1], stem: m[2], weight: m[3], points: [] }; if (!rows.some(r => r.ao === cur.ao)) rows.push(cur); else cur = null; return; }
    if (!cur) return;
    if (/^\S/.test(l)) { cur = null; return; }
    const t = l.replace(/^[^A-Za-z]+/, '').trim().replace(/[.,]$/, ''); if (t) cur.points.push(t);
  });
  return { source: AOPDF, licence: 'Open Government Licence v3.0 (Ofqual)', rows };
}
/* A TABLE ALREADY FETCHED is kept unless --refresh: the query service is slow, and each table is written as soon as it is read */
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
const have = f => (only && only !== f) || (!process.argv.includes('--refresh') && fs.existsSync(path.join(DIR, f + '.json')));
function run() {
  if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
  const out = {};
  const write = (f, source, rows) => fs.writeFileSync(path.join(DIR, f + '.json'), JSON.stringify({ about: 'FETCHED by tools/fetch-science.js — never edit by hand.', source, licence: WD_LIC, rows }, null, 1) + '\n');
  const rows = [], cls = {};
  if (!have('animals')) { Object.keys(CLASSES).forEach(c => { let got = []; try { got = sparql(Q.animals(c)); const L = {}; if (got.length) sparql(Q.labels(got.map(r => qid(r.a)))).forEach(r => { L[r.a] = r.aLabel; }); got.forEach(r => { r.aLabel = L[r.a] || ''; }); } catch (e) { console.log('fetch-science: class ' + c + ' not read (' + String(e.message).slice(0, 60) + ')'); }
    got.forEach(r => { const name = label(r.aLabel); if (!name) return; (cls[name] = cls[name] || new Set()).add(CLASSES[c]); if (!rows.some(x => x.name === name)) rows.push({ id: qid(r.a), name, class: CLASSES[c], sitelinks: +r.n }); }); });
  /* an animal in two of the classes is ambiguous for a child: left out */
  const animalsRead = rows.filter(r => cls[r.name].size === 1).sort((x, y) => y.sitelinks - x.sitelinks || (x.name < y.name ? -1 : 1));
  write('animals', Q.animals('<class>'), animalsRead); console.log('fetch-science: animals'); }
  const animals = have('diet') ? [] : JSON.parse(fs.readFileSync(path.join(DIR, 'animals.json'), 'utf8')).rows;
  if (!have('diet')) {
  const diet = []; for (let i = 0; i < animals.length; i += 200) diet.push(...sparql(Q.diet(animals.slice(i, i + 200).map(r => r.id))));
  /* each food's kingdom (animal or plant) from its own taxon tree, so a diet is herbivore, carnivore or omnivore by rule */
  const fids = [...new Set(diet.map(r => qid(r.f)))], kingdom = {};
  for (let i = 0; i < fids.length; i += 200) sparql(Q.kingdom(fids.slice(i, i + 200))).forEach(r => { (kingdom[qid(r.f)] = kingdom[qid(r.f)] || new Set()).add(qid(r.k) === 'Q729' ? 'animal' : 'plant'); });
  write('diet', Q.diet(['<animal>']) + '\n' + Q.kingdom(['<food>']), diet.filter(r => label(r.fLabel)).map(r => { const k = kingdom[qid(r.f)]; return { id: qid(r.a), name: r.aLabel, food: r.fLabel, food_id: qid(r.f), kingdom: k && k.size === 1 ? [...k][0] : '' }; })); }
  /* each animal's habitat (P2974), as Wikidata names it */
  if (!have('habitats')) { const A = JSON.parse(fs.readFileSync(path.join(DIR, 'animals.json'), 'utf8')).rows, H = [];
    for (let i = 0; i < A.length; i += 200) H.push(...sparql(Q.habitat(A.slice(i, i + 200).map(r => r.id))));
    write('habitats', Q.habitat(['<animal>']), H.filter(r => label(r.hLabel)).map(r => ({ id: qid(r.a), name: r.aLabel, habitat: r.hLabel, habitat_id: qid(r.h) }))); }
  if (!have('organs')) write('organs', Q.organs, sparql(Q.organs).filter(r => label(r.oLabel) && label(r.sLabel)).map(r => ({ id: qid(r.o), name: r.oLabel, system: r.sLabel })));
  if (!have('objectives')) fs.writeFileSync(path.join(DIR, 'objectives.json'), JSON.stringify(Object.assign({ about: 'FETCHED by tools/fetch-science.js — never edit by hand.' }, objectives()), null, 1) + '\n');
  if (!have('constants')) { const C = codata(); fs.writeFileSync(path.join(DIR, 'constants.json'), JSON.stringify(Object.assign({ about: 'FETCHED by tools/fetch-science.js — never edit by hand.' }, C), null, 1) + '\n'); }
  fs.readdirSync(DIR).forEach(f => console.log('fetch-science: ' + f + ' ' + JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).rows.length + ' rows'));
}
if (require.main === module) run();
module.exports = { run };
module.exports.io = { reads: [], writes: [] };
