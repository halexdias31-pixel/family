#!/usr/bin/env node
/* @step fast — English Appendix 1 (the stored KS1–2 English programme of study) -> data/settings/english-words.json (the spelling lists, affixed words, contractions) and data/settings/qgen-english.json (one template per list, its words in it) */
/* @family. — tools/english-words.js THE ENGLISH WORD LISTS, READ FROM THE GOVERNMENT'S OWN APPENDIX 1 (owner, 30 Nov: "words come from templates;
   nothing is written by hand or by AI"). Input: the stored text of the KS1–2 English programme of study (data/settings/curriculum/uk/sources/
   english-nc-ks12.tsv, tools/spec-read.js; Crown copyright, Open Government Licence v3.0), whose English Appendix 1: Spelling is a table per
   year — the statutory requirement (left column), its rules and its example words (right column) — and the two statutory word lists.
   Out: data/settings/english-words.json (GENERATED, never edit), the lists the English templates of data/settings/qgen.json draw from by index
   (tools/lib/qgen.js `ew`, `en`):
     spell-y12, spell-y34, spell-y56  the words of a year's rows (Y1–2: the common exception words and every example word; Y3–4, Y5–6: the
                                      statutory word list, "accident(ally)" both accident and accidentally, "busy/business" both)
     affix-y12, affix-y34, affix-y56  every example word of a row about a prefix, suffix or ending that is a root the row's affix was added to,
                                      as "word|root|affix" (a row naming a prefix, a suffix or adding; the root found by the spelling rules the rows teach: as is, a doubled last letter
                                      undone, i back to y, a dropped e put back; a root must be one of the 20,000 commonest words of data/word-freq.json, the public-
                                      domain texts' own words, or of the appendix)
     terms                            every glossary term with the first sentence of its guidance, the term's own words shown as ____
                                      (the glossary of the KS3 document, english-nc-ks3.tsv), as "term[/form]|clue"
     novels                           up to 8 sentences of each 19th-century novel of data/pdtexts (a first-edition text of 1800–1899), as
                                      "title|sentence"
     underlined                       every glossary example with its underlined words (english-glossary-examples.tsv, the PDF's drawn
                                      underlines), as "term[/form]|sentence|underlined"
     endmark, apostrophe              sentences of those novels: the end mark taken off ("sentence|mark|name"), or a contraction's
                                      apostrophe taken off ("sentence|word")
     objectives, passages             the GCSE English language assessment objectives (AO1–AO9, as printed) and 10 passages a stage of
                                      those novels (KS1 30–60 words … KS4 180–280), "title¦passage": the unmarked tasks' material
     contract                         every example word with an apostrophe of a row about contractions, as "word|full" (n't is not, 'll will,
                                      's is, 're are, 've have, 'd would, 'm am; the full form's first word must be one of the 2,000 commonest words)
   Run by tools/build.js (generators). because: word:derive (least work: code does it, not a person) */
'use strict';
const YEAR_19C = /\((1[89]\d\d)\)/, FIRST_ED = /^First edition/, CONTRACTION = /\b[A-Za-z]+(n’t|’ll|’re|’ve|’m)\b/;
/* the year bands the lists are split into */
const YEAR_BANDS = ['y12', 'y34', 'y56'];
const fs = require('fs');
const path = require('path');
const { ROOT, main, writeIfChanged } = require('./lib/gen.js');

const SRC = 'data/settings/curriculum/uk/sources/english-nc-ks12.tsv';
const OUT = 'data/settings/english-words.json', QOUT = 'data/settings/qgen-english.json';
const norm = s => String(s).replace(/\s+/g, ' ').trim();
const apos = s => s.replace(/[’‘]/g, "'");

