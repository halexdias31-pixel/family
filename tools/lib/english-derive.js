/* @family. — tools/lib/english-derive.js THE ENGLISH WEB'S READING, DERIVED FROM ONE PREMISE (owner, 22 Dec: English premises cut to the
   fewest; vocabulary derived; graded reading). The one premise is settings.json webDefinitions english `premise` ("marks stand for sounds");
   settings.json englishPhonics holds only the code itself (`links`: each letter or letter group and its sound, unordered) and the few
   rule-breaking words (`tricky`). Everything else is worked out here, never typed:
   - THE WORDS: data/word-freq.json (counted from the public-domain texts, commonest first), the first WORDS of them.
   - DECODABLE: a word is read from a set of links when it splits into those links (longest group first) and every vowel letter in it says its
     short sound by the code's own rules: it is closed by a consonant, not followed by r (ar, or ...), not a, o after w (was, want), not a
     before ll (all), and no h after c, s, t, p, w, g (a group not yet known), no c or g before e, i, y (soft). A tricky word is never decodable.
   - THE ORDER of links: one at a time, the link that makes the most new words decodable next (ties: the commoner letter group in the words;
     then by name); a letter group only once each of its letters is known. Its level is its place in that order (1, 2, ...).
   - A WORD'S LEVEL: the first level where it is decodable; a tricky word's, the first level where all its letters are known.
   - GRADED PASSAGES: real texts (data/pdtexts) are records placed at the level their words reach: runs of two or three whole sentences whose
     every word has a level; the passage's level is its deepest word's.
   - PASSAGES THE WEB WRITES (written): two or three of the texts' own short sentences, each about a different who-word, all known at the level.
   - QUESTIONS, one per kind, marked by the site's one marker (never AI): which letters make a sound (in an example word), how many sounds a
     word has, blend the sounds into the word, and a gap in a passage. MARKS: one a step: a link 1, a word its sounds (one blend each), a
     passage gap 1 + the sounds of the missing word, and who did it in a written passage the same. A hand template asking what the derived web
     asks is retired (tools/checks/english-read.js). */
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
/* ONE ENGINE, A WEB PER LANGUAGE (owner, 22 Dec: each language is its own web of sounds and words): everything this file reads that is the
   language's own, set by configure() (tools/lib/lang-engine.js runs a fresh copy of this file per row of settings.json readingLanguages); English by default */
const CFG = { lang: 'en', phonics: 'englishPhonics', texts: 'data/pdtexts-wiki-en', modern: null, freq: null, records: 'data/english-records.json',
  stem: 'web.en.read.', setPrefix: 'P-FAM-GEN-WEB-ER-', rowPrefix: 'Q-GEN-WEB-ER-', qid: 'enr-', locale: 'en-GB', lower: 'a-z', upper: 'A-Z', vowels: 'aeiou' };
const RX = {};
function configure(c) { Object.assign(CFG, c || {});
  RX.vowel = new RegExp('^[' + CFG.vowels + ']+$'); RX.word = new RegExp('^[' + CFG.lower + ']+$'); RX.cap = new RegExp('^[' + CFG.upper + ']');
  RX.tok = new RegExp('^([' + CFG.upper + CFG.lower + ']+)[,.!?]?$'); RX.letters = new RegExp('[' + CFG.upper + CFG.lower + ']+', 'g');
  RX.sent = new RegExp('[' + CFG.upper + '][^.!?]*[.!?]', 'g'); RX.plain = new RegExp('^[' + CFG.upper + CFG.lower + ' ]+\\.$'); RX.short = new RegExp('^[' + CFG.upper + CFG.lower + ' ,]+[.?]$');
  RX.words = new RegExp('[' + CFG.lower + ']+(?:\'[' + CFG.lower + ']+)?', 'g');
  return module.exports; }
configure();
const WORDS = 3000, VOWEL = { test: x => RX.vowel.test(x) };
function settings() { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')); }
/* THE TEXTS' SENTENCES, read once: each card's words with their case, cut at . ! ? */
let TX = null;
const DRAMA = 0.01, WIDE = 30;
function texts() {
  if (TX) return TX;
  const dir = path.join(ROOT, CFG.texts);
  TX = fs.readdirSync(dir).filter(f => /^TX-[A-Z-]*\d+\.json$/.test(f)).sort().map(f => { const T = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const all = [].concat(...(T.cards || [])).filter(x => typeof x === 'string').join(' ').replace(/\s+/g, ' ');
    /* A PLAY, not prose: one percent or more of its words are speakers' names in capitals (LYSANDER.); its lines are speeches, not sentences to read */
    const drama = (all.match(/\b[A-Z]{3,}\b/g) || []).length >= DRAMA * (all.match(RX.letters) || []).length;
    /* modern prose (tools/wiki-texts.js) keeps its whole sentences and each one's place in its article */
    if (T.at) return { id: f.replace(/\.json$/, ''), title: T.title, modern: true, sents: [].concat(...(T.cards || [])), at: T.at };
    return { id: f.replace(/\.json$/, ''), title: T.title, drama, sents: drama ? [] : all.match(RX.sent) || [] }; });
  /* AN ARTICLE ABOUT WHAT IS NOT FOR A CHILD (any of its words on the records' open list) is left out whole */
  TX = TX.filter(t => !t.modern || !t.sents.some(z => (z.toLowerCase().match(RX.words) || []).some(w => UNSAFE().has(w))));
  return TX;
}
/* MODERN PROSE (tools/wiki-texts.js: the most read Wikipedia articles' whole short sentences, each with its place in its article): sources of
   sentences and passages only, never of the words, their counts or names (those stay the books') */
let MX = null;
function modernTexts() { if (MX) return MX; const dir = CFG.modern && path.join(ROOT, CFG.modern); if (!dir || !fs.existsSync(dir)) return (MX = []);
  MX = fs.readdirSync(dir).filter(f => /\.json$/.test(f)).sort().map(f => { const T = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    return { id: f.replace(/\.json$/, ''), title: T.title, modern: true, sents: [].concat(...(T.cards || [])), at: T.at || [] }; });
  return MX; }
/* EVERY SOURCE OF SENTENCES */
/* NO CLAIM ABOUT A LIVING PERSON (owner, 25 Dec: "Trump is a presbyterian." taught capitals): a stored Wikipedia text Wikidata says is about a
   human gives no sentence, nor does one it never read, and no sentence names a living human (data/living-people.json, tools/living-people.js) */
const LP = require('../living-people.js');
const unpersoned = ts => { const L = LP.load(); if (!L) return ts; return ts.filter(t => !/^TX-WIKI-/.test(t.id) || (L.checked.has(t.id) && !L.person.has(t.id))).map(t => Object.assign({}, t, { sents: t.sents.filter(z => typeof z !== 'string' || LP.sentenceOk(L, z)) })); };
const sources = () => unpersoned(modernTexts().length ? modernTexts() : texts()).slice().sort((a, b) => (b.plain || 0) - (a.plain || 0));   /* today's prose only, where the language has it: the books (a century and more old) stay records for the words, never sentences to read */
/* A NAME, not a word to decode: one the texts write with a capital more often than without, where no sentence starts (Scrooge, Silas) */
let NAMES = null;
function names() {
  if (NAMES) return NAMES;
  const cap = {}, low = {};
  texts().forEach(t => t.sents.forEach(s => s.split(' ').slice(1).forEach(tok => { const m = RX.tok.exec(tok); if (!m) return; const w = m[1].toLowerCase();
    if (RX.cap.test(m[1])) cap[w] = (cap[w] || 0) + 1; else low[w] = (low[w] || 0) + 1; })));
  NAMES = new Set(Object.keys(cap).filter(w => w !== 'i' && cap[w] > (low[w] || 0)));
  return NAMES;
}
/* A WORD OF THE LANGUAGE, not a borrowing (et, en) nor one article's own: one found in at least one text in two hundred */
const SPREAD = () => Math.max(2, Math.ceil(texts().length / 200));
/* A TWO-LETTER WORD is one of the language's commonest (in, up, if), never a rare borrowing (et, en): among the first SHORT words */
const SHORT = 300;
/* (or the language's own subject pronoun, its grammar file's: yo, tú are no rare borrowing) */
const PRONS = () => { const G = grammarData() || {}; return new Set(Object.values(G.pronouns || {}).concat(Object.values(G.reflexives || {}))); };   /* (subject and reflexive pronouns: "me" is short but a word the grammar asks, 1 Jan) */
let IN = null;
function spread() { if (IN) return IN; IN = {}; texts().forEach(t => new Set([].concat(...t.sents.map(wordsOf))).forEach(w => { IN[w] = (IN[w] || 0) + 1; })); return IN; }
let FW = null;
/* THE WORDS COMMONEST FIRST: English's are counted by tools/word-freq.js; another language's are counted here from its own texts */
let CNT_ = null, CNT_T_ = null;   /* (counted once for its texts, not at every question) */
const counted = () => { const T = texts(); if (CNT_ && CNT_T_ === T) return CNT_; CNT_T_ = T; const n = {}; texts().forEach(t => t.sents.forEach(z => wordsOf(z).forEach(w => { n[w] = (n[w] || 0) + 1; }))); return (CNT_ = Object.keys(n).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1))); };
const freqWords = () => FW || (FW = withRefl((CFG.freq ? JSON.parse(fs.readFileSync(path.join(ROOT, CFG.freq), 'utf8')).words : counted()).filter((w, i) => RX.word.test(w) && !names().has(w) && (spread()[w] || 0) >= SPREAD() && (w.length > 2 || i < SHORT || PRONS().has(w)) && modern(w) && !UNSAFE().has(w) && !EUROPEAN().has(w)).slice(0, WORDS)));   /* (never a word not for a child) */
/* AND THE FORMS THE REFLEXIVE STEP ASKS (owner, 1 Jan: Portuguese reflexives, "eu me sinto"): each verb form the treebanks show reflexive, in
   each person seen, with its pronoun, where the records hold its pronunciation (a real, modern word), learned as any other word is */
const withRefl = W => { const G = grammarData() || {}, have = new Set(W), add = [];
  Object.keys(G.reflexive || {}).forEach(v => Object.keys(G.reflexive[v]).forEach(pn => [((G.verbs || {})[v] || {})[pn], (G.reflexives || {})[pn], (G.pronouns || {})[pn]].forEach(w => { if (w && !have.has(w) && RX.word.test(w) && (rec(w) || {}).sounds) { have.add(w); add.push(w); } })));
  return W.concat(add); };
/* A MODERN WORD: English's all are; another language's has a pronunciation in its records (an old spelling, ella, somma, has none) */
const modern = w => CFG.lang === 'en' || !!(rec(w) || {}).sounds || TRICKY().has(w);
let TRK = null;
const TRICKY = () => TRK || (TRK = new Set(settings()[CFG.phonics].value.tricky));

/* ---------- READING A WORD FROM A SET OF LINKS ---------- */
function split(w, known) {
  const out = []; let i = 0;
  while (i < w.length) { let g = null; for (let n = 3; n >= 1; n--) { const s = w.slice(i, i + n); if (s.length === n && known.has(s)) { g = s; break; } } if (!g) return null; out.push(g); i += g.length; }
  return out;
}
function decodes(w, known, tricky) {
  if (tricky.has(w)) return null;
  if (CFG.lang === 'en' && /st(en|le)$|[^aeiou]led$|[^aeioutd]ed$/.test(w)) return null;   /* a silent t (listen, castle); -ed said /d/ or /t/, not as written (settled, jumped) */
  const g = split(w, known); if (!g || !g.some(x => VOWEL.test(x))) return null;
  for (let i = 0; i < g.length; i++) {
    const x = g[i], nx = g[i + 1], pv = g[i - 1];
    if (CFG.lang === 'en' && x.length === 1 && VOWEL.test(x)) {   /* English's short-vowel rules */
      if (!nx || /^[aeiou]/.test(nx) || nx === 'r' || nx === 'e') return null;             /* open, r-controlled, or a silent e */
      if (x === 'e' && i === g.length - 1) return null;
      if ((x === 'a' || x === 'o') && pv === 'w') return null;                       /* was, want, won */
      if (x === 'a' && (nx === 'll' || (nx === 'l' && g[i + 2] && !/^[aeiou]/.test(g[i + 2])))) return null;   /* all, tall, salt */
      if (nx.length === 1 && g[i + 2] && /^[aeiou]/.test(g[i + 2])) return null;     /* one consonant then a vowel: the syllable may be open (si-lent) */
    }
    if (CFG.lang === 'en' && x === 'h' && /^(c|s|t|p|w|g)$/.test(pv || '')) return null;
    if ((x === 'c' || x === 'g') && nx && /^[eiy]/.test(nx)) return null;
    if (CFG.lang === 'en' && x === 'e' && i === g.length - 1 && g.length > 1) return null;
  }
  /* where the language's pronunciation record has the word, its consonants as the links say them must be the record's (casa is /kaza/: its s
     says /z/, which no link of s gives) */
  if (CFG.lang !== 'en' && !sayAsWritten(w, g)) return null;
  return g;
}
/* A WORD'S CONSONANTS AS SOUNDS (IPA), the same few kept apart that the links keep apart: every r one sound (ɾ, x, h), dʒ and tʃ as d and t, glides
   and vowels left out */
/* ONE IPA, THE VARIANTS A DICTIONARY WRITES FOR ONE SOUND MADE ONE (the code's letter table and Wiktionary's records compared through it,
   everywhere: the tie bar of t͡ʃ dropped, the rhotics ɾ x h ʁ χ r as one R, the IPA's ɡ as g) */
const ipaOne = ipa => ipa.replace(/\u0361/g, '').replace(/[ɾxhʁχr]+/g, 'R').replace(/ɡ/g, 'g');
const skeleton = ipa => ipaOne(ipa.normalize('NFD').replace(/[ˈˌ.()\u0300-\u036f]/g, '').replace(/dʒ/g, 'd').replace(/tʃ/g, 't')).replace(/[^bdfgklmnpstvzʃʒʎɲR]/g, '');
let LINKS = null;
const SAW = new Map();
const sayAsWritten = (w, g) => { const key = w + '|' + g.join('|'); if (!SAW.has(key)) SAW.set(key, sayAsWritten0(w, g)); return SAW.get(key); };   /* worked out once per reading */
const sayAsWritten0 = (w, g) => { const r = rec(w); if (!r || !r.sounds) return true;
  /* the links' sounds, an l closing a syllable said as a glide (Brasil) left out */
  const lk = LINKS || (LINKS = settings()[CFG.phonics].value.links), mine = skeleton(g.map((x, i) => (x === 'l' && (!g[i + 1] || !VOWEL.test(g[i + 1][0])) ? '' : lk[x] || '')).join(''));
  return r.sounds.some(z => skeleton(z) === mine); };

