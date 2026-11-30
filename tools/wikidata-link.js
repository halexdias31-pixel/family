#!/usr/bin/env node
/* @family. — tools/wikidata-link.js EACH CONCEPT'S WIKIDATA ITEM, DERIVED (owner 30 Nov: the world's own name for each idea). For every concept
   of data/settings/concepts.json (premises included) it searches Wikidata with the concept's key terms (the parser's noun phrases of its
   statement, singular: tools/lib/concept-name.js), and links the item whose English label or alias is one of those phrases, preferring an
   item that is an instance or subclass (within three steps) of a mathematical concept/object, an area of mathematics, a quantity, a unit or a chart, then the
   longest phrase matched, then the earliest phrase, then the lower Q number. A concept no item matches is listed (no link: the parser's name
   stands). Writes data/settings/wikidata.json { links: {conceptId: {q, label, term}}, unmatched: [ids], key } — never typed by hand; the
   key is a hash of the concepts' names, so it re-queries only when they change. Network: wikidata.org (offline it keeps the stored file). */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const { ROOT, main, writeIfChanged } = require('./lib/gen.js');

const OUT = 'data/settings/wikidata.json';
const CONCEPTS = 'data/settings/concepts.json', PREMISES = 'data/settings/premises.json';
const UA = 'family-tools/1.0 (education site build)';
/* the classes a concept's item must descend from (P31/P279*) to be preferred */
/* mathematical concept, mathematical object, area of mathematics, quantity, unit of measurement, chart, mathematical operation */
const ROOTS = ['Q24034552', 'Q246672', 'Q1936384', 'Q107715', 'Q47574', 'Q28923', 'Q1149560'];

const sleep = ms => new Promise(r => setTimeout(r, ms));
function get(url) {
  return new Promise((res, rej) => {
    https.get(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } }, r => {
      let b = ''; r.on('data', d => { b += d; }); r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(new Error('wikidata: ' + r.statusCode + ' ' + b.slice(0, 120))); } });
    }).on('error', rej);
  });
}
async function getRetry(url) { for (let i = 0; ; i++) { try { return await get(url); } catch (e) { if (i > 8) throw e; await sleep(15000 * (i + 1)); } } }

const sing = x => require('compromise')(x).nouns().toSingular().all().text().toLowerCase().trim() || x;
const norm = x => String(x).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

/* THE KEY TERMS of a concept: its parser name and every noun phrase of its statement, singular, longest first; each one's sub-phrases too */
function terms(c, CN, K) {
  const nlp = require('compromise');
  const src = c.from === 'premise' ? String(c.name).split(':')[0] + '. ' + (c.statement || '') : c.name;
  const out = [];
  const add = x => { x = norm(x).replace(/^(the|a|an|their|its) /, ''); if (x && x.length > 2 && !/^(of|in|to|for|with|and|or) /.test(x) && !out.includes(x)) out.push(x); };
  const nm = c.from === 'premise' ? String(c.name).split(':')[0] : CN.nameOf(c, K);
  /* a premise's formal idea, as its name says it in brackets ("(the successor)", "(a set)") */
  if (c.from === 'premise') (String(c.name).match(/\(([^)]*)\)/g) || []).forEach(x => add(sing(x.slice(1, -1))));
  [nm].concat(nlp(src.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')).nouns().out('array')).forEach(p => {
    norm(p).split(/ and |, /).forEach(q => { add(sing(q)); add(q); const w = norm(q).split(' '); for (let k = w.length - 1; k >= 1; k--) add(sing(w.slice(w.length - k).join(' '))); });
  });
  return out.slice(0, c.from === 'premise' ? 16 : 8);
}

