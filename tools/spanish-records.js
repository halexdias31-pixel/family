#!/usr/bin/env node
/* @family. — tools/spanish-records.js THE SPANISH READING WEB'S RECORDS (owner, 22 Dec: pronunciations come from open recorded sources,
   never typed). Reads, as it downloads (the file is larger than the disk), kaikki.org's extract of Wiktionary's Spanish (CC BY-SA) and writes
   data/spanish-records.json with only the words of the Spanish texts (data/pdtexts-wiki-es) (the one engine's es row, tools/lib/lang-engine.js):
   - each word's phonemic IPA, Latin American where Wiktionary tells regions apart (the most speakers; seseo), never one marked Spain only;
   - whether Wiktionary holds it as a verb (its verb senses at least as many as its noun, adjective and closed-class ones) or as a thing's name
     (a noun and never an article, preposition, conjunction, pronoun or determiner);
   - LDNOOBW's Spanish list (CC BY 4.0) as `unsafe`, so no sentence with one is read.
   Each source with its address, sha256 and date. Run by hand: node tools/spanish-records.js. Never online in CI. because: owner */
'use strict';
/* AND THE FORMS ITS GRAMMAR STEPS ASK (owner, 31 Dec: past tense persons, pronouns): every verb form and subject pronoun of the grammar
   file (tools/lang-grammar-records.js), so an answer such as "fomos" has its recorded pronunciation */
const gramForms_ = D => { const G = D.grammarData() || {}; return [].concat(...['verbs', 'past'].map(k => [].concat(...Object.values(G[k] || {}).map(Object.values)))).concat(...Object.values(G.pronounForms || {})); };
const fs = require('fs'), path = require('path'), crypto = require('crypto'), readline = require('readline'), { spawn } = require('child_process');
const E = require('./english-records.js'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data/spanish-records.json');
const SOURCES = { wiktionary: { url: 'https://kaikki.org/dictionary/Spanish/kaikki.org-dictionary-Spanish.jsonl', licence: 'CC BY-SA (Wiktionary, extracted by kaikki.org)' } };
const SPAIN = /^(Spain|Castilian|distinción)$/i, { NOT, CLOSED, KEEP } = require('./portuguese-records.js');
async function run() {
  const D = require('./lib/lang-engine.js').engine('es'), keep = new Set(D.counted().slice(0, KEEP).concat(gramForms_(D))), date = new Date().toISOString().slice(0, 10);
  const out = { about: 'THE SPANISH READING WEB\'S RECORDS (tools/spanish-records.js): only the words of its texts, from open sources, each with its address, sha256 and date.', sources: {}, words: {} };
  const h = crypto.createHash('sha256'), c = spawn('curl', ['-sSfL', SOURCES.wiktionary.url], { stdio: ['ignore', 'pipe', 2] }); c.stdout.on('data', d => h.update(d));
  const wpos = {}, ipa = {};
  for await (const l of readline.createInterface({ input: c.stdout, crlfDelay: Infinity })) { let d; try { d = JSON.parse(l); } catch (e) { continue; }
    const w = String(d.word || '').toLowerCase(); if (!keep.has(w)) continue;
    const ps = wpos[w] || (wpos[w] = {}); ps[d.pos] = (ps[d.pos] || 0) + (d.senses || []).length;
    (d.sounds || []).filter(x => x.ipa && /^\/.*\/$/.test(x.ipa) && !(x.tags || []).some(t => SPAIN.test(t))).forEach(x => { const s = x.ipa.replace(/^\/|\/$/g, ''), a = ipa[w] || (ipa[w] = []); a.includes(s) || a.push(s); }); }
  out.sources.wiktionary = Object.assign({}, SOURCES.wiktionary, { sha256: h.digest('hex'), fetched: date });
  const word = w => out.words[w] || (out.words[w] = {});
  Object.keys(ipa).forEach(w => { word(w).sounds = ipa[w]; });
  Object.keys(wpos).forEach(w => { const p = wpos[w]; if (p.noun && !CLOSED.some(k => p[k])) word(w).noun = true;
    const other = NOT.reduce((n, k) => n + (p[k] || 0), 0); if (p.verb > 0 && p.verb >= other) word(w).verb = true; });
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'es-rec-')), nb = E.fetchTo(E.UNSAFE('es'), path.join(tmp, 'unsafe.txt'));
  out.sources.unsafe = { url: E.UNSAFE('es'), licence: 'CC BY 4.0 (LDNOOBW)', sha256: E.sha(nb), fetched: date };
  out.unsafe = [...new Set(nb.toString('utf8').split('\n').map(x => x.trim().toLowerCase()).filter(x => x && !/\s/.test(x)))].sort(); out.european = [];
  out.words = Object.fromEntries(Object.keys(out.words).sort().map(k => [k, out.words[k]]));
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n'); fs.rmSync(tmp, { recursive: true, force: true });
  console.log('spanish-records: ' + Object.keys(out.words).length + ' words, ' + Object.keys(ipa).length + ' with sounds');
}
if (require.main === module) run().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { SOURCES };
