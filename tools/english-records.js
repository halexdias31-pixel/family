/* @family. — tools/english-records.js THE ENGLISH WEB'S RECORDS (owner, 22 Dec: a record exists only because a derived topic needs it;
   meanings, parts of speech and pronunciations cannot be reasoned out, so they come from open recorded sources, never typed lists).
   Downloads two open sources, keeps each one's address, sha256 and date, and writes data/english-records.json with only the words the
   English web reads (tools/lib/english-derive.js words, from data/word-freq.json):
   - CMUdict (BSD-style licence): each word's sounds (ARPAbet, stress marked), every pronunciation it lists;
   - Princeton WordNet 3.1 (WordNet licence, free use with its notice): each word's parts of speech (n, v, a, r), its first sense's other
     words (synonyms, only where that sense carries half its tagged uses), what a noun is a kind of (isa: its hypernyms, two up; concrete: they reach physical_entity), an inflected word's base (of, by morphy), its opposites (antonym pointers) and its word family (derivationally related forms), each only among the kept words.
   Run by hand when the sources move: node tools/english-records.js. Never online in CI: data/english-records.json is the kept record and
   tools/checks/english-read.js checks its shape and sources. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process'), os = require('os');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data/english-records.json');
const SOURCES = {
  cmudict: { url: 'https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict', licence: 'BSD-style (CMU Pronouncing Dictionary)' },
  wordnet: { url: 'https://wordnetcode.princeton.edu/wn3.1.dict.tar.gz', licence: 'WordNet 3.1 licence (Princeton University), free use with its notice' },
};
/* the open list of words not for a child's sentence, by language */
const UNSAFE = lang => 'https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/master/' + lang;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function fetchTo(url, file) { execFileSync('curl', ['-sSfL', '-o', file, url], { stdio: 'inherit' }); return fs.readFileSync(file); }

/* EVERY SYNSET OF A WORDNET (WNDB data files): { pos+offset: { words, ptrs } }; shared by tools/portuguese-records.js (WordNet 3.0) */
const POS = { noun: 'n', verb: 'v', adj: 'a', adv: 'r' };
function synsets(dir) {
  const syn = {};
  Object.keys(POS).forEach(p => fs.readFileSync(path.join(dir, 'data.' + p), 'utf8').split('\n').forEach(line => { if (!line || line[0] === ' ') return;
    const f = line.split(' | ')[0].split(' '), off = f[0], n = parseInt(f[3], 16), words = [];
    for (let i = 0; i < n; i++) words.push(f[4 + 2 * i].replace(/\(.*\)$/, '').toLowerCase());
    let k = 4 + 2 * n; const pc = +f[k++], ptrs = [];
    for (let i = 0; i < pc; i++, k += 4) ptrs.push({ sym: f[k], off: f[k + 1], pos: f[k + 2] === 's' ? 'a' : f[k + 2], st: f[k + 3] });
    syn[POS[p] + off] = { words, ptrs }; }));
  return syn;
}

