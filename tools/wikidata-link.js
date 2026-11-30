#!/usr/bin/env node
/* @family. — tools/wikidata-link.js EACH CONCEPT'S WORLD NAME, DERIVED (owner 30 Nov: the world's human names for ideas are Wikipedia's article
   titles; Wikidata only cross-checks, through the article's own item). For every concept of data/settings/concepts.json:
   - the QUERIES: a premise's formal idea first (the words its name puts in brackets, then its name before the colon); any other concept its
     name phrase (the parser's, tools/lib/concept-name.js), as printed and singular;
   - Wikipedia's opensearch on each, in turn; a TITLE is accepted only if every content word of it (its disambiguation bracket stripped)
     appears, lemmatised, in the concept's own name or statements (so "house number" fails for square and cube numbers);
   - the accepted title's Wikidata item (pageprops wikibase_item) is stored beside it as the cross-check.
   A concept no title passes is listed (genus and differentia name it: tools/concept-web.js). Writes data/settings/wikidata.json { links:
   {conceptId: {title, label, q}}, unmatched, key } — never typed; `key` hashes the concepts' names, so it re-queries only when they change.
   Network: en.wikipedia.org (offline the stored file stands). */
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
    (String(c.name).match(/\(([^)]*)\)/g) || []).forEach(x => add(x.slice(1, -1)));
    add(String(c.name).split(':')[0].replace(/\([^)]*\)/g, ''));
  } else {
    const n = c.from === 'idea' ? c.name : CN.nameOf(c, K);
    if (n) { add(n); add(require('compromise')(n).nouns().toSingular().all().text()); }
  }
  return q;
}

async function run() {
  const CN = require('./lib/concept-name.js');
  const C = JSON.parse(fs.readFileSync(path.join(ROOT, CONCEPTS), 'utf8')).concepts;
  const P = JSON.parse(fs.readFileSync(path.join(ROOT, PREMISES), 'utf8')).premises; const pst = {}; P.forEach(p => { pst[p.id] = p.statement; });
  const NODE = {}; require('./lib/curriculum.js').entries().forEach(e => ((e.T && e.T.nodes) || []).forEach(n => { NODE[e.country + ':' + n.id] = n.name; }));
  const textOf = c => [c.name, pst[c.id] || ''].concat((c.statements || []).map(x => NODE[x] || '')).join(' ');
  const K = CN.commands(C.filter(c => c.from === 'statement').map(c => c.name));
  const key = crypto.createHash('sha256').update('wp1\n' + C.map(c => c.id + '\t' + c.name).join('\n')).digest('hex').slice(0, 16);
  const file = path.join(ROOT, OUT);
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  if (old && old.key === key && !process.argv.includes('--force')) { console.log('wikidata-link: unchanged (' + Object.keys(old.links).length + ' named, ' + old.unmatched.length + ' not)'); return; }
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
        pick = hits[q].find(t => { const w = content(strip(t)); return w.length && w.every(x => mine.has(lemma(x))); }) || '';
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
    if (CACHE) fs.writeFileSync(CACHE, JSON.stringify(hits));
  } catch (e) { if (old) { console.log('wikidata-link: offline (' + e.message + '); the stored names stand'); return; } throw e; }
  const body = { about: 'GENERATED by tools/wikidata-link.js from data/settings/concepts.json and Wikipedia — never edit by hand. Each concept\'s world name: the Wikipedia article title whose every content word is in the concept\'s own words (`label` without its disambiguation bracket) and, as the cross-check, the article\'s Wikidata item `q`; `unmatched` the concepts no title passes (named by genus and differentia in tools/concept-web.js). `key` hashes the concepts\' names.', key, links: Object.keys(links).sort().reduce((o, k) => { o[k] = links[k]; return o; }, {}), unmatched: unmatched.sort() };
  writeIfChanged(file, JSON.stringify(body, null, 1) + '\n');
  console.log('wikidata-link: ' + Object.keys(links).length + ' of ' + C.length + ' concepts named by a Wikipedia title, ' + unmatched.length + ' not');
}

module.exports = { run, queriesOf };
main(module, run);
/* the concepts' names come from the ideas and the country files; it reads the last concepts.json for their ids (one build behind at most) */
module.exports.io = { reads: ['data/settings/premises.json', 'data/settings/taxonomy.json', 'data/settings/curriculum/**'], writes: ['data/settings/wikidata.json'] };
