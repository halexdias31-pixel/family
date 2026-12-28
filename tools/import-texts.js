#!/usr/bin/env node
/* @family. — tools/import-texts.js ONE REPEATABLE IMPORTER OF PUBLIC-DOMAIN TEXTS (owner, 6 Dec: the AQA GCSE English Literature 8702 set texts
   that are public domain, read by machine, never typed). Each source is data (tools/data/import-texts.json): a Project Gutenberg etext and how it
   is cut — a play by act and scene (speaker names kept, a line each), a novel by its own chapter or stave headings (a paragraph a line), a poem by
   its first and last lines. The Gutenberg licence header and footer are cut off by rule (the `*** START OF` and `*** END OF` lines), and so are
   editors' marks (footnote marks, line numbers, stanza numbers). A work whose author died within the copyright term (life + 70 years, UK) is
   never fetched: it is listed `withheld`, with its name and author only. Writes data/texts/<group>/<work>.json (work › book › chapter › lines,
   as tools/lib/texts.js reads every text) and the group's entry in data/texts/index.json, each book with its source URL and `pd: true`.

     node tools/import-texts.js                       every group
     node tools/import-texts.js aqa-shakespeare       one group (aqa-shakespeare, aqa-novels, aqa-poetry, aqa-modern)
     node tools/import-texts.js --cache <dir>         where the etexts are kept between runs (default: the system temp folder)

   because: word:derive (least work: code does it, not a person) */
'use strict';
const GUTENBERG = 'https://www.gutenberg.org'; /* the public-domain source's address, said once */
const TEXT_WORD = /[A-Za-z0-9\u00C0-\u024F']+/g;
const ACT_IVX_RE = /^ACT ([IVX]+)\.?$/; /* said once (tools/ssot-audit.js) */
const IVX_RE = /^([IVX]+|\d+)\.?$/; /* said once (tools/ssot-audit.js) */
const THE_PROLOGUE_RE = /^(THE )?PROLOGUE$/; /* said once (tools/ssot-audit.js) */
const THE_END_RE = /^(THE END|FINIS)\.?$/i; /* said once (tools/ssot-audit.js) */
const PRINTED_RE = /^([A-Z]+: )?Printed by /; /* said once (tools/ssot-audit.js) */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'data/texts'), SRC = path.join(__dirname, 'data/import-texts.json');
const pgUrl = n => 'https://www.gutenberg.org/ebooks/' + n;
const LICENCE = 'Public domain';

/* ---------- the rule: in copyright or not ---------- */
/* public domain in the UK when the author died more than `copyrightYears` before the end of `year` (CDPA s.12: the term runs to the end of the
   year of death + 70); a living author (died null) is in copyright. */
const inCopyright = (it, rule) => !(it.died && it.died + rule.copyrightYears < rule.year) || !!it.usOnly;

/* ---------- fetching (curl, so the session's proxy is honoured) and the Gutenberg wrapper ---------- */
function etext(n, cache) {
  const f = path.join(cache, 'pg' + n + '.txt');
  if (!fs.existsSync(f) || fs.statSync(f).size < 1000) {
    fs.mkdirSync(cache, { recursive: true });
    execFileSync('curl', ['-sSLf', '-o', f, 'https://www.gutenberg.org/cache/epub/' + n + '/pg' + n + '.txt']);
  }
  return fs.readFileSync(f, 'utf8');
}
/* only what lies between the START and END lines: the licence, the header and the footer are gone by rule. */
function body(raw) {
  const L = raw.replace(/^﻿/, '').replace(/\r/g, '').split('\n');
  const s = L.findIndex(l => /^\s*\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG/i.test(l)), e = L.findIndex(l => /^\s*\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/i.test(l));
  if (s < 0 || e < 0 || e < s) throw new Error('no Gutenberg START/END lines');
  return L.slice(s + 1, e);
}
/* a line as printed, without the etext's marks: _italics_, [footnote] marks, a line number set far right, a "deg." mark. */
const tidy = l => l.replace(/_/g, '').replace(/\s*\[[a-z0-9]{1,3}\]/g, '').replace(/\s{3,}\d{1,4}$/, '').replace(/\s+$/, '');
const norm = s => String(s).normalize('NFKC').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/_/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const roman = s => { const v = { I: 1, V: 5, X: 10, L: 50, C: 100 }; let n = 0; s = String(s).toUpperCase();
  for (let i = 0; i < s.length; i++) { const a = v[s[i]], b = v[s[i + 1]] || 0; n += a < b ? -a : a; } return n; };
