/* @family. — tools/portuguese-records.js THE PORTUGUESE READING WEB'S RECORDS (owner, 22 Dec: pronunciations and meanings come from open
   recorded sources, never typed; meanings shared across languages through the same WordNet synsets). Downloads, keeping each one's address,
   sha256 and date, and writes data/portuguese-records.json with only the words of the Portuguese texts (tools/lib/portuguese-derive.js):
   - Wiktionary's Brazilian IPA (kaikki.org, CC BY-SA): each word's Brazilian pronunciations, never a European one, and whether Wiktionary
     holds it only as a verb or a verb's form (verb);
     a word with none is no modern Brazilian word (a pre-reform spelling: somma, posthumas) and the web leaves it out;
   - Open Multilingual Wordnet's Portuguese (OpenWN-PT, CC BY-SA) on Princeton WordNet 3.0 (its synsets, the meanings held once): each word's
     parts of speech, and the meaning the texts use (of its meanings in a part, the one whose other words the texts hold most), the other Portuguese words of it (syn), the
     Portuguese words of its opposites (ant), of its kinds two up (isa) and whether those reach physical_entity (concrete).
   Run by hand when the sources move: node tools/portuguese-records.js. Never online in CI. because: owner */
'use strict';
/* AND THE FORMS ITS GRAMMAR STEPS ASK (owner, 31 Dec: past tense persons, pronouns): every verb form and subject pronoun of the grammar
   file (tools/lang-grammar-records.js), so an answer such as "fomos" has its recorded pronunciation */