/* THE APPENDIX'S ROWS: [{ year: 'y12'|'y34'|'y56', label, words: [] }] and the word lists. */
function rows(text) {
  const R = text.split('\n').filter(Boolean).map(l => { const f = l.split('\t'); return { p: +f[0], top: +f[1], left: +f[2], size: +f[3], b: f[4] === '1', t: f.slice(5).join('\t') }; });
  let on = false, year = '', list = null, exCol = null, page = 0, cur = null;
  const out = [], lists = { y34: [], y56: [] };
  const yearOf = t => /year 1\b|year 2\b|years 1 and 2/i.test(t) ? 'y12' : /years 3 and 4/i.test(t) ? 'y34' : /years 5 and 6/i.test(t) ? 'y56' : '';
  for (const r of R) {
    if (r.size >= 26 && r.b && /^English Appendix 1/.test(r.t)) { on = true; continue; }
    if (!on) continue;
    if (r.size >= 26 && r.b && /^English Appendix 2/.test(r.t)) break;
    if (r.p !== page) { page = r.p; exCol = null; cur = null; }
    if (r.size <= 15) continue;
    if (r.b && r.size >= 26) {
      const t = norm(r.t);
      if (/^Word list/.test(t)) { list = yearOf(t); year = list; } else { list = null; if (yearOf(t)) year = yearOf(t); }
      continue;
    }
    if (r.b && /^Example words/.test(norm(r.t))) { exCol = r.left; continue; }
    if (r.b && /^Notes and guidance/.test(norm(r.t))) { list = null; continue; }
    if (list) { if (!r.b && r.size >= 17 && r.size <= 19 && /^[A-Za-z’'()\/ ]+$/.test(norm(r.t))) lists[list].push(norm(r.t)); continue; }
    if (!year || exCol == null || r.b) continue;
    if (r.left >= 85 && r.left <= 95) {
      if (cur && cur.lastLabel != null && r.top - cur.lastLabel <= 30 && !cur.words.length) { cur.label = norm(cur.label + ' ' + r.t); cur.lastLabel = r.top; }
      else { cur = { year, label: norm(r.t), words: [], lastLabel: r.top, top: r.top }; out.push(cur); }
    } else if (cur && r.left >= exCol - 5) {
      apos(r.t).split(/[,;:\s]+/).map(w => w.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '')).filter(w => /^[A-Za-z][A-Za-z']*$/.test(w)).forEach(w => cur.words.push(w));
    }
  }
  out.forEach(o => { delete o.lastLabel; delete o.top; });
  return { rows: out, lists };
}

/* A WORD LIST ENTRY AS PRINTED -> its words: accident(ally) is accident and accidentally, busy/business both. */
const expand = e => [].concat(...e.split('/').map(x => { const m = /^([A-Za-z]+)\(([a-z]+)\)$/.exec(x.trim()); return m ? [m[1], m[1] + m[2]] : [x.trim()]; })).filter(w => /^[A-Za-z]+$/.test(w));

/* THE ROOT OF A WORD WITH AN AFFIX, by the spelling rules the appendix teaches; '' if none is a known word. */
function rootOf(w, affix, pre, lex) {
  const lw = w.toLowerCase();
  if (pre) return lw.startsWith(affix) && lw.length - affix.length >= 3 && lex.has(lw.slice(affix.length)) ? lw.slice(affix.length) : '';
  if (!lw.endsWith(affix) || lw.length <= affix.length + 1) return '';
  const s = lw.slice(0, -affix.length), c = [s];
  if (/([b-df-hj-np-tv-z])\1$/.test(s)) c.push(s.slice(0, -1));
  if (/i$/.test(s)) c.push(s.slice(0, -1) + 'y');
  c.push(s + 'e');
  return c.find(x => x.length > 1 && lex.has(x)) || '';
}
const TOP = 20000; /* a root is one of the 20,000 commonest words of the texts, or the appendix's own */
const FULL = { "n't": 'not', "'ll": 'will', "'s": 'is', "'re": 'are', "'ve": 'have', "'d": 'would', "'m": 'am' };

function build(text) {
  const { rows: R, lists } = rows(text);
  const lex = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/word-freq.json'), 'utf8')).words.slice(0, TOP));
  R.forEach(r => r.words.forEach(w => lex.add(w.toLowerCase())));
  const uniq = a => [...new Set(a)];
  const out = { about: 'GENERATED by tools/english-words.js from English Appendix 1: Spelling (' + SRC + ', the DfE English programmes of study key stages 1 and 2; Crown copyright, Open Government Licence v3.0) — never edit by hand. The lists the English templates of data/settings/qgen.json draw from (tools/lib/qgen.js ew/en).' };
  YEAR_BANDS.forEach(y => {
    const own = y === 'y12' ? [].concat(...R.filter(r => r.year === y).map(r => r.words)) : [].concat(...lists[y].map(expand));
    out['spell-' + y] = uniq(own.filter(w => /^[A-Za-z]{3,}$/.test(w)));
    const aff = [];
    R.filter(r => r.year === y && /prefix|suffix|adding/i.test(r.label)).forEach(r => {
      /* the affixes the row names (–ing, un–; the appendix once prints a prefix as –un), each tried as a prefix where the row says prefix */
      const affs = uniq((apos(r.label).match(/[–-][a-z]+|[a-z]+[–-](?![a-z])/g) || []).map(a => a.replace(/[–-]/g, '')));
      const ways = /prefix/i.test(r.label) ? [true, false] : [false];
      /* a row naming none ("More prefixes"): the starts (or ends) of 2 to 5 letters that two of its words share, each leaving a known word */
      if (!affs.length) {
        const ws = r.words.map(w => w.toLowerCase()), cut = (w, k) => (ways[0] ? w.slice(0, k) : w.slice(-k)), rest = (w, k) => (ways[0] ? w.slice(k) : w.slice(0, -k));
        ws.forEach(w => { for (let k = 2; k <= 5; k++) { const a = cut(w, k); if (ws.filter(v => cut(v, k) === a).length > 1 && (ways[0] ? lex.has(rest(w, k)) : rootOf(w, a, false, lex)) && !affs.includes(a)) affs.push(a); } });
      }
      r.words.forEach(w => {
        for (const x of affs) for (const pre of ways) {
          const root = rootOf(w, x, pre, lex);
          if (root && root !== w.toLowerCase()) { aff.push(w.toLowerCase() + '|' + root + '|' + (pre ? x + '–' : '–' + x)); return; }
        }
      });
    });
    out['affix-' + y] = uniq(aff);
  });
  const con = [], common = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/word-freq.json'), 'utf8')).words.slice(0, 2000));
  R.filter(r => /contraction/i.test(r.label)).forEach(r => r.words.filter(w => /'/.test(w)).forEach(w => {
    const k = Object.keys(FULL).find(e => w.toLowerCase().endsWith(e)); if (!k) return;
    const base = w.slice(0, -k.length); if (!common.has(base.toLowerCase())) return;
    con.push(w + '|' + base + ' ' + FULL[k]);
  }));
  out.contract = uniq(con);
  out.terms = glossaryTerms();
  out.novels = novels();
  out.underlined = underlined();
  const P = punctuation(); out.endmark = P.end; out.apostrophe = P.apo;
  out.objectives = objectives(); out.passages = passages();
  return out;
}

/* THE TEMPLATES, one per list, its words in it (so a template's fingerprint, tools/lib/qgen.js, is its words: a list that changes makes new
   questions, never new words under an old id). An apostrophe is written ’ (a template's quoted text has none). */
const Q = w => w.replace(/'/g, '’');
function glossaryTerms() {
  const seen = new Set();
  return glossary(fs.readFileSync(path.join(ROOT, GLOSS), 'utf8')).map(o => ({ o, c: clue(o) }))
    .filter(x => x.c.split(' ').length >= 5 && !/[\uf000-\uf8ff]/.test(x.c) && x.c.length <= 220 && !/[{}|\\]/.test(x.c) && /^[A-Za-z][A-Za-z -]*$/.test(x.o.terms[0]) && !seen.has(x.o.terms[0]) && seen.add(x.o.terms[0]))
    .map(x => x.o.terms.join('/') + '|' + x.c.replace(/'/g, '’'));
}
/* READING (the library's public-domain texts, data/pdtexts): from each 19th-century novel there (a first-edition text dated 1800–1899), up to
   8 of its sentences of 12 to 30 words, evenly spaced through it, as "title|sentence" */
function novels() {
  const dir = path.join(ROOT, 'data/pdtexts'), out = [];
  fs.readdirSync(dir).filter(f => /^TX-\d+\.json$/.test(f)).sort().forEach(f => {
    const t = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), y = YEAR_19C.exec((t.sources[0] || {}).text || '');
    if (!y || +y[1] < 1800 || +y[1] > 1899 || !FIRST_ED.test(t.texts[0] || '')) return;
    const ss = [].concat(...t.cards.map(c => sentences(String(c[0]))))
      .map(x => x.replace(/'/g, '’')).filter(x => { if (/["“”]/.test(x)) return false; const n = x.split(' ').length; return n >= 12 && n <= 30 && !/[{}|\\_]/.test(x); });
    const k = Math.max(1, Math.floor(ss.length / 8));
    for (let i = 0; i < ss.length && out.filter(x => x.startsWith(t.title + '|')).length < 8; i += k) out.push(t.title.replace(/'/g, '’') + '|' + ss[i]);
  });
  return out;
}
/* THE GLOSSARY'S UNDERLINED EXAMPLES (tools/english-underlines.py: the drawn underlines of the glossary PDF), as "terms|sentence|underlined":
   a term the glossary's own (lower case; "fronting, fronted" its forms), the sentence without a bracketed comment, the underlined words as printed */
const UNDER = 'data/settings/curriculum/uk/sources/english-glossary-examples.tsv';
function underlined() {
  const f = path.join(ROOT, UNDER); if (!fs.existsSync(f)) return [];
  const out = [];
  fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).forEach(l => {
    const [t, s0, u0] = l.split('\t'), term = t.replace(/,\s*$/, '').trim();
    const sent = norm(s0.replace(/\s*\[.*$/, '')), u = norm(u0.replace(/[.,!?]+(\s|$)/g, '$1'));
    if (!/^[a-z][a-z ,-]*[a-z]$/.test(term) || !/[.!?]$/.test(sent) || !u || !sent.includes(u.split(' ')[0]) || u === sent.replace(/[.!?]$/, '') || /[|{}\\]/.test(sent)) return;
    out.push(term.split(/,\s*/).join('/') + '|' + sent.replace(/'/g, '’') + '|' + u.replace(/'/g, '’'));
  });
  return [...new Set(out)];
}
/* PUNCTUATION FROM THE NOVELS: a sentence's end mark (up to 20 sentences of 6–20 words each ending ., ? and !), and a contraction's apostrophe
   (a sentence with a word in n’t, ’ll, ’s, ’re, ’ve, ’d or ’m, that word written without it) */
function novelSentences() {
  const dir = path.join(ROOT, 'data/pdtexts'), out = [];
  fs.readdirSync(dir).filter(f => /^TX-\d+\.json$/.test(f)).sort().forEach(f => {
    const t = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), y = YEAR_19C.exec((t.sources[0] || {}).text || '');
    if (!y || +y[1] < 1800 || +y[1] > 1899 || !FIRST_ED.test(t.texts[0] || '')) return;
    [].concat(...t.cards.map(c => sentences(String(c[0])))).forEach(x => {
      x = x.replace(/'/g, '’'); if (/["“”{}|\\_—;:()]/.test(x) || /^[A-Z]{2}/.test(x)) return; out.push(x);
    });
  });
  return out;
}
function punctuation() {
  const S = novelSentences(), n = x => x.split(' ').length, mark = { '.': 'full stop', '?': 'question mark', '!': 'exclamation mark' }, end = [], apo = [];
  Object.keys(mark).forEach(m => { const ss = S.filter(x => x.endsWith(m) && n(x) >= 6 && n(x) <= 20), k = Math.max(1, Math.floor(ss.length / 20));
    for (let i = 0; i < ss.length && end.filter(e => e.endsWith('|' + mark[m])).length < 20; i += k) end.push(ss[i].slice(0, -1) + '|' + m + '|' + mark[m]); });
  const ss = S.filter(x => n(x) >= 5 && n(x) <= 20 && CONTRACTION.test(x)), k = Math.max(1, Math.floor(ss.length / 30));
  for (let i = 0; i < ss.length && apo.length < 30; i += k) { const w = CONTRACTION.exec(ss[i])[0]; apo.push(ss[i].replace(w, w.replace('’', '')) + '|' + w); }
  return { end, apo };
}
/* THE GCSE ASSESSMENT OBJECTIVES (the DfE GCSE English language subject content, its "Assessment objectives" page): { AO1: text, ... } */
const AOSRC = 'data/settings/curriculum/uk/sources/english-gcse-language.tsv';
function objectives() {
  const out = {}; let on = false, cur = null;
  fs.readFileSync(path.join(ROOT, AOSRC), 'utf8').split('\n').filter(Boolean).forEach(l => {
    const f = l.split('\t'), b = f[4] === '1', t = norm(f.slice(5).join('\t'));
    if (b && /^Assessment objectives/.test(t)) { on = true; return; }
    if (!on || /^©/.test(t)) { if (/^©/.test(t)) on = false; return; }
    if (b && /^AO\d$/.test(t)) { cur = t; out[cur] = ''; return; }
    if (b || +f[3] < 17 || !cur || !t || /^\d+$/.test(t)) { if (b) cur = null; return; }
    out[cur] = norm(out[cur] + ' ' + t.replace(/\s*\(This.*$/, ''));
  });
  Object.keys(out).forEach(k => { out[k] = norm(out[k]).replace(/\s*[\uf000-\uf8ff]\s*/g, '; ').replace(/^; /, '').replace(/\s*requirement must constitute.*$/, '').replace(/'/g, '’'); });
  return out;
}
/* SENTENCES AS WRITTEN: a text cut after . ! or ? (and any closing quotation mark) before a capital or an opening quotation mark, never after a
   title (Mr. Mrs. Dr. St.) or a single capital (an initial); quotation marks kept */
const TITLE = /(?:\b(?:Mr|Mrs|Messrs|Dr|St|Mme|Mlle)|\b[A-Z])\.$/;
function sentences(text) {
  const t = String(text).replace(/\s+/g, ' ').trim(), out = [];
  let cur = '';
  t.split(/(?<=[.!?][”’"]?)\s+(?=[“"‘A-Z])/).forEach(x => { cur = cur ? cur + ' ' + x : x; if (!TITLE.test(x)) { out.push(cur); cur = ''; } });
  if (cur) out.push(cur);
  return out;
}
/* PASSAGES BY STAGE, as long as real papers' texts (sources/manifest.json extractLengths, tools/english-lengths.js: the median words of a text of
   the KS1 and KS2 reading booklets and of the GCSE Language source extracts; KS3 between), within 15% of it, cut at sentence ends, quotation
   marks kept; from the same novels, 10 a stage spread through them */
/* a passage whose quotation marks each open before they close, and all close inside it */
const bal = p => { let d = 0; for (const ch of p) { if (ch === '“') d++; else if (ch === '”' && --d < 0) return false; } return d === 0 && (p.match(/"/g) || []).length % 2 === 0; };
/* a sentence that does not close a quotation it did not open (a passage starts at one) */
const opensFirst = x => { const c = x.indexOf('”'), o = x.indexOf('“'); return c < 0 || (o >= 0 && o < c); };
const LENGTHS = 'data/settings/curriculum/uk/sources/manifest.json'; /* its `extractLengths` */
/* a stage's number is the one its name gives (KS1…KS3); the stage named without one (GCSE) is the next after them, not a typed 1..4. because: world */
const stageNums = names => { const num = s => +(/\d+/.exec(s) || [0])[0], top = Math.max(...names.map(num));
  return Object.fromEntries(names.map(s => [s, num(s) || top + 1])); };
function passages() {
  const M = JSON.parse(fs.readFileSync(path.join(ROOT, LENGTHS), 'utf8')).extractLengths.median, med = {}, out = {}, N = stageNums(Object.keys(M));
  Object.keys(M).forEach(s => { const n = N[s]; med[n] = M[s]; out[n] = []; });
  const dir = path.join(ROOT, 'data/pdtexts'), runs = [];
  fs.readdirSync(dir).filter(f => /^TX-\d+\.json$/.test(f)).sort().forEach(f => {
    const t = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), y = YEAR_19C.exec((t.sources[0] || {}).text || '');
    if (!y || +y[1] < 1800 || +y[1] > 1899 || !FIRST_ED.test(t.texts[0] || '')) return;
    const ss = [].concat(...t.cards.map(c => sentences(String(c[0]).replace(/'/g, '’'))));
    for (let i = 0; i < ss.length; i += 20) if (/^[“"A-Z]/.test(ss[i]) && opensFirst(ss[i])) runs.push({ title: t.title.replace(/'/g, '’'), ss: ss.slice(i, i + 200) });
  });
  Object.keys(out).forEach(k => {
    const lo = Math.round(med[k] * 0.85), hi = Math.round(med[k] * 1.15), ok = [];
    runs.forEach(r => { let p = '', n = 0; for (const x of r.ss) { const m = x.split(' ').length; if (n + m > hi) break; p += (p ? ' ' : '') + x; n += m; if (n >= lo) { if (!/[|{}\\¦]/.test(p) && bal(p)) ok.push(r.title + '¦' + p); break; } } });
    const step = Math.max(1, Math.floor(ok.length / 10));
    for (let i = 0; i < ok.length && out[k].length < 10; i += step) out[k].push(ok[i]);
  });
  return out;
}
function templates(o) {
  const T = [], L = { y12: 'Years 1 and 2', y34: 'Years 3 and 4', y56: 'Years 5 and 6' };
  YEAR_BANDS.forEach(y => {
    const sp = o['spell-' + y];
    if (sp.length) T.push({ id: 'en-spell-' + y, answer_type: 'short', marks: 1, vars: { i: [0, sp.length - 1] }, let: { w: "pick(i, '" + sp.map(Q).join('|') + "')" },
      text: 'Fill in the missing letters to spell the word (English Appendix 1, ' + L[y] + '): {gap(w)}', key: '{w}', typed: ['{w}'], wrong: '{gap(w)}' });
    const af = o['affix-' + y].map(x => x.split('|'));
    if (af.length) T.push({ id: 'en-affix-' + y, answer_type: 'short', marks: 1, vars: { i: [0, af.length - 1] },
      let: { w: "pick(i, '" + af.map(x => x[0]).join('|') + "')", r: "pick(i, '" + af.map(x => x[1]).join('|') + "')", a: "pick(i, '" + af.map(x => x[2]).join('|') + "')" },
      text: 'Add {a} to the word {r}. Write the new word.', key: '{w}', typed: ['{w}'], wrong: '{r}' });
  });
  const c = o.contract.map(x => x.split('|'));
  if (c.length) T.push({ id: 'en-contract', answer_type: 'short', marks: 1, vars: { i: [0, c.length - 1] },
    let: { w: "pick(i, '" + c.map(x => Q(x[0])).join('|') + "')", f: "pick(i, '" + c.map(x => x[1]).join('|') + "')" },
    text: 'Write {f} as one word, using an apostrophe to show where letters are missing.', key: '{w}', typed: ['{w}'], wrong: '{f}' });
  const n = o.novels.map(x => x.split('|'));
  if (n.length) T.push({ id: 'en-read-novel', answer_type: 'short', marks: 1, vars: { i: [0, n.length - 1] },
    let: { t: "pick(i, '" + n.map(x => x[0]).join('|') + "')", s: "pick(i, '" + n.map(x => x[1]).join('|') + "')" },
    text: 'Which 19th-century novel is this sentence from? “{s}”', key: '{t}', typed: ['{t}'], wrong: 'Macbeth' });
  const u = o.underlined.map(x => x.split('|'));
  if (u.length) T.push({ id: 'en-underline', answer_type: 'short', marks: 1, vars: { i: [0, u.length - 1] },
    let: { t: "pick(i, '" + u.map(x => x[0]).join('|') + "')", s: "pick(i, '" + u.map(x => x[1]).join('|') + "')", w: "pick(i, '" + u.map(x => x[2]).join('|') + "')" },
    text: 'In the sentence “{s}”, which grammatical term names the words “{w}” (English Appendix 2 and its glossary)?', key: '{alts(t)}', typed: ['{alts(t)}'], wrong: "{t == 'word' ? 'verb' : 'word'}" }); /* a near miss, never the key (gen-mark) */
  const em = o.endmark.map(x => x.split('|'));
  if (em.length) T.push({ id: 'en-endmark', answer_type: 'short', marks: 1, vars: { i: [0, em.length - 1] },
    let: { s: "pick(i, '" + em.map(x => x[0]).join('|') + "')", m: "pick(i, '" + em.map(x => x[1]).join('|') + "')", n: "pick(i, '" + em.map(x => x[2]).join('|') + "')" },
    text: 'Which punctuation mark should end this sentence? {s}', key: '{m} | {n}', typed: ['{n}'], wrong: ',' });
  const ap = o.apostrophe.map(x => x.split('|'));
  if (ap.length) T.push({ id: 'en-apostrophe', answer_type: 'short', marks: 1, vars: { i: [0, ap.length - 1] },
    let: { s: "pick(i, '" + ap.map(x => x[0]).join('|') + "')", w: "pick(i, '" + ap.map(x => x[1]).join('|') + "')" },
    text: 'One word in this sentence is missing its apostrophe. Write that word correctly. {s}', key: '{w}', typed: ['{w}'], wrong: '{unquote(w)}' }); /* the word as the sentence has it, its apostrophe missing */
  /* CODE-MARKED TASKS (owner, 4 Dec: only code marks, by the scheme points tools/lib/qgen.js writes): the statement's own words are the task (`stmt`), a passage of its stage the
     material, the scheme the statement and, at KS4/GCSE, the GCSE objectives of its kind (reading AO1–AO4, writing AO5–AO6, spoken AO7–AO9) */
  const P = o.passages, AO = o.objectives, KS = Object.keys(P), list = (k, f) => "'" + P[k].map(x => x.split('¦')[f]).join('|') + "'",
    sel = (k, f) => 'pick(i, ' + KS.slice(0, -1).map(n => 'ks == ' + n + ' ? ' + list(n, f) + ' : ').join('') + list(KS[KS.length - 1], f) + ')';
  const aos = ks => ks.map(k => k + ': ' + AO[k]).join(' ');
  const task = (id, text, kinds, type) => T.push({ id, answer_type: type || 'essay', marks: 6, stmt: true, scheme: true, vars: { i: [0, 9] },
    let: { title: sel(0, 0), p: sel(0, 1), ao: "ks == 4 ? ' Assessment objectives: " + aos(kinds) + "' : ''" },
    text, key: 'The statement this task practises: {stmt}.{ao}' });
  if (KS.every(k => P[k].length === 10)) {
    task('en-task-read', 'Read this passage from {title}: “{p}” Your task: {stmt}.', ['AO1', 'AO2', 'AO3', 'AO4']);
    task('en-task-write', 'Your writing task: {stmt}. Use this passage from {title} as your starting point: “{p}”', ['AO5', 'AO6']);
    task('en-task-speak', 'Spoken task (record it): {stmt}. Starting point, a passage from {title}: “{p}”', ['AO7', 'AO8', 'AO9']);
  }
  const hw = o.endmark.map(x => x.split('|')).filter(x => x[0].split(' ').length <= 10).slice(0, 10);
  if (hw.length) T.push({ id: 'en-copy-draw', answer_type: 'drawing', marks: 2, stmt: true, scheme: true, vars: { i: [0, hw.length - 1] },
    let: { s: "pick(i, '" + hw.map(x => x[0] + x[1]).join('|') + "')" },
    text: 'Handwriting: copy this sentence on the pad, in your best handwriting. “{s}”', key: 'The statement this task practises: {stmt}.' });
  const g = o.terms.map(x => x.split('|'));
  if (g.length) T.push({ id: 'en-term', answer_type: 'short', marks: 1, vars: { i: [0, g.length - 1] },
    let: { t: "pick(i, '" + g.map(x => x[0].split('/')[0]).join('|') + "')", c: "pick(i, '" + g.map(x => x[1].replace(/\|/g, '/')).join('|') + "')",
      k: "pick(i, '" + g.map(x => x[0]).join('|') + "')" },
    text: 'Which grammatical term (English Appendix 2 and its glossary) is this? {c}', key: '{alts(k)}', typed: ['{t}'], wrong: "{k == 'word' ? 'verb' : 'word'}" }); /* a near miss, never the key (gen-mark) */
  return T;
}

/* THE GLOSSARY (the KS3 document's "Glossary for the programmes of study for English", the same as the KS1–2 one): [{ terms, guidance }],
   a term the bold words of the left column (a term printed over two lines is one; "compound, compounding" is two forms), its guidance the
   middle column up to the next term. */
const GLOSS = 'data/settings/curriculum/uk/sources/english-nc-ks3.tsv';
function glossary(text) {
  const R = text.split('\n').filter(Boolean).map(l => { const f = l.split('\t'); return { p: +f[0], top: +f[1], left: +f[2], size: +f[3], b: f[4] === '1', t: f.slice(5).join('\t') }; });
  let on = false, cur = null, lastTerm = null;
  const out = [];
  for (const r of R) {
    if (r.b && /^Glossary for the programmes/.test(norm(r.t))) { on = true; continue; }
    if (!on || r.size < 16 || r.size > 17) continue;
    if (r.b && r.left >= 90 && r.left <= 100 && !/^Term$/.test(norm(r.t))) {
      if (cur && lastTerm && lastTerm.p === r.p && r.top - lastTerm.top <= 30 && !cur.g.length) cur.term = norm(cur.term + (/-$/.test(cur.term) ? '' : ' ') + norm(r.t));
      else { cur = { term: norm(r.t), g: [] }; out.push(cur); }
      lastTerm = r; continue;
    }
    if (cur && !r.b && r.left >= 245 && r.left < 530) cur.g.push(r);
  }
  return out.map(o => {
    const g = norm(o.g.map((r, i) => (i && o.g[i - 1].top === r.top ? '' : ' ') + r.t).join('').replace(/\s+([,.;:])/g, '$1'));
    return { terms: o.term.split(/,\s*/).map(x => norm(x)).filter(Boolean), guidance: g };
  }).filter(o => o.guidance);
}
/* ONE CLUE A TERM: the guidance's first sentence with every form of the term (and its words' -s, -al, -ly …) shown as ____ */
function clue(o) {
  const first = (o.guidance.match(/^.*?[.!?](?=\s+[A-Z]|$)/) || [o.guidance])[0];
  let c = first;
  o.terms.forEach(t => t.split(/[\s-]+/).filter(w => w.length > 2).forEach(w => { c = c.replace(new RegExp('\\b' + w.replace(/[^a-z]/gi, '') + '[a-z]*', 'gi'), '____'); }));
  return /____/.test(c) || c !== first ? c : first;
}

function run() {
  const o = build(fs.readFileSync(path.join(ROOT, SRC), 'utf8'));
  writeIfChanged(path.join(ROOT, OUT), JSON.stringify(o, null, 1) + '\n');
  writeIfChanged(path.join(ROOT, QOUT), JSON.stringify({ about: 'GENERATED by tools/english-words.js from ' + OUT + ' — never edit by hand. The English templates (the format of data/settings/qgen.json), read with it by tools/lib/qgen.js.', templates: templates(o) }, null, 1) + '\n');
  console.log('english-words: ' + Object.keys(o).filter(k => k !== 'about').map(k => k + ' ' + o[k].length).join(', '));
}
module.exports = { run, build, rows, stageNums };
main(module, run);
module.exports.io = { reads: [SRC, GLOSS, UNDER, AOSRC, LENGTHS + '#extractLengths', 'data/word-freq.json', 'data/pdtexts/*.json'], writes: [OUT, QOUT] };