const title = s => s.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, p, c) => p + c.toUpperCase()).replace(/\b(Of|The|And|At|A|In|To|For)\b/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase()).replace(/\bMr\b/g, 'Mr').replace(/\bDr\b/g, 'Dr');
const { slug } = require('./lib/gen.js');

/* ---------- a play: acts are its parts' first number, scenes the second; a prologue or epilogue is a part of its own ---------- */
function play(L) {
  const ACT = ACT_IVX_RE, SCENE = /^SCENE ([IVX]+)\.\s*(.*)$/i, SCENE_UP = /^SCENE [IVX]+\./, PRO = THE_PROLOGUE_RE, EPI = /^EPILOGUE$/;
  /* the play begins at the first ACT I whose next heading is a SCENE (the contents list says "Scene", the text "SCENE"), or at a prologue just before it. */
  let a = L.findIndex((l, i) => ACT.test(l.trim()) && roman(ACT.exec(l.trim())[1]) === 1 && L.slice(i + 1, i + 40).find(x => x.trim()) && L.slice(i + 1, i + 60).some(x => SCENE_UP.test(x.trim())) && !L.slice(i + 1, i + 6).some(x => /^Scene /.test(x.trim())));
  if (a < 0) throw new Error('play: no ACT I');
  for (let i = a - 1; i > a - 60 && i >= 0; i--) if (PRO.test(L[i].trim())) { a = i; break; }
  const parts = []; let act = 0, cur = null;
  const open = (say, id) => { cur = { say, id, lines: [] }; parts.push(cur); };
  L.slice(a).forEach(raw => { const l = raw.trim();
    if (ACT.test(l)) { act = roman(ACT.exec(l)[1]); cur = null; return; }
    if (SCENE.test(l)) { const n = roman(SCENE.exec(l)[1]); open('Act ' + act + ', Scene ' + n, act + '.' + n); const where = tidy(SCENE.exec(l)[2]).trim(); if (where) cur.lines.push(where); return; }
    if (PRO.test(l)) { open(act ? 'Act ' + act + ', Prologue' : 'Prologue', act ? act + '.0' : 'prologue'); return; }
    if (EPI.test(l)) { open('Epilogue', 'epilogue'); return; }
    if (!l) return;
    if (!cur) { if (act) open('Act ' + act + ', Prologue', act + '.0'); else return; }
    cur.lines.push(tidy(l).trim());
  });
  return parts.filter(p => p.lines.length);
}

