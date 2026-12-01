#!/usr/bin/env node
/* @step — each concept's Wikidata item (owner 30 Nov: the world's own name for each idea) -> data/settings/wikidata-<subject>.json for the drafted science and English webs (never maths, owner 1 Dec); re-queried only when the concepts' names change, offline the stored links stand */
/* @family. — tools/wikidata-link.js EACH CONCEPT'S WORLD NAME, DERIVED (owner 30 Nov: the world's human names for ideas are Wikipedia's article
   titles; Wikidata only cross-checks, through the article's own item). For every concept of data/settings/concepts.json:
   - the QUERIES: a premise's formal idea first (the words its name puts in brackets, then its name before the colon); any other concept its
     name phrase (the parser's, tools/lib/concept-name.js), as printed and singular;
   - Wikipedia's opensearch on each, in turn; a TITLE is accepted only if every content word of it (its disambiguation bracket stripped)
     appears, lemmatised, in the concept's own name or statements (so "house number" fails for square and cube numbers);
   - the accepted title's Wikidata item (pageprops wikibase_item) is stored beside it as the cross-check.
   A concept no title passes is listed (genus and differentia name it: tools/concept-web.js). Writes data/settings/wikidata.json { links:
   {conceptId: {title, label, q}}, unmatched, key } — never typed; `key` hashes the concepts' names, so it re-queries only when they change.
   Network: en.wikipedia.org (offline the stored file stands). because: world:wikidata */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const { ROOT, main, writeIfChanged } = require('./lib/gen.js');

const OUT = 'data/settings/wikidata.json';
const CONCEPTS = 'data/settings/concepts.json', PREMISES = 'data/settings/premises.json';
const UA = 'family-tools/1.0 (education site build)';
const API = 'https://en.wikipedia.org/w/api.php?format=json&';

/* a disambiguation bracket is kept only when it names a branch of mathematics */
const MATHS_BRACKET = /math|arithmetic|algebra|geometry|statistic|probability|number|calculus|logic|set theory/i;
const MATH_ROOTS = ['Q24034552', 'Q246672', 'Q1936384'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
function get(url) {
  return new Promise((res, rej) => {
    https.get(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } }, r => {
      let b = ''; r.on('data', d => { b += d; }); r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(new Error('wikipedia: ' + r.statusCode + ' ' + b.slice(0, 80))); } });
    }).on('error', rej);
  });
}
async function getRetry(url) { for (let i = 0; ; i++) { try { const r = await get(url); await sleep(250); return r; } catch (e) { if (i > 8) throw e; await sleep(20000 * (i + 1)); } } }

const norm = x => String(x).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 -]+/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set('a an the of and or in to for with on by as at from into its their is are be that this these those'.split(' '));
const lemma = w => w.replace(/ies$/, 'y').replace(/(ch|sh|x|ss|s)es$/, '$1').replace(/([^su])s$/, '$1');
const content = t => norm(t).split(/[ -]+/).filter(w => w && !STOP.has(w));
const strip = t => String(t).replace(/\s*\([^)]*\)\s*$/, '').trim();

function queriesOf(c, CN, K) {
  const q = [];
  const add = x => { x = norm(x).replace(/^(the|a|an) /, ''); if (x && !q.includes(x)) q.push(x); };
  if (c.from === 'premise') {
    /* its own formal idea: the name's head before ':' or ' as ' (Addition, Division …), then its bracketed idea (the successor, a set) */
    add(String(c.name).split(':')[0].split(/ as | is /)[0].replace(/\([^)]*\)/g, ''));
    (String(c.name).match(/\(([^)]*)\)/g) || []).forEach(x => add(x.slice(1, -1)));
  } else {
    const n = c.from === 'idea' ? c.name : CN.nameOf(c, K);
    if (n) { add(n); add(require('compromise')(n).nouns().toSingular().all().text()); }
  }
  return q;
}