const gramForms_ = D => { const G = D.grammarData() || {}; return [].concat(...['verbs', 'past'].map(k => [].concat(...Object.values(G[k] || {}).map(Object.values)))).concat(...Object.values(G.pronounForms || {})); };
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const E = require('./english-records.js'), UNSAFE = E.UNSAFE;
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data/portuguese-records.json'), KEEP = 6000;
/* WIKTIONARY'S PARTS OF SPEECH: those a verb's senses are weighed against (NOT), and the little joining or pointing words (CLOSED) */
const NOT = ['noun', 'adj', 'adv', 'article', 'prep', 'conj', 'pron', 'det', 'name', 'num', 'contraction'], CLOSED = ['article', 'prep', 'conj', 'pron', 'det', 'contraction'];
const SOURCES = {
  wiktionary: { url: 'https://kaikki.org/dictionary/Portuguese/kaikki.org-dictionary-Portuguese.jsonl', licence: 'CC BY-SA (Wiktionary, extracted by kaikki.org)' },
  omw: { url: 'https://raw.githubusercontent.com/omwn/omw-data/main/wns/por/wn-data-por.tab', licence: 'CC BY-SA (OpenWN-PT, Open Multilingual Wordnet)' },
  wordnet30: { url: 'https://wordnetcode.princeton.edu/3.0/WNdb-3.0.tar.gz', licence: 'WordNet 3.0 licence (Princeton University), free use with its notice' },
};
function run() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pt-rec-')), D = require('./lib/portuguese-derive.js');
  const keep = new Set(D.counted().slice(0, KEEP).concat(gramForms_(D))), out = { about: 'THE PORTUGUESE READING WEB\'S RECORDS (tools/portuguese-records.js): only the words of its texts, from three open sources, each with its address, sha256 and date.', sources: {}, words: {} };
  const word = w => out.words[w] || (out.words[w] = {}), date = new Date().toISOString().slice(0, 10), src = (k, b) => { out.sources[k] = Object.assign({}, SOURCES[k], { sha256: E.sha(b), fetched: date }); };
  /* (owner, 22 Dec: Portuguese is Brazilian Portuguese: its pronunciations are Wiktionary's Brazilian ones only, never a list that mixes) */
  /* WIKTIONARY (kaikki.org's extract): the Brazilian IPA of every kept word it has, read line by line (the file is large) */
  const kb = E.fetchTo(SOURCES.wiktionary.url, path.join(tmp, 'pt.jsonl')); src('wiktionary', kb);
  const lines = b => { const out = []; let i = 0; for (;;) { const j = b.indexOf(10, i); if (j < 0) break; out.push(b.toString('utf8', i, j)); i = j + 1; } return out; };   /* the file is too large for one string */
  const wpos = {}, OLD = ['obsolete', 'archaic', 'dated'];
  /* A EUROPEAN OR OLD FORM (never on a Brazilian card), by Wiktionary's own labels: a word Wiktionary names as the form Brazil writes
     another way (fato is the Brazilian form of facto), a word every sense of which it labels Portugal (telemóvel),
     and a pre-reform spelling (acção, óptimo); a word with no Brazilian pronunciation (facto, comboio) is never read at all */
  const eu = new Set(), allPt = {}, allOld = {};
  lines(kb).forEach(l => { if (!l.includes('Brazil')) return; let d; try { d = JSON.parse(l); } catch (e) { return; }
    (d.senses || []).forEach(x => { const m = /Brazilian Portuguese(?: standard)? (?:form|spelling) of ([^;,.)]+)/.exec((x.glosses || [])[0] || ''); if (m && /\s/.test(m[1].trim())) return;   /* (a phrase's form: de facto, not de) */ if (m && m[1].trim() === m[1].trim().toLowerCase()) eu.add(m[1].trim()); }); });   /* (a lower-case form only: Abril, the month's old capital, is not a European word) */
  lines(kb).forEach(l => { let d; try { d = JSON.parse(l); } catch (e) { return; } const w = String(d.word || '').toLowerCase(); if (!keep.has(w)) return;
    const ss = d.senses || [], pt = x => (x.tags || []).includes('Portugal') && !(x.tags || []).includes('Brazil');
    (allPt[w] = allPt[w] || []).push(ss.length > 0 && ss.every(pt));
    (allOld[w] = allOld[w] || []).push(ss.length > 0 && ss.every(x => /pre-reform spelling|obsolete spelling/.test((x.glosses || [])[0] || '')));
    const ps = wpos[w] || (wpos[w] = {}); ps[d.pos] = (ps[d.pos] || 0) + (d.senses || []).filter(x => !(x.tags || []).some(t => OLD.includes(t))).length;   /* its living senses (never an obsolete or archaic spelling), counted by part of speech */ if (!l.includes('"Brazil"')) return;
    (d.sounds || []).filter(x => x.ipa && /^\/.*\/$/.test(x.ipa) && (x.tags || []).includes('Brazil')).forEach(x => { const r = word(w), ipa = x.ipa.replace(/^\/|\/$/g, '');
      (r.sounds = r.sounds || []).includes(ipa) || r.sounds.push(ipa); }); });
  /* A VERB: a word whose senses Wiktionary holds as a verb or a verb's form are at least as many as its senses as a thing's name or a little
     joining word (é: is, against the letter's name; never a, carta, sobre) */
  /* (NOT and CLOSED: Wiktionary's part-of-speech names, kept once at the top, shared with tools/spanish-records.js) */
  /* ...and, where it is a thing's name too (governo, tarde), the prose itself decides: a verb is put after an article (o, a, um: words
     Wiktionary holds as articles) in fewer than a third of its uses */
  const arts = new Set(Object.keys(wpos).filter(w => wpos[w].article || wpos[w].contraction)),   /* (do, na: an article run into a preposition) */ after = {}, uses = {};
  const PT = path.join(ROOT, require('./lib/portuguese-derive.js').CFG.texts);
  fs.readdirSync(PT).filter(f => /\.json$/.test(f)).forEach(f => [].concat(...(JSON.parse(fs.readFileSync(path.join(PT, f), 'utf8')).cards || [])).forEach(z => {
    const ws = D.wordsOf(z); ws.forEach((w, i) => { uses[w] = (uses[w] || 0) + 1; if (i && arts.has(ws[i - 1])) after[w] = (after[w] || 0) + 1; }); }));
  /* A THING'S NAME: a word Wiktionary holds as a noun and never as a little joining word or pointing word (este, dela, pelo) */
  Object.keys(wpos).forEach(w => { if (wpos[w].noun && !CLOSED.some(k => wpos[w][k])) word(w).noun = true; });
  Object.keys(wpos).forEach(w => { const p = wpos[w], other = NOT.reduce((n, k) => n + (p[k] || 0), 0); if (!(p.verb > 0) || p.verb < other) return;
    if ((p.noun || p.adj) && (after[w] || 0) * 3 >= (uses[w] || 0)) return; word(w).verb = true; });
  const ob = E.fetchTo(SOURCES.omw.url, path.join(tmp, 'por.tab')); src('omw', ob);
  const wb = E.fetchTo(SOURCES.wordnet30.url, path.join(tmp, 'wn30.tgz')); src('wordnet30', wb);
  execFileSync('tar', ['-xzf', path.join(tmp, 'wn30.tgz'), '-C', tmp]);
  const dir = [tmp].concat(fs.readdirSync(tmp).map(d => path.join(tmp, d)), fs.readdirSync(tmp).map(d => path.join(tmp, d, 'dict'))).find(d => fs.existsSync(path.join(d, 'data.noun')));
  const syn = E.synsets(dir), pt = Object.create(null), of = Object.create(null), keyOf = new Map(Object.entries(syn).map(([k, v]) => [v, k]));
  ob.toString('utf8').split('\n').forEach(l => { const f = l.split('\t'); if (f[1] !== 'lemma' && !/:lemma$/.test(f[1] || '')) return; const m = /^(\d+)-([nvars])$/.exec(f[0]); if (!m) return;
    const k = (m[2] === 's' ? 'a' : m[2]) + m[1], w = String(f[2]).toLowerCase().trim(); (pt[k] = pt[k] || []).push(w); (of[w] = of[w] || []).push(k); });
  const S = (p, off) => syn[(p === 's' ? 'a' : p) + off], words = k => (pt[k] || []).filter(w => keep.has(w));
  keep.forEach(w => { const ks = (of[w] || []).filter(k => syn[k]); if (!ks.length || !out.words[w]) return; const x = word(w);
    x.pos = [...new Set(ks.map(k => k[0]))].sort((a, b) => ks.filter(k => k[0] === b).length - ks.filter(k => k[0] === a).length);   /* its main part first: the part it has most meanings in */
    x.pos.forEach(p => { /* THE SENSE THE TEXTS USE: of its meanings in this part, the one whose other words the texts hold most (none held: no sense chosen) */
      const score = k => words(k).filter(y => y !== w).length, k = ks.filter(z => z[0] === p).sort((a, b) => score(b) - score(a))[0]; if (!k || (ks.filter(z => z[0] === p).length > 1 && !score(k))) return; const s = syn[k];
      /* a synonym: a word sharing this meaning that, where the word has several meanings in this part, shares at least two of them (one shared
         sense of a many-sense word is a pun, not a synonym: dia, era) */
      const mine = ks.filter(z => z[0] === p), both = y => mine.filter(z => words(z).includes(y)).length;
      words(k).filter(y => y !== w && (mine.length === 1 || both(y) >= 2)).forEach(y => { (x.syn = x.syn || []).includes(y) || x.syn.push(y); });
      s.ptrs.filter(q => q.sym === '!').forEach(q => words(q.pos + q.off).filter(y => y !== w).forEach(y => { (x.ant = x.ant || []).includes(y) || x.ant.push(y); }));
      if (p === 'n') { let at = [s]; for (let d = 0; d < 2; d++) { at = [].concat(...at.map(t => t.ptrs.filter(q => q.sym === '@').map(q => S(q.pos, q.off)).filter(Boolean)));
          at.forEach(t => { const kk = keyOf.get(t); words(kk).forEach(y => { (x.isa = x.isa || []).includes(y) || x.isa.push(y); }); t.words.forEach(y => { (x.isa_en = x.isa_en || []).includes(y) || x.isa_en.push(y); }); }); }
        const seen = new Set(); let up = [s]; while (up.length) { if (up.some(t => t.words.includes('physical_entity'))) { x.concrete = true; break; }
          up = [].concat(...up.map(t => t.ptrs.filter(q => q.sym === '@' || q.sym === '@i').map(q => S(q.pos, q.off)).filter(t2 => t2 && !seen.has(t2) && seen.add(t2)))); } } }); });
  Object.keys(allPt).forEach(w => { if (allPt[w].every(Boolean)) eu.add(w); });
  Object.keys(allOld).forEach(w => { if (allOld[w].every(Boolean)) eu.add(w); });   /* every entry an old spelling (acção), never porque, which is also today's word */   /* every sense of every entry labelled Portugal (telemóvel) */
  out.european = [...eu].filter(w => keep.has(w)).sort();
  out.european.forEach(w => { if (out.words[w]) delete out.words[w].sounds; });   /* (a European form has no Brazilian pronunciation here, so the web never reads it) */
  /* NOT FOR A CHILD'S SENTENCE (LDNOOBW's list for the language, CC BY 4.0): each kept word it holds is marked `unsafe`, and no sentence with
     one is read (tools/lib/english-derive.js fine) */
  const nb = E.fetchTo(UNSAFE('pt'), path.join(tmp, 'unsafe.txt')); out.sources.unsafe = { url: UNSAFE('pt'), licence: 'CC BY 4.0 (LDNOOBW)', sha256: E.sha(nb), fetched: new Date().toISOString().slice(0, 10) };
  out.unsafe = [...new Set(nb.toString('utf8').split('\n').map(x => x.trim().toLowerCase()).filter(x => x && !/\s/.test(x)))].sort();   /* the whole list: the web reads it as it is */
  out.words = Object.fromEntries(Object.keys(out.words).sort().map(k => [k, out.words[k]]));
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n'); fs.rmSync(tmp, { recursive: true, force: true });
  console.log('portuguese-records: ' + Object.keys(out.words).length + ' words, ' + Math.round(fs.statSync(OUT).size / 1024) + ' KB');
}
if (require.main === module) run();
module.exports = { SOURCES, NOT, CLOSED, KEEP };
