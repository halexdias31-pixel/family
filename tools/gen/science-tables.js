/* @family. — tools/gen/science-tables.js A SHAPE OF tools/gen.js: the science facts tables (data/science/<table>.json), each with its
   `source` and `licence` and the rows exactly as the source gives them: Wikidata by SPARQL (the card's `classes` and `queries`: animals per
   class, their diet and each food's kingdom, habitats, the organs of each body system), Ofqual's assessment objectives (`objectives`, a PDF read
   by pdftotext) and CODATA (`codata`, NIST's table). A table already read is kept unless the card says `refresh` (the query service is slow);
   it writes its own files, so it returns null. because: world:wikidata */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const DIR = path.join(ROOT, 'data', 'science');
const WD = 'https://query.wikidata.org/sparql', WD_LIC = 'CC0 1.0 (Wikidata: https://www.wikidata.org/wiki/Wikidata:Licensing)';
const UA = 'family-science-tables/1.0 (educational; contact via repository)';

/* A TIME BUDGET OF ITS OWN (6 Dec: the weekly subjects run was cancelled at 20 minutes in this step): every fetch fits in what is left of
   SCIENCE_BUDGET_S (default 600 s); once it is spent, the tables not yet read are kept as they are, never half-written. */
const BUDGET_END = Date.now() + 1000 * (process.env.SCIENCE_BUDGET_S != null && process.env.SCIENCE_BUDGET_S !== '' ? +process.env.SCIENCE_BUDGET_S : 600);
const left = () => Math.floor((BUDGET_END - Date.now()) / 1000);
const spent = () => { const e = new Error('science: time budget spent'); e.budget = true; return e; };
const get = (url, args) => { const t = left(); if (t < 10) throw spent();
  try { return cp.execFileSync('curl', ['-sS', '-m', String(Math.min(120, t)), '--retry', '4', '--retry-delay', '30', '--retry-max-time', String(t), '--retry-all-errors', '-f', '-A', UA].concat(args || [], [url]), { maxBuffer: 1 << 28 }).toString(); } catch (e) { if (left() < 10) throw spent(); throw e; } };
function sparql(q) {
  const s = get(WD, ['-H', 'Accept: application/sparql-results+json', '--data-urlencode', 'query=' + q]);
  return JSON.parse(s).results.bindings.map(b => { const o = {}; Object.keys(b).forEach(k => { o[k] = b[k].value; }); return o; });
}
const qid = u => String(u).replace(/^.*\//, '');
const label = s => /^Q\d+$/.test(s) ? '' : s;   /* an item with no English label is left out */

function codata(url) {
  const txt = get(url), rows = [];
  txt.split('\n').forEach(l => {
    const m = /^(\S.*?)\s{2,}(-?[\d. ]+(?:e-?\d+)?)(?:\.{3})?\s+(\(exact\)|[\d. ]+(?:e-?\d+)?)\s*(.*)$/.exec(l);
    if (m && !/^Quantity/.test(l)) rows.push({ name: m[1].trim(), value: m[2].replace(/ /g, ''), exact: m[3] === '(exact)', unit: m[4].trim() });
  });
  return { source: url, licence: 'Public domain (NIST, a work of the US government)', rows };
}

/* THE ASSESSMENT OBJECTIVES, read from the Ofqual PDF's text (pdftotext -layout): "AO1  Demonstrate ... of:  40%" then its points, each
   ending a line of its own, up to the next objective or the end of the table */
function objectives(AOPDF) {
  const tmp = path.join(require('os').tmpdir(), 'family-aos-' + process.pid + '.pdf');
  if (left() < 10) throw spent(); cp.execFileSync('curl', ['-sS', '-m', String(Math.min(120, left())), '-f', '-o', tmp, AOPDF]);
  const txt = require('../lib/pdf-text.js').pdftotext(tmp, ['-layout']); fs.unlinkSync(tmp);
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
/* the card's query templates: {{class}} one class id, {{ids}} the items' ids, each as wd:<id> */
const fill = (q, ids) => q.replace('{{ids}}', (ids || []).map(i => 'wd:' + i).join(' '));
function shape(c) {
  const CLASSES = c.classes, Q = { animals: k => c.queries.animals.replace('{{class}}', k), labels: ids => fill(c.queries.labels, ids), diet: ids => fill(c.queries.diet, ids),
    kingdom: ids => fill(c.queries.kingdom, ids), habitat: ids => fill(c.queries.habitat, ids), organs: c.queries.organs };
  /* A TABLE FETCHED IN THE LAST SIX DAYS IS KEPT even when the card says `refresh` (its `fetched` day): a weekly run refreshes what is older,
     and one cut short by the budget carries on from there the next week. */
  const TODAY = new Date().toISOString().slice(0, 10), fresh = f => { try { const d = JSON.parse(fs.readFileSync(path.join(DIR, f + '.json'), 'utf8')).fetched; return !!d && (Date.parse(TODAY) - Date.parse(d)) < 6 * 864e5; } catch (e) { return false; } };
  const have = f => fs.existsSync(path.join(DIR, f + '.json')) && (!c.refresh || fresh(f));
  if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
  const out = {};
  const write = (f, source, rows) => fs.writeFileSync(path.join(DIR, f + '.json'), JSON.stringify({ about: 'FETCHED by tools/fetch-science.js — never edit by hand.', fetched: TODAY, source, licence: WD_LIC, rows }, null, 1) + '\n');
  const rows = [], cls = {};
  if (!have('animals')) { Object.keys(CLASSES).forEach(c => { let got = []; try { got = sparql(Q.animals(c)); const L = {}; if (got.length) sparql(Q.labels(got.map(r => qid(r.a)))).forEach(r => { L[r.a] = r.aLabel; }); got.forEach(r => { r.aLabel = L[r.a] || ''; }); } catch (e) { if (e.budget) throw e; /* spent: the whole table is kept, never written half */ console.log('fetch-science: class ' + c + ' not read (' + String(e.message).slice(0, 60) + ')'); }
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
  if (!have('objectives')) fs.writeFileSync(path.join(DIR, 'objectives.json'), JSON.stringify(Object.assign({ about: 'FETCHED by tools/fetch-science.js — never edit by hand.', fetched: TODAY }, objectives(c.objectives)), null, 1) + '\n');
  if (!have('constants')) { const C = codata(c.codata); fs.writeFileSync(path.join(DIR, 'constants.json'), JSON.stringify(Object.assign({ about: 'FETCHED by tools/fetch-science.js — never edit by hand.', fetched: TODAY }, C), null, 1) + '\n'); }
  fs.readdirSync(DIR).forEach(f => console.log('gen: science ' + f + ' ' + JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).rows.length + ' rows'));
  return null;
}
/* SPENT IS NOT FAILED: each table is written as soon as it is read, so what was read stands and the rest is kept for the next run. */
module.exports = c => { try { return shape(c); } catch (e) {
  if (!e.budget) throw e; console.log('gen: science time budget spent; the tables not reached are kept as they are');
  fs.readdirSync(DIR).forEach(f => console.log('gen: science ' + f + ' ' + JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).rows.length + ' rows')); return null; } };
module.exports.WD = WD;   /* the Wikidata query address, one place (tools/living-people.js reads it) */
