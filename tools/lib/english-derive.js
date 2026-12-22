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
   - QUESTIONS, one per kind, marked by the site's one marker (never AI): which letters make a sound (in an example word), how many sounds a
     word has, blend the sounds into the word, and a gap in a passage. MARKS: one a step: a link 1, a word its sounds (one blend each), a
     passage gap 1 + the sounds of the missing word. */
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const WORDS = 3000, VOWEL = /^[aeiou]+$/, STEM = 'web.en.read.';
function settings() { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')); }
const freqWords = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/word-freq.json'), 'utf8')).words.filter(w => /^[a-z]+$/.test(w)).slice(0, WORDS);

/* ---------- READING A WORD FROM A SET OF LINKS ---------- */
function split(w, known) {
  const out = []; let i = 0;
  while (i < w.length) { let g = null; for (let n = 3; n >= 1; n--) { const s = w.slice(i, i + n); if (s.length === n && known.has(s)) { g = s; break; } } if (!g) return null; out.push(g); i += g.length; }
  return out;
}
function decodes(w, known, tricky) {
  if (tricky.has(w)) return null;
  const g = split(w, known); if (!g || !g.some(x => VOWEL.test(x))) return null;
  for (let i = 0; i < g.length; i++) {
    const x = g[i], nx = g[i + 1], pv = g[i - 1];
    if (x.length === 1 && VOWEL.test(x)) {
      if (!nx || /^[aeiou]/.test(nx) || nx === 'r' || nx === 'e') return null;             /* open, r-controlled, or a silent e */
      if (x === 'e' && i === g.length - 1) return null;
      if ((x === 'a' || x === 'o') && pv === 'w') return null;                       /* was, want, won */
      if (x === 'a' && nx === 'll') return null;                                     /* all, ball */
    }
    if (x === 'h' && /^(c|s|t|p|w|g)$/.test(pv || '')) return null;
    if ((x === 'c' || x === 'g') && nx && /^[eiy]/.test(nx)) return null;
    if (x === 'e' && i === g.length - 1 && g.length > 1) return null;
  }
  return g;
}

/* ---------- THE ORDER OF LINKS ---------- */
function order(S) {
  const C = S.englishPhonics.value, all = Object.keys(C.links).sort(), tricky = new Set(C.tricky), W = freqWords();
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
  return { seq, lev, tricky, links: C.links };
}

/* ---------- GRADED PASSAGES: real texts placed at the level their words reach ---------- */
const wordsOf = s => (s.toLowerCase().match(require('../word-freq.js').WORD) || []);
function passages(O) {
  const dir = path.join(ROOT, 'data/pdtexts'), out = [], seen = new Set();
  fs.readdirSync(dir).filter(f => /\.json$/.test(f)).sort().forEach(f => {
    const T = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), text = [].concat(...(T.cards || [])).join(' ');
    const sents = text.replace(/\s+/g, ' ').match(/[A-Z][^.!?]*[.!?]/g) || [];
    const ok = sents.map(s => { const ws = wordsOf(s); return ws.length >= 3 && !/['"“”‘’;:()]/.test(s) && ws.every(w => O.lev.has(w)) ? Math.max(...ws.map(w => O.lev.get(w))) : 0; });
    for (let i = 0; i + 1 < sents.length; i++) {
      if (!ok[i] || !ok[i + 1]) continue;
      const n = ok[i + 2] ? 3 : 2, body = sents.slice(i, i + n).join(' '), level = Math.max(...ok.slice(i, i + n));
      if (seen.has(body.toLowerCase())) continue; seen.add(body.toLowerCase());
      out.push({ id: f.replace(/\.json$/, '') + '-' + i, title: T.title, text: body, level }); i += n - 1;
    }
  });
  return out;
}

/* ---------- THE WEB ---------- */
const sounds = (O, g) => g.map(x => O.links[x]);
function build(S) {
  S = S || settings();
  const P = S.webDefinitions.value.subjects.english.premise, O = order(S), PS = passages(O);
  const byLevel = new Map(); O.lev.forEach((L, w) => { if (!byLevel.has(L)) byLevel.set(L, []); byLevel.get(L).push(w); });
  const W = freqWords(), rank = new Map(W.map((w, i) => [w, i]));
  const nodes = [{ id: STEM + 'premise', name: 'Marks stand for sounds', parent: '', rule: 'premise', from: [], premise: P.id, def: P.statement, steps: 0, levels: [] }];
  const templates = {}, questions = [];
  O.seq.forEach((l, i) => {
    const L = i + 1, id = STEM + 'link-' + l, prev = i ? STEM + 'link-' + O.seq[i - 1] : STEM + 'premise';
    const from = [prev].concat(l.length > 1 ? l.split('').map(c => STEM + 'link-' + c) : []).filter((x, j, a) => a.indexOf(x) === j);
    const fresh = (byLevel.get(L) || []).filter(w => !O.tricky.has(w)).sort((a, b) => rank.get(a) - rank.get(b));
    const trick = (byLevel.get(L) || []).filter(w => O.tricky.has(w));
    nodes.push({ id, name: 'The letters “' + l + '” say /' + O.links[l] + '/', parent: STEM + 'premise', rule: 'link', from, def: 'The letter' + (l.length > 1 ? 's' : '') + ' “' + l + '” stand' + (l.length > 1 ? '' : 's') + ' for the sound /' + O.links[l] + '/.' + (fresh.length ? ' New words to read: ' + fresh.slice(0, 8).join(', ') + '.' : '') + (trick.length ? ' Tricky words: ' + trick.join(', ') + '.' : ''), steps: L, levels: [], words: fresh, tricky: trick });
    const ids = [], add = q => { q.id = 'enr-' + l + '-' + q.kind; q.answer_type = 'short'; q.depth = L; q.vars = {}; questions.push(q); ids.push(q.id); };
    /* the commonest word with this link in it, decodable at this level */
    const ex = W.find(w => O.lev.has(w) && O.lev.get(w) <= L && !O.tricky.has(w) && (decodes(w, new Set(O.seq.slice(0, L)), O.tricky) || []).includes(l));
    if (ex) {
      const g = decodes(ex, new Set(O.seq.slice(0, L)), O.tricky), near = O.seq.slice(0, L).find(x => x !== l && x[0] !== l[0]) || 'x';
      add({ kind: 'letters', marks: 1, derived: { link: l, word: ex }, text: 'Which letter' + (l.length > 1 ? 's make' : ' makes') + ' the sound /' + O.links[l] + '/ in “' + ex + '”?', key: l, typed: [l], wrong: near });
      add({ kind: 'count', marks: g.length, derived: { word: ex, parts: g }, text: 'Say “' + ex + '” slowly. How many sounds are in it?', key: String(g.length), typed: [String(g.length)], wrong: String(ex.length === g.length ? g.length + 1 : ex.length) });
      add({ kind: 'blend', marks: g.length, derived: { word: ex, parts: g }, text: 'Put the sounds together: ' + sounds(O, g).map(s => '/' + s + '/').join(' ') + '. Which word is it?', key: ex, typed: [ex], wrong: g.slice(0, -1).join('') || ex + 's' });
    }
    const ps = PS.find(p => p.level === L);
    if (ps) {
      const ws = wordsOf(ps.text), gap = ws.slice().sort((a, b) => O.lev.get(b) - O.lev.get(a) || rank.get(a) - rank.get(b))[0];
      const re = new RegExp('\\b' + gap + '\\b', 'i'), shown = ps.text.replace(re, '____');
      const other = (byLevel.get(L) || []).concat(...O.seq.slice(0, L).map((_, j) => byLevel.get(j + 1) || [])).filter(w => w !== gap && !ws.includes(w)).slice(0, 2);
      const opts = other.concat([gap]).sort();
      const gp = decodes(gap, new Set(O.seq.slice(0, L)), O.tricky) || [gap];
      add({ kind: 'passage', marks: 1 + (O.tricky.has(gap) ? 1 : gp.length), derived: { passage: ps.id, title: ps.title, level: ps.level, text: ps.text, gap }, text: 'Read this from “' + ps.title + '”: ' + shown + ' Which word fills the gap: ' + opts.join(', ') + '?', key: gap, typed: [gap], wrong: other[0] || gap + 's' });
    }
    if (ids.length) templates[id] = ids;
  });
  return { about: 'THE ENGLISH WEB\'S READING, DERIVED (tools/lib/english-derive.js): built every time from the one premise and the code, never stored.',
    premises: { [P.id]: P.statement }, levels: [], docs: {}, ideas: {}, set: {}, spec: {},
    gen: { set_prefix: 'P-FAM-GEN-WEB-ER-', row_prefix: 'Q-GEN-WEB-ER-', strip: STEM, key: 'node', level: ['KS1'], rows: { KS1: { key_stage: 'KS1', band_type: 'stage', band_value: 'KS1', level: 'KS1' } }, row: { key_stage: 'KS1', band_type: 'stage', band_value: 'KS1', level: 'KS1' } },
    nodes, templates, questions, passages: PS, order: O.seq, wordLevels: Object.fromEntries(O.lev) };
}
let memo = null;
function cached() { const f = path.join(ROOT, 'data/settings/settings.json'), m = fs.statSync(f).mtimeMs; if (!memo || memo.m !== m) memo = { m, w: build() }; return memo.w; }
module.exports = { web: cached, build, order, split, decodes, passages, wordsOf, STEM };