async function run() {
  const CN = require('./lib/concept-name.js');
  const C = JSON.parse(fs.readFileSync(path.join(ROOT, CONCEPTS), 'utf8')).concepts;
  const P = JSON.parse(fs.readFileSync(path.join(ROOT, PREMISES), 'utf8')).premises; const pst = {}; P.forEach(p => { pst[p.id] = p.statement; });
  C.forEach(c => { if (c.from === 'premise') c.statement = pst[c.id]; });
  /* each concept's statements as printed (the country file's nodes), for the description check */
  const NODE = {}; require('./lib/curriculum.js').entries().forEach(e => ((e.T && e.T.nodes) || []).forEach(n => { NODE[e.country + ':' + n.id] = n.name; }));
  const textOf = c => [c.name, c.statement || ''].concat((c.statements || []).map(x => NODE[x] || '')).join(' ');
  const K = CN.commands(C.filter(c => c.from === 'statement').map(c => c.name));
  const key = crypto.createHash('sha256').update(C.map(c => c.id + '\t' + c.name).join('\n')).digest('hex').slice(0, 16);
  const file = path.join(ROOT, OUT);
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  if (old && old.key === key && !process.argv.includes('--force')) { console.log('wikidata-link: unchanged (' + Object.keys(old.links).length + ' linked, ' + old.unmatched.length + ' not)'); return; }
  /* search every term once */
  const T = {}; C.forEach(c => { T[c.id] = terms(c, CN, K); });
  const all = [...new Set([].concat(...Object.values(T)))], CACHE = process.env.WIKIDATA_CACHE;
  const hits = CACHE && fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
  try {
    /* two searches at a time, within Wikimedia's polite limits */
    const todo = all.filter(t => !hits[t]); let n = 0;
    const worker = async () => { while (todo.length) { const t = todo.shift();
      const r = await getRetry('https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&type=item&limit=7&search=' + encodeURIComponent(t));
      hits[t] = (r.search || []).map(s => ({ q: s.id, label: s.label || '', match: norm((s.match || {}).text || s.label || ''), desc: s.description || '' }));
      if (CACHE && ++n % 50 === 0) fs.writeFileSync(CACHE, JSON.stringify(hits)); } };
    await Promise.all([worker(), worker()]);
    if (CACHE) fs.writeFileSync(CACHE, JSON.stringify(hits));
  } catch (e) { if (old) { console.log('wikidata-link: offline (' + e.message + '); the stored links stand'); return; } throw e; }
  /* the preferred classes, by one SPARQL query per 150 items */
  const qs = [...new Set([].concat(...Object.values(hits).map(h => h.map(x => x.q))))], good = new Set();
  for (let i = 0; i < qs.length; i += 150) {
    const q = 'SELECT DISTINCT ?i WHERE { VALUES ?i { ' + qs.slice(i, i + 150).map(x => 'wd:' + x).join(' ') + ' } VALUES ?r { ' + ROOTS.map(x => 'wd:' + x).join(' ') + ' } ?i (wdt:P31|wdt:P279)/wdt:P279?/wdt:P279? ?r }';
    const r = await getRetry('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q));
    r.results.bindings.forEach(b => good.add(b.i.value.split('/').pop()));
    await sleep(1000);
  }
  const links = {}, unmatched = [];
  const cmp = (x, y) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
  C.forEach(c => {
    let best = null;
    /* only the concept's own whole name phrase (singular or as printed), never a part of it or a passing noun of its statement */
    /* a premise: any term its name or statement names (its formal idea); any other concept: its own whole name phrase only */
    const own = c.from === 'premise' ? T[c.id] : T[c.id].length ? [...new Set([T[c.id][0], sing(T[c.id][0])])] : [];
    /* the item's description must share a term with the concept's own words (so "charge capacity" fails for capacity and volume) */
    const stem = w => w.replace(/(ies|es|s)$/, '');
    const mine = new Set(norm(textOf(c)).split(' ').filter(w => w.length > 3).map(stem));
    own.forEach((t, ti) => (hits[t] || []).forEach(h => {
      if (!good.has(h.q)) return;
      if (!norm(h.desc).split(' ').some(w => w.length > 3 && mine.has(stem(w)))) return;
      if (norm(h.label) !== t && sing(norm(h.label)) !== t && h.match !== t) return;
      const sc = [t.split(' ').length, norm(h.label) === t || sing(norm(h.label)) === t ? 1 : 0, -ti, -Number(h.q.slice(1))];
      if (!best || cmp(sc, best.sc) > 0) best = { sc, h, t };
    }));
    if (best) links[c.id] = { q: best.h.q, label: best.h.label, term: best.t };
    else unmatched.push(c.id);
  });
  const body = { about: 'GENERATED by tools/wikidata-link.js from data/settings/concepts.json and Wikidata — never edit by hand. Each concept\'s Wikidata item (the world\'s own name for the idea, owner 30 Nov): q, its English label, the key term that matched; `unmatched` the concepts no item matched (their parser name stands). `key` hashes the concepts\' names, so the links are re-derived when those change.', key, links: Object.keys(links).sort().reduce((o, k) => { o[k] = links[k]; return o; }, {}), unmatched: unmatched.sort() };
  writeIfChanged(file, JSON.stringify(body, null, 1) + '\n');
  console.log('wikidata-link: ' + Object.keys(links).length + ' of ' + C.length + ' concepts linked, ' + unmatched.length + ' not');
}

module.exports = { run, terms };
main(module, run);
/* the concepts' names come from the ideas and the country files; it reads the last concepts.json for their ids (one build behind at most) */
module.exports.io = { reads: ['data/settings/premises.json', 'data/settings/taxonomy.json', 'data/settings/curriculum/**'], writes: ['data/settings/wikidata.json'] };