/* ---------- THE ORDER OF LINKS ---------- */
function order(S) {
  const C = S[CFG.phonics].value, all = Object.keys(C.links).sort(), tricky = new Set(C.tricky), W = freqWords();
  const freq = {}; W.forEach(w => (split(w, new Set(all)) || []).forEach(g => { freq[g] = (freq[g] || 0) + 1; }));
  const known = new Set(), seq = [], lev = new Map();
  while (seq.length < all.length) {
    const ready = all.filter(l => !known.has(l) && l.split('').every(c => known.has(c) || !C.links[c] || c === l));
    let best = null;
    ready.forEach(l => {
      const k = new Set(known).add(l), gain = W.filter(w => !lev.has(w) && decodes(w, k, tricky)).length;
      const sc = [gain, freq[l] || 0];
      if (!best || sc[0] > best.sc[0] || (sc[0] === best.sc[0] && sc[1] > best.sc[1])) best = { l, sc };
    });
    known.add(best.l); seq.push(best.l);
    W.forEach(w => { if (!lev.has(w) && decodes(w, known, tricky)) lev.set(w, seq.length); });
  }
  /* a tricky word: taught whole at the first level where all its letters are known */
  C.tricky.forEach(w => { const i = Math.max(...w.split('').map(c => seq.indexOf(c))); if (i >= 0 && seq.includes(w[0])) lev.set(w, i + 1); });
  /* THE COMMONEST WORDS THE CODE CANNOT READ (the first SIGHT of the language's words): learned whole, like a tricky word, once all their letters
     are linked; the few a reader meets in nearly every sentence (one, two, could), found by count, never listed */
  W.slice(0, SIGHT).forEach(w => { if (lev.has(w)) return; const i = Math.max(...w.split('').map(c => seq.indexOf(c))); if (w.split('').every(c => seq.includes(c))) { lev.set(w, i + 1); tricky.add(w); } });
  return { seq, lev, tricky, links: C.links };
}

/* ---------- GRADED PASSAGES: real texts placed at the level their words reach ---------- */
const WORDS_OF = new Map();
const wordsOf = s => { let w = WORDS_OF.get(s); if (!w) { w = s.toLowerCase().match(CFG.lang === 'en' ? require('../word-freq.js').WORD : RX.words) || []; WORDS_OF.set(s, w); } return w; };   /* each sentence read once */
/* A SENTENCE FIT TO READ: no word in capitals (LXVIII), no word said twice running (so, so, so) and none three times or more (Outra de menos, outra de menos) */
/* A SENTENCE OF ITS OWN, not a page's furniture: one found word for word in two texts or more (Problemas ao reproduzir estes arquivos?) is none */
let SEEN2 = null;
const furniture = z => { if (!SEEN2) { const n = new Map(); texts().forEach(t => new Set(t.sents).forEach(x => n.set(x, (n.get(x) || 0) + 1))); SEEN2 = n; } return (SEEN2.get(z) || 0) >= 2; };
const fine = z => { if (/\b[A-Z]{2,}\b/.test(z) || furniture(z) || wordsOf(z).some(w => UNSAFE().has(w) || EUROPEAN().has(w))) return false;   /* (never a word not for a child, by the records' open list) */
  /* a title, not a sentence: two or more words after the first with a capital (A Arte de Amar, Uma Peça a Mais) */
  if (z.split(/\s+/).slice(1).filter(t => RX.cap.test(t)).length >= 2) return false;
  /* a sentence says something: one of its words is a verb (WordNet's or Wiktionary's, a form by morphy), or it is a heading (Sobre o amor) */
  if (!wordsOf(z).some(w => (CFG.lang === 'en' ? pos(w).includes('v') || ((rec(w) || {}).of || {}).v : (rec(w) || {}).verb && COMMON().has(w) && !names().has(w)))) return false;
  /* and a sentence of another language has at least five words: its shorter lines in the prose are headings and captions (Por que ser nerd) */
  if (CFG.lang !== 'en' && wordsOf(z).length < 5) return false;
  /* (another language's verb must be one of its commonest words too, so a rare verb form of a thing's name, folha, militar, makes no sentence) */   /* (a heading or numeral in capitals, LXVIII, is no part of a sentence) */
  const w = wordsOf(z), n = {}; for (let i = 0; i < w.length; i++) { if (w[i] === w[i + 1]) return false; n[w[i]] = (n[w[i]] || 0) + 1; if (n[w[i]] > 2) return false; } return true; };
/* USUAL ENGLISH (or Portuguese): every two words running in it are found running in at least one text in five hundred (PAIR), so a speaker's dialect (And it are
   understood) is never a sentence to read */
const PAIR = () => Math.max(2, Math.ceil(texts().length / 500));
let PS_ = null;
function pairs() { if (PS_) return PS_; const want = new Set(); texts().concat(modernTexts()).forEach(t => t.sents.forEach(z => { const w = wordsOf(z); if (w.length <= 12) for (let i = 0; i + 1 < w.length; i++) want.add(w[i] + ' ' + w[i + 1]); }));
  const n = new Map(); texts().concat(modernTexts()).forEach(t => { const here = new Set(); t.sents.forEach(z => { const w = wordsOf(z); for (let i = 0; i + 1 < w.length; i++) { const k = w[i] + ' ' + w[i + 1]; if (want.has(k)) here.add(k); } }); here.forEach(k => n.set(k, (n.get(k) || 0) + 1)); });
  return (PS_ = n); }
const usual = z => { const w = wordsOf(z), P = pairs(), min = PAIR(); const nm = names(); for (let i = 0; i + 1 < w.length; i++) if (!nm.has(w[i]) && !nm.has(w[i + 1]) && (P.get(w[i] + ' ' + w[i + 1]) || 0) < min) return false; return true; };   /* (a name is one book's own: its pairs are not counted) */
function passages(O) {
  const out = [], seen = new Set();
  sources().forEach(T => {
    const sents = T.sents;
    const ok = sents.map(s => { const ws = wordsOf(s); return ws.length >= 3 && fine(s) && usual(s) && !/['"“”‘’;:()]/.test(s) && ws.every(w => O.lev.has(w)) ? Math.max(...ws.map(w => O.lev.get(w))) : 0; });
    for (let i = 0; i + 1 < sents.length; i++) {
      if (!ok[i] || !ok[i + 1]) continue;
      if (T.modern && T.at[i + 1] !== T.at[i] + 1) continue;   /* an article's sentences run on only where they did in it */
      const n = ok[i + 2] && (!T.modern || T.at[i + 2] === T.at[i + 1] + 1) && sents[i + 2] !== sents[i + 1] && sents[i + 2] !== sents[i] ? 3 : 2; if (sents[i + 1] === sents[i]) continue;   /* never one sentence twice */
      const body = sents.slice(i, i + n).join(' '), level = Math.max(...ok.slice(i, i + n));
      if (seen.has(body.toLowerCase())) continue; seen.add(body.toLowerCase());
      out.push({ id: T.id + '-' + i, title: T.title, text: body, level, plain: T.plain, modern: !!T.modern }); i += n - 1;
    }
  });
  return out;
}

/* ---------- PASSAGES THE WEB WRITES: from what is known at a level, every word order seen in the texts ----------
   (the things in them are slots, filled with the things known at the level: see written)
   WHO DOES THINGS: the words the texts put after ", said" (", said he."), names aside, that the texts put before "has" (one other than the reader, so "Who ...?" agrees): he, she. The web's sentences are the texts' own
   short sentences (3 to 6 words) with such an S, from the plainest texts first, every word known at the level; a passage is two or three of them, each with its own S and its
   own rest (so "Who ...?" has one answer), at least one needing this level's link. */
let GR = null;
function grams() {
  if (GR) return GR;
  const start = {}, said = {}, has = {};
  sources().forEach(t => t.sents.forEach(s => { (s.match(/[,.!?”] said ([A-Za-z]+)[.,]/g) || []).forEach(m => { const w = /said ([A-Za-z]+)/.exec(m)[1].toLowerCase(); said[w] = (said[w] || 0) + 1; });
    const all = wordsOf(s); for (let i = 0; i + 1 < all.length; i++) if (all[i + 1] === 'has') has[all[i]] = (has[all[i]] || 0) + 1;
    if (!RX.plain.test(s) || !fine(s) || !usual(s) || all.length < 3 || all.length > 8) return;
    const k = all.join(' '), x = start[k] || (start[k] = { n: 0, plain: 0 }); x.n++; x.plain = Math.max(x.plain, t.plain || 0); }));
  const who = new Set(Object.keys(said).filter(w => said[w] >= 5 && (has[w] || 0) >= 5 && !names().has(w)));
  GR = { start, who }; return GR;
}
/* THE PLAINEST TEXTS FIRST (objective, never by name or age): a text's plainness is the share of its words the whole web can read */
/* A SOURCE'S MODERNITY (its plainness): the share of its words that have a modern pronunciation in the language's records and a level here */
function plainness(O) { SENTS = null; texts().concat(modernTexts()).forEach(t => { const ws = [].concat(...t.sents.map(wordsOf)); t.plain = ws.length ? ws.filter(w => O.lev.has(w) && (CFG.lang === 'en' ? !!rec(w) : !!(rec(w) || {}).sounds)).length / ws.length : 0; }); GR = null; }
function written(O, L) {
  const G = grams(), at = w => O.lev.has(w) && O.lev.get(w) <= L;
  /* THE PATTERNS: the texts' short sentences with a who-word first, plainest first; a thing's word in one (a concrete noun, named as the texts
     name things) is a slot, every other word kept as the text has it */
  if (!G.sorted) G.sorted = Object.entries(G.start).sort((a, b) => b[1].plain - a[1].plain || b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1)).map(([k]) => k.split(' ')).filter(w => G.who.has(w[0]));
  /* a slot is a thing's word after the, a, his or her (the words the texts most put before things) */
  const DET = Object.entries(theBefore()).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k);
  const thing = w => pos(w)[0] === 'n' && (rec(w) || {}).concrete && noun(w) && !/s$/.test(w);
  /* THE THINGS KNOWN HERE, this level's first; a slot takes one of the same near kind as the text's own, or keeps the text's own */
  const things = [...O.lev.keys()].filter(w => at(w) && thing(w)).sort((a, b) => O.lev.get(b) - O.lev.get(a) || (a < b ? -1 : 1));
  const out = [], used = new Set(), put = new Set();
  const slots = w => w.some((y, i) => i && thing(y) && DET.includes(w[i - 1]));
  /* sentences with a slot first: they are the ones the level's own things make new */
  G.sorted.filter(slots).concat(G.sorted.filter(w => !slots(w))).forEach(w => { if (out.length >= 3 || used.has(w[0]) || w.slice(1).includes(w[0])) return;
    if (!w.every((y, i) => (i && thing(y) && DET.includes(w[i - 1])) || at(y))) return;
    const made = w.map((y, i) => { if (!(i && thing(y) && DET.includes(w[i - 1]))) return y; const kin = t => ((rec(t) || {}).isa || []).some(c => ((rec(y) || {}).isa || []).includes(c));   /* only a thing of the same near kind (hand for finger, hill for coast) */
      const n = at(y) ? y : null;   /* (the text's own thing kept: a thing put in its place made odd sentences, his neck on my back) */ if (n) put.add(n); return n; });
    if (made.some(y => !y)) return; const x = { S: made[0], rest: made.slice(1).join(' '), level: Math.max(...made.map(y => O.lev.get(y))) };
    if (out.some(y => y.rest === x.rest)) return; used.add(x.S); out.push(x); });
  if (out.length < 2) return null;
  const cap = w => (w === 'i' ? 'I' : w[0].toUpperCase() + w.slice(1)), say = x => cap(x.S) + ' ' + x.rest + '.', text = out.map(say).join(' ');
  /* a new passage only where the level gives it new words: never the one before again */
  if (G.last === text) return null; G.last = text;
  return { id: 'web-' + L, title: 'the web', text, level: L, sentences: out };
}

/* THE SHORT PLAIN SENTENCES (letters, spaces, commas; a full stop or question mark; at most 8 words), plainest texts first, read once */
let SENTS = null;
function short() { if (SENTS) return SENTS; SENTS = [].concat(...sources().map(t => t.sents.filter(z => RX.short.test(z) && fine(z) && usual(z) && wordsOf(z).length <= 8))); return SENTS; }
/* THE WEEK, from the calendar (Intl, as the site says its days): Monday first, 1 January 2024 being one */
const DAYS = () => Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(CFG.locale, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2024, 0, 1 + i)));
/* A VOWEL LETTER'S OWN NAME, as CMUdict writes the sound (a as in cake: EY) */
/* A SPLIT VOWEL at a word's end (cake): the vowel, one consonant, e */
const SPLIT = /([aeiou])[^aeiou]e$/;
const NAME = { a: ['EY'], e: ['IY'], i: ['AY'], o: ['OW'], u: ['UW', 'Y'] };
/* THE WORDS THE TEXTS PUT BEFORE A THING'S NAME (a concrete noun), counted */
let BEFORE = null;
function theBefore() { if (BEFORE) return BEFORE; BEFORE = {}; texts().forEach(t => t.sents.forEach(z => { const w = wordsOf(z); for (let i = 1; i < w.length; i++) if (pos(w[i])[0] === 'n' && (rec(w[i]) || {}).concrete) BEFORE[w[i - 1]] = (BEFORE[w[i - 1]] || 0) + 1; })); return BEFORE; }
let NOUNS = null; const WIDE_OF = new Map();   /* the nouns with kinds, and each kind's width, worked out once */
let THE = null;
const NOUN = 10;
/* A THING'S WORD: in English one the texts put after "the" at least NOUN times; in another language one its meaning record holds only as a noun */
const noun = w => (CFG.lang === 'en' ? (theCount()[w] || 0) >= NOUN : !!(rec(w) || {}).noun);
function theCount() { if (THE) return THE; THE = {}; texts().forEach(t => t.sents.forEach(z => { const w = wordsOf(z); for (let i = 0; i + 1 < w.length; i++) if (w[i] === 'the') THE[w[i + 1]] = (THE[w[i + 1]] || 0) + 1; })); return THE; }