/* ---------- a novel: its own headings, the contents list left out (a heading with almost nothing before the next is a contents line) ---------- */
function novel(L, it) {
  const H = new RegExp(it.heading), V = it.volume ? new RegExp(it.volume) : null;
  const heads = []; L.forEach((l, i) => { if (H.test(l.trim())) heads.push(i); });
  const textBetween = (i, j) => L.slice(i + 1, j).join(' ').replace(/\s+/g, ' ').length;
  const real = heads.filter((h, k) => textBetween(h, k + 1 < heads.length ? heads[k + 1] : L.length) > 400);
  if (!real.length) throw new Error('novel: no chapter headings for ' + it.title);
  const parts = []; let vol = 0, n = 0;
  real.forEach((h, k) => {
    const end = k + 1 < real.length ? real[k + 1] : L.length, m = H.exec(L[h].trim());
    if (V) for (let i = (k ? real[k - 1] : 0); i < h; i++) if (V.test(L[i].trim())) vol = roman(V.exec(L[i].trim())[1]);
    n++;
    let say, sub = '', from = h + 1;
    if (it.say === 'title') say = 'Chapter ' + n + ': ' + title(m[1]);
    else {
      const word = it.word || title(m[1]), num = roman(it.word ? m[1] : m[2]);
      sub = (it.word ? m[2] : '') || '';
      if (it.titleNext) { const j = L.findIndex((x, i) => i > h && x.trim()); sub = L[j].trim(); from = j + 1; }
      say = (V ? 'Volume ' + vol + ', ' : '') + word + ' ' + num + (sub ? ': ' + title(sub.trim()).replace(/\.$/, '') : '');
    }
    /* paragraphs: lines joined until a blank line; an [Illustration] or a transcriber's note is not the author's. */
    const paras = []; let p = [];
    const flush = () => { const t = p.join(' ').replace(/\s+/g, ' ').trim(); if (t) paras.push(t); p = []; };
    L.slice(from, end).forEach(raw => { if (!raw.trim()) return flush(); p.push(tidy(raw)); });
    flush();
    /* an editor's or printer's words are not the author's: an [Illustration], a [Footnote], a printer's imprint, and a transcriber's note with all after it. */
    const tn = paras.findIndex(t => /^\[?Transcriber[’']s note/i.test(t));
    const kept = (tn >= 0 ? paras.slice(0, tn) : paras).filter(t => !/^\[(Illustration|Footnote|Transcriber)/i.test(t) && !(V && V.test(t))
      && !THE_END_RE.test(t) && !/^[*\s]+$/.test(t) && !PRINTED_RE.test(t));
    parts.push({ say, id: String(n), lines: kept });
  });
  return parts;
}

/* ---------- a poem: from the line that is its first to the line that is its last (the `lastNth` such line), stanza and section numbers left out ---------- */
function poem(L, it) {
  const f = norm(it.first), l = norm(it.last);
  const a = L.findIndex(x => norm(tidy(x)) === f);
  if (a < 0) throw new Error('poem: first line not found: ' + it.title);
  let b = -1, seen = 0;
  for (let i = a; i < L.length && i < a + 400; i++) if (norm(tidy(L[i])) === l && ++seen === (it.lastNth || 1)) { b = i; break; }
  if (b < 0) throw new Error('poem: last line not found: ' + it.title);
  return L.slice(a, b + 1).map(x => tidy(x).trim()).filter(x => x && !IVX_RE.test(x));
}

/* ---------- one group into data/texts ---------- */
function source(it, cut) { const ed = it.edition ? ' (' + it.edition + ')' : '';
  return { source: it.author + ', ' + it.title + ed + ', Project Gutenberg #' + it.pg, url: pgUrl(it.pg), licence: LICENCE, pd: true }; }
function importGroup(g, S, cache) {
  const out = { id: g.id, writing: g.writing, text: 'Project Gutenberg', lang: 'en', source: 'Project Gutenberg etexts, each named on its book', licence: LICENCE,
    url: GUTENBERG, pd: true, scripture: false, unit: g.unit || 'Line', subject: S.spec.subject, board: S.spec.board, level: S.spec.level,
    spec: S.spec.code, specUrl: S.spec.url, set: g.set, works: [], withheld: [] };
  const free = g.items.filter(it => !inCopyright(it, S.rule)), held = g.items.filter(it => inCopyright(it, S.rule));
  held.forEach(it => out.withheld.push(Object.assign({ title: it.title, author: it.author, reason: it.usOnly ? 'withheld: ' + it.usOnly : 'withheld: in copyright' },
    it.cluster ? { cluster: it.cluster } : {})));
  const write = (name, file, parts, extra) => {
    fs.mkdirSync(path.join(DIR, g.id), { recursive: true });
    fs.writeFileSync(path.join(DIR, file), JSON.stringify({ text: g.id, work: name, chapters: parts.map(p => p.lines) }) + '\n');
    out.works.push(Object.assign({ name, title: name, file, parts: parts.map(p => [p.say, p.id, p.lines.length]) }, extra));
  };
  if (g.cut === 'play' || g.cut === 'novel') free.forEach(it => {
    const L = body(etext(it.pg, cache)), parts = g.cut === 'play' ? play(L) : novel(L, it);
    write(it.title, g.id + '/' + slug(it.title) + '.json', parts, Object.assign({ author: it.author }, source(it), it.note ? { note: it.note } : {}));
  });
  if (g.cut === 'poem') (g.clusters || []).forEach(c => {
    const ps = free.filter(it => it.cluster === c);
    const parts = ps.map(it => ({ say: it.title + ', ' + it.author, id: slug(it.title), lines: poem(body(etext(it.pg, cache)), it) }));
    write(c, g.id + '/' + slug(c) + '.json', parts, { sources: ps.map(it => Object.assign({ poem: it.title, author: it.author }, source(it))), licence: LICENCE, pd: true });
  });
  return out;
}

function run(argv) {
  const S = JSON.parse(fs.readFileSync(SRC, 'utf8'));
  const ci = argv.indexOf('--cache'), cache = ci >= 0 ? argv[ci + 1] : path.join(os.tmpdir(), 'family-gutenberg');
  const want = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--cache');
  const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
  S.groups.filter(g => !want.length || want.includes(g.id)).forEach(g => {
    const t = importGroup(g, S, cache), at = idx.texts.findIndex(x => x.id === g.id);
    if (at >= 0) idx.texts[at] = t; else idx.texts.push(t);
    console.log('import-texts: ' + g.id + ': ' + t.works.length + ' works, ' + t.works.reduce((n, w) => n + w.parts.length, 0) + ' parts, ' + t.withheld.length + ' withheld');
  });
  const chapters = f => { try { return (JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).chapters || []).length; } catch (e) { return null; } };
  require('./lib/texts-schema.js').refuse(idx, JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')), chapters, 'tools/import-texts.js');
  fs.writeFileSync(path.join(DIR, 'index.json'), JSON.stringify(idx) + '\n');
}
module.exports = { pgUrl, run, play, novel, poem, body, inCopyright, GUTENBERG };
/* ---------- CCEL TEXTS: THE VERSE LINES (7 Dec: the Didache's eucharistic prayers were missing) ----------
   The CCEL texts (data/texts/LICENSE: fathers-en, justin-en, confessions, desert-en) were read paragraph by paragraph (<p>), so what CCEL sets as
   verse (<verse><l>…</l></verse>: a prayer, a hymn, a quotation in lines) was dropped. Each verse is put back after the paragraph it follows,
   in the paragraph that holds that one's words, its lines joined by " / ". Re-run safe: a verse already there is not added again.
     node tools/import-texts.js --ccel-verses [--cache <dir>]                      */
const CCEL = [{ dir: 'fathers-en', url: 'https://www.ccel.org/ccel/lightfoot/fathers.xml' }, { dir: 'justin-en', url: 'https://www.ccel.org/ccel/schaff/anf01.xml' },
  { dir: 'confessions', url: 'https://www.ccel.org/ccel/augustine/confess.xml' }, { dir: 'desert-en', url: 'https://www.ccel.org/ccel/schaff/npnf204.xml' },
  { dir: 'desert-en', url: 'https://www.ccel.org/ccel/schaff/npnf211.xml' }];
const flat = s => s.replace(/<note\b[\s\S]*?<\/note>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
const words = s => (String(s).match(/[A-Za-zÀ-ɏ']+/g) || []).length;
/* each paragraph followed by verse: [paragraph text, the verse's lines joined] */
function ccelVerses(xml) {
  const out = [], re = /<p\b[^>]*>([\s\S]*?)<\/p>\s*((?:<verse\b[\s\S]*?<\/verse>\s*)+)/g; let m;
  while ((m = re.exec(xml))) { const v = (m[2].match(/<l\b[^>]*>([\s\S]*?)<\/l>/g) || []).map(flat).filter(Boolean).join(' / '); if (v) out.push([flat(m[1]), v]); }
  return out;
}
function ccelMend(xml, files) {
  let put = 0, miss = 0;
  ccelVerses(xml).forEach(([p, v]) => {
    if (!p) return;
    /* the paragraph found by its last words, spacing and punctuation aside (the texts were tidied as they were read) */
    const tok = p.match(TEXT_WORD) || []; if (tok.length < 3) { miss++; return; }
    const re = new RegExp(tok.slice(-6).map(t => t.replace(require('./lib/gen.js').RE_SPECIAL, '\\$&')).join("[^A-Za-z0-9\u00C0-\u024F']+") + "[^A-Za-z0-9\u00C0-\u024F' ]*");
    const vt = (v.match(/[A-Za-z']+/g) || []).join(' ');
    let done = false;
    files.forEach(f => f.j.chapters.forEach(c => c.forEach((l, i) => { if (done) return; const m = re.exec(l); if (!m) return;
      done = true; if ((l.match(/[A-Za-z']+/g) || []).join(' ').includes(vt)) return; const k = m.index + m[0].length; c[i] = l.slice(0, k) + ' ' + v + l.slice(k); f.changed = true; put++; })));
    if (!done) miss++;
  });
  return { put, miss };
}
/* THE SOURCE'S WORDS, kept beside the texts (data/texts/source-words.json) so a check can compare each file with what its source holds */
function ccelRun(argv) {
  const ci = argv.indexOf('--cache'), cache = ci >= 0 ? argv[ci + 1] : path.join(os.tmpdir(), 'family-ccel');
  fs.mkdirSync(cache, { recursive: true });
  const SW = path.join(DIR, 'source-words.json'), sw = fs.existsSync(SW) ? JSON.parse(fs.readFileSync(SW, 'utf8')) : { _about: '' };
  sw._about = 'EACH CCEL TEXT FILE\'S WORDS AS ITS SOURCE PRINTS THEM (tools/import-texts.js --ccel-verses): its paragraphs and verse lines, notes left out; tools/checks/text-words.js holds each file to it.';
  CCEL.forEach(s => {
    const f = path.join(cache, s.url.replace(/\W+/g, '_'));
    if (!fs.existsSync(f)) execFileSync('curl', ['-sSLf', '-A', 'family-texts/1', '-o', f, s.url]);
    const xml = fs.readFileSync(f, 'utf8'), dir = path.join(DIR, s.dir);
    const files = fs.readdirSync(dir).filter(n => n.endsWith('.json')).map(n => ({ n, j: JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')) }));
    const r = ccelMend(xml, files);
    files.filter(x => x.changed).forEach(x => fs.writeFileSync(path.join(dir, x.n), JSON.stringify(x.j) + '\n'));
    console.log(s.dir + ' (' + s.url.split('/').pop() + '): ' + r.put + ' verse(s) put back in ' + files.filter(x => x.changed).map(x => x.n).join(', ') + (r.miss ? '; ' + r.miss + ' with no paragraph found' : ''));
    /* each file's source words: every source paragraph and verse line found in it */
    /* a source paragraph counts for the file that holds its words (spacing and punctuation aside), with the verse that follows it */
    const toks = t => (String(t).match(TEXT_WORD) || []).join(' ');
    const V = new Map(ccelVerses(xml)), units = [...xml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(m => flat(m[1])).filter(u => u.split(' ').length >= 6);
    files.forEach(x => { const all = ' ' + toks(x.j.chapters.map(c => c.join(' ')).join(' ')) + ' ';
      const got = units.filter(u => all.includes(' ' + toks(u) + ' '));
      if (got.length) sw[s.dir + '/' + x.n] = got.reduce((t, u) => t + words(u) + (V.has(u) ? words(V.get(u)) : 0), 0); });
  });
  fs.writeFileSync(SW, JSON.stringify(sw, null, 1) + '\n');
}
/* ---------- THE GUTENBERG TEXTS' SOURCE WORDS (7 Dec): every word of each file's source range -- a play from its first ACT I (or prologue)
   to the etext's end, a novel from its first chapter heading to the end, a poem from its first to its last line -- less only what is cut by
   rule (the act, scene and chapter heading lines, [Illustration], [Footnote], a transcriber's note and all after it, a number alone, THE END).
   Kept in data/texts/source-words.json; tools/checks/text-words.js holds each file to at least 98% of it (a tidied mark may split a word).
     node tools/import-texts.js --source-words [--cache <dir>]                      */
function sourceCount(g, it, L) {
  const cut = l => /^\[(Illustration|Footnote)/i.test(l) || IVX_RE.test(l) || THE_END_RE.test(l);
  const n = A => words(A.map(x => tidy(x).trim()).filter(x => x && !cut(x)).join(' '));
  if (g.cut === 'poem') { const f = norm(it.first), a = L.findIndex(x => norm(tidy(x)) === f), l = norm(it.last); let b = -1, seen = 0;
    for (let i = a; i < L.length && i < a + 400; i++) if (norm(tidy(L[i])) === l && ++seen === (it.lastNth || 1)) { b = i; break; } return n(L.slice(a, b + 1)); }
  if (g.cut === 'play') { const ACT = ACT_IVX_RE; let a = L.findIndex((l, i) => ACT.test(l.trim()) && roman(ACT.exec(l.trim())[1]) === 1 && L.slice(i + 1, i + 60).some(x => /^SCENE [IVX]+\./.test(x.trim())) && !L.slice(i + 1, i + 6).some(x => /^Scene /.test(x.trim())));
    for (let i = a - 1; i > a - 60 && i >= 0; i--) if (THE_PROLOGUE_RE.test(L[i].trim())) { a = i; break; }
    return n(L.slice(a).filter(l => !ACT.test(l.trim()) && !/^(THE )?PROLOGUE$|^EPILOGUE$/.test(l.trim())).map(l => l.replace(/^\s*SCENE [IVX]+\.\s*/i, ''))); }
  const H = new RegExp(it.heading), V = it.volume ? new RegExp(it.volume) : null, heads = []; L.forEach((l, i) => { if (H.test(l.trim())) heads.push(i); });
  const real = heads.filter((h, k) => L.slice(h + 1, k + 1 < heads.length ? heads[k + 1] : L.length).join(' ').replace(/\s+/g, ' ').length > 400);
  let t = 0; real.forEach((h, k) => { let seg = L.slice(h + 1, k + 1 < real.length ? real[k + 1] : L.length);
    if (it.titleNext) { const j = seg.findIndex(x => x.trim()); seg = seg.slice(j + 1); }
    const tn = seg.findIndex(x => /^\[?Transcriber[’']s note/i.test(x.trim())); if (tn >= 0) seg = seg.slice(0, tn);
    t += n(seg.filter(x => !(V && V.test(x.trim())) && !H.test(x.trim()) && !PRINTED_RE.test(x.trim()))); });
  return t;
}
function sourceWordsRun(argv) {
  const S = JSON.parse(fs.readFileSync(SRC, 'utf8')), ci = argv.indexOf('--cache'), cache = ci >= 0 ? argv[ci + 1] : path.join(os.tmpdir(), 'family-gutenberg');
  const SW = path.join(DIR, 'source-words.json'), sw = JSON.parse(fs.readFileSync(SW, 'utf8'));
  sw._about = 'EACH IMPORTED TEXT FILE\'S WORDS AS ITS SOURCE HOLDS THEM: the CCEL texts\' paragraphs and verse lines (tools/import-texts.js --ccel-verses), the Gutenberg texts\' source ranges (--source-words); tools/checks/text-words.js holds each file to it (Gutenberg at 98%).';
  S.groups.forEach(g => {
    const free = g.items.filter(it => !inCopyright(it, S.rule));
    if (g.cut === 'play' || g.cut === 'novel') free.forEach(it => { sw['~' + g.id + '/' + slug(it.title) + '.json'] = sourceCount(g, it, body(etext(it.pg, cache))); });
    if (g.cut === 'poem') (g.clusters || []).forEach(c => { sw['~' + g.id + '/' + slug(c) + '.json'] = free.filter(it => it.cluster === c).reduce((t, it) => t + sourceCount(g, it, body(etext(it.pg, cache))), 0); });
  });
  fs.writeFileSync(SW, JSON.stringify(sw, null, 1) + '\n');
}
if (require.main === module) (process.argv.includes('--ccel-verses') ? ccelRun : process.argv.includes('--source-words') ? sourceWordsRun : run)(process.argv.slice(2));
module.exports = Object.assign(module.exports || {}, { ccelVerses, ccelMend, words });
