#!/usr/bin/env node
/* @family. — tools/dialling-codes.js THE PHONE CODES OFFERED, FROM THE WORLD'S LIST: data/settings/dialling-codes.json names the countries offered,
   in the order shown (the first is the default; a person's choice), and this fills each one's calling code from Wikidata (P474, country calling
   code as ITU-T E.164 assigns it; a statement with an end date P582 is a past code and is skipped), by its ISO 3166-1 alpha-2 code (P297).
   Run when the countries change: node tools/dialling-codes.js. Two codes sharing one country fail loudly, never guessed. because: world:wikidata */
'use strict';
const fs = require('fs'), path = require('path'), https = require('https');
const FILE = path.join(__dirname, '..', 'data/settings/dialling-codes.json');
const j = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const q = 'SELECT ?iso ?cc WHERE { ?c wdt:P297 ?iso; p:P474 ?s. ?s ps:P474 ?cc. FILTER NOT EXISTS { ?s pq:P582 ?end } VALUES ?iso { '
  + j.countries.map(c => JSON.stringify(c.iso)).join(' ') + ' } }';
https.get('https://query.wikidata.org/sparql?query=' + encodeURIComponent(q), { headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'family-site-build/1.0' } }, res => {
  let d = ''; res.on('data', c => { d += c; }).on('end', () => {
    const got = {};
    JSON.parse(d).results.bindings.forEach(b => { (got[b.iso.value] = got[b.iso.value] || new Set()).add(b.cc.value.replace(/\s+/g, '')); });
    j.countries.forEach(c => {
      const s = [...(got[c.iso] || [])];
      if (s.length !== 1) throw new Error('dialling-codes: ' + c.iso + ' has ' + (s.join(', ') || 'no code'));
      c.code = s[0];
    });
    fs.writeFileSync(FILE, JSON.stringify(j, null, 1) + '\n');
    console.log('dialling-codes: ' + j.countries.length + ' countries');
  });
}).on('error', e => { throw e; });