/* THE RECORDS (data/english-records.json, tools/english-records.js): CMUdict sounds and WordNet meanings for the web's words */
let REC = null;
/* THE WORDS NOT FOR A CHILD (the records' open list, LDNOOBW) */
let US = null; const UNSAFE = () => US || (US = new Set(records().unsafe || []));
/* THE FORMS NOT OF THIS VARIETY (a Portuguese web is Brazilian: the European and old forms Wiktionary labels, records european) */
let EU = null; const EUROPEAN = () => EU || (EU = new Set(records().european || []));
const records = () => REC || (REC = CFG.records ? JSON.parse(fs.readFileSync(path.join(ROOT, CFG.records), 'utf8')) : { words: {} });
const rec = w => records().words[w] || null, pos = w => (rec(w) || {}).pos || [];
/* A CONTENT WORD names a thing, a doing or a quality (WordNet's n, v, a first); a word that is only ever an adverb or no WordNet word at all
   (but, not, the) is a function word, never given synonyms */
const CONTENT = ['n', 'v', 'a'];
/* THE LANGUAGE'S COMMONEST WORDS (its first FUNCN): its function words (por, but, de), never given meanings, whatever a meaning record holds */
const FUNCN = 100, SIGHT = 300; let CM = null; const COMMON = () => CM || (CM = new Set(counted().slice(0, SIGHT))); let FN = null; const FUNC = () => FN || (FN = new Set((CFG.freq ? JSON.parse(fs.readFileSync(path.join(ROOT, CFG.freq), 'utf8')).words : counted()).slice(0, FUNCN)));
/* A VERB: a word WordNet holds only as a verb, or an inflected form whose base is a verb and that is no other word itself (knows, said, was) */
const verbForm = w => { const o = (rec(w) || {}).of || {}; return !!o.v && !o.n && !o.a && !pos(w).length; };   /* (fathers is a noun's plural too: no verb) */
const isVerb = w => pos(w).join() === 'v' || verbForm(w);
/* a word's vowel sounds (stress-marked phones), and its rime: its sounds from the last stressed vowel on */
const phones = w => ((rec(w) || {}).sounds || [])[0] || '';
/* SYLLABLES AND RHYME: CMUdict's (English) by its stress digits; IPA's (another language) by its syllable marks, the rhyme from the stressed
   syllable's vowel on */
const IPA_VOWEL = /[aeiouɐɛɔəɪʊæɑʌyøœɨʉɯ]/;
const ipaSyl = w => phones(w).replace(/[()]/g, '').split(/[.ˈˌ]/).filter(x => IPA_VOWEL.test(x.normalize('NFD')));
const beats = w => (CFG.lang === 'en' ? (phones(w).match(/\d/g) || []).length : ipaSyl(w).length);
const RIME = new Map(), rime = w => { if (!RIME.has(w)) RIME.set(w, CFG.lang !== 'en' ? ipaRime(w) : enRime(w)); return RIME.get(w); };   /* each word's once */
const ipaRime = w => { const p = phones(w).replace(/[()]/g, ''), i = p.lastIndexOf('ˈ'), tail = (i < 0 ? p.split('.').slice(-1)[0] : p.slice(i + 1)).replace(/[.ˌ]/g, ''), n = tail.normalize('NFD'), j = n.search(IPA_VOWEL); return j < 0 ? '' : n.slice(j); };
const enRime = w => { const p = phones(w).split(' '); let i = -1; p.forEach((x, j) => { if (/[12]$/.test(x)) i = j; }); if (i < 0) p.forEach((x, j) => { if (/\d$/.test(x)) i = j; }); return i < 0 ? '' : p.slice(i).join(' ').replace(/\d/g, ''); };

/* THE QUESTIONS' WORDS, from the site's one word table (settings.json words; owner, 22 Dec: one set of sentence keys for every language):
   `say(key, vars)` in the web's language (words for English, translations for another), each {name} filled */
let WT = null;
const say = (key, vars) => { const W = WT || (WT = settings().words.value), t = (CFG.lang === 'en' ? W.words : W.translations[CFG.lang] || {})[key] || (CFG.words || {})[key] || W.words[key];
  if (t == null) throw new Error('english-derive: no words for ' + key); return String(t).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? String(vars[k]) : m)); };
/* a list said as "a, b or c" in the language's own words */
const or = list => say('rd-or', { a: list.slice(0, -1).join(', '), b: list[list.length - 1] });

/* A WORD TAKEN OUT OF A SENTENCE for a gap, as a whole word in the language's own letters (\\b knows only a-z) */
const gapOut = (z, w) => z.replace(new RegExp('(^|[^' + CFG.upper + CFG.lower + '])' + w + '(?![' + CFG.upper + CFG.lower + '])', 'i'), '$1___');

/* AN ID IN PLAIN LETTERS (ids become file names and addresses): a letter outside a-z written as u and its code (ã: ue3) */
const ascii = l => l.replace(/[^a-z]/g, c => 'u' + c.charCodeAt(0).toString(16));

/* ---------- THE WEB ----------
   ONE ROOT, ONE ROUTE (owner, 26 Dec: the web deepens without breaking): the root is the language's sounds (the premise); every other step rests
   on exactly one step before it, by what that step says (its claim, `def`), never by how it was reached, so a deeper root later only adds steps
   under it. The steps are one chain: each link (a sound and the letters that spell it), and between them each CONCEPT, born at the first level
   whose questions ask it. A concept's `on` is the concept its claim needs (segmenting undoes blending; a word's job is seen in a sentence), so
   their order is derived, never chosen; `kinds` are the questions that ask it. */
const CONCEPTS = [
  { id: 'alphabet', kinds: ['after', 'before', 'vowel', 'abc'] },
  { id: 'blend', kinds: ['blend', 'aloud'] },
  { id: 'segment', on: 'blend', kinds: ['count', 'first', 'last', 'middle', 'spell'] },
  { id: 'tricky', on: 'blend', kinds: ['spell-tricky'] },
  { id: 'rhyme', on: 'segment', kinds: ['rhyme', 'beats'] },
  { id: 'split', on: 'blend', kinds: ['split'] },
  { id: 'forms', on: 'blend', kinds: ['plural', 'ending'] },
  { id: 'sentence', on: 'blend', kinds: ['order', 'mark', 'capital'] },
  { id: 'verb', on: 'sentence', kinds: ['verb'] },
  { id: 'meaning', on: 'blend', kinds: ['opposite', 'synonym', 'family', 'odd', 'homophone'] },
  { id: 'days', on: 'blend', kinds: ['day-after', 'day-before'] },
  { id: 'comprehension', on: 'sentence', kinds: ['passage', 'who'] },
  /* KS2 GRAMMAR: a noun is seen in a sentence; what describes it after it; an adverb tells of a verb; a pronoun stands for a noun; prefixes and
     suffixes are more forms; a clause has its own verb, and a comma parts clauses; tense is a verb's form; voice turns a tense about; Standard
     English is which form goes with a pronoun */
  { id: 'noun', on: 'sentence', kinds: ['noun'] },
  { id: 'adjective', on: 'noun', kinds: ['adjective'] },
  { id: 'adverb', on: 'verb', kinds: ['adverb'] },
  { id: 'pronoun', on: 'noun', kinds: ['pronoun'] },
  { id: 'prefix', on: 'forms', kinds: ['prefix'] },
  { id: 'suffix', on: 'forms', kinds: ['suffix'] },
  { id: 'clause', on: 'verb', kinds: ['clause'] },
  { id: 'punctuation', on: 'clause', kinds: ['comma'] },
  { id: 'tense', on: 'verb', kinds: ['tense'] },
  { id: 'voice', on: 'tense', kinds: ['voice'] },
  { id: 'standard', on: 'pronoun', kinds: ['standard'] }];
/* THE TEXTS' WORDS, every token counted once over all the texts */
let TOK = null; const TOKENS = () => TOK || (TOK = (() => { const o = {}; texts().forEach(t => t.sents.forEach(z => wordsOf(z).forEach(w => { o[w] = (o[w] || 0) + 1; }))); return o; })());
/* THE PRONOUNS: the words the records give no class (and no base) that open the texts' sentences right before a verb, NOUN twice over, names aside */
let PR = null; const PRON = () => PR || (PR = (() => { const o = {}; texts().forEach(t => t.sents.forEach(z => { const w = wordsOf(z); if (w.length > 1 && isVerb(w[1])) o[w[0]] = (o[w[0]] || 0) + 1; }));
  return new Set(Object.keys(o).filter(w => o[w] >= 2 * NOUN && rec(w) && !pos(w).length && !rec(w).of && !names().has(w))); })());
/* WAS OR WERE after each pronoun, as the texts say it */
let BEC = null; const BE = () => BEC || (BEC = (() => { const o = {}; texts().forEach(t => t.sents.forEach(z => { const w = wordsOf(z); for (let i = 0; i + 1 < w.length; i++) if (PRON().has(w[i]) && /^(was|were)$/.test(w[i + 1])) { o[w[i]] = o[w[i]] || {}; o[w[i]][w[i + 1]] = (o[w[i]][w[i + 1]] || 0) + 1; } })); return o; })());
/* THE SUFFIXES: the endings WordNet's derivations add to a whole word, each one at least twice */
let SU = null; const SUFFIX = () => SU || (SU = (() => { const o = {}; Object.keys(records().words).forEach(w => (rec(w).family || []).forEach(f => { if (f.startsWith(w) && f.length > w.length) o[f.slice(w.length)] = (o[f.slice(w.length)] || 0) + 1; })); return new Set(Object.keys(o).filter(k => o[k] >= 2)); })());
/* THE PREFIXES: the letters a word's recorded opposite puts before it (unknown, known), with a vowel, at least twice */
let PF = null; const PREFIX = () => PF || (PF = (() => { const o = {}; Object.keys(records().words).forEach(w => (rec(w).ant || []).forEach(a => { if (a.endsWith(w) && a.length > w.length) o[a.slice(0, -w.length)] = (o[a.slice(0, -w.length)] || 0) + 1; })); return new Set(Object.keys(o).filter(k => o[k] >= 2 && /[aeiou]/.test(k))); })());
/* THE CLAUSE PAIRS: plain sentences of the texts with one comma, at most 12 words */
let CLA = null; const CLAUSES = () => CLA || (CLA = [].concat(...sources().map(t => t.sents.filter(z => RX.short.test(z) && fine(z) && /\.$/.test(z) && wordsOf(z).length <= 12 && (z.match(/,/g) || []).length === 1))));
const PASSIVE_RX = /\b(was|were) [a-z]+ed by\b/;
/* THE PASSIVES: plain sentences of the texts with was or were, a past form, then by */
let PA = null; const PASSIVE = () => PA || (PA = [].concat(...sources().map(t => t.sents.filter(z => RX.short.test(z) && fine(z) && wordsOf(z).length <= 10 && PASSIVE_RX.test(z)))));
/* THE SOUNDS, as the dictionary records them: every phoneme in the records' pronunciations (stress marks aside), counted, never listed */
/* A LANGUAGE'S SOUNDS AS ITS DICTIONARY RECORDS THEM: English's from CMUdict's phones; another's, the sounds its code spells (settings `links`)
   that its recorded IPA (Wiktionary) holds, so its start is read from its source like English's, not a second premise */
const phonemes = () => CFG.lang !== 'en' ? (() => { const ipa = ipaOne(Object.values(records().words).map(r => (r.sounds || []).join(' ')).join(' '));
  return [...new Set(Object.values(settings()[CFG.phonics].value.links))].filter(s => ipa.includes(ipaOne(s))).sort(); })() : enPhonemes();
const enPhonemes = () => [...new Set([].concat(...Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, CFG.records), 'utf8')).words).map(r => [].concat(...(r.sounds || []).map(z => String(z).replace(/[0-9]/g, '').split(/\s+/))))))].filter(Boolean).sort();
const sounds = (O, g) => g.map(x => O.links[x]);
/* A LANGUAGE'S OWN GRAMMAR STEPS (owner, 31 Dec: never English's carried over): from its UD treebank's counts (tools/lang-grammar-records.js,
   the row's `grammar` file), each step born at the first level whose known words show it, its claim its own template filled with its own
   examples (its short name the language's own word for the idea), its questions on it: the article that goes with a noun's gender and number, a noun's plural ending, a verb's form for each person. */
const GRAMMAR = [{ id: 'article', kinds: ['article'] }, { id: 'possessive', kinds: ['possessive'] }, { id: 'demonstrative', kinds: ['demonstrative'] }, { id: 'plural', kinds: ['plural'] }, { id: 'person', kinds: ['person'] }, { id: 'adjective', kinds: ['adjective'] }, { id: 'past', kinds: ['past'] }, { id: 'pronoun', kinds: ['pronoun'] }, { id: 'contraction', kinds: ['contraction'] }, { id: 'agreement', kinds: ['agreement'] }, { id: 'copula', kinds: ['copula'] }, { id: 'reflexive', kinds: ['reflexive'] }, { id: 'object', kinds: ['object'] }, { id: 'indirect', kinds: ['indirect'] }, { id: 'imperfect', kinds: ['imperfect'] }, { id: 'future', kinds: ['future'] }];
/* (read once per file version, not at every question: 1 Jan, lang-read spent 42 s parsing the grammar file per question; a changed file,
   by its time and size, is read again) */
const GRAMMAR_MEMO_ = new Map(), grammarKey = (f, st) => f + '\t' + st.mtimeMs + '\t' + st.size;
const grammarData = () => { if (!CFG.grammar) return null; const f = path.join(ROOT, CFG.grammar); if (!fs.existsSync(f)) return null; const k = grammarKey(f, fs.statSync(f));
  if (!GRAMMAR_MEMO_.has(k)) GRAMMAR_MEMO_.set(k, JSON.parse(fs.readFileSync(f, 'utf8'))); return GRAMMAR_MEMO_.get(k); };