function run() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'en-rec-')), D = require('./lib/english-derive.js');
  const keep = new Set(D.words());
  const out = { about: 'THE ENGLISH WEB\'S RECORDS (tools/english-records.js): only the words the web reads, from two open sources, each with its address, sha256 and date.', sources: {}, words: {} };
  const word = w => out.words[w] || (out.words[w] = {});
  /* CMUDICT */
  const cb = fetchTo(SOURCES.cmudict.url, path.join(tmp, 'cmudict.dict'));
  out.sources.cmudict = Object.assign({}, SOURCES.cmudict, { sha256: sha(cb), fetched: new Date().toISOString().slice(0, 10) });
  cb.toString('utf8').split('\n').forEach(line => { const m = /^([a-z']+)(?:\(\d+\))?\s+([A-Z0-9 ]+?)(\s*#.*)?$/.exec(line.trim()); if (!m || !keep.has(m[1])) return;
    const x = word(m[1]); (x.sounds = x.sounds || []).push(m[2].trim()); });
  /* WORDNET */
  const wb = fetchTo(SOURCES.wordnet.url, path.join(tmp, 'wn.tgz'));
  out.sources.wordnet = Object.assign({}, SOURCES.wordnet, { sha256: sha(wb), fetched: new Date().toISOString().slice(0, 10) });
  execFileSync('tar', ['-xzf', path.join(tmp, 'wn.tgz'), '-C', tmp]);
  const dir = fs.readdirSync(tmp).map(d => path.join(tmp, d)).find(d => fs.existsSync(path.join(d, 'data.noun'))) || path.join(tmp, 'dict');
  const syn = synsets(dir);
  const S = (p, off) => syn[(p === 's' ? 'a' : p) + off];
  /* HOW OFTEN EACH SENSE IS USED (index.sense tag counts, from the tagged texts WordNet was built on): a word's synonyms are kept only where its
     first sense carries at least half its tagged uses, so a rare first sense never gives the answer */
  const tags = {};
  fs.readFileSync(path.join(dir, 'index.sense'), 'utf8').split('\n').forEach(line => { const f = line.split(' '); if (f.length < 4) return;
    const m = /^([^%]+)%(\d)/.exec(f[0]); if (!m) return; const pos = { 1: 'n', 2: 'v', 3: 'a', 4: 'r', 5: 'a' }[m[2]], k = m[1] + ' ' + pos, t = tags[k] || (tags[k] = { first: 0, all: 0 });
    t.all += +f[3]; if (f[2] === '1') t.first += +f[3]; });
  const dominant = (w, pos) => { const t = tags[w + ' ' + pos]; return !!t && t.all > 0 && t.first * 2 >= t.all; };
  /* AN INFLECTED WORD'S BASE (WordNet's own morphy: its exception lists, then its detachment rules), kept as `of` {pos: base} */
  const lemmas = {}; Object.keys(POS).forEach(p => { lemmas[POS[p]] = new Set(fs.readFileSync(path.join(dir, 'index.' + p), 'utf8').split('\n').filter(l => l && l[0] !== ' ').map(l => l.split(' ')[0])); });
  const exc = {}; Object.keys(POS).forEach(p => fs.readFileSync(path.join(dir, p + '.exc'), 'utf8').split('\n').forEach(l => { const f = l.split(' '); if (f[1]) (exc[POS[p] + ' ' + f[0]] = exc[POS[p] + ' ' + f[0]] || f[1]); }));
  const RULES = { n: [['s', ''], ['ses', 's'], ['xes', 'x'], ['zes', 'z'], ['ches', 'ch'], ['shes', 'sh'], ['men', 'man'], ['ies', 'y']],
    v: [['s', ''], ['ies', 'y'], ['es', 'e'], ['es', ''], ['ed', 'e'], ['ed', ''], ['ing', 'e'], ['ing', '']], a: [['er', ''], ['est', ''], ['er', 'e'], ['est', 'e']], r: [] };
  keep.forEach(w => Object.keys(RULES).forEach(pos => { if (lemmas[pos].has(w)) return; let b = exc[pos + ' ' + w];
    if (!b) { const r = RULES[pos].find(([a, c]) => w.endsWith(a) && lemmas[pos].has(w.slice(0, -a.length) + c)); if (r) b = w.slice(0, -r[0].length) + r[1]; }
    if (b && lemmas[pos].has(b)) { const x = word(w); (x.of = x.of || {})[pos] = b; } }));
  Object.keys(POS).forEach(p => fs.readFileSync(path.join(dir, 'index.' + p), 'utf8').split('\n').forEach(line => { if (!line || line[0] === ' ') return;
    const f = line.trim().split(' '), w = f[0]; if (!keep.has(w)) return;
    const pc = +f[3], offs = f.slice(4 + pc + 2), x = word(w), pos = POS[p];
    (x.pos = x.pos || []).includes(pos) || x.pos.push(pos);
    const first = syn[pos + offs[0]]; if (first && dominant(w, pos)) first.words.filter(y => y !== w && keep.has(y)).forEach(y => { (x.syn = x.syn || []).includes(y) || x.syn.push(y); });
    /* WHAT IT IS A KIND OF (nouns, first sense): the words of its hypernyms, three steps up */
    if (pos === 'n' && first && dominant(w, pos)) { let at = [first]; for (let d = 0; d < 2; d++) { at = [].concat(...at.map(s => s.ptrs.filter(q => q.sym === '@').map(q => S(q.pos, q.off)).filter(Boolean)));
      at.forEach(s => s.words.forEach(y => { (x.isa = x.isa || []).includes(y) || x.isa.push(y); })); }
      /* A THING ONE CAN TOUCH: its first sense's hypernyms reach physical_entity */
      const seen = new Set(); let up = [first]; while (up.length) { if (up.some(s => s.words.includes('physical_entity'))) { x.concrete = true; break; }
        up = [].concat(...up.map(s => s.ptrs.filter(q => q.sym === '@' || q.sym === '@i').map(q => S(q.pos, q.off)).filter(t => t && !seen.has(t) && seen.add(t)))); } }
    offs.forEach(o => { const s = syn[pos + o]; if (!s) return; const me = s.words.indexOf(w) + 1;
      s.ptrs.forEach(q => { if (q.sym !== '!' && q.sym !== '+') return; const src = parseInt(q.st.slice(0, 2), 16), tgt = parseInt(q.st.slice(2), 16); if (src && src !== me) return;
        const t = S(q.pos, q.off); if (!t) return; (tgt ? [t.words[tgt - 1]] : t.words).filter(y => y && y !== w && keep.has(y)).forEach(y => {
          const key = q.sym === '!' ? 'ant' : 'family'; (x[key] = x[key] || []).includes(y) || x[key].push(y); }); }); }); }));
  /* A WORD'S MAIN PART OF SPEECH FIRST: by its tagged uses in each part (index.sense), not by WordNet's file order (thick is an adjective) */
  Object.keys(out.words).forEach(w => { const x = out.words[w]; if (x.pos) x.pos.sort((a, b) => ((tags[w + ' ' + b] || {}).all || 0) - ((tags[w + ' ' + a] || {}).all || 0)); });
  /* NOT FOR A CHILD'S SENTENCE (LDNOOBW's list for the language, CC BY 4.0): each kept word it holds is marked `unsafe`, and no sentence with
     one is read (tools/lib/english-derive.js fine) */
  const nb = fetchTo(UNSAFE('en'), path.join(tmp, 'unsafe.txt')); out.sources.unsafe = { url: UNSAFE('en'), licence: 'CC BY 4.0 (LDNOOBW)', sha256: sha(nb), fetched: new Date().toISOString().slice(0, 10) };
  out.unsafe = [...new Set(nb.toString('utf8').split('\n').map(x => x.trim().toLowerCase()).filter(x => x && !/\s/.test(x)))].sort();   /* the whole list: the web reads it as it is */
  out.words = Object.fromEntries(Object.keys(out.words).sort().map(k => [k, out.words[k]]));
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('english-records: ' + Object.keys(out.words).length + ' words, ' + Math.round(fs.statSync(OUT).size / 1024) + ' KB');
}
if (require.main === module) run();
module.exports = { SOURCES, synsets, POS, fetchTo, sha, UNSAFE };