/* EVERY DRAFTED WEB BUT MATHS (owner, 1 Dec: the maths web is derived from its premise, data/settings/definitions-maths.json, never named by Wikidata): each drafted subject web (concepts-<subject>.json -> wikidata-<subject>.json) */
const WEBS = () => [].concat(['science', 'english'].filter(s => fs.existsSync(path.join(ROOT, 'data/settings/concepts-' + s + '.json'))).map(s => ({ sub: s, concepts: 'data/settings/concepts-' + s + '.json', out: 'data/settings/wikidata-' + s + '.json' })));
async function run() { for (const w of WEBS()) await runOne(w); }
async function runOne(W) {
  const CN = require('./lib/concept-name.js');
  const C = JSON.parse(fs.readFileSync(path.join(ROOT, W.concepts), 'utf8')).concepts;
  const P = JSON.parse(fs.readFileSync(path.join(ROOT, PREMISES), 'utf8')).premises; const pst = {}; P.forEach(p => { pst[p.id] = p.statement; });
  const NODE = {}; require('./lib/curriculum.js').entries().forEach(e => ((e.T && e.T.nodes) || []).forEach(n => { NODE[e.country + ':' + n.id] = n.name; }));
  const textOf = c => [c.name, pst[c.id] || ''].concat((c.statements || []).map(x => NODE[x] || '')).join(' ');
  const K = CN.commands(C.filter(c => c.from === 'statement').map(c => c.name));
  const key = crypto.createHash('sha256').update('wp3\n' + C.map(c => c.id + '\t' + c.name).join('\n')).digest('hex').slice(0, 16);
  const file = path.join(ROOT, W.out);
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  if (old && old.key === key && !process.argv.includes('--force')) { console.log('wikidata-link ' + W.sub + ': unchanged (' + Object.keys(old.links).length + ' named, ' + old.unmatched.length + ' not)'); return; }
  const Q = {}; C.forEach(c => { Q[c.id] = queriesOf(c, CN, K); });
  const CACHE = process.env.WIKIDATA_CACHE, hits = CACHE && fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
  const links = {}, unmatched = [];
  try {
    let n = 0;
    for (const c of C) {
      const mine = new Set(content(textOf(c)).map(lemma));
      let pick = '';
      for (const q of Q[c.id]) {
        if (!hits[q]) { const r = await getRetry(API + 'action=opensearch&namespace=0&limit=8&search=' + encodeURIComponent(q)); hits[q] = r[1] || []; if (CACHE && ++n % 25 === 0) fs.writeFileSync(CACHE, JSON.stringify(hits)); }
        const okBracket = t => { const b = (String(t).match(/\(([^)]*)\)\s*$/) || [])[1]; return !b || MATHS_BRACKET.test(b); };
        /* the title names the same thing: every word of it is the concept's own, and it covers the phrase's head noun (its last word) */
        const headN = lemma(content(q).slice(-1)[0] || '');
        const cands = hits[q].filter(t => okBracket(t) && (() => { const w = content(strip(t)); return w.length && w.every(x => mine.has(lemma(x))) && w.map(lemma).includes(headN); })());
        /* a premise takes the exact title of its formal idea when there is one */
        pick = (c.from === 'premise' && cands.find(t => norm(strip(t)) === q)) || cands[0] || '';
        if (pick) break;
      }
      if (pick) links[c.id] = { title: pick, label: strip(pick) }; else unmatched.push(c.id);
    }
    /* the cross-check: each title's Wikidata item, fifty at a time */
    const titles = [...new Set(Object.values(links).map(l => l.title))], item = {};
    for (let i = 0; i < titles.length; i += 50) {
      const r = await getRetry(API + 'action=query&prop=pageprops&ppprop=wikibase_item&redirects=1&titles=' + encodeURIComponent(titles.slice(i, i + 50).join('|')));
      const red = {}; ((r.query || {}).redirects || []).concat((r.query || {}).normalized || []).forEach(x => { red[x.from] = x.to; });
      Object.values((r.query || {}).pages || {}).forEach(p => { if (p.pageprops && p.pageprops.wikibase_item) item[p.title] = p.pageprops.wikibase_item; });
      titles.slice(i, i + 50).forEach(t => { const to = red[red[t]] || red[t] || t; if (item[to]) item[t] = item[to]; });
    }
    Object.values(links).forEach(l => { if (item[l.title]) l.q = item[l.title]; });
    /* SPARQL over the linked items: which are maths items (within three class steps of mathematical concept / object / area of mathematics),
       and each one's nearest linked superclass (instance of / subclass of, one to three steps): the web's is-a. */
    const sparql = async q => { const r = await getRetry('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q)); return r.results.bindings; };
    const qsAll = [...new Set(Object.values(links).map(l => l.q).filter(Boolean))], mathsQ = new Set(), sup = {};
    const V = xs => xs.map(x => 'wd:' + x).join(' ');
    for (let i = 0; i < qsAll.length; i += 100) {
      (await sparql('SELECT DISTINCT ?i WHERE { VALUES ?i { ' + V(qsAll.slice(i, i + 100)) + ' } VALUES ?r { ' + V(MATH_ROOTS) + ' } ?i (wdt:P31|wdt:P279)/wdt:P279?/wdt:P279? ?r }')).forEach(b => mathsQ.add(b.i.value.split('/').pop()));
    }
    const paths = ['(wdt:P279|wdt:P31)', '(wdt:P279|wdt:P31)/wdt:P279', '(wdt:P279|wdt:P31)/wdt:P279/wdt:P279'];
    for (let d = 0; d < paths.length; d++) for (let i = 0; i < qsAll.length; i += 100) {
      (await sparql('SELECT ?i ?a WHERE { VALUES ?i { ' + V(qsAll.slice(i, i + 100)) + ' } VALUES ?a { ' + V(qsAll) + ' } ?i ' + paths[d] + ' ?a FILTER(?i != ?a) }')).forEach(b => {
        const x = b.i.value.split('/').pop(), a = b.a.value.split('/').pop(); if (sup[x] && sup[x].d < d) return; (sup[x] = sup[x] && sup[x].d === d ? sup[x] : { d, a: [] }).a.push(a); });
    }
    const byId = {}; C.forEach(c => { byId[c.id] = c; });
    const DF = {}; C.forEach(c => new Set(content(c.name).map(lemma)).forEach(w => { DF[w] = (DF[w] || 0) + 1; }));
    Object.keys(links).forEach(id => {
      const l = links[id];
      /* a title must be a maths item ("Problems", "Answer", "Cent symbol" are not); a premise's formal idea is exempt */
      /* a maths title must be a maths item; other subjects have no class rule yet (their roots are the owner's premises), so the word tests alone decide */
      if (W.sub === 'maths' && !(l.q && mathsQ.has(l.q)) && byId[id].from !== 'premise') { delete links[id]; unmatched.push(id); return; }
      /* elsewhere a one-word title is refused when its word is common to the web (in 2% or more of its statements: "things", "words", "changes") */
      if (W.sub !== 'maths' && content(l.label).length === 1 && (DF[lemma(content(l.label)[0])] || 0) >= 0.02 * C.length) { delete links[id]; unmatched.push(id); return; }
      if (l.q && sup[l.q]) l.isa = [...new Set(sup[l.q].a)].sort();
    });
    if (CACHE) fs.writeFileSync(CACHE, JSON.stringify(hits));
  } catch (e) { if (old) { console.log('wikidata-link: offline (' + e.message + '); the stored names stand'); return; } throw e; }
  const body = { about: 'GENERATED by tools/wikidata-link.js from data/settings/concepts.json, Wikipedia and Wikidata — never edit by hand. `isa`: the Wikidata items (of other linked concepts) the item is an instance or subclass of, nearest step only. Each concept\'s world name: the Wikipedia article title whose every content word is in the concept\'s own words (`label` without its disambiguation bracket) and, as the cross-check, the article\'s Wikidata item `q`; `unmatched` the concepts no title passes (named by genus and differentia in tools/concept-web.js). `key` hashes the concepts\' names.', key, links: Object.keys(links).sort().reduce((o, k) => { o[k] = links[k]; return o; }, {}), unmatched: unmatched.sort() };
  writeIfChanged(file, JSON.stringify(body, null, 1) + '\n');
  console.log('wikidata-link ' + W.sub + ': ' + Object.keys(links).length + ' of ' + C.length + ' concepts named by a Wikipedia title, ' + unmatched.length + ' not');
}

module.exports = { run, queriesOf };
main(module, run);
/* the concepts' names come from the ideas and the country files; it reads the last concepts.json for their ids (one build behind at most) */
module.exports.io = { reads: ['data/settings/premises.json', 'data/settings/taxonomy.json', 'data/settings/curriculum/**'], writes: ['data/settings/wikidata-science.json', 'data/settings/wikidata-english.json'] };