function grammarSteps(O, nodes, templates, questions) {
  const G = grammarData(); if (!G) return;
  /* THE EXAMPLE IS THE COMMONEST (owner, 31 Dec): of the known words a step could show, the one its treebank uses most as that part of
     speech (the grammar file's freq; ties: the earlier level, then the alphabet), never merely the earliest learned ("alta", mostly an adjective) */
  const lv = w => (O.lev.has(w) ? O.lev.get(w) : Infinity), FQ = G.freq || {}, common = (a, b) => (FQ[b] || 0) - (FQ[a] || 0) || lv(a) - lv(b) || (a < b ? -1 : 1), at = L => CFG.stem + 'link-' + ascii(O.seq[L - 1]), OR = (a, b) => say('rd-or', { a, b });
  /* AN ADJECTIVE USED AS A NOUN IS NO NOUN'S EXAMPLE (owner, 31 Dec: "alta"): a word the dictionary names an adjective and never a noun */
  const adjNoun = w => { const P = (rec(w) || {}).pos || []; return P.includes('a') && !P.includes('n'); };
  const oddArt = new Set((G.bothArticles || []).concat(Object.keys(G.nounArticles || {})));   /* (a noun whose article is not its gender's, el agua, or of either gender, el/la cantante: asked by no gender step; 1 Jan audit) */
  const nouns = Object.keys(G.nouns).filter(w => w.length > 1 && lv(w) < Infinity && (rec(w) || {}).sounds && (rec(w) || {}).noun && !adjNoun(w) && !oddArt.has(w))   /* a noun to the treebank and to the dictionary both, never a letter's name */.sort((a, b) => lv(a) - lv(b) || (a < b ? -1 : 1));
  const born = (id, L, ex, qs) => { if (!(L < Infinity) || !qs.length) return; const cid = CFG.stem + 'g-' + id, link = nodes.find(n => n.id === at(L)) || {};
    nodes.push({ id: cid, name: say('rd-g-' + id + '-name'), parent: CFG.stem + 'premise', rule: 'concept', from: [at(L)], def: say('rd-g-' + id + '-claim', { o: ex }), steps: L, level_word: link.level_word, ladder_born: link.ladder_born, levels: ['KS1'], words: [], tricky: [] });
    qs.forEach(q => { Object.assign(q, { answer_type: 'short', depth: Math.max(L, q.depth || L), vars: {}, marks: 1, typed: [String(q.key).split(' | ')[0]] }); questions.push(q); }); templates[cid] = qs.map(q => q.id); };
  /* THE ARTICLE: born once a known noun of every gender the articles name is known; each known noun asks its singular article */
  const arts = Object.keys(G.articles).sort(), genders = [...new Set(arts.map(k => k.split('|')[0]))], first = g => nouns.find(w => G.nouns[w].gender === g);
  /* a gender's example: its commonest noun known by the level L */
  const eg = (g, L) => nouns.filter(w => G.nouns[w].gender === g && lv(w) <= L).sort(common)[0];
  /* (born once every key it names can be asked: a known noun of each gender, and for a plural key one whose plural is read) */
  const firstOf = k => { const [g, n] = k.split('|'); return nouns.find(w => G.nouns[w].gender === g && (n === 'Sing' || (rec(G.nouns[w].plural) || {}).sounds)); };
  if (arts.every(firstOf)) { const L = Math.max(...arts.map(k => lv(firstOf(k)))), known = nouns, sing = arts.filter(k => /\|Sing$/.test(k));
    const ex = arts.map(k => { const [g, n] = k.split('|'), w = eg(g, L); return G.articles[k] + ' ' + (n === 'Plur' ? G.nouns[w].plural : w); }).join(', ');
    /* (owner, 31 Dec: every key the grammar file holds) each known noun asked in each number its articles name, its plural where the plural is a word read */
    const nums = [...new Set(arts.map(k => k.split('|')[1]))].sort((a, b) => (b === 'Sing') - (a === 'Sing') || (a < b ? -1 : 1));
    born('article', L, ex, [].concat(...nums.map(n => { const of = arts.filter(k => k.split('|')[1] === n).map(k => G.articles[k]);
      return known.filter(w => G.articles[G.nouns[w].gender + '|' + n] && (n === 'Sing' || (rec(G.nouns[w].plural) || {}).sounds)).map(w => { const key = G.articles[G.nouns[w].gender + '|' + n], wrong = of.find(a => a !== key), f = n === 'Sing' ? w : G.nouns[w].plural;
        return { id: CFG.qid + 'g-article-' + ascii(w) + (n === 'Sing' ? '' : '-' + n.toLowerCase()), kind: 'article', depth: lv(w), derived: { word: w, number: n, grammar: 'article' }, text: say('rd-g-article', { w: f, o: OR(...of) }), key, wrong }; }).filter(q => q.wrong); }))); }
  /* THE POSSESSIVE, THE DEMONSTRATIVE (owner, 1 Jan: possessive agreement, then demonstratives): the one lemma the treebank puts most before
     a noun (grammar `determiners`: seu, este), its form by the noun's gender and number; each known noun the treebank shows after it, in
     each number whose form is read (its plural where that is read); born once every form can be asked; wrong: the other number's form, or
     the other gender's */
  const DTS = G.determiners || {}, rd = f => !!(rec(f) || {}).sounds;
  ['possessive', 'demonstrative'].forEach(id => { const D = DTS[id]; if (!D) return; const ks = Object.keys(D.forms).filter(k => rd(D.forms[k])).sort();
    if (new Set(ks.map(k => D.forms[k])).size < 2) return;
    const ok = (w, n) => D.nouns[w] && G.nouns[w] && D.forms[G.nouns[w].gender + '|' + n] && ks.includes(G.nouns[w].gender + '|' + n) && (n === 'Sing' || (rec(G.nouns[w].plural) || {}).sounds);
    const firstK = k => { const [g, n] = k.split('|'); return nouns.filter(w => G.nouns[w].gender === g && ok(w, n)).sort((a, b) => lv(a) - lv(b) || common(a, b))[0]; };
    if (!ks.every(firstK)) return; const L = Math.max(...ks.map(k => Math.max(lv(firstK(k)), lv(D.forms[k])))); if (!(L < Infinity)) return;
    const known = nouns, shown = w => (n => n === 'Sing' ? w : G.nouns[w].plural);
    const egK = k => { const [g, n] = k.split('|'); return known.filter(w => lv(w) <= L).filter(w => G.nouns[w].gender === g && ok(w, n)).sort((a, b) => (D.nouns[b] || 0) - (D.nouns[a] || 0) || common(a, b))[0]; };
    const ex = ks.map(k => D.forms[k] + ' ' + shown(egK(k))(k.split('|')[1])).join(', ');
    born(id, L, ex, [].concat(...ks.map(k => { const [g, n] = k.split('|'), key = D.forms[k], wrong = ks.map(x => D.forms[x]).find(f => f !== key && ks.some(x => D.forms[x] === f && x.split('|')[1] !== n)) || ks.map(x => D.forms[x]).find(f => f !== key);
      return known.filter(w => G.nouns[w].gender === g && ok(w, n)).map(w => ({ id: CFG.qid + 'g-' + id + '-' + ascii(w) + (n === 'Sing' ? '' : '-' + n.toLowerCase()), kind: id, depth: Math.max(lv(w), lv(key)), derived: { word: w, number: n, grammar: id },
        text: say('rd-g-' + id, { w: shown(w)(n), o: OR(key, wrong) }), key, wrong })).filter(q => q.wrong); }))); });
  /* THE PLURAL: each ending a known noun adds (its plural its singular and more), its commonest example; born with the first such noun */
  const adds = nouns.filter(w => G.nouns[w].plural.startsWith(w) && G.nouns[w].plural !== w && (rec(G.nouns[w].plural) || {}).sounds), end = w => G.nouns[w].plural.slice(w.length), count = {};
  adds.forEach(w => { count[end(w)] = (count[end(w)] || 0) + 1; });
  if (adds.length) { const L = lv(adds[0]), known = adds, now = adds.filter(w => lv(w) <= L), ends = Object.keys(count).sort((a, b) => count[b] - count[a] || (a < b ? -1 : 1));
    const ex = ends.filter(e => now.some(w => end(w) === e)).map(e => { const w = now.filter(x => end(x) === e).sort(common)[0]; return w + ', ' + G.nouns[w].plural; }).join('; ');
    born('plural', L, ex, known.map(w => ({ id: CFG.qid + 'g-plural-' + ascii(w), kind: 'plural', depth: lv(w), derived: { word: w, grammar: 'plural' }, text: say('rd-plural', { w }), key: G.nouns[w].plural, wrong: w }))); }
  /* THE ADJECTIVE: an adjective whose form changes with gender, born once it and a known noun of every gender are known; its four forms
     shown with the article and the commonest noun of each, and each such adjective asked with every noun known by then (owner, 31 Dec: every
     known adjective and noun pair at that level) */
  /* AN ADJECTIVE'S WHOLE FORMS (never "buen", "primer", shortened before a noun): each gender's plural is its singular and an ending the
     nouns' plurals add (the plural step's endings) */
  const ENDS = [...new Set(Object.keys(G.nouns).filter(w => G.nouns[w].plural.startsWith(w)).map(w => G.nouns[w].plural.slice(w.length)).filter(Boolean))];
  const whole = a => genders.every(g => ENDS.some(e => G.adjectives[a][g + '|Sing'] + e === G.adjectives[a][g + '|Plur']));
  const adjs = Object.keys(G.adjectives || {}).filter(a => lv(a) < Infinity && genders.some(g => G.adjectives[a][g + '|Sing'] !== a) && Object.values(G.adjectives[a]).every(f => (rec(f) || {}).sounds) && whole(a))   /* (its own word among its forms: never one the treebank shows only shortened before a noun, primer) */.sort((a, b) => lv(a) - lv(b) || (a < b ? -1 : 1));
  /* (born once every key can be asked: a known adjective with a known noun in each gender and number, a plural only where both plurals are read) */
  /* (ONLY A PAIR THE TREEBANK HOLDS, owner 31 Dec: an adjective with a noun it is seen modifying, grammar `pairs`; never "o alto lado") */
  const PAIRS = G.pairs || {}, seen = (a, w) => !!(PAIRS[a] || {})[w];
  const askA = (a, w, n) => seen(a, w) && !!G.adjectives[a][G.nouns[w].gender + '|' + n] && !!(rec(G.adjectives[a][G.nouns[w].gender + '|' + n]) || {}).sounds && (n === 'Sing' || !!(rec(G.nouns[w].plural) || {}).sounds);
  const LA = [...new Set(adjs.concat(nouns).map(lv))].sort((a, b) => a - b).find(L => arts.every(k => { const [g, n] = k.split('|'); return adjs.some(a => lv(a) <= L && nouns.some(w => lv(w) <= L && G.nouns[w].gender === g && askA(a, w, n))); }));
  if (adjs.length && LA != null) { const L = LA, known = adjs, now = adjs.filter(a => lv(a) <= L);
    /* the example: the adjective seen with a known noun of every gender, most often in all, each gender its most frequent such noun */
    const withG = (a, g) => Object.keys(PAIRS[a] || {}).filter(w => lv(w) <= L && nouns.includes(w) && G.nouns[w].gender === g), tot = a => genders.reduce((n, g) => n + withG(a, g).reduce((m, w) => m + PAIRS[a][w], 0), 0);
    const a0 = now.filter(a => genders.every(g => withG(a, g).length)).sort((a, b) => tot(b) - tot(a) || common(a, b))[0] || now.slice().sort(common)[0];
    const egA = g => withG(a0, g).sort((x, y) => PAIRS[a0][y] - PAIRS[a0][x] || common(x, y))[0] || eg(g, L);
    /* (the adjective where the treebank mostly puts it: "a primeira empresa", "a empresa nova"; grammar file `before`) */
    const pre = (G.before || []).includes(a0), ex = arts.map(k => { const [g, n] = k.split('|'), w = egA(g), nw = n === 'Plur' ? G.nouns[w].plural : w; return G.articles[k] + ' ' + (pre ? G.adjectives[a0][k] + ' ' + nw : nw + ' ' + G.adjectives[a0][k]); }).join(', ');
    const kn = nouns.filter(w => genders.indexOf(G.nouns[w].gender) !== -1);
    /* each with each number: the plural asked with the noun's plural, where both plurals are words read; its wrong answer the other gender's form, else the other number's */
    const nums = [...new Set(arts.map(k => k.split('|')[1]))].sort((a, b) => (b === 'Sing') - (a === 'Sing') || (a < b ? -1 : 1));
    born('adjective', L, ex, [].concat(...known.map(a => [].concat(...nums.map(n => kn.map(w => { const g = G.nouns[w].gender, key = G.adjectives[a][g + '|' + n], f = n === 'Sing' ? w : G.nouns[w].plural;
      if (!key || !seen(a, w) || !(rec(key) || {}).sounds || (n !== 'Sing' && !(rec(f) || {}).sounds)) return null;   /* (a pair seen; its answer a word read) */
      const wrong = genders.map(h => G.adjectives[a][h + '|' + n]).concat(nums.map(m => G.adjectives[a][g + '|' + m])).find(x => x && x !== key);
      return { id: CFG.qid + 'g-adjective-' + ascii(a) + '-' + ascii(w) + (n === 'Sing' ? '' : '-' + n.toLowerCase()), kind: 'adjective', depth: Math.max(lv(a), lv(w)), derived: { word: a, noun: w, number: n, grammar: 'adjective' }, text: say('rd-g-adjective', { a, w: f }), key, wrong }; }).filter(q => q && q.wrong)))))); }
  /* THE PERSON: born with the first known verb; each person its pronoun, each known verb asked in each */
  const verbs = Object.keys(G.verbs).filter(v => lv(v) < Infinity && Object.values(G.verbs[v]).every(f => (rec(f) || {}).sounds))   /* (every form it asks a word with its pronunciation, 1 Jan: crear's had none) */ .sort((a, b) => lv(a) - lv(b) || (a < b ? -1 : 1)), pns = Object.keys(G.pronouns).sort();
  /* A VERB'S EXAMPLE IS ONE SEEN WITH ITS SUBJECTS (owner, 31 Dec): of the known verbs, the one seen with the pronouns of the most persons,
     then most often (grammar `subjects`), then the commonest */
  const SUBJ = G.subjects || {}, sp = v => pns.filter(pn => (SUBJ[v] || {})[pn]).length, sn = v => pns.reduce((n, pn) => n + ((SUBJ[v] || {})[pn] || 0), 0);
  const byS = (a, b) => sp(b) - sp(a) || sn(b) - sn(a) || common(a, b);
  if (verbs.length && pns.length > 1) { const L = lv(verbs[0]), known = verbs, v0 = verbs.filter(v => lv(v) <= L).sort(byS)[0];   /* (every verb, each from the level it is known) */
    const ex = pns.map(pn => G.pronouns[pn] + ' ' + G.verbs[v0][pn]).join(', ');
    born('person', L, ex, [].concat(...known.map(v => pns.map((pn, i) => ({ id: CFG.qid + 'g-person-' + ascii(v) + '-' + pn.replace(/\W/g, '').toLowerCase(), kind: 'person', depth: lv(v), derived: { word: v, person: pn, grammar: 'person' },
      text: say('rd-g-person', { v, p: G.pronouns[pn] }), key: G.verbs[v][pn], wrong: G.verbs[v][pns[(i + 1) % pns.length]] }))))); }
  /* THE PAST (owner, 31 Dec: past tense persons): each known verb whose past forms are all words read, in each person; born with the first
     such verb, its example the commonest; its wrong answer the verb's present in that person */
  const reads = f => !!(rec(f) || {}).sounds, P = G.past || {};
  const pv = Object.keys(P).filter(v => lv(v) < Infinity && G.verbs[v] && pns.every(pn => P[v][pn] && reads(P[v][pn]))).sort((a, b) => lv(a) - lv(b) || (a < b ? -1 : 1));
  if (pv.length && pns.length > 1) { const L = lv(pv[0]), known = pv, v0 = pv.filter(v => lv(v) <= L).sort(byS)[0];   /* (every verb whose forms are read, each asked from the level its verb is known: 1 Jan, the step asked only those known at its birth) */
    born('past', L, pns.map(pn => G.pronouns[pn] + ' ' + P[v0][pn]).join(', '), [].concat(...known.map(v => pns.map(pn => ({ id: CFG.qid + 'g-past-' + ascii(v) + '-' + pn.replace(/\W/g, '').toLowerCase(), kind: 'past', depth: lv(v), derived: { word: v, person: pn, grammar: 'past' },
      text: say('rd-g-past', { v, p: G.pronouns[pn] }), key: P[v][pn], wrong: G.verbs[v][pn] !== P[v][pn] ? G.verbs[v][pn] : P[v][pns.find(x => P[v][x] !== P[v][pn])] })).filter(q => q.wrong)))); }
  /* THE IMPERFECT (the past that went on: eu era, yo jugaba; grammar `imperfect`, the treebank's Tense=Imp): each known verb whose imperfect
     forms are all words read, in each person; born with the first such verb, its example the commonest; its wrong answer the verb's past
     perfective in that person (fui for era), else its present */
  const IP = G.imperfect || {};
  const iv = Object.keys(IP).filter(v => lv(v) < Infinity && G.verbs[v] && pns.every(pn => IP[v][pn] && reads(IP[v][pn]))).sort((a, b) => lv(a) - lv(b) || (a < b ? -1 : 1));
  if (iv.length && pns.length > 1) { const L = lv(iv[0]), known = iv, v0 = iv.filter(v => lv(v) <= L).sort(byS)[0];   /* (every verb, each from the level it is known) */
    born('imperfect', L, pns.map(pn => G.pronouns[pn] + ' ' + IP[v0][pn]).join(', '), [].concat(...known.map(v => pns.map(pn => ({ id: CFG.qid + 'g-imperfect-' + ascii(v) + '-' + pn.replace(/\W/g, '').toLowerCase(), kind: 'imperfect', depth: lv(v), derived: { word: v, person: pn, grammar: 'imperfect' },
      text: say('rd-g-imperfect', { v, p: G.pronouns[pn] }), key: IP[v][pn], wrong: [(P[v] || {})[pn], G.verbs[v][pn]].find(f => f && f !== IP[v][pn]) })).filter(q => q.wrong)))); }
  /* THE FUTURE (eu serei, yo seré; grammar `future`, the treebank's indicative Tense=Fut): each verb whose future forms are all words read,
     in each person, from the level its verb is taught; born with the first such verb, its example the commonest; wrong: its present */
  const FT = G.future || {};
  const fv = Object.keys(FT).filter(v => lv(v) < Infinity && G.verbs[v] && pns.every(pn => FT[v][pn] && reads(FT[v][pn]))).sort((a, b) => lv(a) - lv(b) || (a < b ? -1 : 1));
  if (fv.length && pns.length > 1) { const L = lv(fv[0]), v0 = fv.filter(v => lv(v) <= L).sort(byS)[0];
    born('future', L, pns.map(pn => G.pronouns[pn] + ' ' + FT[v0][pn]).join(', '), [].concat(...fv.map(v => pns.map(pn => ({ id: CFG.qid + 'g-future-' + ascii(v) + '-' + pn.replace(/\W/g, '').toLowerCase(), kind: 'future', depth: lv(v), derived: { word: v, person: pn, grammar: 'future' },
      text: say('rd-g-future', { v, p: G.pronouns[pn] }), key: FT[v][pn], wrong: [G.verbs[v][pn], (P[v] || {})[pn]].find(f => f && f !== FT[v][pn]) })).filter(q => q.wrong)))); }
  /* THE AGREEMENT (owner, 31 Dec: noun and verb agree in number): a known verb after a known noun the treebanks show as its subject (grammar
     `agree`), in the singular and, where both plurals are words read, the plural; the verb's third person of that number. Born once some
     verb can be asked in both numbers; its example the verb with the most such nouns, with its most frequent one. Wrong: the other number. */
  const AG = G.agree || {}, art = (w, n) => G.articles[G.nouns[w].gender + '|' + n], v3 = (v, n) => (G.verbs[v] || {})['3|' + n];
  const agOk = (v, w, n) => nouns.includes(w) && !!art(w, n) && reads(v3(v, n) || '') && v3(v, 'Sing') !== v3(v, 'Plur') && (n === 'Sing' || reads(G.nouns[w].plural));
  const agL = (v, w, n) => Math.max(lv(v), lv(w), lv(v3(v, n)), n === 'Sing' ? 0 : lv(G.nouns[w].plural));
  const agAll = [].concat(...Object.keys(AG).filter(v => G.verbs[v]).map(v => [].concat(...Object.keys(AG[v]).map(w => ['Sing', 'Plur'].filter(n => agOk(v, w, n)).map(n => ({ v, w, n, L: agL(v, w, n) }))))));
  const agLv = [...new Set(agAll.map(x => x.L))].sort((a, b) => a - b).find(L => Object.keys(AG).some(v => ['Sing', 'Plur'].every(n => agAll.some(x => x.v === v && x.n === n && x.L <= L))));
  if (agLv != null) { const L = agLv, known = agAll, now = agAll.filter(x => x.L <= L), both = v => ['Sing', 'Plur'].every(n => now.some(x => x.v === v && x.n === n));
    const vs = [...new Set(now.map(x => x.v))].filter(both).sort((a, b) => new Set(now.filter(x => x.v === b).map(x => x.w)).size - new Set(now.filter(x => x.v === a).map(x => x.w)).size || common(a, b)), v0 = vs[0];
    const w0 = n => now.filter(x => x.v === v0 && x.n === n).map(x => x.w).sort((a, b) => AG[v0][b] - AG[v0][a] || common(a, b))[0];
    const ex = ['Sing', 'Plur'].map(n => { const w = w0(n); return art(w, n) + ' ' + (n === 'Sing' ? w : G.nouns[w].plural) + ' ' + v3(v0, n); }).join(', ');
    born('agreement', L, ex, known.map(({ v, w, n, L: xL }) => ({ depth: xL, id: CFG.qid + 'g-agreement-' + ascii(v) + '-' + ascii(w) + (n === 'Sing' ? '' : '-plur'), kind: 'agreement', derived: { word: v, noun: w, number: n, grammar: 'agreement' },
      text: say('rd-g-agreement', { v, w: art(w, n) + ' ' + (n === 'Sing' ? w : G.nouns[w].plural) }), key: v3(v, n), wrong: v3(v, n === 'Sing' ? 'Plur' : 'Sing') }))); }
  /* SER OR ESTAR (owner, 31 Dec): each known adjective the treebanks pair with one copula at least 80% of the time (grammar `copula`), asked
     which; born once both copulas are words read and a known adjective of each is; its example one of each, the most seen; wrong: the other */
  const CPS = G.copulas || [], CPA = G.copula || {};
  if (CPS.length === 2 && CPS.every(c => reads(c) && lv(c) < Infinity)) {
    const ca = Object.keys(CPA).filter(a => reads(a) && lv(a) < Infinity), cl = a => Math.max(lv(a), ...CPS.map(lv));
    const cL = [...new Set(ca.map(cl))].sort((a, b) => a - b).find(L => CPS.every(c => ca.some(a => cl(a) <= L && CPA[a].copula === c)));
    if (cL != null) { const known = ca.slice().sort((a, b) => CPA[b].n - CPA[a].n || common(a, b)), now = known.filter(a => cl(a) <= cL);
      born('copula', cL, CPS.map(c => c + ' ' + now.find(a => CPA[a].copula === c)).join(', '), known.map(a => ({ id: CFG.qid + 'g-copula-' + ascii(a), kind: 'copula', depth: cl(a), derived: { word: a, grammar: 'copula' },
        text: say('rd-g-copula', { a, x: CPS[0], y: CPS[1] }), key: CPA[a].copula, wrong: CPS.find(c => c !== CPA[a].copula) }))); } }
  /* THE REFLEXIVE (owner, 31 Dec): a verb, its asked forms learned, the treebanks show reflexive in a person (grammar `reflexive`), its pronoun asked between the
     subject pronoun and the verb's form ("eu ___ acostumo": me); born once two persons' reflexives differ among those asked; example the
     verb seen reflexive most, in each person seen; wrong: another person's reflexive */
  const RX = G.reflexives || {}, RV = G.reflexive || {};
  const rq = [].concat(...Object.keys(RV).filter(v => G.verbs[v]).map(v => Object.keys(RV[v]).filter(pn => G.pronouns[pn] && G.verbs[v][pn] && reads(G.verbs[v][pn]) && reads(RX[pn]) && reads(G.pronouns[pn])).map(pn => ({ v, pn, L: Math.max(lv(G.verbs[v][pn]), lv(RX[pn]), lv(G.pronouns[pn])) })).filter(x => x.L < Infinity)));   /* (the forms asked are learned; the lemma itself is never shown: Portuguese learns "sinto" long before "sentir", 1 Jan) */
  const rL = [...new Set(rq.map(x => x.L))].sort((a, b) => a - b).find(L => new Set(rq.filter(x => x.L <= L).map(x => RX[x.pn])).size > 1);
  if (rL != null) { const known = rq.filter(x => x.L < Infinity), now = rq.filter(x => x.L <= rL), rn = v => Object.values(RV[v]).reduce((a, b) => a + b, 0);
    const v0 = [...new Set(now.map(x => x.v))].sort((a, b) => new Set(now.filter(x => x.v === b).map(x => RX[x.pn])).size - new Set(now.filter(x => x.v === a).map(x => RX[x.pn])).size || rn(b) - rn(a) || common(a, b))[0];
    born('reflexive', rL, now.filter(x => x.v === v0).map(x => G.pronouns[x.pn] + ' ' + RX[x.pn] + ' ' + G.verbs[v0][x.pn]).join(', '), known.map(({ v, pn, L: xL }) => ({ depth: xL, id: CFG.qid + 'g-reflexive-' + ascii(v) + '-' + pn.replace(/\W/g, '').toLowerCase(), kind: 'reflexive', derived: { word: v, person: pn, grammar: 'reflexive' },
      text: say('rd-g-reflexive', { p: G.pronouns[pn], f: G.verbs[v][pn] }), key: RX[pn], wrong: Object.values(RX).find(r => r !== RX[pn]) }))); }
  /* THE OBJECT PRONOUN (owner, 1 Jan: o/a; lo/la): a noun a verb is seen taking as its object (grammar `objects.verbs`) put in its place by
     the third person's object pronoun, by the noun's gender and number ("eu vejo a casa" → "eu ___ vejo": a); every known verb and noun pair
     asked, each number whose words are read; born once every form can be asked; example the verb seen with most nouns; wrong: the other
     gender's form */
  { const OB = G.objects || {}, OFm = OB.forms || {}, OV = OB.verbs || {}, p1 = '1|Sing', ks = Object.keys(OFm).filter(k => (reads(OFm[k]) || lv(OFm[k]) < Infinity) && G.articles[k]).sort();   /* (a form learned, as the article step's keys: "o" has no pronunciation in the dictionary, yet is the article learned first) */
    const ok = (v, w, n) => !!(OV[v] || {})[w] && nouns.includes(w) && ks.includes(G.nouns[w].gender + '|' + n) && (n === 'Sing' || reads(G.nouns[w].plural));
    const vs = Object.keys(OV).filter(v => G.verbs[v] && G.verbs[v][p1] && reads(G.verbs[v][p1]) && reads(G.pronouns[p1] || ''));
    const Lof = (v, w, n) => Math.max(lv(G.verbs[v][p1]), lv(w), lv(OFm[G.nouns[w].gender + '|' + n]), lv(G.pronouns[p1]));
    const all = [].concat(...vs.map(v => [].concat(...['Sing', 'Plur'].map(n => Object.keys(OV[v]).filter(w => ok(v, w, n)).map(w => ({ v, w, n, L: Lof(v, w, n) })))))).filter(x => x.L < Infinity);
    const oL = [...new Set(all.map(x => x.L))].sort((a, b) => a - b).find(L => ks.length > 1 && ks.every(k => all.some(x => x.L <= L && G.nouns[x.w].gender + '|' + x.n === k)));
    if (oL != null) { const known = all, now = all.filter(x => x.L <= oL), shown = (w, n) => (n === 'Sing' ? w : G.nouns[w].plural), kOf = x => G.nouns[x.w].gender + '|' + x.n;
      const v0 = [...new Set(now.map(x => x.v))].sort((a, b) => new Set(now.filter(x => x.v === b).map(kOf)).size - new Set(now.filter(x => x.v === a).map(kOf)).size || now.filter(x => x.v === b).length - now.filter(x => x.v === a).length || common(a, b))[0];
      const eg = ks.map(k => now.filter(x => x.v === v0 && kOf(x) === k).sort((a, b) => OV[v0][b.w] - OV[v0][a.w] || common(a.w, b.w))[0]).filter(Boolean);
      const ex = eg.map(x => G.articles[kOf(x)] + ' ' + shown(x.w, x.n) + ' → ' + OFm[kOf(x)]).join(', ');
      born('object', oL, ex, known.map(x => { const k = kOf(x), key = OFm[k], n = x.n, wrong = ks.filter(y => y !== k && y.split('|')[1] === n).map(y => OFm[y]).find(f => f !== key) || ks.map(y => OFm[y]).find(f => f !== key);
        return { id: CFG.qid + 'g-object-' + ascii(x.v) + '-' + ascii(x.w) + (n === 'Sing' ? '' : '-' + n.toLowerCase()), kind: 'object', depth: x.L, derived: { word: x.w, verb: x.v, number: n, grammar: 'object' },
          text: say('rd-g-object', { p: G.pronouns[p1], f: G.verbs[x.v][p1], a: G.articles[k], w: shown(x.w, n) }), key, wrong }; }).filter(q => q.wrong)); } }
  /* THE INDIRECT OBJECT PRONOUN (owner, 1 Jan: lhe; le): a noun a verb is seen taking with "a" (grammar `indirect.verbs`) put in its place
     by the third person's dative pronoun, by the noun's number ("eu dou ao time" → "eu ___ dou": lhe); every known verb and noun pair
     asked, each number whose words are read; its "a" with the article as the language writes them together (ao, al: grammar
     `contractions`); born once both numbers can be asked; example the verb seen with most nouns; wrong: the object pronoun of the
     noun's gender and number (o for lhe), else the other number's */
  { const IB = G.indirect || {}, IFm = IB.forms || {}, IV = IB.verbs || {}, OFm = (G.objects || {}).forms || {}, ks = Object.keys(IFm).filter(n => reads(IFm[n]) || lv(IFm[n]) < Infinity).sort();
    const aOf = k => { const ar = G.articles[k]; if (!ar) return null; const c = Object.keys(G.contractions || {}).find(w => G.contractions[w].parts === 'a ' + ar); return c || 'a ' + ar; };
    const ok = (v, w, n) => !!(IV[v] || {})[w] && nouns.includes(w) && ks.includes(n) && !!aOf(G.nouns[w].gender + '|' + n) && (n === 'Sing' || reads(G.nouns[w].plural));
    /* (each verb in its earliest-read person, I first: "yo ___ doy", else "ella ___ dice") */
    const pOf = v => Object.keys(G.pronouns).filter(p => (G.verbs[v] || {})[p] && reads(G.verbs[v][p]) && reads(G.pronouns[p] || '')).sort((a, b) => Math.max(lv(G.verbs[v][a]), lv(G.pronouns[a])) - Math.max(lv(G.verbs[v][b]), lv(G.pronouns[b])) || (a < b ? -1 : 1))[0];
    const vs = Object.keys(IV).filter(v => pOf(v));
    const Lof = (v, w, n) => Math.max(lv(G.verbs[v][pOf(v)]), lv(w), lv(IFm[n]), lv(G.pronouns[pOf(v)]));
    const all = [].concat(...vs.map(v => [].concat(...['Sing', 'Plur'].map(n => Object.keys(IV[v]).filter(w => ok(v, w, n)).map(w => ({ v, w, n, L: Lof(v, w, n) })))))).filter(x => x.L < Infinity);
    const iL = [...new Set(all.map(x => x.L))].sort((a, b) => a - b).find(L => ks.length > 1 && ks.every(n => all.some(x => x.L <= L && x.n === n)));
    if (iL != null) { const known = all, now = all.filter(x => x.L <= iL), shown = (w, n) => (n === 'Sing' ? w : G.nouns[w].plural), kOf = x => G.nouns[x.w].gender + '|' + x.n;
      const v0 = [...new Set(now.map(x => x.v))].sort((a, b) => new Set(now.filter(x => x.v === b).map(x => x.n)).size - new Set(now.filter(x => x.v === a).map(x => x.n)).size || now.filter(x => x.v === b).length - now.filter(x => x.v === a).length || common(a, b))[0];
      const eg = ks.map(n => now.filter(x => x.v === v0 && x.n === n).sort((a, b) => IV[v0][b.w] - IV[v0][a.w] || common(a.w, b.w))[0]).filter(Boolean);
      const ex = eg.map(x => aOf(kOf(x)) + ' ' + shown(x.w, x.n) + ' → ' + IFm[x.n]).join(', ');
      born('indirect', iL, ex, known.map(x => { const key = IFm[x.n], wrong = [OFm[kOf(x)]].concat(ks.map(n => IFm[n])).find(f => f && f !== key);
        return { id: CFG.qid + 'g-indirect-' + ascii(x.v) + '-' + ascii(x.w) + (x.n === 'Sing' ? '' : '-' + x.n.toLowerCase()), kind: 'indirect', depth: x.L, derived: { word: x.w, verb: x.v, number: x.n, grammar: 'indirect' },
          text: say('rd-g-indirect', { p: G.pronouns[pOf(x.v)], f: G.verbs[x.v][pOf(x.v)], a: aOf(kOf(x)), w: shown(x.w, x.n) }), key, wrong }; }).filter(q => q.wrong)); } }
  /* THE CONTRACTION (owner, 31 Dec: de + o = do, a + el = al): each contraction the treebanks write as one word for a preposition and the
     definite article (grammar `contractions`, every one seen), asked once it and both its parts are words read, born once two are (its example two), each known by then asked; its
     example the commonest few; its wrong answer the two words apart */
  const CTS = G.contractions || {}, cw = Object.keys(CTS).filter(w => lv(w) < Infinity && reads(w) && CTS[w].parts.split(' ').every(x => lv(x) < Infinity)), clv = w => Math.max(lv(w), ...CTS[w].parts.split(' ').map(lv));
  if (cw.length > 1) { const L = cw.map(clv).sort((a, b) => a - b)[1], known = cw.slice().sort((a, b) => CTS[b].n - CTS[a].n), now = known.filter(w => clv(w) <= L);
    born('contraction', L, now.slice(0, 2).map(w => CTS[w].parts.replace(' ', ' + ') + ' = ' + w).join(', '), known.map(w => { const [a, b] = CTS[w].parts.split(' ');
      return { id: CFG.qid + 'g-contraction-' + ascii(w), kind: 'contraction', depth: clv(w), derived: { word: w, parts: CTS[w].parts, grammar: 'contraction' }, text: say('rd-g-contraction', { a, b }), key: w, wrong: a + ' ' + b }; })); }
  /* THE PRONOUN: which pronoun goes before a verb's form; born once every person's pronoun is a known word and a verb is known; each known
     verb's form in each person whose form no other person shares, any of that person's pronouns right (the treebank's pronounForms) */
  const PF = G.pronounForms || {}, pl = Math.max(...pns.map(pn => lv(G.pronouns[pn])));
  if (verbs.length && pns.length > 1 && pl < Infinity) { const L = Math.max(pl, lv(verbs[0])), known = verbs, v0 = verbs.filter(v => lv(v) <= L).sort(byS)[0];
    born('pronoun', L, pns.map(pn => G.pronouns[pn] + ' ' + G.verbs[v0][pn]).join(', '), [].concat(...known.map(v => pns.filter(pn => pns.every(x => x === pn || G.verbs[v][x] !== G.verbs[v][pn])).map(pn => {
      const ok = [G.pronouns[pn]].concat((PF[pn] || []).filter(f => f !== G.pronouns[pn] && reads(f) && !pns.some(x => x !== pn && (PF[x] || [G.pronouns[x]]).includes(f))));
      return { id: CFG.qid + 'g-pronoun-' + ascii(v) + '-' + pn.replace(/\W/g, '').toLowerCase(), kind: 'pronoun', depth: lv(v), derived: { word: v, person: pn, grammar: 'pronoun' },
        text: say('rd-g-pronoun', { f: G.verbs[v][pn] }), key: ok.join(' | '), wrong: G.pronouns[pns.find(x => x !== pn)] }; })))); }
}
function build(S) {
  S = S || settings(); WT = S.words.value;
  const P = premiseOf(S), O = order(S); plainness(O); const PS = passages(O);
  const byLevel = new Map(); O.lev.forEach((L, w) => { if (!byLevel.has(L)) byLevel.set(L, []); byLevel.get(L).push(w); });
  const W0 = freqWords(), rank = new Map(W0.map((w, i) => [w, i]));
  /* AN EXAMPLE WORD is the one found in the most texts (ties: the commoner), so a word common in one book only (ass) is never the example */
  const W = W0.slice().sort((a, b) => (spread()[b] || 0) - (spread()[a] || 0) || rank.get(a) - rank.get(b));
  const nodes = [{ id: CFG.stem + 'premise', name: say('rd-premise'), parent: '', rule: 'premise', from: [], premise: P.id, def: P.statement + ' ' + say('rd-sounds', { n: phonemes().length, o: phonemes().join(' ') }), steps: 0, levels: [] }];
  const templates = {}, questions = [], written_ = [], have = new Set(); let tail = nodes[0].id;
  /* EACH LINK'S SOUND AS THE DICTIONARY WRITES IT (CMUdict's phonemes, the root's own): every levelled word's links lined up with its CMUdict sounds,
     each link taking one or two (x: K S); first every way of lining up counted evenly, then each word's likeliest way by those counts; a link
     takes the sounds it lines up with most, and one never lined up keeps its code's sound */
  const CMU = {}; if (CFG.lang === 'en') { const all = new Set(O.seq), pairs = [];
    [...O.lev.keys()].forEach(w => { const g = !O.tricky.has(w) && decodes(w, all, O.tricky), p = rec(w) && phones(w) ? phones(w).replace(/\d/g, '').split(' ') : null; if (g && p) pairs.push([g, p]); });
    const ways = (g, p) => { if (!g.length) return p.length ? [] : [[]]; const out = []; [1, 2].forEach(k => { if (k <= p.length) ways(g.slice(1), p.slice(k)).forEach(r => out.push([p.slice(0, k).join(' ')].concat(r))); }); return out; };
    const tally = (pick) => { const t = {}; pairs.forEach(([g, p]) => { const ws = pick(g, ways(g, p)); ws.forEach(([a, wt]) => a.forEach((x, k) => { const m = t[g[k]] || (t[g[k]] = new Map()); m.set(x, (m.get(x) || 0) + wt); })); }); return t; };
    const t1 = tally((g, ws) => ws.map(a => [a, 1 / ws.length])), score = (g, a) => a.reduce((n, x, k) => n + ((t1[g[k]] && t1[g[k]].get(x)) || 0), 0);
    const t2 = tally((g, ws) => ws.length ? [[ws.slice().sort((a, b) => score(g, b) - score(g, a))[0], 1]] : []);
    Object.keys(t2).forEach(x => { CMU[x] = [...t2[x]].sort((a, b) => b[1] - a[1])[0][0]; }); }
  const PH = new Set(CFG.lang === 'en' ? phonemes() : []), cmu = l => CMU[l] || (PH.has(String(O.links[l]).toUpperCase()) ? String(O.links[l]).toUpperCase() : O.links[l]);
  O.seq.forEach((l, i) => {
    const L = i + 1, id = CFG.stem + 'link-' + ascii(l), prev = i ? CFG.stem + 'link-' + ascii(O.seq[i - 1]) : CFG.stem + 'premise';
    /* ONE ROUTE (owner, 26 Dec): a link rests on the step before it alone, whose claim is all the code known so far (a group's letters came
       earlier on the same chain, so they are said by it already); a step born between two links (a CONCEPT, below) is the one before */
    const from = [tail];
    const fresh = (byLevel.get(L) || []).filter(w => !O.tricky.has(w)).sort((a, b) => rank.get(a) - rank.get(b));
    const trick = (byLevel.get(L) || []).filter(w => O.tricky.has(w));
    nodes.push({ id, name: say('rd-node', { l, s: cmu(l) }), parent: CFG.stem + 'premise', rule: 'link', from, def: say(l.length > 1 ? 'rd-link-many' : 'rd-link-one', { l, s: cmu(l) }) + (fresh.length ? ' ' + say('rd-new', { o: fresh.slice(0, 8).join(', ') }) : '') + (trick.length ? ' ' + say('rd-tricky', { o: trick.join(', ') }) : ''), steps: L, level_word: settings().words.value.words['rd-level'] /* A VALUE IS STORED IN ENGLISH (audit, 26 Dec): the page says it in the viewer's language (sayWords_) */, ladder_born: say('rd-level') /* the ladder's name as its web was born with it, read into each question's id in level_word's place (tools/lib/qgen.js version), so no id moves */, levels: ['KS1'], words: fresh, tricky: trick });
    const ids = [], add = q => { q.id = CFG.qid + ascii(l) + '-' + q.kind; q.answer_type = q.listen ? 'spoken' : 'short'; q.depth = L; q.vars = {}; questions.push(q); ids.push(q.id); };
    /* the commonest word with this link in it, decodable at this level */
    const ex = W.find(w => O.lev.has(w) && O.lev.get(w) <= L && !O.tricky.has(w) && (decodes(w, new Set(O.seq.slice(0, L)), O.tricky) || []).includes(l));
    if (ex) {
      const g = decodes(ex, new Set(O.seq.slice(0, L)), O.tricky), near = O.seq.slice(0, L).find(x => x !== l && x[0] !== l[0]) || 'x';
      add({ kind: 'letters', marks: 1, derived: { link: l, word: ex }, text: say(l.length > 1 && /^[aeiou]/.test(l) && /[aeiou]/.test(O.links[l]) ? 'rd-long' : l.length === 2 ? 'rd-two' : l.length > 1 ? 'rd-letters' : 'rd-letter', { w: ex, s: O.links[l] }), key: l, typed: [l], wrong: near });
      add({ kind: 'count', marks: g.length, derived: { word: ex, parts: g }, text: say('rd-count', { w: ex }), key: String(g.length), typed: [String(g.length)], wrong: String(ex.length === g.length ? g.length + 1 : ex.length) });
      /* READ THIS WORD ALOUD: said into Speakable (the browser's speech to text), marked as typed; where the browser cannot listen the card has no
         Speakable and the typed kinds above ask the same word */
      add({ kind: 'aloud', marks: g.length, listen: true, derived: { word: ex, parts: g }, text: say('rd-aloud', { w: ex }), key: ex, typed: [ex], wrong: g.slice(0, -1).join('') || ex + 's' });
      add({ kind: 'blend', marks: g.length, derived: { word: ex, parts: g }, text: say('rd-blend', { s: sounds(O, g).map(s => '/' + s + '/').join(' ') }), key: ex, typed: [ex], wrong: g.slice(0, -1).join('') || ex + 's' });
    }
    /* WHERE THE SOUND IS: the first, last or middle sound of the commonest word with this single letter there */
    if (l.length === 1) {
      const known = new Set(O.seq.slice(0, L)), gs = w => (O.tricky.has(w) || !O.lev.has(w) || O.lev.get(w) > L ? null : decodes(w, known, O.tricky));
      const near = O.seq.slice(0, L).find(x => x.length === 1 && x !== l && VOWEL.test(x) === VOWEL.test(l)) || O.seq.find(x => x !== l);
      [['first', g => g[0] === l, 'rd-first'], ['last', g => g[g.length - 1] === l && g.length > 1, 'rd-last'],
        ['middle', g => g.length === 3 && g[1] === l && VOWEL.test(l), 'rd-middle']].forEach(([kind, ok, t]) => {
        const w = W.find(y => { const g = gs(y); return g && ok(g); }); if (!w) return;
        add({ kind, marks: 1, derived: { link: l, word: w }, text: say(t, { w }), key: l, typed: [l], wrong: near });
      });
    }
    /* SPELL A WORD YOU HEAR (said by Read aloud, never shown): this level's example word and, where one comes in here, a tricky word, each in the
       shortest sentence of the plainest texts that the level can read, with a gap where it goes */
    const frame = w => { let best = null; short().forEach(z => { if (!/\.$/.test(z)) return; const ws = wordsOf(z);
      if (ws.length < 3 || ws.length > 8 || ws.filter(y => y === w).length !== 1 || !ws.every(y => O.lev.has(y) && O.lev.get(y) <= L)) return; if (!best || z.length < best.length) best = z; }); return best; };
    const spell = (kind, w, parts) => { if (w.length < 2) return; const f = frame(w); if (!f) return;   /* (a one-letter word is no word to spell: "1 letters") */
      const same = O.seq.slice(0, L).find(y => y !== l && O.links[y] === O.links[l] && w.includes(l)), wrong = same ? w.replace(l, same) : w.slice(0, -1);
      add({ kind, marks: parts ? parts.length : 2, derived: { word: w, frame: f }, text: say('rd-spell', { s: gapOut(f, w), n: w.length }),
        say: w + '. ' + f + ' ' + w + '.', key: w, typed: [w], wrong: wrong === w ? w + w.slice(-1) : wrong }); };
    if (ex) spell('spell', ex, decodes(ex, new Set(O.seq.slice(0, L)), O.tricky));
    if (trick.length) spell('spell-tricky', trick.slice().sort((a, b) => (rank.get(a) || 0) - (rank.get(b) || 0))[0], null);
    /* THE OTHER KINDS OF THE WORD WEB, each worked out from the words, the links and the texts at this level */
    const can = w => O.lev.has(w) && O.lev.get(w) <= L, kn = new Set(O.seq.slice(0, L)), dec = w => (O.tricky.has(w) ? null : decodes(w, kn, O.tricky));
    if (l.length === 1) {
      /* THE ALPHABET: the letters' order on the line, as the code points of a to z give it */
      const A = 'abcdefghijklmnopqrstuvwxyz', at = A.indexOf(l);
      if (at >= 0 && at < 25) add({ kind: 'after', marks: 1, derived: { letter: l }, text: say('rd-after', { l }), key: A[at + 1], typed: [A[at + 1]], wrong: A[at] });
      if (at > 0) add({ kind: 'before', marks: 1, derived: { letter: l }, text: say('rd-before', { l }), key: A[at - 1], typed: [A[at - 1]], wrong: A[at] });
      if (at >= 0) add({ kind: 'vowel', marks: 1, derived: { letter: l }, text: say('rd-vowel', { l }), key: say(VOWEL.test(l) ? 'rd-is-vowel' : 'rd-is-consonant'), typed: [say(VOWEL.test(l) ? 'rd-is-vowel' : 'rd-is-consonant')], wrong: say(VOWEL.test(l) ? 'rd-is-consonant' : 'rd-is-vowel') });
    }
    const fresh3 = W.filter(w => can(w) && O.lev.get(w) === L && !O.tricky.has(w));
    if (fresh3.length) {
      const w = fresh3[0], g = dec(w);
      /* ALPHABETICAL ORDER: this word and two others known here, each starting with another letter */
      const others = W.filter(y => can(y) && y[0] !== w[0]).filter((y, i, a) => a.findIndex(z => z[0] === y[0]) === i).slice(0, 2);
      if (others.length === 2) { const opts = [w].concat(others), first = opts.slice().sort()[0], shown = opts.slice().sort((a, b) => rank.get(a) - rank.get(b));
        add({ kind: 'abc', marks: 1, derived: { words: opts }, text: say('rd-abc', { o: or(shown) }), key: first, typed: [first], wrong: opts.find(y => y !== first) }); }
      /* RHYME (CMUdict): the same sounds from the last stressed vowel on, another start */
      const r = rec(w) && rime(w) && W.find(y => y !== w && can(y) && rime(y) === rime(w) && phones(y).replace(/\d/g, '') !== phones(w).replace(/\d/g, '') && !y.endsWith(w) && !w.endsWith(y));
      const no = W.filter(y => y !== w && y !== r && can(y) && rime(y) && rime(y) !== rime(w)).slice(0, 2);
      if (r && no.length === 2) { const opts = [r].concat(no).sort((a, b) => rank.get(a) - rank.get(b));
        add({ kind: 'rhyme', marks: 1, derived: { word: w, rhyme: r }, text: say('rd-rhyme', { w, o: or(opts) }), key: r, typed: [r], wrong: no[0] }); }
      /* SYLLABLES (CMUdict): its vowel sounds, the word new here with the most */
      const sy = fresh3.filter(y => beats(y)).sort((a, b) => beats(b) - beats(a))[0];
      if (sy) { const n = beats(sy);
        add({ kind: 'beats', marks: n, derived: { word: sy }, text: say('rd-beats', { w: sy }), key: String(n), typed: [String(n)], wrong: String(n + 1) }); }
    }
    /* PLURALS AND ENDINGS: the form the texts themselves use (only one of w+s, w+es attested; for an ending, the one attested spelling) */
    const inW = new Set(W0);
    /* A THING'S WORD (a noun): one the texts put after "the" at least NOUN times */
    const pl = W.find(w => can(w) && dec(w) && !/s$/.test(w) && noun(w) && !FUNC().has(w) && pos(w).includes('n') && (inW.has(w + 's') !== inW.has(w + 'es')) && O.lev.get(w) === L);
    if (pl) { const k = inW.has(pl + 's') ? pl + 's' : pl + 'es';
      add({ kind: 'plural', marks: 1, derived: { word: pl }, text: say('rd-plural', { w: pl }), key: k, typed: [k], wrong: k === pl + 's' ? pl + 'es' : pl + 's' }); }
    const forms = w => [w + 'ing', w + w.slice(-1) + 'ing', w.replace(/e$/, '') + 'ing'].filter((x, i, a) => a.indexOf(x) === i && inW.has(x));
    const en = W.find(w => can(w) && dec(w) && O.lev.get(w) === L && forms(w).length === 1);
    if (CFG.lang === 'en' && en) { const k = forms(en)[0];
      add({ kind: 'ending', marks: 1, derived: { word: en }, text: say('rd-ending', { w: en }), key: k, typed: [k], wrong: k === en + 'ing' ? en + en.slice(-1) + 'ing' : en + 'ing' }); }
    /* END MARKS: a sentence of the plainest texts the level can read, its mark taken off */
    const em = short().find(z => wordsOf(z).length >= 4 && new Set(wordsOf(z)).size === wordsOf(z).length && wordsOf(z).every(can) && wordsOf(z).some(y => O.lev.get(y) === L));
    if (em) { const mk = em.slice(-1);
      add({ kind: 'mark', marks: 1, derived: { sentence: em }, text: say('rd-mark', { s: em.slice(0, -1) }), key: mk, typed: [mk], wrong: mk === '.' ? '?' : '.' }); }
    /* MEANINGS (WordNet) AND SOUNDS (CMUdict), each answer a recorded word known at this level */
    const lvlW = W.filter(w => can(w) && O.lev.get(w) === L && rec(w));
    /* an opposite each way (each word's record lists the other), so a loose meaning never answers (abrir, acabar) */
    const antOf = w => (rec(w).ant || []).filter(y => can(y) && !FUNC().has(y) && ((rec(y) || {}).ant || []).includes(w));
    /* (in another language a noun's opposite is left out: its meaning record keeps no gender pairs, so filha would be answered pai) */
    /* (another language's opposites are left out: its meaning record links synsets, not a word's own opposite, so negro would be answered alvo) */
    const op = CFG.lang !== 'en' ? null : lvlW.find(w => !FUNC().has(w) && antOf(w).length);
    if (op) { const ks = antOf(op); add({ kind: 'opposite', marks: 1, derived: { word: op }, text: say('rd-opposite', { w: op }), key: ks.join(' | '), typed: [ks[0]], wrong: op }); }
    const synOf = w => (CFG.lang !== 'en' || !CONTENT.includes(pos(w)[0]) || FUNC().has(w) ? [] : (rec(w).syn || [])).filter(y => can(y) && !FUNC().has(y) && CONTENT.includes(pos(y)[0]) && pos(y)[0] === pos(w)[0] && !y.startsWith(w.slice(0, 3)) && !w.startsWith(y.slice(0, 3)) && phones(y) !== phones(w) && ((rec(y) || {}).syn || []).includes(w));   /* a synonym each way (WordNet lists each for the other in its main sense), not the same stem (gold, golden) */
    const sn = lvlW.find(w => synOf(w).length);
    if (sn) { const ks = synOf(sn); add({ kind: 'synonym', marks: 1, derived: { word: sn }, text: say('rd-synonym', { w: sn }), key: ks.join(' | '), typed: [ks[0]], wrong: sn }); }
    const fm = lvlW.find(w => (rec(w).family || []).some(can));
    if (fm) { const f = rec(fm).family.find(can), no = W.filter(y => can(y) && y !== fm && y !== f && !(rec(fm).family || []).includes(y) && y[0] === fm[0] && y.slice(0, 3) !== fm.slice(0, 3)).slice(0, 2);
      if (no.length === 2) { const opts = [f].concat(no).sort((a, b) => rank.get(a) - rank.get(b));
        add({ kind: 'family', marks: 1, derived: { word: fm, member: f }, text: say('rd-family', { w: fm, o: or(opts) }), key: f, typed: [f], wrong: no[0] }); } }
    /* HOMOPHONES: two known spellings CMUdict says alike; the gap is in a plain sentence of the texts with one of them */
    const hp = lvlW.map(w => [w, W.find(y => y !== w && can(y) && rec(y) && phones(y) && phones(y) === phones(w) && !(rec(w).syn || []).includes(y) && !(rec(y).syn || []).includes(w))]).find(x => x[1]);
    if (hp) { const [w, v] = hp, z = short().find(t => wordsOf(t).length >= 3 && wordsOf(t).filter(y => y === w).length === 1 && !wordsOf(t).includes(v) && wordsOf(t).every(can));
      if (z) { const opts = [w, v].sort(); add({ kind: 'homophone', marks: 1, derived: { word: w, other: v, sentence: z }, text: say('rd-homophone', { s: gapOut(z, w), o: or(opts) }), key: w, typed: [w], wrong: v }); } }
    /* SENTENCES from the plainest texts the level can read: the one verb, the one name to capitalise, the words back in order */
    const lv = z => wordsOf(z).some(y => O.lev.get(y) === L);
    /* the verb: the one word WordNet records only as a verb, every other word recorded and never a verb */
    const vb = short().find(z => lv(z) && wordsOf(z).every(can) && wordsOf(z).length >= 3 && wordsOf(z).filter(y => pos(y).includes('v') || verbForm(y)).length === 1 && wordsOf(z).some(isVerb) && new Set(wordsOf(z)).size === wordsOf(z).length);
    /* (another language's inflected verbs have no part of speech in its records yet: no verb question there) */
    if (vb && CFG.lang === 'en') { const k = wordsOf(vb).find(isVerb); add({ kind: 'verb', marks: 1, derived: { sentence: vb }, text: say('rd-verb', { s: vb }), key: k, typed: [k], wrong: wordsOf(vb).find(y => y !== k) }); }
    /* GRAMMAR (KS2), each from the texts and the records, in English only: a sentence with one word of a class (WordNet's n, a, r, or the
       pronouns the texts give), a suffix or prefix the records show, a comma between two clauses, a past form, a passive, a Standard English form */
    if (CFG.lang === 'en') {
      /* a sentence known here: every word known, or a name (capitalised past its first word, as the texts write names) */
      /* (a form of a known word counts as known: the records' base, or a past -ed on a known stem) */
      const form = y => can(y) || Object.values((rec(y) || {}).of || {}).some(can) || (/ed$/.test(y) && [2, 1, 3].some(k => can(y.slice(0, -k))));
      const known = z => z.split(' ').every((t, i) => { const y = (t.toLowerCase().match(RX.words) || [''])[0]; return form(y) || names().has(y) || (i > 0 && /^[A-Z]/.test(t)); });
      const past = y => /ed$/.test(y) && !!((rec(y) || {}).of || {}).v && can(rec(y).of.v);
      /* the simple past: a past form not after a form of be or have (is named, has walked are other forms) */
      const simple = z => { const w = wordsOf(z); return w.filter((y, i) => past(y) && !w.slice(Math.max(0, i - 2), i).some(x => ['be', 'have'].includes(((rec(x) || {}).of || {}).v || x))).length === 1 && w.filter(past).length === 1; };
      const sentOne = (ok, also) => short().find(z => lv(z) && /\.$/.test(z) && known(z) && wordsOf(z).length >= 3 && new Set(wordsOf(z)).size === wordsOf(z).length && wordsOf(z).filter(ok).length === 1 && (!also || also(z)));
      [['noun', y => pos(y).join() === 'n' && noun(y) && !FUNC().has(y), y => pos(y).includes('n')],
        ['adjective', y => pos(y).join() === 'a' && !FUNC().has(y), y => pos(y).includes('a')],
        ['adverb', y => pos(y).join() === 'r' && !FUNC().has(y), y => pos(y).includes('r')],
        ['pronoun', y => PRON().has(y), y => PRON().has(y)]].forEach(([kind, only, any]) => {
        const z = sentOne(any, s => wordsOf(s).some(only)); if (!z) return; const k = wordsOf(z).find(only);
        add({ kind, marks: 1, derived: { sentence: z }, text: say('rd-' + kind, { s: z }), key: k, typed: [k], wrong: wordsOf(z).find(y => y !== k) }); });
      /* A SUFFIX: letters a word's family (WordNet's derivations) adds at its end, the base and the longer word known here */
      const sf = lvlW.map(w => [w, (rec(w).family || []).find(f => f.startsWith(w) && f.length > w.length && can(f) && SUFFIX().has(f.slice(w.length)) && f[w.length] !== w.slice(-1))]).find(x => x[1]);
      if (sf) { const [w, f] = sf, k = f.slice(w.length); add({ kind: 'suffix', marks: 1, derived: { word: w, longer: f }, text: say('rd-suffix', { w, f }), key: k, typed: [k], wrong: f.slice(w.length + 1) || k + 's' }); }
      /* A PREFIX: letters that, put before a word known here, make its opposite (the records' opposites, the texts' spellings) */
      const pf = lvlW.map(w => [w, [...PREFIX()].find(p => inW.has(p + w) || TOKENS()[p + w] >= NOUN)]).find(x => x[1] && pos(x[0]).includes('a'));
      if (pf) { const [w, p] = pf; add({ kind: 'prefix', marks: 1, derived: { word: w, prefix: p }, text: say('rd-prefix', { w }), key: p + w, typed: [p + w], wrong: w }); }
      /* CLAUSES AND COMMAS: a sentence with one comma, a verb on each side of it */
      const cl = CLAUSES().find(z => lv(z) && known(z) && z.split(',').every(h => wordsOf(h).length >= 2 && wordsOf(h).some(y => isVerb(y) || past(y))));
      if (cl) { const bare = cl.replace(',', ''), k = cl.split(',')[0].split(' ').pop();
        add({ kind: 'clause', marks: 1, derived: { sentence: cl }, text: say('rd-clause', { s: cl }), key: '2', typed: ['2'], wrong: '1' });
        add({ kind: 'comma', marks: 1, derived: { sentence: cl }, text: say('rd-comma', { s: bare }), key: k, typed: [k], wrong: cl.split(',')[1].trim().split(' ')[0] }); }
      /* TENSE: a past form in a sentence (the records' base for an inflected verb), asked back to its present */
      const ts = short().find(z => lv(z) && known(z) && simple(z));
      if (ts) { const y = wordsOf(ts).find(past), k = rec(y).of.v;
        add({ kind: 'tense', marks: 1, derived: { sentence: ts, word: y }, text: say('rd-tense', { s: ts, w: y }), key: k, typed: [k], wrong: y }); }
      /* VOICE: a sentence of the texts in the passive (was or were, a past form, by), every word known here */
      const pv = PASSIVE().find(z => known(z) && lv(z));
      if (pv) add({ kind: 'voice', marks: 1, derived: { sentence: pv }, text: say('rd-voice', { s: pv }), key: say('rd-is-passive'), typed: [say('rd-is-passive')], wrong: say('rd-is-active') });
      /* STANDARD ENGLISH: the one of was and were the texts put after a pronoun known here (never the other) */
      const sd = [...PRON()].find(p => can(p) && can('was') && can('were') && Math.max(O.lev.get(p), O.lev.get('was'), O.lev.get('were')) === L && BE()[p] && !!BE()[p].was !== !!BE()[p].were);
      if (sd) { const k = BE()[sd].was ? 'was' : 'were', no = k === 'was' ? 'were' : 'was';
        add({ kind: 'standard', marks: 1, derived: { pronoun: sd }, text: say('rd-standard', { o: or([sd + ' ' + no, sd + ' ' + k].sort()) }), key: sd + ' ' + k, typed: [sd + ' ' + k], wrong: sd + ' ' + no }); }
    }
    const cp = short().find(z => { const t = z.split(' '); return t.length >= 4 && t.slice(1).filter(y => /^[A-Z]/.test(y)).length === 1 && t.slice(1).filter(y => names().has(y.replace(/[,.?]/g, '').toLowerCase()) && /^[A-Z][a-z]{3,}[,.?]?$/.test(y)).length === 1 && t.slice(1).every(y => /^[a-z]/.test(y) || names().has(y.replace(/[,.?]/g, '').toLowerCase())) && wordsOf(z).filter(y => !names().has(y)).every(can) && lv(z); });
    if (cp) { const nm = cp.split(' ').slice(1).find(y => /^[A-Z]/.test(y)).replace(/[,.?]/g, ''), low = cp[0] + cp.slice(1).replace(nm, nm.toLowerCase());
      add({ kind: 'capital', marks: 1, derived: { sentence: cp, name: nm }, text: say('rd-capital', { s: low }), key: nm, typed: [nm], wrong: wordsOf(cp)[1] === nm.toLowerCase() ? wordsOf(cp)[2] : wordsOf(cp)[1] }); }
    const wo = short().find(z => lv(z) && /\.$/.test(z) && !/,/.test(z) && wordsOf(z).length >= 4 && wordsOf(z).length <= 6 && wordsOf(z).every(can) && new Set(wordsOf(z)).size === wordsOf(z).length && wordsOf(z).slice().sort().join(' ') !== wordsOf(z).join(' '));
    if (wo) { const ws = wordsOf(wo).slice().sort(); add({ kind: 'order', marks: ws.length - 1, derived: { sentence: wo }, text: say('rd-order', { o: ws.join(', ') }), key: wo, typed: [wo], wrong: ws.join(' ') }); }
    /* ODD ONE OUT (WordNet): three known nouns that are kinds of one thing, and one that is not */
    /* (another language's synonyms and kinds are left out: its meaning record links translated synsets, este would be answered leste, noite tarde) */
    const isa = w => (CFG.lang === 'en' && pos(w)[0] === 'n' && noun(w) && !FUNC().has(w) && (rec(w) || {}).concrete ? (rec(w) || {}).isa || [] : []);   /* a thing one can touch, named as the texts name things */   /* only a word the texts use as a thing's name */
    const oddc = lvlW.filter(w => isa(w).length).map(w => { const nouns = NOUNS || (NOUNS = W.filter(y => isa(y).length)), wide = c => WIDE_OF.has(c) ? WIDE_OF.get(c) : WIDE_OF.set(c, wideOf(c)).get(c), wideOf = c => nouns.filter(y => isa(y).includes(c)).length * WIDE > nouns.length;   /* a kind holding one noun in WIDE or more (abstraction) is too wide to be a group */
      const cat = isa(w).find(c => !wide(c) && W.filter(y => can(y) && y !== w && isa(y).includes(c)).length >= 2); return cat && [w, cat]; }).find(Boolean);
    if (oddc) { const [w, cat] = oddc, same = [w].concat(W.filter(y => can(y) && y !== w && isa(y).includes(cat) && !y.startsWith(w) && !w.startsWith(y)).filter((y, i, a) => !a.slice(0, i).some(z => y.startsWith(z) || z.startsWith(y))).slice(0, 2)), near1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; if (a === b) return true; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i); },
        odd = lvlW.concat(W).find(y => y !== w && y !== cat.replace(/_/g, ' ') && !same.some(z => near1(z, y) || isa(z).includes(y)) && can(y) && isa(y).length && !isa(y).includes(cat) && !same.some(z => isa(z).some(c => isa(y).slice(0, 2).includes(c))));
      if (odd && same.length === 3) { const opts = same.concat([odd]).sort((a, b) => rank.get(a) - rank.get(b));
        add({ kind: 'odd', marks: 1, derived: { words: opts, kind_of: cat }, text: say('rd-odd', { o: or(opts) }), key: odd, typed: [odd], wrong: w }); } }
    /* DAYS OF THE WEEK (the calendar, as Intl says them): asked once every letter of the day and the next is linked */
    const DY = DAYS(), day = DY.findIndex((d, i) => { const n = DY[(i + 1) % 7]; return (d + n).toLowerCase().split('').every(c => kn.has(c)) && !(d + n).toLowerCase().split('').every(c => new Set(O.seq.slice(0, L - 1)).has(c)); });
    if (day >= 0) { const d = DY[day], n = DY[(day + 1) % 7], b = DY[(day + 6) % 7];
      add({ kind: 'day-after', marks: 1, derived: { day: d }, text: say('rd-day-after', { d }), key: n, typed: [n], wrong: n.slice(0, -1) });
      add({ kind: 'day-before', marks: 1, derived: { day: n }, text: say('rd-day-before', { d: n }), key: d, typed: [d], wrong: b }); }
    /* SPLIT VOWELS (CMUdict): a word spelled vowel, consonant, e at its end where the dictionary says the vowel's own name (cake, time) */
    const sv = W.find(w => { const m = /^[^aeiou]*[^aeiou]([aeiou])([^aeiouwxy])e$/.exec(w); if (!m || !w.split('').every(c => kn.has(c)) || !w.split('').some(c => c === l)) return false;
      if (w.split('').every(c => new Set(O.seq.slice(0, L - 1)).has(c))) return false; const p = phones(w).split(' ').filter(x => /\d/.test(x)); return p.length === 1 && NAME[m[1]].includes(p[0].replace(/\d/, '')); });
    if (CFG.lang === 'en' && sv) { const v = SPLIT.exec(sv)[1], k = v + '-e';
      add({ kind: 'split', marks: 1, derived: { word: sv }, text: say('rd-split', { w: sv }), key: k + ' | ' + v + '_e | ' + v + ' e', typed: [k], wrong: v }); }
    const ps = PS.filter(p => p.level === L).sort((a, b) => (b.modern - a.modern) || b.plain - a.plain)[0];   /* modern prose first, then the plainest text */
    if (ps) {
      const ws = wordsOf(ps.text), gap = ws.slice().sort((a, b) => O.lev.get(b) - O.lev.get(a) || rank.get(a) - rank.get(b))[0];
      const re = new RegExp('\\b' + gap + '\\b', 'i'), shown = ps.text.replace(re, '____');
      const other = (byLevel.get(L) || []).concat(...O.seq.slice(0, L).map((_, j) => byLevel.get(j + 1) || [])).filter(w => w !== gap && !ws.includes(w)).slice(0, 2);
      const opts = other.concat([gap]).sort();
      const gp = decodes(gap, new Set(O.seq.slice(0, L)), O.tricky) || [gap];
      add({ kind: 'passage', marks: 1 + (O.tricky.has(gap) ? 1 : gp.length), derived: { passage: ps.id, title: ps.title, level: ps.level, text: ps.text, gap }, text: say('rd-gap', { t: ps.title, s: shown, o: opts.join(', ') }), key: gap, typed: [gap], wrong: other[0] || gap + 's' });
    }
    const wp = written(O, L);
    if (wp) {
      const x = wp.sentences.find(y => y.level === L) || wp.sentences[0], other = wp.sentences.find(y => y !== x);
      const gp = O.tricky.has(x.S) ? null : decodes(x.S, new Set(O.seq.slice(0, L)), O.tricky);
      add({ kind: 'who', marks: 1 + (gp ? gp.length : 1), derived: { passage: wp.id, level: L, text: wp.text, sentences: wp.sentences, asked: wp.sentences.indexOf(x) },
        text: say('rd-who', { s: wp.text, q: x.rest }), key: x.S, typed: [x.S], wrong: other.S });
      written_.push(wp);
    }
    /* ANOTHER LANGUAGE'S LEVEL HOLDS TWO SETS (its sounds and letters; its words and sentences), so a level is a step of its own above them */
    if (ids.length && CFG.lang !== 'en') { tail = id; const SOUND = ['letters', 'count', 'blend', 'first', 'last', 'middle', 'after', 'before', 'vowel', 'day-after', 'day-before'];
      const node = nodes[nodes.length - 1], a = ids.filter(q => SOUND.includes(questions.find(y => y.id === q).kind)), b = ids.filter(q => !a.includes(q));
      [[a, 'rd-set-sounds'], [b, 'rd-set-words']].forEach(([list, k]) => { if (!list.length) return; const cid = id + '.' + k.slice(7);
        nodes.push(Object.assign({}, node, { id: cid, name: node.name + ' · ' + say(k), parent: node.parent, from: [id] }));   /* beside it under the premise, so the level, not the link, is the step above them */ templates[cid] = list; }); }
    else if (ids.length) { templates[id] = ids; tail = id;
      /* THE CONCEPTS BORN HERE: each the first level whose questions ask it, once the concept it rests on is born; its questions of this level
         move to it, and the chain runs on from it (a later level's question of its kind stays on that level's link, which rests on it) */
      if (CFG.lang === 'en') { let born = true; while (born) { born = false;
        CONCEPTS.forEach(c => { if (have.has(c.id) || (c.on && !have.has(c.on))) return; const mine = templates[id].filter(q => c.kinds.includes(questions.find(y => y.id === q).kind)); if (!mine.length) return;
          const cid = CFG.stem + 'c-' + c.id; have.add(c.id); born = true;
          nodes.push({ id: cid, name: say('rd-c-' + c.id + '-claim'), parent: CFG.stem + 'premise', rule: 'concept', from: [tail], def: say('rd-c-' + c.id + '-claim'), steps: L, level_word: nodes[nodes.length - 1].level_word, ladder_born: nodes[nodes.length - 1].ladder_born, levels: ['KS1'], words: [], tricky: [] });
          templates[cid] = mine; templates[id] = templates[id].filter(q => !mine.includes(q)); tail = cid; }); } }
      if (!templates[id].length) delete templates[id]; }
    else tail = id;
  });
  if (CFG.lang !== 'en') grammarSteps(O, nodes, templates, questions);
  return { about: 'THE ENGLISH WEB\'S READING, DERIVED (tools/lib/english-derive.js): built every time from the one premise and the code, never stored.',
    premises: { [P.id]: P.statement }, levels: [], docs: {}, ideas: {}, set: {}, spec: {},
    gen: { lang: CFG.locale, set_prefix: CFG.setPrefix, row_prefix: CFG.rowPrefix, strip: CFG.stem, key: 'node', level: ['KS1'], rows: { KS1: { key_stage: 'KS1', band_type: 'stage', band_value: 'KS1', level: 'KS1' } }, row: { key_stage: 'KS1', band_type: 'stage', band_value: 'KS1', level: 'KS1' } },
    nodes, templates, questions, passages: PS, written: written_, tricky: [...O.tricky], order: O.seq, wordLevels: Object.fromEntries(O.lev) };
}
let memo = null;
function cached() { const f = path.join(ROOT, 'data/settings/settings.json'), m = fs.statSync(f).mtimeMs; if (!memo || memo.m !== m) memo = { m, w: build() }; return memo.w; }
/* THE PREMISE: id and name from settings.json webDefinitions english; its words only from the one tree (the meaning layer's claim
   data/web/english.json rests on, tools/lib/web-core.js start), so the root is said once (tools/checks/maths-start.js) */
function premiseOf(S) {
  const fs = require('fs'), path = require('path'), WC = require('./web-core.js'), ROOT = path.join(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const files = fs.readdirSync(path.join(ROOT, WC.DIR)).filter(f => f.endsWith('.json')).map(f => WC.DIR + f);
  return Object.assign({}, S.webDefinitions.value.subjects.english.premise, { statement: WC.start(WC.load(rd, files), WC.DIR + 'english.json') });
}
module.exports = { premiseOf, PASSIVE_RX, PRON: () => PRON(), PREFIX: () => PREFIX(), BE: () => BE(), noun: w => noun(w), CONCEPTS, GRAMMAR, grammarData, grammarKey, phonemes, ipaOne, counted: () => counted(), configure, CFG, isVerb, verbForm, SPLIT, DAYS, NAME, phones, rime, beats, rec, pos, words: () => freqWords().slice(), web: cached, build, order, split, decodes, passages, written, names, wordsOf, get STEM() { return CFG.stem; } };
