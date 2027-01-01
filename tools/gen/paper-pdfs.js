/* @family. — tools/gen/paper-pdfs.js (shape of tools/gen.js; was tools/paper-parse.js) THE REPEATABLE PARSER (L5/L11 stage 4, owner 30 Nov: "never hand-typed; existing question IDs reproduced
   exactly"). A board paper's PDF (found by tools/country-papers.js, data/settings/curriculum/<country>/chain.json) is read as text
   (pdftotext -layout) and split at its own question numbers, whatever the board (owner, 30 Nov: a board is data only; the structure is
   read from the paper). Each part's id is its printed label without spaces or brackets (see LABEL). The words stay in data-private (never in git: they are the board's); this tool keeps nothing outside the cache.
   node tools/gen.js data/machine/cards.json -- <paper_id> [...]  → each paper's ids, and how they compare with data/questions.json (same / new / missing).
   PDFs are kept in .cache/papers/ (git-ignored). because: world:dfe */
'use strict';
const MARKS_RE = /\d marks?\s*$/; /* said once (tools/ssot-audit.js) */
const NUMBERED_RE = /^(\d+)\.?(.*)$/; /* said once (tools/ssot-audit.js) */
const MARKS_SHORT_RE = /(?:^|\s)([1-9])m(?=\s|$)/m; /* said once (tools/ssot-audit.js) */
const NOT_WRITE_RE = require('../lib/patterns.js').NOT_WRITE_RE; /* said once (tools/ssot-audit.js) */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
let CACHE = path.join(ROOT, '.cache', 'papers');
const FETCH = require('../lib/fetch.js').fetcher({ delay: 1.5 });
/* (a check reads its made-up papers from a cache of its own) */
const useCache = dir => { CACHE = dir; };
const MATHS = require('../lib/paper-maths.js'), EXTRACT = require('../lib/extract.js'), MSF = require('../lib/ms-flow.js'), PDFT = require('../lib/pdf-text.js'), MARKER = require('../lib/mark-import.js'), PID = require('../lib/paper-id.js');
/* A MATHS PAPER'S TEXT IS READ WITH ITS MATHS (tools/lib/paper-maths.js: vectors, fractions, powers, roots, no private-use glyph): its kept
   text opens with MATHS_MARK, so a text kept before the rules (or before a change to them: the mark's number) is read again from the PDF.
   Which papers are maths: their held document's subject (words_main fills `mathsPapers`); a paper of any other subject keeps its text as read. */
/* (owner, 22 Dec: a science paper's powers, subscripts and tall brackets were read flat, "1.0 × 10−15 m", ~1,000 rows withheld: the sciences
   print maths too, and are read with it) */
const MATHS_SUBJECTS = /\bmath|statistic|physics|chemistry|biology|science/i;
/* A SCHEME'S SPEC COLUMN (AQA: "AO / Spec. Ref." heading the table) and a point printed after its AO, at its line's end, the same line or the next ("AO1" then "4.2.4.3": three to five numbers, never a decimal of the answer) */
const SPEC_REF = { head: /AO\s*\/\s*\n?[^\n]*\n?\s*Spec\.?\s*Ref\.?/i, point: /\bAO[1-4]\b[^\n]*(?:\n(?:[^\n]*\s)?)?(\d{1,2}(?:\.\d{1,2}){2,4})[ \t]*(?=\n|$)/g };
const MATHS_MARK = '\u2063maths-1111111111111111111111119129\n', mathsPapers = new Set();
const pidOf = file => path.basename(file).replace(/(\.ms)?\.pdf$/, '');
/* (a paper no document holds yet, from an uploaded folder, is maths when its cover's facts say so: tools/drive-papers.js writes them) */
/* ANY PAPER THAT PRINTS MATHS IS READ WITH IT (22 Dec: OCR Design and Technology's "2 × 10–4 cm3" withheld as flat): a power of ten or a
   squared or cubed unit in its text, whatever its subject */
/* (and a cover titled MATHEMATICS on a line of its own, 30 Dec: AQA AS Further Mathematics 7366 June 2022 Paper 2S, its chain entry
   unnamed and no subject in its facts, read as words, its brackets kept as lost glyphs) */
const MATHS_TITLE = /^\s*(?:AS\s+|A-LEVEL\s+|GCSE\s+)?(?:FURTHER\s+)?MATHEMATICS\s*$/m, TITLE_SPAN = 3000;
const MATHS_PRINT = /\d\s?\u00d7\s?10\s?[\u2212\u2013-]?\s?\d|\b\d+(?:\.\d+)?\s?(?:mm|cm|m|km|dm)[23]\b/, mathsByPrint = new Set();
const isMaths = file => { const pid = pidOf(file); if (mathsPapers.has(pid) || mathsByPrint.has(pid)) return true;
  try { return /math/i.test(fs.readFileSync(path.join(path.dirname(file), pid + '.facts.json'), 'utf8')); } catch (e) { return false; } };
/* ANY OTHER PAPER'S PRIVATE-USE GLYPHS ARE READ BY THEIR FONT (owner, 20 Dec: ~3,400 rows withheld for a Wingdings tick or arrow, a Symbol
   times): its kept text opens with WORDS_MARK once so read; a text kept before, holding such a glyph, is read again from the PDF. */
/* (its number rises when the font tables do, so a text kept before is read again: 2, 30 Dec, Wingdings 2's crosses; an older mark is still taken off) */
const WORDS_MARK = '\u2063words-2\n', unmarked = k => k.startsWith(MATHS_MARK) ? k.slice(MATHS_MARK.length) : k.replace(/^\u2063words-\d+\n/, '');
/* A MARK SCHEME SET PAST ITS PAGE'S EDGE (a board's 2015 sample and specimen booklets: each scheme table drawn wider than its page, read
   cut at the edge, "Question Working" and nothing of the answers): read again with no edge; a text kept cut so is read again */
/* (and any scheme whose table is set far in, "Question Working Answer" past the 30th column, as a specimen set's: read at the margin) */
const SET_IN = (t, col = 30) => /\.ms\.pdf$/.test(t[0]) && new RegExp('^\\s{' + col + ',}Question\\s+Working', 'm').test(t[1]);
/* A KEPT TEXT IS READ UNDER TODAY'S PAGE RULES (28 Dec: Edexcel 9BS0 Nov 2020 Paper 2 Q2e held a table of OCR junk, "<a see / See / SKS", from
   a page of margin strips read by tesseract before 22 Dec's rule, its text kept and never read again): each kept text carries the page
   rules' stamp beside it (<file>.txt.v, the rules' own source hashed: pdfTextOf, picturedPages); one written under other rules is read again */
/* (and the font and maths tables a text is read with, tools/lib/paper-maths.js and pdf-encodings.js, 30 Dec: a kept text is read again when a
   glyph's table changes, never held under the old one) */
/* a tall bracket's piece, as Unicode draws it or as the Symbol font's private codes */
const TALL_PIECE = require('../lib/glyph-brackets.js').PIECE_RE;
const TEXT_RULES = () => TEXT_RULES.v = TEXT_RULES.v || require('crypto').createHash('sha1').update(String(pdfTextOf) + String(picturedPages) + String(unseenCopy) + fs.readFileSync(UNSEEN_PY, 'utf8') + fs.readFileSync(path.join(ROOT, 'tools', 'glyph-dump.py'), 'utf8') + fs.readFileSync(path.join(ROOT, 'tools', 'lib', 'glyph-brackets.js'), 'utf8') + ['paper-maths.js', 'pdf-encodings.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'lib', f), 'utf8')).join('')).digest('hex').slice(0, 8);
/* THE READER'S STAMP: its own source and its libraries' hashed (a new paper left unmade is read again once it changes) */
/* THE READER'S STAMP: the source of the reader and of every file of ours it requires, followed from its require()s (a new paper left unmade
   is read again when the reader that left it changes, never for an edit elsewhere in main), with the page rules (TEXT_RULES) */
const readerFiles = (f, seen = new Set()) => { if (seen.has(f) || !fs.existsSync(f)) return seen; seen.add(f);
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/require\(\s*'(\.{1,2}\/[^']+)'\s*\)/g)) readerFiles(require.resolve(path.resolve(path.dirname(f), m[1])), seen); return seen; };
const READER_V = () => READER_V.v = READER_V.v || require('crypto').createHash('sha1').update([...readerFiles(__filename)].sort().map(f => fs.readFileSync(f, 'utf8')).join('') + TEXT_RULES()).digest('hex').slice(0, 12);
const keptFresh = file => { if (!fs.existsSync(file + '.txt')) return false;
  try { if (fs.readFileSync(file + '.txt.v', 'utf8') !== TEXT_RULES()) return false; } catch (e) { return false; }
  if (SET_IN([file, fs.readFileSync(file + '.txt', 'utf8').slice(0, 20000)])) return false;
  if (require('../lib/pdf-glyphs.js').stale(file)) return false; /* a symbol font's character a mapping since holds (tools/lib/pdf-glyphs.js stale) */
  if (!isMaths(file)) { const k = fs.readFileSync(file + '.txt', 'utf8'); if (MATHS_PRINT.test(k) || MATHS_TITLE.test(unmarked(k).slice(0, TITLE_SPAN))) { mathsByPrint.add(pidOf(file)); return false; } return k.startsWith(WORDS_MARK) || !MATHS.DING_RE.test(k); }
  /* (the whole mark read: 32 bytes held only part of its 38, so no maths text was ever kept, 30 Dec) */
  const len = Buffer.byteLength(MATHS_MARK), fd = fs.openSync(file + '.txt', 'r'), b = Buffer.alloc(len), n = fs.readSync(fd, b, 0, len, 0); fs.closeSync(fd); return b.slice(0, n).toString('utf8').startsWith(MATHS_MARK); };

/* A PDF NEVER FETCHED IS NEVER READ (papers run 52956687092, 31 Dec: pdftotext was run on four papers' files that were not in the cache,
   "I/O Error: Couldn't open file …/P-9FM0-1906-3B.pdf": their fetch skipped for a kept text that a later read found stale; both hosts
   answer): a file whose fetch was skipped is fetched when it is read; each failed fetch is kept with its host and its reason; pdfText of a
   file still not there reads nothing and says why, once, and the run ends with the count by host. tools/checks/never-fetched.js */
const NOT_FETCHED = new Map(), notFetched = (url, file, e) => { NOT_FETCHED.set(file, { host: (() => { try { return new URL(url).host; } catch (x) { return String(url).slice(0, 40); } })(), why: String(e && e.message || e).slice(0, 160) }); };
const unfetchedSaid = new Set();
const URL_OF = new Map(); /* each file's url, kept when its fetch was skipped for a kept text, so a later read that finds the text stale can fetch it then */
function fetchTo(url, file) { URL_OF.set(file, url); return fetchTo_(url, file).catch(e => { notFetched(url, file, e); throw e; }); }
function fetchTo_(url, file) {
  if (fs.existsSync(file) || keptFresh(file)) return Promise.resolve(file);
  if (/^file:/.test(url)) { const from = new URL(url).pathname; if (!fs.existsSync(from)) return Promise.reject(new Error('gone: ' + url)); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.copyFileSync(from, file); return Promise.resolve(file); }
  /* A PAPER INSIDE A BOOKLET (url#pages=a-b; 25 Dec: Pearson prints its 1MA1 specimen papers and their schemes as one booklet): the booklet
     fetched once into the cache, the paper's own pages cut from it (poppler), so the rest reads it as any paper's own file */
  const pg = /#pages=(\d+)-(\d+)$/.exec(url);
  if (pg) try { const src = url.replace(/#.*$/, ''), whole = path.join(CACHE, 'booklet-' + require('crypto').createHash('sha1').update(src).digest('hex').slice(0, 12) + '.pdf'), tmp = file + '.pages';
    if (!fs.existsSync(whole)) FETCH.to(src, whole); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    execFileSync('pdfseparate', ['-f', pg[1], '-l', pg[2], whole, path.join(tmp, 'p%04d.pdf')]); execFileSync('pdfunite', fs.readdirSync(tmp).sort().map(n => path.join(tmp, n)).concat(file));
    fs.rmSync(tmp, { recursive: true, force: true }); return Promise.resolve(file); } catch (e) { return Promise.reject(e); }
  /* politely, through the one fetcher (tools/lib/fetch.js): a second and a half between the files fetched from a publisher */
  try { return Promise.resolve(FETCH.to(url, file)); } catch (e) { return Promise.reject(e); }
}
/* each chain paper neither held nor carded under its own id, whose key one held paper shares, takes that paper's id (its own kept as chain_id) */
function heldAs(papers, held, carded) {
  /* (never onto a paper the list itself names apart: both ids in it are two papers) */
  const ids = new Set(papers.map(x => x.paper_id)), by = new Map(); [...held.keys()].forEach(id => { const k = PID.key(id, '', ids); if (k) (by.get(k) || by.set(k, []).get(k)).push(id); });
  papers.forEach(x => { if (held.has(x.paper_id) || (carded && carded.has(x.paper_id))) return; const h = (by.get(PID.key(x.paper_id, '', ids)) || []).filter(id => !ids.has(id));
    if (h.length === 1 && h[0] !== x.paper_id) { x.chain_id = x.paper_id; x.paper_id = h[0]; } });
  return papers;
}
/* THE PAPERS TO READ: the country's chain, plus what tools/board-crawl.js found (crawled.json, the crawl run's artifact, when present).
   A crawled file only adds a paper_id/role the chain lacks; a chain entry is never replaced, so every id stays as it is. */
function chainOf(country) {
  const dir = path.join(ROOT, 'data/curriculum', country), chain = JSON.parse(fs.readFileSync(path.join(dir, 'chain.json'), 'utf8'));
  /* and what an uploaded folder gave (tools/drive-papers.js drive.json, git-ignored): the same entries, read the same way */
  /* a paper's variants share its one scheme where the scheme names them (tools/lib/sources.js variantSchemes) */
  chain.papers = chain.papers.concat(require('../lib/sources.js').variantSchemes(chain.papers));
  /* (and every other country's papers, its own chain beside this one: tools/gen/ministry-chain.js) */
  fs.readdirSync(path.join(ROOT, 'data/curriculum')).filter(c => c !== country && fs.existsSync(path.join(ROOT, 'data/curriculum', c, 'chain.json')))
    .forEach(c => { chain.papers = chain.papers.concat(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/curriculum', c, 'chain.json'), 'utf8')).papers || []); });
  const found = ['crawled.json', 'drive.json', 'worksheets.json'].map(n => path.join(dir, n)).filter(f => fs.existsSync(f)); if (!found.length) { return Object.assign({}, chain, { papers: require('../lib/paper-names.js').kept(chain.papers) }); }
  const have = new Set(chain.papers.map(x => x.paper_id + '|' + x.role)), add = [];
  found.flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8')).papers || []).forEach(x => { const k = x.paper_id + '|' + x.role; if (!have.has(k)) { have.add(k); add.push(Object.assign({ paper_id: x.paper_id, role: x.role, url: x.url, crawled: true }, x.sheet ? { sheet: x.sheet } : {})); } });
  /* (never a file that is no paper of its own: tools/lib/paper-names.js) */
  return Object.assign({}, chain, { papers: require('../lib/paper-names.js').kept(chain.papers.concat(add)) });
}
/* THE ORDER PAPERS ARE READ IN: a paper never made first, then the held ones read again (30 Dec: every run's budget was spent on ~4,600
   held papers read again, the never-made ones listed after them, so OBMEP's papers, in the chain since it was added, were never read and
   no OBMEP row reached the site). tools/checks/papers-new-first.js */
/* A HELD PAPER WITH A QUESTION AWAITING ITS KEY IS READ NEXT (31 Dec: question-health no-key, 9MA0 June 2024's held rows keyless while every
   run spent its budget on ~5,000 held papers read again in the Ledger's order, 5,255 waiting; read, its scheme keys every one): after the
   never-made papers, those `keyless` names (a held question card whose answer type has one key, its lib_has no answer), then the rest.
   tools/checks/papers-keyless-next.js */
const KEYED_TYPE = require('../lib/patterns.js').KEYED_TYPE;
const awaitsKey = r => r && r.kind === 'question' && r.active !== 'False' && KEYED_TYPE.test(String(r.answer_type || '')) && !/\b(?:answer|accept|choice_right|draw_answer|cells)\b/.test(String(r.lib_has || ''));
/* A HELD PAPER THE SITE WITHHOLDS IS READ BEFORE ONE IT SHOWS (31 Dec: 917 papers withheld as "a figure lost", 4,554 questions; read again
   by today's reader, a sample of 59 kept 51 of the Ledger's 221 such rows: the rest were words read before the figure cutter learnt them,
   waiting behind every shown paper): after the keyless, the papers `withheld` names (lostPapers: a row js/shared-lost.js lostIds_ withholds,
   by its lib_has), then the rest. tools/checks/papers-keyless-next.js */
const lostPapers = rows => { const L = require('../../js/shared-lost.js'), has = {}, by = new Map(); (rows || []).forEach(r => { if (r && r.row_id) { has[r.row_id] = String(r.lib_has || ''); by.set(r.row_id, r.paper_id); } });
  return new Set(L.lostIds_((rows || []).filter(r => r && r.kind === 'question' && r.active !== 'False' && r.paper_id), has).map(id => by.get(id))); };
/* A PAPER THE WALK FAILED IS READ BEFORE ANY OTHER HELD ONE (1 Jan: STA KS2 2026 P1 and KS1 2026, AQA 7687, fixed in the reader days
   before, still failing the walk, waiting behind thousands of held papers): first of all, the papers the last walk's file hides for a fault
   of their own (walkFailed: never by time alone, tools/lib/paper-hidden.js byTime), then as before. tools/checks/papers-walk-first.js */
/* (the file papers.yml writes, beside the papers' cache, never in it: 1 Jan, read from .cache/papers/ while written to .cache/, no paper moved) */
const leftStampOf = (v, papers, pid) => v + '|' + require('crypto').createHash('sha1').update((papers || []).filter(x => x.paper_id === pid).map(x => x.role + ' ' + x.url).sort().join('\n')).digest('hex');
const WALK_FILE = path.join(ROOT, '.cache', 'walk-hidden.json');
/* A HELD PAPER THE SERVER CAN NOT MARK IS WITHHELD TOO (1 Jan: 43 papers, 524 keys, holding their scheme's page, the last deploy's questions
   withheld as "key does not mark its own answer" / "server can not mark it", read in the Ledger's order behind ~5,000): the papers the last
   deploy's status file (papers.yml, beside the walk's) names for the server's marker causes (tools/lib/public-words.js ASKED) join `withheld`.
   tools/checks/papers-asked-next.js */
const ASKED_FILE = path.join(ROOT, '.cache', 'question-status.json');
const askedPapers = (f, rows) => { let st = {}; try { st = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return new Set(); }
  const C = require('../lib/public-words.js').ASKED.map(c => c[1]), ids = new Set(), by = new Map((rows || []).filter(r => r && r.row_id).map(r => [r.row_id, r.paper_id]));
  Object.keys(st.why || {}).filter(k => C.some(c => k === c || k.indexOf(c + ':') === 0)).forEach(k => st.why[k].forEach(i => ids.add(i)));
  return new Set([...ids].map(i => by.get(i)).filter(Boolean)); };
/* OCR ON ONE THREAD (1 Jan: a page OCR'd in 1.1 s on one thread took 24 s on two and over ten minutes on four while other work held the
   cores, its threads spinning for each other; the words read are the same, byte for byte, on any number: tools/checks/ocr-one-thread.js) */
const OCR_ENV = () => Object.assign({}, process.env, { OMP_THREAD_LIMIT: '1' });
const walkFailed = f => { try { const j = JSON.parse(fs.readFileSync(f, 'utf8')), H = require('../lib/paper-hidden.js'); return new Set(Object.keys(j.failed || {}).filter(p => !H.byTime(j, j.failed[p].classes))); } catch (e) { return new Set(); } };
/* A PAPER AN OLDER READER READ IS READ FIRST UNTIL IT IS READ AGAIN (1 Jan: 7 of H556 June 2022 2's rows withheld as flattened maths, and
   AQA 7036 June 2022 1's six as a figure lost, all whole when read again; 1,120 such papers waited behind every other): tools/gen/stale-read.json
   names them, and each run reads those first that the cache's fresh.json (a paper's last read, by date) does not show read since the list's
   `since`; so any run drains it, none dispatched by hand. tools/checks/papers-stale-first.js */
const STALE_FILE = path.join(ROOT, 'tools', 'gen', 'stale-read.json'), FRESH_FILE = () => path.join(CACHE, 'fresh.json');
/* (a paper the list dates itself, `after` { paper: ISO time }, a live walk's lost key: read again only after that time, so one read earlier
   the same day is not passed over; fresh.json holds each read's time, an old entry its day alone, which sorts before any time that day) */
/* the rows to send fill the send step's budget at its last pace */
const sendFull = (rows, rate, ms) => !!(rate && rate.msPerRow > 0 && ms > 0 && rows * rate.msPerRow >= ms);
const staleLeft = (list, fresh) => new Set((list.papers || []).filter(p => { const t = (list.after || {})[p] || list.since; return !(fresh[p] && fresh[p] >= t); }));
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
function readOrder(heldIds, papers, minted, keyless, withheld, failed, stale) {
  const qp = new Set(papers.filter(x => x.role === 'qp').map(x => x.paper_id)), isNew = p => !minted.has(p) && heldIds.indexOf(p) < 0, k = keyless || new Set(), w = withheld || new Set(), f = failed || new Set();
  const st = stale || new Set(), held = heldIds.filter(p => qp.has(p)), hs = new Set(held), first = held.filter(p => f.has(p)).concat([...st].filter(p => hs.has(p) && !f.has(p))), rest = held.filter(p => !f.has(p) && !st.has(p));
  /* (the stale in the list's own order, its most withheld first: 1 Jan, a run read 281 of the list's ~1,400 in the held papers' order, and none
     of the ten with most keys withheld) */
  /* (before the new, too: 1 Jan, 1,847 new papers, most left again each run for marks not settled, were read before them and the budget spent
     at about 840, so STA KS2 2026 P1 sat at 1,921) */
  return first.concat([...qp].filter(isNew), rest.filter(p => k.has(p)), rest.filter(p => !k.has(p) && w.has(p)), rest.filter(p => !k.has(p) && !w.has(p)));
}
/* the machine's papers data/questions.json does not hold, said where they are more than half of them (tools/machine-cards.js not run); '' else */
const unmerged = (rows, cards) => { const has = new Set((rows || []).map(r => r && r.paper_id)), ps = [...new Set((cards || []).filter(c => c && /^[PW]-/.test(String(c.paper_id || ''))).map(c => c.paper_id))], miss = ps.filter(p => !has.has(p));
  return ps.length && miss.length * 2 > ps.length ? miss.length + ' of the machine\'s ' + ps.length + ' papers are not in data/questions.json: run node tools/machine-cards.js first, or every held paper is read as new' : ''; };
const letter = n => String.fromCharCode(96 + n);

/* THE PAPER'S OWN NUMBERING, read from the paper, never per board: a label at a line's start in any of the forms papers print it --
   "0 1 . 1" (AQA science), "1   0" (AQA two-digit numbers set apart), "1 (a)" / "1 (a) (i)" (maths, OCR, Pearson), "0 1 . 1 0" (a tenth part, AQA 8035), "1" alone -- and its id is the label as printed with the spaces
   and brackets taken out ("0 1 . 1" → 011, "1 (a)" → 1a), the one rule every imported paper's ids already follow */
const LABEL = /^(?:\s{0,3}|\s{4,6}(?=\d{1,2}\s?\(\s?[a-h]\)\s))((?:0\s{2,6}\d|\d\s{2,6}\d(?=\s{0,4}\.\s{0,4}\d)|[1-9]\s{2,6}\d(?=\s{2,}[A-Z‘'“\"(])|\d\s?\d?)(?:\s{0,4}\.\s{0,4}\d(?:\s{0,4}\d(?=\s{2,}[A-Z‘'“(]|[a-h]\s{2,}|\s*$|\s{2,}(?:[a-h]\)|[\u2022\u200e\u200f\u202a-\u202e\u0590-\u05ff])))?(?:\s{0,4}\.\s{0,4}\d)?)?)\*?((?:\s*\*?\(\s?(?:[a-z]|[ivx]{2,4})\*?\s?\)\*?|(?<=\.\s{0,4}\d{1,2})[a-h](?=\s{2,})|\s{1,6}[a-h](?=\s{2,})|\s{1,12}[ivx]{1,4}(?=\s{2,}))*)(?=\s{2,}\S|\s+[A-Z(‘“]|\s*$)/;
/* A MARK SCHEME MAY END ITS NUMBER WITH A FULL STOP ("3. Evaluate ...", OCR's essay schemes): read so only for a paper of whole questions
   (no parts), since a scheme for parts numbers its marking points "1." "2." (AQA 7402) */
const LABEL_LC = new RegExp(LABEL.source.replace('|\\s+[A-Z(‘“]|', '|\\s[a-z]|'));
const LABEL_MS = new RegExp(LABEL.source.replace(')\\*?((?:', ')(?:\\.(?!\\s{0,4}\\d))?\\*?((?:').replace('(?=\\s{2,}\\S|', '(?=(?<=\\.)\\s+\\S|\\s{2,}\\S|'));
/* A PAGE AS ITS QUESTIONS SIT ON IT: a control code the text layer keeps (Pearson's papers set a backspace after a number: "9\t\b") is a
   space, and a page whose every line is pushed right (a margin note set upright down its edge, "DO NOT WRITE IN THIS AREA") is brought
   back to its own left edge, so a number at that edge is read where it is printed */
const TEMPLATE_RE = /^\s*KS\d item(?:Page|\s+\w+\s+template)\b|^\s*(?:\w+\s+)?\d{0,2}\s*version \d\.\d\b|^\s*template(?:\s+[A-Z][A-Z0-9]{7,})?\s*$/;
/* (and its item stamp, "M004803 – 17 October 2017 3:07 PM – Version 4", with the item's code and working name before it, "3C3 3C2 Using Inverses") */
const STAMP_RE = /\s*\bM\d{6} \u2013 \d{1,2} [A-Z][a-z]+ \d{4} \d{1,2}:\d\d [AP]M \u2013 Version \d+\s*$/;
const unstamp = l => (TEMPLATE_RE.test(l) ? '' : STAMP_RE.test(l) ? (l = l.replace(STAMP_RE, ''), /^\s*(?:\d[A-Z]\d+[a-z]?\b|$)/.test(l) ? '' : l) : l);
function pageLeft(text) {
  return String(text).replace(new RegExp(require('../lib/patterns.js').CONTROL_CHARS.source, 'g'), ' ').split('\f').map(pg => {
    /* a typesetter's footer left in the print (STA 2018: "KS2 itemPage 4 oftemplate", "KS2 item arithmetic template version 2.1 (2017)") is
       no one's words, and set at the margin it hid every number set in from it on that page */
    const L = pg.split('\n').map(unstamp), lines = L.filter(l => l.trim() && !NOT_WRITE_RE.test(l));
    const ind = lines.length ? Math.min(...lines.map(l => l.search(/\S/))) : 0;
    /* a page's own number, a bare figure set in from the margin as its last line of print (before its barcode), is no question's number
       (a number at the margin may be a question's, set apart from its words) */
    const k = L.map((l, i) => [l, i]).filter(([l]) => l.trim() && !NOT_WRITE_RE.test(l));
    const e = k[k.length - 1]; if (e && /^\s+\d{1,2}\s*$/.test(e[0])) L[e[1]] = '';
    return ind > 3 ? L.map(l => (l.slice(0, ind).trim() ? l : l.slice(ind))).join('\n') : L.join('\n'); }).join('\f');
}
/* A NUMBER THE PUBLISHER MISPRINTED (1st Class Maths' "Equation of a line (AQA)" prints its 18 as "11", between 17 and 19): a question's
   number at the margin, with its words, that breaks the run where the numbers on either side leave exactly one gap for it, is that number.
   Only a whole question number at a line's start; a part's own label is read as printed. Pure. */
function misprints(text) {
  const L = String(text).split('\n'), at = [];
  L.forEach((l, i) => { const m = /^(\f?[ \t]{0,3})(\d{1,2})(?=(?:[ \t]{1,3}\([a-h]\))?[ \t]{2,}[A-Za-z(])/.exec(l); if (m) at.push({ i, pre: m[1], n: +m[2] }); });
  const firsts = at.filter((x, k) => !k || x.n !== at[k - 1].n);
  firsts.forEach((x, k) => { const a = firsts[k - 1], b = firsts[k + 1];
    if (a && b && b.n === a.n + 2 && x.n !== a.n + 1 && x.n < a.n) at.filter(y => y.n === x.n && y.i >= x.i && y.i < b.i).forEach(y => { L[y.i] = y.pre + String(a.n + 1) + L[y.i].slice(y.pre.length + String(y.n).length); }); });
  return L.join('\n');
}
/* a stem's own id where its question is one part, so never the question's (Q-…-06 and its shared start Q-…-06-s) */
const STEM_OWN = '-s';
/* (never a shared start: the answer space's own words, "You may use this space to plan your answer", "Extra space") */
/* (nor a part's own answer, set after its marks as AQA sets it: "[1 mark]" then "Tick (✓) one box" and its choices, 8461 June 2025 1F; its lettered choices "A It is an emotional … process", 7182 Nov 2020 01) */
const STEM_ASK = /^\s*(?:(?:[Tt]ick|[Cc]ircle|[Ss]hade|[Dd]raw|[Cc]omplete|[Ww]rite|[Cc]hoose|[Ll]abel|[Uu]nderline|[Jj]oin|[Mm]atch|[Ff]ill|[Pp]ut|[Cc]ross)\b|[A-E]\s+[A-Z][a-z])/;
const STEM_NOT = /\b(?:use this space|space (?:for|to) (?:plan|your)|extra space|plan your answer|answer (?:all|the) questions?)\b/i;
/* A LIST NUMBERED INSIDE A QUESTION ("1 Look at some of the stages in mitosis." then "       1     The nuclear membrane forms.", "2 …", OCR J247
   June 2018 3, 1 Jan: its 2 to 4 read as questions 2 to 4, every later question one out, so the paper was held back, "marks differ"): a number set
   in where the question above already holds a 1 set in just as far is that list's, not the next question */
const innerList = (cur, line) => { if (!cur) return false; const at = line.search(/\S/); return at > 0 && String(cur.text).split('\n').some(l => l.search(/\S/) === at && /^\s*1\s{2,}[A-Z]/.test(l)); };
function parts(text, paperId, loose, dotted) {
  if (!loose && !dotted) text = misprints(text);
  /* A NUMBER STARRED FOR ITS SPELLING AND GRAMMAR ("*5 Write about a time when", Pearson 1EN0's writing questions, 1 Jan: both read as no
     question, so every 1EN0 paper fell short of its printed total): the star is no part of the number */
  if (!loose && !dotted) text = text.replace(/^(\s*)\* ?(\d{1,2} +[A-Z])/gm, '$1 $2');
  /* A PART'S MARK SET BESIDE THE MARGIN NOTE ("(2)      DO NOT WRITE IN THIS AREA", Pearson 1BI0, 1 Jan: the mark went unread, so (d)(ii) fell
     into (d)(i) and the paper read 2 short): the note is no part of the line */
  if (!loose && !dotted) text = text.replace(/^(\s*\(\d{1,2}\))[ \t]{3,}DO NOT WRITE IN THIS AREA[ \t]*$/gm, '$1');
  /* (and beside a lettered option, "D all the offspring grow faster      DO NOT WRITE IN THIS AREA", Pearson 1BI0 June 2019 1F: the note is no
     part of the option's words) */
  if (!loose && !dotted) text = text.replace(/^(\s*[A-F][ \t]+[A-Za-z].*?)[ \t]{3,}DO NOT WRITE IN THIS AREA[ \t]*$/gm, '$1');
  /* A BOXED NUMBER'S DIGITS READ AS SMALL TYPE ("0   ⟦s:1⟧ . ⟦s:1⟧ Define the term …", AQA 7405 June 2017 1, 1 Jan: every first part, 01.1,
     03.1 …, read as no label, so the paper read 79 marks and was held back): the markup is no part of the label */
  if (!loose && !dotted) text = text.replace(/^(\s{0,3}\d[ \t]{1,6})\u27e6s:(\d)\u27e7([ \t]{0,4}\.[ \t]{0,4})\u27e6s:(\d)\u27e7/gm, '$1$2$3$4');
  const base = 'Q-' + paperId.replace(/^[PW]-/, '') + '-', out = [];
  let cur = null, last = 0, boxed;
  pageLeft(text).split('\n').forEach(line => {
    /* the paper's end ("END OF TEST"), or a heading for another paper in a scheme shared by two ("6. Paper 2: spelling", STA): the part above ends */
    if (/^\s*END OF (?:TEST|QUESTIONS|PAPER)\b|^\s{0,3}\d{1,2}\.\s+Paper \d+:|^\s*(?:Print|Electronic PDF) version product code:/.test(line)) { cur = null; return; }
    let m = (dotted ? LABEL_MS : LABEL).exec(line);
    /* a question paper's next number before a small letter, one space apart ("13 y is directly proportional to x", Pearson) */
    if (!m && !loose && !dotted) { const g = LABEL_LC.exec(line); if (g && +g[1].replace(/\s/g, '') === last + 1) m = g; }
    /* "18 7 kg of carrots ...": the next question's number before a figure, a single space apart */
    /* "      6        The cumulative frequency diagram ...": the next question's number set in from the margin, a wide gap, then its words (1st Class Maths) */
    if (!m && !loose && !dotted) { const g = /^\s{0,16}(\d{1,2})(?=\s{3,}(?:[A-Z]|[a-z]\w{0,3}\(\w\) ?=))/.exec(line); /* (up to 16 in: OCR's "             3            Seamus Heaney", a set text's option, 22 Dec) */ /* (or a definition, "2       f(x) = 2x + 3") */ if (g && +g[1] === last + 1 && last > 0 && !innerList(cur, line)) m = [g[0], g[1], '']; }
    /* "    20 The cheetah, Acinonyx jubatus, …": the next question's number set four to six in, one space, then its words (OCR H420 June 2018 2,
       1 Jan: 20 to 22 read into 19, so the paper was left unmade and its lost keys kept) */
    if (!m && !loose && !dotted) { const g = /^\s{4,6}(\d{1,2}) (?=[A-Z][a-z]+\b)/.exec(line); if (g && +g[1] === last + 1 && last > 0) m = [g[0], g[1], '']; }
    /* the next number alone at the margin, its words in the figure beside it (1st Class Maths' vectors) */
    if (!m && !loose && !dotted) { const g = /^\s{1,6}(\d{1,2})\s*$/.exec(line); if (g && +g[1] === last + 1 && last > 0 && !boxed) m = [g[0], g[1], '']; }
    if (!m && !loose && !dotted) { const f = /^\s{0,3}(\d{1,2}) (?=\d)/.exec(line); if (f && +f[1] === last + 1 && last > 0 && /[A-Za-z=]/.test(line.slice(f[0].length))) m = [f[0], f[1], '']; }
    /* read with "3." numbers, only those are labels: a bare "4" there is a level of response ("4   A good demonstration"), where the
       answer above ends */
    if (m && dotted && !/\.$/.test(m[0])) { cur = null; return; }
    /* "1     8   B1": a spaced pair that is not the next question is question 1, then its answer 8 */
    if (m && /^[1-9]\s+\d$/.test(m[1]) && ![last, last + 1].includes(+m[1].replace(/\s/g, ''))) { const f = /^\s*\d/.exec(line)[0]; m = [f, f.trim(), '']; }
    /* A COVER'S TIME ALLOWED WRAPPED ONTO ITS OWN LINE ("  1 hour 30 minutes to complete both papers.", AQA 7366 June 2022 2S, 29 Dec: read as
       question 1, the cover's instructions its words): a number before a unit of time is never a question's label */
    if (m && !loose && !dotted && /^\s*(?:hours?|minutes?|mins?)\b/i.test(line.slice(m[0].length))) m = null;
    if (m) {
      const num = m[1].replace(/\s/g, ''), q = +num.split('.')[0], sub = m[2].replace(/[\s()*]/g, '');
      /* a number counts when it is the next question or a part of the current one (page numbers and totals are not) */
      /* a paper that boxes its numbers ("0 1") boxes every one under 10: a bare "3" there is a table's row, not question 3 */
      if (q >= 1 && !(!loose && boxed && q < 10 && num[0] !== '0') && (q === last || q === last + 1) && (sub || /\./.test(num) || q === last + 1)) {
        if (boxed === undefined) boxed = num[0] === '0';
        last = q;
        /* WHAT IS STACKED ON A LABEL'S LINE IS ITS OWN: short maths rows set right above it, touching it (a numerator, a power, a vector's
           top row), past the label's column, belong to this part, not to the part before. Read by position, whatever the board. */
        let above = '';
        if (cur) { const L = cur.text.split('\n'); let k = L.length;
          /* (and a tall bracket's rows set over the label's line, its pieces running on down into that line, whatever they hold: a root
             ⟦s:3⟧ or a long entry in a matrix, AQA 7367 June 2025 2 Q13. tools/checks/bracket-label.js) */
          const tallAt = l => [...String(l)].map((c, i) => TALL_PIECE.test(c) ? i : -1).filter(i => i >= 0);
          const runsOn = (up, down) => tallAt(up).some(i => tallAt(down).some(j => Math.abs(i - j) <= 2));
          while (k > 1 && L[k - 1].trim() && L[k - 1].search(/\S/) > m[0].trimEnd().length && (runsOn(L[k - 1], k === L.length ? line : L[k]) || (L[k - 1].replace(/\s+/g, '').length <= 12 && L[k - 1].trim().split(/\s+/).every(t => t.length <= 3 && (!/[a-z]{2}/.test(t) || /^d[a-z]$/.test(t)) /* (or a derivative's top, "dy" over "(i)": 9MA0 June 2024 Paper 2's 1(a)(i), 1 Jan) */) && /^[\s\d.,+\-\u2212a-z()\u239b-\u23ad\u2320\u2321\ue000-\uf8ff]*$/.test(L[k - 1])) || /^\s*\u27e6[fq]:[\d\u2212\u241f]{1,8}\u27e7\s*$/.test(L[k - 1]) /* a small fraction read on its own row (a power set over the label's line, 64 to the half) */)) k--;
          if (k < L.length && k > 0 && L.length - k <= 3) { above = L.slice(k).join('\n') + '\n'; cur.text = L.slice(0, k).join('\n'); } }
        /* A NUMBER PRINTED BELOW ITS QUESTION'S FIRST LINE (a scheme's table centres the number in its row: AQA 7191 June 2024 Paper 2, "Applying
           material ... the Marxist" above "07   20"): a label line with nothing but its marks takes the lines set right above it, touching it and
           in the words' column, from the part before. tools/checks/ms-number-below.js */
        if (cur && loose && !above && /^\s*\d{0,2}\s*$/.test(line.slice(m[0].length))) { const L = cur.text.split('\n'); let k = L.length;
          while (k > 1 && L.length - k < 3 && L[k - 1].trim() && L[k - 1].search(/\S/) > m[0].trimEnd().length) k--;
          if (k < L.length && k > 0 && L[k - 1].trim() === '') { above = L.slice(k).join('\n') + '\n'; cur.text = L.slice(0, k).join('\n'); } }
        cur = { q: String(q), part: num.replace(/^\d+/, '') + sub, id: base + num.replace(/\./g, '') + sub, text: line.slice(m[0].length) };
        /* a small fraction set over the label's line, its line ending on a number: that number's power (the layout's own rule, ⟦q:⟧) */
        const fr = /^\s*\u27e6[fq]:([\d\u2212]{1,3})\u241f(\d{1,3})\u27e7\s*\n$/.exec(above);
        if (fr && /\d(?=\s*(?:\[\d{1,2} marks?\]|\(\d{1,2}\))?\s*$)/.test(cur.text)) { cur.text = cur.text.replace(/(\d)(?=\s*(?:\[\d{1,2} marks?\]|\(\d{1,2}\))?\s*$)/, '$1\u27e6q:' + fr[1] + '\u241f' + fr[2] + '\u27e7'); above = ''; }
        if (above) cur.text = above.replace(/^/gm, '') + cur.text;
        /* A FRACTION ACROSS THE LABEL (STA 2018 "3/4 of 1,000 =": its 3 on the line above, its 4 on the label's line, alone): the numerator, with
           the words after it, comes down from the part above to sit over its denominator */
        { const prev = out[out.length - 1], P = prev ? prev.text.split('\n') : [], d = /^\s*(\d{1,3})\s*$/.exec(cur.text), t = P.length ? /^(\s+)(\d{1,3})(\s+\S.*)$/.exec(P[P.length - 1]) : null;
          if (d && t && t[1].length > m[0].trimEnd().length) { prev.text = P.slice(0, -1).join('\n'); cur.text = ' \u27e6f:' + t[2] + '\u241f' + d[1] + '\u27e7' + t[3]; } }
        out.push(cur); return;
      }
    }
    /* a part printed on its own, "(b)" or "(ii)", belongs to the question above: a letter is its next part, a roman numeral a part of that */
    const k = cur && (/^\s{0,14}((?:\*?\(\s?(?:[a-z]|[ivx]{2,4})\*?\s?\)\*?\s*)+)(?=\s*\S|\s*$)/.exec(line) ||
      /* a mark scheme's table may print a part bare, "    b    ..." or "          ii   ..." */
      (loose && /^\s{1,14}((?:[a-h]|[ivx]{1,4})(?:\s{1,6}[ivx]{1,4})?)(?=\s{2,}\S)/.exec(line)) ||
      /* (the very next letter, set in however far, before its words: 9BS0 June 2023 Paper 1's "(c) Using the data in Extract F" laid out at column 68) */
      (!loose && !dotted && (m => m && m[1].slice(1, 2) === String.fromCharCode(((/\d([a-h])$/.exec(cur.id) || [])[1] || '`').charCodeAt(0) + 1) ? m : null)(/^\s*(\([a-h]\))(?=\s+[A-Z])/.exec(line))));
    /* A LETTER IN BRACKETS THAT IS NOT THE NEXT PART ("(s)", a graph's axis unit under (b)(i), OCR J248 Nov 2020 2, 1 Jan: read as part s, so
       (b)(ii)-(iv) lost their letter and the paper was held back for ever, "marks differ"): a lone letter, not a numeral, is a part only as
       (a) or the letter after the one above */
    const lone = !loose && !dotted && k && /^\s*\(\s?([a-z])\s?\)\s*/.exec(k[1] + ' ');
    if (lone && !/^[ivx]$/.test(lone[1]) && lone[1] !== 'a' && lone[1] !== String.fromCharCode(((/\d([a-z])(?:[ivx]*)$/.exec(cur.id) || [])[1] || '`').charCodeAt(0) + 1) && k[1].trim().length <= 4) { cur.text += '\n' + line; return; }
    if (k) {
      const toks = k[1].match(/[a-z]+/g), roman = t => /^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/.test(t);
      const num = cur.id.slice(base.length).replace(/[a-z]+$/, '').replace(/^S-/, ''), lettr = (cur.id.slice(base.length).match(/\d([a-z]?)/g) || []).length ? (/\d([a-h])(?:[ivx]*)$/.exec(cur.id) || [])[1] || '' : '';
      let sub;
      if (toks.length > 1 || !roman(toks[0]) || !lettr) sub = toks.join('');
      else sub = lettr + toks[0];
      const numOnly = cur.id.slice(base.length).match(/^\d+/)[0];
      cur = { q: cur.q, part: sub, id: base + numOnly + sub, text: line.slice(k[0].length) };
      out.push(cur); return;
    }
    if (cur) cur.text += '\n' + line;
  });
  /* WORDS SET AFTER A QUESTION'S MARKS, BEFORE THE NEXT NUMBER, ARE THE NEXT QUESTION'S SHARED START (walk, 25 Dec: AQA 7182 Nov 2020 Paper 1,
     "A researcher investigated retrieval failure … Table 1" printed under 05.3's [1 mark], the start of 06 to 08, read as 05.3's words): a
     sentence below a question's last "[n marks]" or "(Total for Question n …)" goes to the next question's stem (`from` the question it sat in) */
  if (!loose && !dotted) out.forEach((x, i) => { const y = out[i + 1], same = y && y.q === x.q; if (!y || (same && (!x.part || !y.part))) return;
    /* (within a question too, a part's marks line "(4)" (marks set last, never AQA's "[2 marks]", set before the part's answer space) then the next part's context: 9BS0 June 2023 Paper 1's "Deliveroo could adopt …" read as 1d's, the start of 1e) */
    const L = x.text.split('\n'); let e = -1; L.forEach((l, k) => { if ((!same && /\[\d{1,2}(?: marks?)?\]\s*$/i.test(l)) || /\(Total for Question \d+ (?:is|=) \d+ marks?\)/i.test(l) || /^\s*\(\d{1,2}\)\s*$/.test(l)) e = k; });
    /* (a part's lettered options set below its marks, "A by transpiration … D carried by red blood cells", Pearson 1BI0, 1 Jan: its own, never the
       next part's start; "C dissolved in blood plasma" read as a sentence had moved C and D to (c)): the marks end after the options */
    if (e >= 0) e += optionEnd(L.slice(e + 1));
    const tail = e < 0 ? [] : L.slice(e + 1), said = tail.filter(l => !FURNITURE.test(l.trim()) && !FURNITURE_MORE.test(l.trim()) && !STEM_NOT.test(l) && (/^\s*[A-Z][a-z]*(?:\s+[A-Za-z,'’]+){4,}/.test(l) || /^\s*For Questions? \d{1,2}\s?\([a-z]\)/.test(l)));
    if (!said.length || tail.some(l => STEM_ASK.test(l))) return;
    const at = tail.findIndex(l => !FURNITURE.test(l.trim()) && !FURNITURE_MORE.test(l.trim()) && !STEM_NOT.test(l) && /[A-Za-z]{2,}(?:\s+\S+){2,}/.test(l));
    x.text = L.slice(0, e + 1).concat(tail.slice(0, at)).join('\n'); tail.splice(0, at);
    /* (to a part of this question, or to a question of one part, its own words: never a start card over a single card, which would sort after it) */
    if (same || !out.some(w => w.q === y.q && w.part)) { y.text = tail.join('\n') + '\n' + y.text; return; }
    const st = out.find(z => z.q === y.q && !z.part && out.some(w => w.q === y.q && w.part));
    if (st) { st.text = tail.join('\n') + '\n' + st.text; st.from = x.q; }
    else out.splice(i + 1, 0, { q: y.q, part: '', id: y.id.replace(/[a-z.]*$/, '') + STEM_OWN, text: tail.join('\n'), from: x.q, stem: true }); });
  /* a question number before its parts is a stem: kept apart (S-), since where its words sit varies by transcriber */
  return out.map(x => (x.stem ? Object.assign(x, { id: 'S-' + x.id }) : !x.part && out.some(y => y.q === x.q && y.part) ? Object.assign(x, { id: 'S-' + x.id }) : x))
    .filter((x, i, a) => a.findIndex(y => y.id === x.id) === i);
}

/* LETTERED OPTIONS, "A …", "B …", "C …" in order (a multiple-choice part's choices): three or more running from A */
/* (how many lines of L, from its start, end at the last of a run of three or more from A; 0 where L holds none) */
const optionEnd = L => { let want = 0, last = -1; for (let k = 0; k < L.length; k++) { const l = L[k], m = /^\s*([A-F])\s+[A-Za-z]/.exec(l); if (!m && (!l.trim() || NOT_WRITE_RE.test(l))) continue;
  if (m && m[1] === 'ABCDEF'[want]) { want++; last = k; } else if (want) break; } return want >= 3 ? last + 1 : 0; };
/* A PAPER THAT PRINTS ITS NUMBERS WITH A FULL STOP ("1.", "12. (a)": Pearson's A level as Medly's copies set it): read with the stop
   taken off where that reads more of its parts than the number as printed (any paper read whole as printed keeps that reading) */
/* a whole question holding two or more lines that are only a mark ("1 mark", right of its answer box) split at them into parts a, b, …, each
   ending at its own mark; a question with printed part letters, or one mark line, is left. Pure. */
const BOX_MARK = /^\s*(?:\S.*?\s{3,})?\d{1,2} marks?\s*$/i;
function boxParts(q) {
  return q.flatMap(x => { if (x.part) return [x]; const L = String(x.text).split('\n'), at = L.map((l, i) => (BOX_MARK.test(l) ? i : -1)).filter(i => i >= 0);
    if (at.length < 2 || at.length > 6) return [x]; /* (more than six boxes is questions run together, never one question's parts) */
    const parts = at.map((e, k) => { const t = L.slice(k ? at[k - 1] + 1 : 0, e + 1).join('\n'), sub = String.fromCharCode(97 + k); return Object.assign({}, x, { part: sub, id: x.id + sub, text: t }); });
    /* A BOX THAT ASKS NOTHING OF ITS OWN STANDS UNDER ITS QUESTION'S START (STA KS2 2018 Paper 2 Q21: "Calculate the value of each shape." over
       two "=  1 mark" lines, each beside a shape drawn in the one figure, its scheme keying 21a 36 and 21b 25; read as 21a with everything and 21b
       "=" alone): where any part its boxes make has, beside its mark, no letter or digit, the words above the first box's own line are the
       question's shared start (S-, its figure with it), and each part is its own box line, so each is marked by its own key.
       tools/checks/box-part-words.js */
    const bare = y => !/[A-Za-z0-9]/.test(y.text.split('\n').filter(l => !BOX_MARK.test(l)).join(' '));
    if (!parts.some(bare)) return parts;
    const A = parts[0].text.split('\n'), own = (k => { while (k > 0 && !A[k].trim()) k--; return k; })(A.length - 2);
    if (own <= 0) return [x];
    return [Object.assign({}, x, { id: 'S-' + x.id, part: '', text: A.slice(0, own).join('\n'), stem: true }), Object.assign({}, parts[0], { text: A.slice(own).join('\n') })].concat(parts.slice(1)); });
}
function stopRead(text, pid, q) {
  const cut = parts(String(text).replace(/^(\f?[ \t]{0,3}\d{1,2})\.(?=[ \t]|$)/gm, '$1 '), pid), n = r => r.filter(x => !x.id.startsWith('S-')).length;
  return n(cut) > Math.max(n(q), 5) ? cut : q;
}
/* AN OLD STA PAPER'S MARGIN (KS2 2003 to 2015): its numbers in the text are set anywhere (or lost to the scan), but each answer box carries
   its code at the right margin ("3a", "7ai", "12ii"; a roman numeral is a mark of the same part) with its marks just below ("2 marks").
   Read by those codes: a code counts when it is the next question or a new part of this one and its marks follow before another part's
   code (a page number there has none); each part is its lines since the last part's marks, through its own. `gap` says a number was skipped. */
/* A PAPER'S SOURCE (data/settings/sources.json, the entry its id's board part names) and how that source's papers read (its `read`): `margin`
   numbers read from the answer boxes' margin codes, `drawn` numbers drawn not printed (the scheme's run is the parts), `aural` questions read
   aloud, `few` the fewest parts a paper of it has, `keyless` a part may be made without its key, `furniture` lines of its booklets that are the publisher's. No source by name. */
let SOURCES; const sourceOf = pid => { const b = PID.board(pid), s = b && (SOURCES = SOURCES || require('../lib/sources.js').load()).byId(b); return s && s.kind === 'paper' ? s : {}; };
const readOf = pid => sourceOf(pid).read || {};
/* THE TEST'S KNOWN TOTAL, for a paper that prints none: its source's `totals` in data/settings/sources.json (pattern of ids → marks) */
/* THE CHOICES A PAPER STATES ("Answer EITHER Question 4 OR Question 5.", "EITHER Question 4(c)(i) OR Question 4(c)(ii)"): each second option's
   parts marked `alt` (counted once, partsTotal), only where both options are read and worth the same */
const choicePlace = (n, tail) => String(+n) + String(tail || '').replace(/[\s()]/g, '');
const underPlace = (g, p) => { const r = g.place.startsWith(p) ? g.place.slice(p.length) : null; return r === '' || (r != null && ((/\d$/.test(p) && /^[a-z]/.test(r)) || (/\d[a-z]$/.test(p) && /^[ivx]/.test(r)))); }; /* ("4c" holds 4ci and 4cii; "4ci" holds neither 4cii nor 4civ) */
function choiceAlts(text, got) {
  const seen = new Set();
  for (const m of String(text || '').matchAll(/\bEITHER\s+Question\s+(\d{1,2})((?:\s?\((?:[a-z]|[ivx]{1,4})\))*)\s+OR\s+Question\s+(\d{1,2})((?:\s?\((?:[a-z]|[ivx]{1,4})\))*)/g)) {
    const a = choicePlace(m[1], m[2]), b = choicePlace(m[3], m[4]); if (a === b || seen.has(a + '|' + b)) continue; seen.add(a + '|' + b);
    const A = got.filter(g => underPlace(g, a) && !g.alt), B = got.filter(g => underPlace(g, b));
    const sum = partsTotal;
    if (A.length && B.length && sum(A) === sum(B)) B.forEach(g => { g.alt = true; });
  }
  return got;
}
/* THE SECTIONS A PAPER LETS THE CANDIDATE CHOOSE ("Sections B to F – select two sections from B to F", Pearson 1PS0): the parts, in
   order, fall into its sections by their printed totals ("TOTAL FOR SECTION B = 21 MARKS"); the parts past the chosen number of optional
   sections are marked `alt` (counted once, partsTotal), only where every section's total is printed, the optional ones are worth the same
   and the parts read fill each section exactly. tools/checks/papers-pearson-parts.js */
const WORD_N = { one: 1, two: 2, three: 3, four: 4 };
function sectionAlts(text, got) {
  const t = String(text || ''), m = /select\s+(one|two|three|four|\d)\s+sections?\s+from\s+(?:Sections?\s+)?([A-H])\s+to\s+([A-H])/i.exec(t); if (!m) return got;
  const k = WORD_N[m[1].toLowerCase()] || +m[1], from = m[2].toUpperCase(), to = m[3].toUpperCase();
  const tot = {}; for (const x of t.matchAll(/TOTAL FOR SECTION ([A-H]) = (\d{1,3}) MARKS/g)) tot[x[1]] = +x[2];
  const opt = []; for (let c = from.charCodeAt(0); c <= to.charCodeAt(0); c++) opt.push(String.fromCharCode(c));
  const req = Object.keys(tot).filter(s => s < from);
  if (!req.length || opt.some(s => !tot[s]) || new Set(opt.map(s => tot[s])).size !== 1 || k >= opt.length) return got;
  const R = req.reduce((a, s) => a + tot[s], 0), M = tot[from], live = got.filter(g => !g.alt);
  if (partsTotal(live) !== R + opt.length * M) return got;
  const edges = [R]; for (let i = 1; i <= opt.length; i++) edges.push(R + i * M);
  let run = 0; const at = [];
  live.forEach(g => { at.push(run); run += +g.marks || 0; });
  /* (each edge a running total the parts reach exactly: the parts fill the sections) */
  if (!edges.every(e => at.includes(e) || e === run)) return got;
  live.forEach((g, i) => { if (at[i] >= R + k * M) g.alt = true; });
  return got;
}
/* A PAPER'S MARKS, COUNTED ONCE (owner, 9 Dec: one path per job): the sum of its parts' marks, written as the paper's total_marks and held
   against its printed total by the same count (a part with no marks counts 0) */
const partsTotal = got => got.reduce((t, g) => t + (g.alt ? 0 : +g.marks || 0), 0);
const knownTotal = pid => { const T = sourceOf(pid).totals || {};
  const k = Object.keys(T).find(r => new RegExp(r).test(pid)); return k ? +T[k] : 0; };
const CODE = /(?:^|\s{6,})(\d{1,2})([a-h]?)(i{1,3}|iv|vi{0,3})?\s*$/, MARKLINE = /(?:^|\s{4,})(\d{1,2}) marks?\s*$/;
function marginParts(text, paperId) {
  /* (read both ways, a number at the left edge counted or not: the reading with no number skipped, then the fuller, is the paper's) */
  const r = [marginRead(text, paperId, false), marginRead(text, paperId, true)].sort((a, b) => (a.gap - b.gap) || (b.length - a.length));
  return r[0];
}
function marginRead(text, paperId, left) {
  const base = 'Q-' + paperId.replace(/^[PW]-/, '') + '-', L = String(text).replace(/\f/g, '\n').split('\n');
  /* THE FIRST PART STARTS ON ITS OWN PAGE (STA KS2 2008 Reading: question 1's words opened with the booklet's cover and its instructions,
     "Rain and Shine RAB.qxp … English test … First name"): the lines before its code's page are the cover's, never its words.
     tools/checks/margin-cover.js */
  const pageAt = []; { let pg = 0; String(text).replace(/\f/g, '\n\f').split('\n').forEach(l => { if (l[0] === '\f') pg++; pageAt.push(pg); }); /* (one line a page break, as L reads it) */ }
  const pageStart = i => { let k = i; while (k > 0 && pageAt[k - 1] === pageAt[i]) k--; return k; };
  /* (or, as the KS1 tests print it, the number alone at the left edge, its question below it) */
  const code = l => { const m = CODE.exec(l); if (m && m.index + m[0].length - m[0].trimStart().length >= 40 && !MARKLINE.test(l) && !/total/i.test(l)) return m;
    const e = left && /^\s{0,6}(\d{1,2})(?:\s*$|\s{3,}(?=\S))/.exec(l); return e ? Object.assign([e[0], e[1], '', undefined], { index: l.length, left: true }) : null; };
  const markAtL = l => { const m = MARKLINE.exec(l); return m && m.index + m[0].search(/\d/) >= 30 && !/total/i.test(l) && !/\d\s{4,}\d{1,2} marks?\s*$/.test(l) ? +m[1] : null; };
  const cand = L.map((l, i) => [i, code(l)]).filter(x => x[1]);
  const out = []; let last = 0, cur = null, from = 0, gap = false;
  cand.forEach(([i, m], k) => {
    const q = +m[1], letter = m[2], key = q + letter;
    const same = cur && cur.key === key;
    if (same && !m[3]) return;
    /* (one number skipped, a code the scan lost: read on, but the paper is not whole) */
    if (!same && !(q === last + 1 || q === last + 2 || (q === last && letter && cur && letter > (cur.letter || '')))) return;
    /* its marks before the next code of another part */
    const next = cand.slice(k + 1).find(([, n]) => n[1] + n[2] !== key && +n[1] <= q + 2), to = next ? next[0] : L.length;
    let mk = -1; for (let j = i; j < to; j++) if (markAtL(L[j]) !== null) { mk = j; break; }
    if (mk < 0) return;
    if (same) { cur.end = mk; cur.marks = markAtL(L[mk]); return; }
    if (q === last + 2) gap = true;
    last = q;
    cur = { key, q: String(q), letter, start: out.length ? from : Math.max(from, pageStart(i)), end: mk, marks: markAtL(L[mk]) }; out.push(cur); from = mk + 1;
  });
  const parts = out.map((c, n) => {
    const lines = L.slice(c.start, c.end + 1).map((l, j) => { const at = c.start + j; const m = code(l);
      /* the code itself, and a page's total ("5        9 marks") before the part's own marks, are no words */
      if (m) l = m.left ? l.replace(/^\s*\d{1,2}/, '') : l.slice(0, m.index); if (at < c.end && MARKS_RE.test(l)) return ''; return EXTRACT.pageTotalLine(l) ? '' : l; });
    return { q: c.q, part: c.letter, id: base + c.q + c.letter, text: lines.join('\n'), marks: c.marks };
  });
  /* a part with no words of its own (its question's table or graph printed above the part before) shares that part's words */
  parts.forEach((x, n) => { const p = parts[n - 1]; if (p && p.q === x.q && !words(x.text)) x.text = p.text.split('\n').filter(l => !MARKS_RE.test(l)).join('\n') + '\n' + x.text; });
  parts.gap = gap;
  return parts;
}

/* ---------- WORDS, MARKS AND ANSWERS (owner, 30 Nov: the machine's words win over the hand-written ones) ---------- */
/* A PART'S PLACE, the same however an id spells it: question number, AQA-style sub-part, letters ("0 1 . 2", "1-2", "012" → 1.2; "16ai") */
function placeOf(q, part) { const m = /^\.?(\d*)([a-z]*)$/.exec(part || ''); return m ? +q + (m[1] ? '.' + +m[1] : '') + m[2] : null; }
function placeOfId(suffix) {
  let m = /^S?-?0*(\d+)-(\d+)([a-z]*)$/.exec(suffix); if (m) return +m[1] + '.' + +m[2] + m[3];
  m = /^(0\d)(1\d)([a-z]*)$/.exec(suffix); /* a boxed question's tenth part on: 0110 → 1.10 */ if (m) return +m[1] + '.' + +m[2] + m[3];
  m = /^(\d\d)(\d)([a-z]*)$/.exec(suffix); /* AQA's boxed two-digit question, then its part: 011 → 1.1, 101 → 10.1 */ if (m) return +m[1] + '.' + +m[2] + m[3];
  m = /^0*(\d+)([a-z]*)$/.exec(suffix); return m ? +m[1] + m[2] : null;
}
/* what a page prints that is not the question: answer lines, margins, page furniture, the marks themselves */
const FURNITURE = /^(?:(?:www\.\S+\s+)?©.*|www\.[a-z0-9.-]+\.[a-z]{2,}(?:\/\S*)?|@[a-z0-9_]{3,}|turn over.*|do not write .*|\[?blank page\]?|please do not write on this page\.?|\d{1,3}|\*?[A-Z0-9]{6,}\*?|.*(?:ib\/m|jun|nov)\d{2}\/.*|answer all questions.*|answer in the spaces provided\.?|end of questions.*|extra space.*|(?:.*\s)?page \d+ of \d+(?:\s.*)?|[A-Z]\d{6} – .*version \d+|ks\d item template version.*|key stage \d .*mark schemes)$/i;
/* AN ANSWER LINE'S LABEL ("u₂ =", "x =", "a = ……" with nothing after it; owner, 21 Dec: Iteration showed "u2 =" as question words): where the
   answer is written, which the card's own answer box is, never words of the question (and OCR's "Your answer", AQA's "Answer cm2": 22 Dec) */
const ANSWER_LINE = /^(?:(?:Your )?[Aa]nswer(?:\s+(?:[£$€]|[a-z%°]{1,10}[23²³]?))?\s*[….]*|[£$€%°]|(?:[A-Za-z]{1,2}(?:\u27e6[dp]:[^\u27e6\u27e7]{1,6}\u27e7)?(?:\([a-z0-9.]{1,4}\))?|[A-Za-z]\s?\([a-z]\))\s*=\s*[….\s]*)$/;
/* A PAGE'S EDGE READ ONTO A LINE (Pearson, 22 Dec: a Wingdings 2 hatch down the margin, "\uf0a2\uf0a2\uf0a2\uf0a2   *P69554A0328*   Turn over"): a run of
   three or more of one private glyph is the margin's pattern (in a paper read with its maths, Symbol's reading of it: "′′′′"; in Pearson's 2024 A level, its black squares: "■■■■", 9MA0 June 2024 Paper 2, 1 Jan) (as AQA's "box" at a line's far end, the last word of its margin note), never a sign of the question; and a line left with only a barcode, "Turn over"
   or a page number beside it is furniture, as is AQA's margin note set down three lines ("Do not write / outside the / box") and its page tag "*02*". A DOTTED ANSWER LINE spaced out (". . . . ." or "… . . .") is one leader, as a solid one is. */
const EDGE_RUN = /([\uf020-\uf0ff\u25a0])\1{2,}|\u2032{3,}|\s{3,}box\s*$/g, EDGE_ONLY = /^(?:\s*(?:\*[A-Z0-9]{6,}\*|\*\d{2,3}\*|turn over|\d{1,3}|do not write(?: in this area| outside the(?: box)?)?|outside the(?: box)?|box|question \d{1,2} continues on the next page))+\s*$/i, LEADER = /(?:[.…] ?){4,}[.…]?|…(?: ?\.)+/g;
/* an answer line's own label: a few words (or a part's numeral) then the leader, and at most a unit after it ("Cost £ ……", "Driven gear …… RPM", "(i) ……") */
const LABEL_LEADER = /^(?:\(?[ivx]{1,4}\)|\(?[a-h]\)|\d{1,2}\.?)?\s*(?:[A-Za-z£$€]+\s*){0,3}…\s*(?:[A-Za-z%°£$€/0-9²³]{1,12})?$/;
/* THE PAPER'S END (live walk, 25 Dec: 1,581 OCR papers ended their last question with "END OF QUESTION PAPER", "Oxford Cambridge and RSA",
   "Copyright Information" and its paragraph): nothing after the end line is a question's words. The page's other furniture said once here:
   "[Turn over]", "Question 4 continued" (Pearson's page head, 25 Dec), "PLEASE TURN OVER FOR SECTION C", a SATs item's code ("NFER Unique ID: OCT10", "5N1 Hundred Counting"), a lone bullet, and the
   note where a copyright item was taken out. */
/* (and a source booklet bound after the questions, its cover's line "Source Booklet", and the cover's lines above it back to the last sentence: 9BS0 June 2023 Paper 1's 2e held all of it) */
const PAPER_END = /^(?:end of (?:question paper|questions|test|paper|examination)|copyright information|oxford cambridge and rsa)\b|^(?:source|resource) booklet$/i;
const FURNITURE_MORE = /^(?:.*\b(?:sample assessment materials|specimen papers?)\b.*\bissue \d+\b.*|\[\s*turn over\s*\]|question \d{1,2}(?:\s*\([a-z]+\))? continued|(?:please )?turn over\b.*|nfer unique id:?\s*\S+|\d[A-Z]{1,2}\d{1,2}[a-z]?\s+[A-Z][\w ]{2,40}|[•·▪●○◦]|there are no questions printed on this page\.?|\(\*?(?:jan|mar|may|jun|nov|spec?|sams?)\d{2}[a-z0-9]{3,}\*?\)|section [a-z]|section [a-z]\s+[–—-]\s+\S.*|topic [a-z]\d{1,2}\b.*|choose one topic from this section\b.*|answer all questions in this section\.?|(?!.*\bthird[- ]party\b)(?:.*©.*|.*\ball rights reserved\b.*|.*\bucles\b(?:\s+\d{4}).*|.*\bpearson education (?:ltd|limited)\b.*|.*\bits licensors\b.*|copyright\b.*))$/i;
/* (26 Dec: ~1,464 papers hidden for a publisher's line read in mid-line, "Copyright © 2019 AQA and its licensors", "UCLES 2021 9709/12/M/J/21",
   "P12345A © 2020 Pearson Education Ltd."; every line holding one is furniture. A note that a figure was taken out for third-party copyright is
   NOT dropped: js/shared-lost.js LEARN_LOST_MARK_ reads it and withholds the question, which dropping it would show without its figure) */
/* A COPYRIGHT REMOVAL NOTE BROKEN ACROSS LINES (live, 29 Dec: OCR J352/11 June 2022 "… pp 4 -5. Item removed due to third" / "party copyright
   restrictions."): one line, so LEARN_LOST_MARK_ (which reads within one paragraph) withholds the question, whose extract was taken out. Every board. */
const REMOVED_OPEN = /\b(?:removed|omitted|reproduced)\b(?:(?!copyright)[^.])*$/i, REMOVED_REST = /^[^.]{0,60}\bcopyright\b/i;
const joinRemoved = L => L.reduce((o, l) => { const k = o.length - 1; if (k >= 0 && REMOVED_OPEN.test(o[k]) && REMOVED_REST.test(l.trim())) o[k] = o[k].replace(/\s+$/, '') + ' ' + l.trim(); else o.push(l); return o; }, []);
/* A WORD ALONE ON ITS LINE UNDER "TICK ONE BOX" IS AN OPTION, NEVER A BARCODE (1 Jan: AQA 8464C June 2018 1F 03.3's "Insoluble" and "Reactant",
   two of its four options a line each, dropped as furniture, so the two left would have been its choices): a line of letters alone, with no
   digit, in the run of short lines after a tick-box ask, is kept. tools/checks/line-options.js */
const TICK_ASK = /\btick\b[^.]*\bbox(?:es)?\b/i;
const tickOption = (A, i) => { if (/\d/.test(A[i]) || !/^[A-Za-z]+$/.test(A[i].trim())) return false;
  for (let k = i - 1; k >= 0 && i - k <= 12; k--) { if (TICK_ASK.test(A[k])) return true; if (A[k].trim().length > 40) return false; } return false; };
/* A FORMULA IN WORDS SET AS A FRACTION (AQA 8300 June 2019 2F Q18: "force" over "Use   pressure =" over "area", read as three lines): a word
   alone on its line, then a line ending "=", then a word alone, the two words under each other and right of the "=", is one line,
   "Use pressure = force/area". tools/checks/word-fraction.js */
const joinWordFrac = L => { const out = []; for (let i = 0; i < L.length; i++) { const t = L[i], m = L[i + 1], b = L[i + 2], one = l => l !== undefined && /^\s*\p{L}+\s*$/u.test(l), col = l => l.search(/\S/);
    if (one(t) && m !== undefined && /=\s*$/.test(m) && one(b) && col(t) >= m.lastIndexOf('=') && col(b) >= m.lastIndexOf('=') && Math.abs(col(t) - col(b)) <= Math.max(t.trim().length, b.trim().length)) {
      out.push(m.replace(/\s+$/, '') + ' ' + t.trim() + '/' + b.trim()); i += 2; } else out.push(t); } return out; };
function words(text) {
  const all = joinWordFrac(joinRemoved(text.split('\n'))); let end = all.findIndex(l => PAPER_END.test(l.trim()));
  if (end > 0 && /booklet$/i.test(all[end].trim())) while (end > 0 && !/[.?!)]\s*$/.test(all[end - 1]) ) end--;
  return (end >= 0 ? all.slice(0, end) : all).map(l => l.replace(EDGE_RUN, ' ').replace(LEADER, '…')).filter(l => !EDGE_ONLY.test(l)).map(l => l.replace(/(^\s*|\s{2,}|[.…])[[(]\d{1,2}(?: marks?)?[\])]\s*$|\s*(?:\[\d{1,2}(?: marks?)?\]|\(\d{1,2} marks?\))\s*$|(?<=^.{56,}\s{4})\d{1,2} marks?\s*$/, '$1').replace(/\.{4,}|_{4,}/g, '…').trim())
    /* (a line letter-spaced in caps, "ANSWER  IN  THE  SPACES" as a paper read by position sets it, is the same furniture: walk, 28 Dec, AQA 7677 Q03, Q06) */
    .filter((l, i, A) => l && !(FURNITURE.test(l.trim().replace(/\s+/g, ' ')) && !tickOption(A, i)) && !FURNITURE_MORE.test(l.trim().replace(/\s+/g, ' ')) && !ANSWER_LINE.test(l) && !LABEL_LEADER.test(l) && !/^marks?$/i.test(l) && !/^…[\s…]*$/.test(l) && !/^\(?total for/i.test(l))
    .join('\n').replace(/\n{2,}/g, '\n').trim();
}
/* FOLLOW-THROUGH KEPT (owner, 25 Dec: "marked using the student's own earlier answer wherever the scheme allows follow-through"): a scheme
   line that allows ft with a sum over an earlier part ("ft their (a) × 3", "B1 ft (a) ÷ 2") becomes the part's `rule: ft their (a) × 3` (read by
   js/mark-levels.js markFollow_); only a plain sum of numbers and parts strictly before this one (its leading minus kept: "–their (b) ÷ 10"), never a part's own letter or a later one */
const FT_LINE = /(?<![a-z])ft\b|follow[- ]?through/i, FT_REF = '(?:their\\s*)?\\(\\s*([a-h])\\s*\\)(?:\\s*\\(\\s*(?:i{1,3}|iv|vi{0,3})\\s*\\))?';
const FT_SUM = new RegExp('(?:(?<![\\w)])[\\-−–]\\s*)?(?:[\\d.]+\\s*[×÷*/+\\-−]\\s*)*' + FT_REF + '(?:\\s*[×÷*/+\\-−^]\\s*(?:[\\d.]+|\\(\\s*[\\d.]+\\s*\\)))*', 'gi');
function ftRules(text, part) {
  const mine = (/[a-h]/.exec(String(part || '')) || [''])[0], out = [];
  String(text || '').split('\n').filter(l => FT_LINE.test(l)).forEach(l => (l.match(FT_SUM) || []).forEach(m => {
    const refs = [...m.matchAll(new RegExp(FT_REF, 'gi'))].map(r => r[1].toLowerCase());
    if (!refs.length || !/[×÷*/+\-−^]/.test(m.replace(new RegExp(FT_REF, 'gi'), '')) || !mine || refs.some(r => r >= mine)) return;
    const r = 'rule: ft ' + m.replace(/\s+/g, ' ').trim().replace(/[−–]/g, '-');
    if (!out.includes(r)) out.push(r); }));
  /* AN EARLIER BOX'S ANSWER IN A SUM (STA KS2 2018 Paper 2 21b: "Award ONE mark for an answer of • (147 – 2 × answer for box 1) ÷ 3 … OR • (111 –
     answer for box 1) ÷ 3 … Any follow-through … answer"): where the key allows follow-through, each whole sum, brackets and all, over "answer for
     box N" (the question's Nth part) is a `rule: ft`, the box its part's letter; only a plain sum over parts before this one */
  if (FT_LINE.test(String(text || ''))) String(text || '').split(/\n|•|\bOR\b/).forEach(l => { if (!BOX_REF.test(l)) return;
    const e = l.replace(/^[\s\S]*?(?=[(\d][^a-z]*answer (?:for|in) box)/i, '').replace(/\s*=.*$/, '').trim().replace(BOX_REF_ALL, (w, n) => 'their (' + String.fromCharCode(96 + +n) + ')');
    const refs = [...e.matchAll(/their \(([a-h])\)/g)].map(r => r[1]), bare = e.replace(/their \([a-h]\)/g, '1').replace(/[−–]/g, '-');
    if (!refs.length || !mine || refs.some(r => r >= mine) || !/^[\d\s.+\-*/×÷()^]+$/.test(bare) || !/[×÷*/+\-^]/.test(bare)) return;
    const r = 'rule: ft ' + e.replace(/\s+/g, ' ').replace(/[−–]/g, '-'); if (!out.includes(r)) out.push(r); });
  return out;
}
const BOX_REF = /answer (?:for|in) box \d/i, BOX_REF_ALL = /answer (?:for|in) box (\d)/gi;
/* a question offered as alternatives ("... [20]  OR  ... [20]") is worth one alternative, not their sum */
const marksOf = text => { const each = marksEach(text); if (each.length > 1 && each[0] >= 10 && each.every(m => m === each[0])) return each[0]; /* the same essay mark twice: alternatives */
  return Math.max(...text.split(/\n\s*(?:or|either)\s*\n/i).map(marksSum)); };
/* "(02)" alone near a line's start is AQA's page tag, never marks (marks alone sit at the right margin) */
const tag = l => /^\s{0,12}\(\d\d\)\s*$/.test(l);
/* a part's marks: a bracketed figure ending a line, alone or set apart ("(2)", "[3 marks]"), never a function's argument ("Find f(23)", "Find g⁻¹ (7)") */
/* (a square bracket, or a figure that says "marks", is marks wherever it sits) */
/* (or "1 mark" at the right margin, unbracketed, as the STA prints it: set apart, past the 60th column) */
const MARK_AT_END = /(?:(?:^\s*|\s{2,}|[.…])[[(](\d{1,2})(?: marks?)?[\])]|\[(\d{1,2})(?: marks?)?\]|\((\d{1,2}) marks?\)|(?<=^.{56,}\s{4})(\d{1,2}) marks?)\s*$/;
const markAt = l => { const m = !/total for/i.test(l) && !tag(l) && MARK_AT_END.exec(l); return m ? +(m[1] || m[2] || m[3] || m[4]) : null; };
const marksEach = text => text.split('\n').map(markAt).filter(m => m !== null);
const marksSum = text => text.split('\n').reduce((a, l) => a + (markAt(l) || 0), 0);
/* A PART'S TEXT HOLDING A LATER QUESTION: a line set near the margin that opens with one of the next three question numbers, then its part
   or its words ("    2       Here is a cuboid.", "  3 (a)  Work out"), with a mark printed after it: the part ran on past its question (a number
   the reader missed). Pure. */
const swallowed = (text, q) => { const L = String(text || '').split('\n'), n = +q;
  /* (a list the question numbers itself, "1 The nuclear membrane forms." … "4 …" set in alike, is its own, never a later question: innerList) */
  const at = L.findIndex((l, i) => { const m = /^\s{0,8}(\d{1,2})(?:\s{0,3}\(?[a-h]\))?\s{2,}[A-Za-z(]/.exec(l); return m && +m[1] > n && +m[1] <= n + 3 && !innerList({ text: L.slice(0, i).join('\n') }, l); });
  return at >= 0 && L.slice(at).some(l => markAt(l) !== null); };
/* marks the paper states beyond doubt: one "[N mark(s)]" for the part, no other bracket ending a line; a held figure that differs is the old misreading */
const sure = text => { const L = text.split('\n').filter(l => markAt(l) !== null); return L.length === 1 && /\[\d{1,2} marks?\]\s*$/.test(L[0]); };
const esc = require('../lib/gen.js').escText;
/* a line's maths markers become the site's markup after escaping (tools/lib/paper-maths.js toHtml) */
const html = s => s.split('\n').map(l => '<p>' + MATHS.toHtml(esc(l)) + '</p>').join('');
/* A PAGE WITH NO TEXT OF ITS OWN (a scan, or words drawn as shapes) is read by OCR and parsed like the rest: a page is OCR'd when its
   text layer holds nothing but furniture -- page numbers, barcodes, marks, and lines every other page repeats. Cached beside the PDF. */
/* its text is kept beside it as <file>.txt, so the papers cache holds text only (the workflow drops the PDFs before saving) */
const keep = (file, out) => { fs.writeFileSync(file + '.txt.part', out); fs.renameSync(file + '.txt.part', file + '.txt'); fs.writeFileSync(file + '.txt.v', TEXT_RULES()); return unmarked(out); };
/* a maths paper's text with its maths: the page's words with their positions (pdftotext -bbox) and its drawn lines (pdftocairo -svg) read with the layout */
const withMaths = (file, t, src) => { src = src || file;
  if (!isMaths(file)) { if (!MATHS.DING_RE.test(t)) return t;
    try { return WORDS_MARK + MATHS.fontGlyphs(t, MATHS.fontPieces(execFileSync('pdftohtml', ['-xml', '-i', '-stdout', '-q', src], { encoding: 'utf8', maxBuffer: Infinity }))); } catch (e) { return t; } }
  let geo = null; try { geo = { words: MATHS.bboxPages(PDFT.pdftotext(src, ['-bbox'], { maxBuffer: Infinity })),
    segs: MATHS.svgPages(execFileSync('pdftocairo', ['-svg', src, '-'], { encoding: 'utf8', maxBuffer: 1 << 30 })) }; } catch (e) { geo = null; }
  /* each piece of text with its font's family (pdftohtml -xml), so a font whose codes are not its letters is read by its own map */
  /* and each font's glyph names behind its codes (its /Differences) */
  try { (geo = geo || {}).encodings = require('../lib/pdf-encodings.js').fontEncodings(fs.readFileSync(src)); } catch (e) { /* none */ }
  /* every glyph where its page draws it, on a page that prints a tall bracket in pieces (tools/glyph-dump.py): such a bracket read from its glyphs, tools/lib/glyph-brackets.js */
  if (geo && TALL_PIECE.test(t)) { try { geo.glyphs = JSON.parse(execFileSync('python3', ['-P', '-W', 'ignore', path.join(ROOT, 'tools', 'glyph-dump.py'), src], { encoding: 'utf8', maxBuffer: 1 << 30 })); } catch (e) { /* none: the rows alone */ } }
  try { (geo = geo || {}).pieces = MATHS.fontPieces(execFileSync('pdftohtml', ['-xml', '-i', '-stdout', '-q', src], { encoding: 'utf8', maxBuffer: Infinity })); } catch (e) { /* none */ }
  /* (a Wingdings tick, box or arrow read by its own font first: the layout reads a private code as Symbol's) */
  if (geo && geo.pieces) t = MATHS.fontGlyphs(t, geo.pieces, /Wingdings/i);
  return MATHS_MARK + MATHS.layout(t, geo); };
/* a maths paper is read from a copy whose fonts' ToUnicode is mended where it says nothing true (tools/lib/pdf-encodings.js repairToUnicode) */
const mended = file => { if (!isMaths(file)) return file; try { const fixed = require('../lib/pdf-encodings.js').repairToUnicode(fs.readFileSync(file));
  if (!fixed) return file; const f = file + '.mended.pdf'; fs.writeFileSync(f, fixed);
  /* (never a copy that loses a page the file itself reads: live, 25 Dec, OCR H156 June 2018 02's scheme came out of the repair with a page
     tree poppler no longer walks, "Kid object (page 6) is wrong type", four pages and so every answer gone) */
  const pg = x => PDFT.pdftotext(x, ['-layout'], { quiet: true, stdio: ['ignore', 'pipe', 'ignore'] }).split('\f'), had = pg(file), now = pg(f);
  if (had.some((p, i) => p.trim() && !(now[i] || '').trim())) { fs.rmSync(f, { force: true }); return file; }
  return f; } catch (e) { return file; } };
/* A RECURRING DOT (walk, 25 Dec: AQA 8300 June 2019 1H Q19 "0.1̇" read "0. 1"): a line of only dots, each raised over a digit of the next
   line near its column, is that digit's dot above (U+0307), never furniture */
const dotted = t => { const L = String(t).split('\n'), out = [];
  for (let i = 0; i < L.length; i++) { const l = L[i], n = L[i + 1];
    if (n != null && /^[ \t]*[•·]([ \t]+[•·])*[ \t]*$/.test(l)) { const at = [...l].map((c, k) => /[•·]/.test(c) ? k : -1).filter(k => k >= 0), ch = [...n];
      /* (pdftotext's columns drift from the print's by a few: the nearest digit within six) */
      const hit = at.map(k => [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6].map(d => k + d).find(j => /\d/.test(ch[j] || '')));
      if (hit.every(j => j != null)) { hit.sort((a, b) => b - a).forEach(j => { ch[j] += '\u0307'; }); L[i + 1] = ch.join(''); continue; } }
    out.push(l); }
  return out.join('\n'); };
/* WORDS RUN TOGETHER (owner, 25 Dec: "gridbelow"; a scan of every OCR row found "thedrum", "waterin"): a token met once in the paper that
   is a joining word ("the", "below", ...) and a word the paper prints on its own at least twice is the two words. Only those joining words, so
   a word that only looks joined ("without", "income", "yourself") is never split; Latin and chemistry, never printed apart, are not either */
const GLUE_HEAD = ['the', 'and', 'from', 'that', 'this', 'their', 'which', 'below', 'above'], GLUE_TAIL = ['the', 'and', 'from', 'that', 'this', 'with', 'below', 'above'];
const unrun = t => { const n = {}; (String(t).match(/[A-Za-z]+/g) || []).forEach(w => { n[w] = (n[w] || 0) + 1; });
  const own = w => w.length >= 3 && (n[w] || 0) >= 2;
  return String(t).replace(/\b[a-z]{6,}\b/g, w => { if (n[w] !== 1) return w;
    const h = GLUE_HEAD.find(g => w.startsWith(g) && own(w.slice(g.length))); if (h) return h + ' ' + w.slice(h.length);
    const k = GLUE_TAIL.find(g => w.endsWith(g) && own(w.slice(0, -g.length))); return k ? w.slice(0, -k.length) + ' ' + k : w; }); };
/* A RIGHT-TO-LEFT PAPER'S DIRECTION MARKS (live, 27 Dec: AQA 7677 Biblical Hebrew, every line wrapped in U+202B/U+202A ... U+202C, so no
   question number ("0 3") was seen at a line's start and question 2 swallowed the paper to its end): the invisible bidi controls go */
const unbidi = t => String(t).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
  .replace(/\]\[(\d+ marks?)(?=\s|$)/gm, '[$1]').replace(/\)\((\d+)(?=\s|$)/gm, '($1)'); /* and a bracket an RTL run mirrored ("][5 marks": AQA 7677 2022 Q03, its marks unread; "(08" a page's number) set back */
const pdfText = file => {
  /* (its kept text gone stale since its fetch was skipped, as a paper found to print maths after its text was kept: 9FM0, AQA 8382; fetched now) */
  if (!fs.existsSync(file) && !keptFresh(file) && URL_OF.has(file) && !NOT_FETCHED.has(file) && !/#pages=/.test(URL_OF.get(file))) { try { FETCH.to(URL_OF.get(file), file); } catch (e) { notFetched(URL_OF.get(file), file, e); } }
  if (!fs.existsSync(file) && !keptFresh(file)) { const w = NOT_FETCHED.get(file);
    if (!unfetchedSaid.has(file)) { unfetchedSaid.add(file); console.log('::warning::' + path.basename(file) + ' was never fetched, so it is not read: ' + (w ? w.host + ', ' + w.why : 'no fetch was asked for it')); }
    return ''; }
  /* (a text kept before a later maths rule reads it again where its rows allow, maths or words (a words-read paper keeps its rows): an integral's limits, 29 Dec, tools/lib/paper-maths.js limits) */
  /* (and a kept maths text's Symbol letters the font map has since learned, its braces, read at every read (30 Dec: Edexcel 9MA0 June 2024's
     critical regions withheld for a lost glyph): the kept text's stamp is not the map's) */
  const lim = t => { if (t.startsWith(MATHS_MARK) || isMaths(file)) t = t.replace(/\uf07b/g, '{').replace(/\uf07d/g, '}'); return t.indexOf('\u222b') >= 0 ? MATHS.limits(t.split('\n')).join('\n') : t; };
  if (keptFresh(file)) return unrun(dotted(unbidi(lim(unmarked(fs.readFileSync(file + '.txt', 'utf8'))))));
  const src = mended(file);
  try { return unrun(dotted(unbidi(lim(pdfTextOf(file, src))))); } finally { if (src !== file) fs.rmSync(src, { force: true }); }
};
/* the pages (from 0) that hold a picture, from pdfimages -list: an image no thinner than one to five (a margin strip is not one) */
const picturedPages = list => new Set(String(list).split('\n').slice(2).map(l => l.trim().split(/\s+/)).filter(c => +c[3] > 0 && +c[4] > 0 && Math.min(+c[3], +c[4]) / Math.max(+c[3], +c[4]) >= 0.2).map(c => +c[0] - 1));
/* WORDS THE PAGE NEVER SHOWS (AQA 7367 June 2025 2: a draft's furniture, "7367.2 G4007 QP draft", and a whole earlier copy of its
   question 3 under a clip path, read by pdftotext into questions 3 and 8a): read from a copy without them, tools/unseen-text.py, the text
   PyMuPDF's own reading clips away that puts no ink on the page. tools/checks/unseen-text.js */
const UNSEEN_PY = path.join(ROOT, 'tools', 'unseen-text.py');
const unseenCopy = src => { if (/\.seen\.pdf$/.test(src)) return null; const out = src + '.seen.pdf';
  const r = require('child_process').spawnSync('python3', ['-P', '-W', 'ignore', UNSEEN_PY, src, out], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status || r.error || !fs.existsSync(out)) { fs.rmSync(out, { force: true }); return null; }
  return out; };
const pdfTextOf = (file, src) => {
  const shown = unseenCopy(src); if (shown) { try { return pdfTextOf(file, shown); } finally { fs.rmSync(shown, { force: true }); } }
  let t = PDFT.pdftotext(src, ['-layout']);
  /* (and its table brought to the margin, where a scheme's numbers are looked for: the lines set far in, on each page, by their least indent) */
  if (SET_IN([file, t], 90)) t = PDFT.pdftotext(src, ['-layout', '-x', '0', '-y', '0', '-W', '3000', '-H', '3000']);
  t = require('../lib/pdf-glyphs.js').unPrivate(t, src); /* a symbol font's characters kept (tools/lib/pdf-glyphs.js) */
  if (SET_IN([file, t])) t = t.split('\f').map(pg => { const hd = /^( {30,})Question\s+Working/m.exec(pg), deep = hd ? new RegExp('^\\s{' + (hd[1].length - 4) + ',}\\S') : /^\s{90,}\S/, L = pg.split('\n'), far = L.filter(l => deep.test(l));
    const m = Math.min(...far.map(l => l.match(/^\s*/)[0].length)); if (!far.length) return pg;
    /* (its heads dropped, and a fraction stacked in a cell, "37" over "1000", read as 37/1000: the lone number just under a number it ends with) */
    const D = L.map(l => (deep.test(l) ? l.slice(m) : l)).filter(l => !/^\s*(?:Paper \w+: \w+|Question\s+Working\s+Answer.*)\s*$/.test(l));
    /* (a line of lone numbers, each just under a number of the line above, or of the line before a short note between, "1 B1 1" / "oe" / "4 4") */
    for (let j = 1; j < D.length; j++) { if (!/^\s+(?:\d+|[a-z])(?:\s+(?:\d+|[a-z]))*\s*$/.test(D[j]) || !/\d/.test(D[j])) continue;
      const lows = [...D[j].matchAll(/\d+|\b[a-z]\b/g)], tok = l => [...D[l].matchAll(/\d+|\b[a-z]\b/g)].filter(x => !/[A-Z]$/.test(D[l].slice(0, x.index)));
      const near = (x, lo) => Math.abs(x.index + x[0].length - lo.index - lo[0].length) <= 3 || Math.abs(x.index - lo.index) <= 3;
      const ups = lows.map(lo => [j - 1, j - 2].filter(l => l >= 0).map(l => [l, tok(l).find(x => near(x, lo) && !/[\/]$/.test(D[l].slice(0, x.index)) && D[l][x.index + x[0].length] !== '/')]).find(([, x]) => x));
      if (!ups.every(Boolean)) continue;
      ups.map((u, k) => [u[0], u[1], lows[k]]).sort((p, q) => q[1].index - p[1].index).forEach(([l, u, lo]) => { D[l] = D[l].slice(0, u.index) + u[0] + '/' + lo[0] + D[l].slice(u.index + u[0].length); });
      D.splice(j, 1); j--; }
    return D.join('\n'); }).join('\f');
  /* (a paper of another subject that prints maths: read again from its mended copy, with its maths) */
  if (!isMaths(file) && (MATHS_PRINT.test(t) || MATHS_TITLE.test(t.slice(0, TITLE_SPAN)))) { mathsByPrint.add(pidOf(file)); const m = mended(file); if (m !== file) { try { return pdfTextOf(file, m); } finally { fs.rmSync(m, { force: true }); } } }
  const pages = t.split('\f');
  const seen = new Map(); pages.forEach(p => new Set(p.split('\n').map(l => l.trim()).filter(Boolean)).forEach(l => seen.set(l, (seen.get(l) || 0) + 1)));
  const own = p => words(p).split('\n').filter(l => l && (seen.get(l) || 0) < Math.max(3, pages.length / 2) && !/^[\[(]?\d{0,3}\s*marks?\]?$|^(?:either|or)$/i.test(l));
  /* (a page OCR reads is one that holds a picture of its print: an answer page of lines with only Pearson's margin strips, tall thin
     stencils, read as junk words, "SRS SRR KS ee vectes", 22 Dec; a page no image lister reads is read as before) */
  let pictured = null; try { pictured = picturedPages(execFileSync('pdfimages', ['-list', src], { encoding: 'utf8', maxBuffer: 1 << 26 })); } catch (e) { pictured = null; }
  const bare = pages.map((p, i) => i < pages.length - 1 && !own(p).length && (!pictured || pictured.has(i)));
  if (!bare.some(Boolean)) return keep(file, withMaths(file, t, src));
  const ocr = file + '.ocr2.txt'; if (fs.existsSync(ocr)) return keep(file, withMaths(file, fs.readFileSync(ocr, 'utf8'), src));
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'scan-'));
  try {
    const out = pages.map((p, i) => { if (!bare[i]) return p;
      execFileSync('pdftoppm', ['-r', '300', '-gray', '-png', '-f', String(i + 1), '-l', String(i + 1), '-singlefile', file, path.join(tmp, 'p')]);
      return execFileSync('tesseract', [path.join(tmp, 'p.png'), '-', '--psm', '6', '-c', 'preserve_interword_spaces=1'], { encoding: 'utf8', maxBuffer: 1 << 26, env: OCR_ENV() }); }).join('\f');
    return keep(file, withMaths(file, out, src)); /* whole or not at all: a run stopped mid-write leaves no half file */
  } catch (e) { return t; } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
};

/* THE MARKS A SCHEME STATES FOR A PART: "1m" in its marks column (the STA's), or the most an "Award 2 marks" / "Up to 3 marks" gives; 0 where it says none */
/* a scheme's text that is nothing but its question's words and its marks ("Explain and analyse three ways … [9 marks]") */
const echoN_ = v => String(v || '').toLowerCase().replace(/\[?\(?\d{1,2}\s*marks?\]?\)?/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const echoOnly = (t, q) => { const a = echoN_(t), b = echoN_(q); return !!a && !!b && b.length >= 12 && b.indexOf(a) !== -1; };
const opensWith = (t, q) => { const b = echoN_(q); return b.length >= 12 && echoN_(t).startsWith(b); }; /* its question restated at its head */
/* a scheme cell's mark codes and their furniture (M1 A1 B1ft dM1 E1*, AO refs 1.1b 2.2a, "(11 marks)", Total, oe/cao): a text of nothing else is no answer */
const MARK_CODE = /^(?:d?[MABEP]\d+(?:ft|\*)?|[MABEP]0|\d\.\d[a-z]?|total|oe|cao|awrt|isw)$/i;
const codesOnly = t => { const w = String(t || '').replace(/[([]\s*\d+\s*marks?\s*[)\]]/gi, ' ').replace(/[()[\]]/g, ' ').split(/\s+/).filter(Boolean); return w.length > 0 && w.every(x => MARK_CODE.test(x)) && /^d?[MABEP]\d/i.test(w[0]); }; /* (its first a mark code: "1.5  B1" is an answer, 1.5, and its mark) */
const schemeMarks = t => { const m = MARKS_SHORT_RE.exec(t), aw = [...String(t).matchAll(/\b(?:award|up to)\s+([1-9])\s+marks?\b/gi)].map(k => +k[1]);
  return m ? +m[1] : aw.length ? Math.max(...aw) : 0; };
/* THE QUESTIONS A KS1 MATHS SCHEME SETS UNDER "Aural questions" (read aloud; their pages pictures), in its reasoning paper's part, before "Written questions" */
const auralOf = t => { t = String(t); const from = t.search(/Paper 2: reasoning\s*$/m), sec = /Aural questions([\s\S]*?)(?:Written questions|$)/.exec(t.slice(Math.max(0, from))), out = new Set();
  if (sec) sec[1].split('\n').forEach(l => { const m = /^\s{0,3}(\d{1,2})[a-h]?\s{2,}/.exec(l); if (m) out.add(+m[1]); }); return out; };
/* A PART'S MARK SET ON THE NEXT PART'S FIRST LINE (the question's total already met): the part reading none takes the first of the two marks
   the part after it reads. `mine` the question's parts in order (each { id, marks }), `qText` each part's printed text by id. */
function markBesideNext(mine, qText) {
  const zero = mine.filter(g => !g.marks); if (zero.length !== 1) return;
  const z = zero[0], nx = mine[mine.indexOf(z) + 1], e = nx ? marksEach(qText.get(nx.id) || '') : [];
  if (e.length >= 2 && nx.marks === e.reduce((a, m) => a + m, 0)) { z.marks = e[0]; nx.marks -= e[0]; }
}
/* A SCHEME WHOSE TABLE HEADS EACH QUESTION "Qu 6   Scheme   Marks   AO" (Pearson A level, 15 Dec: 9MA0 June 2024 Paper 31's parts read under
   question 1): the number alone, its parts below it; and its Notes under each (the examiners' guidance to the parts above, "(c) B1 for 100")
   are no answer, dropped to the next question's head. A scheme with no such heads is as it was. tools/checks/ms-qu-heads.js */
const QU_PT = /^[ \t]*Qu[ \t]+Pt[ \t]{2,}Marking[ \t]+guidance\b/m;
const QU_HEAD = /^\f?[ \t]*Qu(?:estion)?\.?[ \t]+(\d{1,2})[ \t]{2,}Scheme\b.*$/gm;
function quHeads(t) { QU_HEAD.lastIndex = 0; if (!QU_HEAD.test(t)) return t; QU_HEAD.lastIndex = 0;
  return t.replace(/^[ \t]*Notes[ \t]*$[\s\S]*?(?=^\f?[ \t]*Qu(?:estion)?\.?[ \t]+\d{1,2}[ \t]{2,}Scheme\b|(?![\s\S]))/gm, '').replace(QU_HEAD, '$1'); }
/* A SCHEME READ BY CELLS: its source reads cells, and its table heads "Extra information", or "Marking guidance" for a paper a shape names. */
const cellTable = (t, cells, pid) => !!cells && (/Extra information/.test(t) || (/Marking guidance/.test(t) && !!MSF.shapeOf(cells, pid)));
/* A SCHEME TABLE'S FURNITURE IS NO ANSWER (owner, 27 Dec: Biblical Hebrew 7677's answers ended "Qu Accept Mark Notes", Sociology 7191's "Total Qu
   Marking guidance"): a line of nothing but a table's column heads, the scheme's running head ("MARK SCHEME – AS SOCIOLOGY – 7191/2 – JUNE
   2024"), and a section's heading left at a part's end ("Section B", "Topic B3 Health": the next question's) are dropped from each part's
   scheme text. tools/checks/ms-guidance-table.js */
const MS_HEAD_WORDS = /^(?:qu(?:estion)?\.?|part|accept|marks?|notes?|total|marking|guidance|answers?|extra|information|ao\d?|spec\.?|ref\.?|level|descriptors?|indicative|content|requirement|additional|comments?|guidance|and|\/)$/i;
const MS_RUNNING = /^\s*MARK SCHEME\s+[\u2013\u2014-]\s.*$/;
const MS_BAND = /^(\s*Level\s+\d+\s*:.*?\S)([ \t]{3,})(\d{1,2}(?:\s?[\u2013\u2014-]\s?\d{1,2})?)[ \t]*$/;
function schemeClean(t) {
  const L = String(t).split('\n').filter(l => !MS_RUNNING.test(l) && !(l.trim() && l.trim().split(/\s+/).every(w => MS_HEAD_WORDS.test(w)) && /\b(?:qu(?:estion)?|marks?|accept)\b/i.test(l)));
  /* A LEVEL'S MARK BAND PRINTED BESIDE ITS HEADING'S FIRST LINE (owner, 29 Dec: AQA History 8145 read "based on 3–4 their content"): the
     heading's wrapped words join it, the band after them. tools/checks/ms-guidance-table.js */
  for (let i = 0; i < L.length - 1; i++) { const m = MS_BAND.exec(L[i]); if (m && /^\s*[a-z(]/.test(L[i + 1]) && !/\S[ \t]{3,}\S/.test(L[i + 1].trim())) { L[i] = m[1] + ' ' + L[i + 1].trim() + m[2] + m[3]; L.splice(i + 1, 1); i--; } }
  let e = L.length; while (e > 1 && (!L[e - 1].trim() || L[e - 1].trim().split(/\s+/).every(w => MS_HEAD_WORDS.test(w)) || /^\s*(?:Section [A-Z]\b.*|Topic [A-Z]?\d+\b.*|\d{1,3})\s*$/.test(L[e - 1]))) e--;
  return L.slice(0, e).join('\n');
}
/* A PAPER, READ WHOLE: each answerable part with its place, marks, words (question paper) and answer (its mark scheme). A mark scheme sets
   its parts deeper in a table than a paper does, so its part labels are brought to the margin first; nothing else differs. */
const qpUrl = new Map(), insertUrl = new Map(); /* each paper's question paper address, as read() found it (its figures are cut from it: keyer), and its insert's (a resource booklet's figures, by caption) */
/* A SCHEME ROW'S NUMBER IS CENTRED IN ITS ROW (maths audit, 1 Jan: AQA 8300's "Q  Answer  Mark  Comments" table prints each question's number
   half way down its row, so the lines set above it were read as the question before's: June 2022 3H's 12(a) held 12(b)'s statements and
   "or 45", and "045" scored 2 of 2; Nov 2017 3H's 15 held 16's "36"): under that table's head, a row runs from the line after the head (or
   after the gap that ends the row before, two blank lines or more) to the gap after its number; the lines above its number are moved to
   just under it, so the number heads its own row. A number counts only in order (the one before, or the next two), never a figure in the working. Only in a
   scheme with that head. tools/checks/ms-centred-row.js */
/* a number set a little in from the margin, brought to it (a scheme's lines, before its parts are read) */
const MS_INDENT = /^\f?[ \t]{1,8}(?=\d)/gm;
const ROW_HEAD = /^\s*(?:Q|Qu|Question)\s{2,}Answer\s{2,}Marks?\s{2,}Comments?\s*$/;
const ROW_LABEL = /^(\f?[ \t]{0,12})(\d{1,2})((?:[a-h](?:[ivx]{1,4})?)?(?:\s?\([a-z]{1,4}\))*(?:\s+cont(?:inued)?)?)(?=\s{2,}\S|\s*$)/;
function centredRows(lines, cells) {
  if (!lines.some(l => ROW_HEAD.test(l))) return lines;
  const out = []; let held = null, inRow = false, blanks = 0, last = 0, qEnd = 0, cols = null, row = null;
  /* (each row's own lines as printed, its columns with them, kept in `cells` by its place, "12a": rowCellKey reads them; lines after its
     gap that no number below takes, the page's or table's end come first, are its own too) */
  const keep = t => { if (row) row.lines.push(t); };
  /* (nor a page's number, set at the left on an even page over the page's running head, "MARK SCHEME – GCSE MATHEMATICS") */
  const pageNo = i => { for (let k = i + 1; k < Math.min(lines.length, i + 4); k++) if (lines[k].trim()) return /^\s*MARK SCHEME\b/.test(lines[k]); return false; };
  lines.forEach((l, i) => {
    /* (a page's running head starts a new run of rows, as the table's head does: a row never takes the page number or head above it) */
    if (held && /^\f?\s*MARK SCHEME\s+[\u2013-]/.test(l)) { if (row) row.lines.push(...held); out.push(...held, l); held = []; inRow = false; row = null; return; }
    if (ROW_HEAD.test(l)) { if (held) { if (row) row.lines.push(...held); out.push(...held); } held = []; inRow = false; row = null; cols = { mark: l.search(/Marks?\b/), com: l.search(/Comments?\b/) }; qEnd = Math.max(6, /\S+/.exec(l).index + /\S+/.exec(l)[0].length); out.push(l); return; }
    const m = ROW_LABEL.exec(l), n = m ? +m[2] : 0;
    /* (in the head's Q column, no further right than its word's end: a number set under Answer, "       5   B1", "           26   B1", is an
       answer; and the first row is the paper's first question) */
    if (m && held && m[1].replace(/\f/g, '').length <= qEnd && !pageNo(i) && n >= Math.max(1, last) && n <= (last ? last + 2 : 2)) { last = n;
      /* (the number alone on its line, over its row, its bare letter bracketed as the reader reads a part alone: "5a" is "5(a)") */
      const lab = m[1] + m[2] + m[3].replace(/^([a-h])([ivx]*)/, (x, a, r) => '(' + a + ')' + (r ? '(' + r + ')' : '')), f = held.findIndex(h => h.trim());
      /* (its answer lines, "12   A1", "26   B1", set past where a deep two-digit number is read as a question) */
      const deep = t => (/^\s{0,16}\d/.test(t) ? ' '.repeat(17) + t.trimStart() : t), rest = deep(l.slice(0, m[0].length).replace(/\S/g, ' ') + l.slice(m[0].length));
      if (f < 0) out.push(...held, l); else out.push(...held.slice(0, f), lab, ...held.slice(f).map(deep), rest);
      const place = m[2] + m[3].replace(/\s*cont(?:inued)?$/, '').replace(/[()\s]/g, '');
      if (cells && cols) { row = cells.get(place) || { cols, lines: [] }; if (!cells.has(place)) cells.set(place, row); row.lines.push(...held, l.slice(0, m[0].length).replace(/\S/g, ' ') + l.slice(m[0].length)); }
      held = []; inRow = true; blanks = 0; return; }
    /* (a row ends at the gap after its number, two blank lines or more: what comes next waits for the number centred on it) */
    if (inRow) { blanks = l.trim() ? 0 : blanks + 1; if (blanks >= 2) inRow = false; else keep(l); out.push(l); return; }
    if (held) held.push(l); else out.push(l);
  });
  if (held) out.push(...held);
  lines.splice(0, lines.length, ...out); return lines;
}
/* A ROW'S KEY IS ITS ANSWER LINE, ITS MARK CODES TAKEN OFF ONLY WHERE THEY ADD UP TO THE PART'S MARKS (maths audit, 1 Jan: AQA 8300 keys held the
   row whole, "10      B1" marked nothing (7a's 10 scored 0) and a working line "or 45" marked 12(a) right for "045"): in a scheme under the
   "Q  Answer  Mark  Comments" head, the row's first method (before "Alternative method 2" and "Additional Guidance") is read for its Mark
   column's codes (M1, A1ft, B2, M1dep; never one after SC, "for", "eg" or "dep on 2nd", nor one followed by "for"); where they add up to the part's marks,
   the key is the Answer column of the row's last A or B line (the line above, where the code stands alone), its codes and comments gone;
   where they do not, the row is not its part's, or not read whole, and the key is withheld (never a wrong score); a row whose codes add up but whose answer line reads no clean key ("Correct explanation", a drawn answer) keeps its row as read. tools/checks/ms-centred-row.js */
/* (what both readers share: a part answer's marks as a scheme prints them, the guidance that ends a method, and a fragment that is no key) */
const ROW_MARK_RE = /(?<![A-Za-z0-9])((?:[MABP][1-9](?:dep|ft)?)+)(?![A-Za-z0-9])/, GUIDANCE_RE = /^\s*Additional Guidance\b/i;
const markSum = c => [...c.matchAll(/[MABP]([1-9])/g)].reduce((t, k) => t + +k[1], 0), answerMark = c => /^[AB]/.test(c.replace(/^(?:[MP][1-9](?:dep|ft)?)+/, ''));
const unclosed = t => (t.match(/[([]/g) || []).length !== (t.match(/[)\]]/g) || []).length;
const ROW_CODE = new RegExp(ROW_MARK_RE.source, 'g');
const notKey = t => !t || /^(?:or|and|eg|oe|Q|[-\u2212–])$/i.test(t) || /(?:\bor|\band|\beg|=|\+|[-\u2212–×÷])$/.test(t) || /^(?:or|and)\b/i.test(t) || unclosed(t) || /^(?:Correct|Any|One|Two|All|Fully|Valid|Complete|Ignore|Allow|Do not|Condone|Must|Accept|Shows?|States?|Explanation)\b/i.test(t);
function rowKey(text, marks, opt) {
  const first = String(text || '').split(new RegExp(GUIDANCE_RE.source, 'im'))[0].split(/^\s*(?:\d{1,2}(?:\s?\([a-z]{1,4}\))*\s+(?:cont\s+)?)?Alternative method\s*\d+\b.*$/im).filter(t => /[MAB][1-9]/.test(t))[0] || '';
  const L = first.split('\n'); let sum = 0, key = null, whole = null, done = false;
  const textAt = (i, at) => { let t = L[i].slice(0, at).trim(), j = i; /* (the code alone on its line: the Answer line above it) */
    while (!t && j > 0) { j--; ROW_CODE.lastIndex = 0; const c = ROW_CODE.exec(L[j]); t = (c ? L[j].slice(0, c.index) : L[j]).trim(); }
    return t.replace(/\s{2,}.*$/, '').replace(/\s+oe$/, '').trim(); };
  L.forEach((l, i) => { const found = []; ROW_CODE.lastIndex = 0; let m;
    while ((m = ROW_CODE.exec(l))) if (!/\b(?:SC|for|eg|by|with|then|scores?|award(?:ed)?|on|implies|oe|to|their|the|both|first|second|third|previous|is|and|\d(?:st|nd|rd|th)) ?$/i.test(l.slice(0, m.index)) && !/^\s*(?:for|only|awarded|scored)\b/i.test(l.slice(m.index + m[0].length))) found.push([m[1], m.index]);
    /* (the Mark column holds one code a line: a second on it, "M1dep   M3  1.2/0.9", is the Comments column's) */
    /* (a method's marks complete at its answer line end it: a second method set after it with no "Alternative method" heading is not added) */
    if (done) return;
    found.slice(0, 1).forEach(([c, at]) => { sum += markSum(c);
      if (answerMark(c)) { key = textAt(i, at); if (sum === +marks) done = true; }
      /* (a B mark worth the whole part, its lesser marks beside it for part answers: "B3", then "B2 …", "B1 …") */
      if (whole == null && /^B[1-9](?:ft)?$/.test(c) && +c[1] === +marks) whole = textAt(i, at); }); });
  const fit = +marks > 0 && (sum === +marks || whole != null);
  if (opt === 'fit') return fit;
  if (opt === 'sum') return sum;
  const k = +marks > 0 && sum === +marks && key ? key : whole || '';
  /* (a fragment is no key: a joining word, a sign, an unclosed bracket or equation, or the scheme's own guidance, "Correct explanation") */
  return notKey(k) ? '' : k;
}
/* A ROW'S KEY READ BY ITS COLUMNS (maths audit, 1 Jan: a row kept as read marked its part answer right: AQA 8300 Nov 2022 2F 24a's "61.5",
   the B1 value in its Comments column, scored 2 of 2; "Milk", one cell of 11a's three, was its key): the row's lines as printed, under its
   head's Answer, Mark and Comments columns. A mark counts only where it stands first in the Mark column (a maths marker's text, "⟦f:3␟12⟧",
   counted at its printed width); one in the Comments column ("B1 one correct value") is a lesser mark, never added. The first method is
   read to its "Additional Guidance" or "Alternative method 2", and ends at the answer line that completes its marks (a second method set
   after it unheaded is not added). Where its marks make the part's, the key is that A or B line's Answer column, or the one Answer line
   beside it where the mark stands alone (the cell's line above or below, none other between); else none. tools/checks/ms-centred-row.js */
const MARKER_W = t => t.replace(/⟦[a-z]:([^⟦⟧]*)⟧/g, (x, b) => { const p = b.split('\u241f'); return ' '.repeat(Math.max(...p.map(y => y.length))); });
function rowCellKey(row, marks, out) {
  out = out || {};
  if (!row || !row.cols || !(row.cols.mark > 0) || !(+marks > 0)) return '';
  const lo = row.cols.mark - 14, L = [];
  for (const l of row.lines) { if (GUIDANCE_RE.test(l) || (L.some(x => x.code) && /Alternative method\s*[2-9]/i.test(l))) break;
    const w = MARKER_W(l), m = ROW_MARK_RE.exec(w.slice(Math.max(0, lo)));
    const at = m ? m.index + Math.max(0, lo) : -1, code = m && /(?:^|\s{2})$/.test(w.slice(0, at)) ? m[1] : null; /* (set apart from the answer before it by a column's gap) */
    /* (the Answer column: what is printed left of the Mark column, its maths kept as written) */
    let cut = l.length, vis = 0; for (let k = 0; k < l.length; k++) { if (code ? vis >= at : vis >= lo + 6) { cut = k; break; } const mk = /^⟦[a-z]:([^⟦⟧]*)⟧/.exec(l.slice(k)); if (mk) { vis += Math.max(...mk[1].split('\u241f').map(y => y.length)); k += mk[0].length - 1; } else vis++; }
    L.push({ code, at, text: l.slice(0, cut).trim(), blank: !l.trim() }); }
  /* (the Mark column is the row's leftmost marks; a mark further right is the Comments column's lesser mark, "B1 61.4656 or 61.5") */
  const markX = Math.min(...L.filter(x => x.code).map(x => x.at)); L.forEach(x => { if (x.code && x.at > markX + 6) x.code = null; });
  let sum = 0, key = null, alt = []; const cells = [];
  for (let i = 0; i < L.length; i++) { const c = L[i].code; if (!c) continue;
    sum += markSum(c);
    if (answerMark(c)) {
      /* (its answer is its cell: the Answer lines touching its mark's line, up and down to a blank line or another mark; one answer, and
         its "or" lines its alternatives; a cell of two answers or more, a table's "Flour / Eggs / Milk", is no one key) */
      let u = i, d = i; while (u > 0 && !L[u - 1].blank && !L[u - 1].code) u--; while (d + 1 < L.length && !L[d + 1].blank && !L[d + 1].code) d++;
      const cell = L.slice(u, d + 1).map(x => x.text).filter(Boolean), main = cell.filter(t => !/^or\b/i.test(t)); cells.push(...cell);
      key = main.length === 1 ? main[0].replace(/\s+oe$/, '').trim() : ''; alt = cell.filter(t => /^or\b/i.test(t)).map(t => t.replace(/^or\s+/i, '').replace(/\s+oe$/, '').trim());
      if (sum === +marks) break; }
    if (sum > +marks) return ''; }
  out.fit = sum === +marks; out.cells = cells;
  const k = sum === +marks ? key : '';
  if (notKey(k)) return '';
  out.alts = alt.filter(t => !notKey(t) && !/\bor\b/.test(t));
  return k;
}
async function read(chain, pid, opt) {
  const qp = chain.papers.find(x => x.paper_id === pid && x.role === 'qp');
  if (qp) qpUrl.set(pid, qp.url);
  { const ins = chain.papers.find(x => x.paper_id === pid && x.role === 'insert'); if (ins) insertUrl.set(pid, ins.url); }
  let ms = chain.papers.find(x => x.paper_id === pid && x.role === 'ms');
  if (!qp) return null;
  /* a scheme shared by a paper's variants stands only where its own text names this variant (else none: never a key from another paper) */
  if (ms && ms.variant && !require('../lib/sources.js').namesVariant(pdfText(await fetchTo(ms.url, path.join(CACHE, pid + '.ms.pdf'))), ms.variant)) ms = null;
  /* a worksheet's text as its layout says it prints (data/settings/sources.json `text`: its cover dropped, "1." numbers as "1") */
  /* (the source's own rules where the sheet's list entry predates them: a held sheet is read again by today's layout) */
  const sheetSrc = /^W-([A-Z0-9]+)-/.exec(pid), layoutText = sheetSrc ? (((SOURCES = SOURCES || require('../lib/sources.js').load()).byId(sheetSrc[1]) || {}).text || []) : [];
  const sheetText = t => ((qp.sheet || {}).text || layoutText).reduce((s, r) => s.replace(new RegExp(r.from, 'gm'), r.to), t);
  /* A PAPER SET IN COLUMNS (its source's read.layout "columns": OBMEP's): read by position, its key a letter a question (tools/lib/columns-paper.js) */
  if (readOf(pid).layout === 'columns') { const qpPdf = await fetchTo(qp.url, path.join(CACHE, pid + '.pdf')), msPdf = ms ? await fetchTo(ms.url, path.join(CACHE, pid + '.ms.pdf')) : null;
    return require('../lib/columns-paper.js').read(qpPdf, msPdf, pid, readOf(pid)); }
  const qpText = sheetText(await hebrewLaid(qp.url, path.join(CACHE, pid + '.pdf')));
  let q = parts(qpText, pid);
  q = stopRead(qpText, pid, q);
  /* AN OLD STA PAPER whose numbers read as a few parts (or none): read by its margin codes instead, when they read more */
  const margin = readOf(pid).margin ? marginParts(qpText, pid) : [];
  /* (or where its margin reads whole, no number skipped and its marks the paper's total, and its numbers do not) */
  const pageTotal = EXTRACT.pageTotal(qpText) || knownTotal(pid);
  const sumOf = r => r.filter(x => !x.id.startsWith('S-')).reduce((t, x) => t + (x.marks != null ? x.marks : marksOf(x.text)), 0);
  if (margin.length >= 6 && (q.filter(x => !x.id.startsWith('S-')).length < 6 || (!margin.gap && pageTotal && sumOf(margin) === pageTotal && sumOf(q) !== pageTotal))) q = margin;
  /* A SOURCE WHOSE PARTS ARE ITS ANSWER BOXES (`read.boxes`: the STA prints no part letters; a question with two answer boxes, each with its own
     "1 mark", is parts a and b, as every held STA set is cut; after the margin's read, which a question run on would hide) */
  if (readOf(pid).boxes && !(opt && opt.noBoxes)) q = boxParts(q);
  const qText = new Map(q.map(x => [x.id, x.text]));
  /* a mark scheme opens with numbered guidance before its answers: the answers are the run, from a line numbered 1 (or "1."), that reads most of the paper's parts */
  let a = [], runs = [], msLines = []; const rowCells = new Map();
  const whole = q.length > 0 && q.every(x => !x.part);
  const norm = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), qWords = new Map(q.map(x => [placeOf(x.q, x.part), x.text]));
  /* a run's worth: the paper's own parts it reads (a numbered guidance list reads none of them), then its length */
  /* (a part counts where it reads words: a summary table of numbers and marks before the answers, "1   1", reads none) */
  const qPlaces = new Set(q.map(x => placeOf(x.q, x.part))), score = r => new Set(r.filter(x => /[A-Za-z]{2}/.test(x.text)).map(x => placeOf(x.q, x.part)).filter(p => qPlaces.has(p))).size + r.length / 1e4;
  if (ms) {
    /* a scheme that heads each answer "Question 5" and prints no boxed numbers (AQA English Literature): the number alone */
    const msRaw = centredRows(ownPaperOf(await hebrewLaid(ms.url, path.join(CACHE, pid + '.ms.pdf')), pid).split('\n'), rowCells).join('\n') /* (a scheme holding Hebrew read by position too, its words whole: 28 Dec, 7677's "לְ קַ דֵּ ש") */, boxedMs = /^\s{0,8}0\s?[1-9]\b/m.test(msRaw);
    const lines = (boxedMs ? msRaw : quHeads(msRaw).replace(/^[ \t]*Question[ \t]+(\d{1,2}(?:\.\d)?)[ \t]*$/gm, '$1')).replace(/^[ \t]{15,60}(?=\([a-z]{1,4}\)|[a-h]\)[ \t]{2,}[A-Z])/gm, '      ') /* ("b)   Copy the information", STA KS2 2008 Reading, too) */.replace(MS_INDENT, '')
      /* a two-digit question set deeper than its fellows ("         10    Identify", AQA 8182) is brought to the margin too */
      .replace(/^[ \t]{9,16}(?=\d\d?[ \t]{2,}[A-Z‘'“])/gm, '')
      /* (and a "Question   Requirement   Mark" table's numbers, set deep under its Question column, "                     5a   £50   1m", STA KS2 2008
         maths: none read; only in a scheme with that table. tools/checks/ms-own-paper.js) */
      .replace(/^[ \t]{17,30}(?=\d{1,2}[a-h]?[ \t]{2,}\S)/gm, m => (/^[ \t]*Question[ \t]+Requirement\b/m.test(msRaw) ? '' : m))
      /* (and a scheme that sets every number so, with its full stop: STA KS2 2008 Reading's "           9.   Citronella said:", where no part was
         read at all, its answers placed by repeated lines and 9 and 27b left empty. tools/checks/ms-deep-dot.js) */
      .replace(/^[ \t]{9,16}(?=\d\d?\.(?:[ \t]{2,}[A-Z‘'“]|[ \t]*$))/gm, '') /* ("27." alone over its parts a) and b) too) */
      /* a boxed number and its part set apart in a table ("01      1   Outline", AQA 7037): the part "01.1" */
      .replace(/^(0\d)[ \t]{2,8}(\d{1,2})(?=[ \t]{2,}[A-Za-z‘'“\u2022])/gm, '$1.$2')
      /* (and a question of 10 and over so, in a scheme that boxes its numbers, "10    1     One mark for correct region", AQA 7447: its parts read into the question) */
      .replace(/^([1-9]\d)[ \t]{2,8}(\d{1,2})(?=[ \t]{2,}[A-Za-z‘'“\u2022])/gm, (m, q, p) => (boxedMs ? q + '.' + p : m)) /* (or its answer a point, "02    1     • energy per unit area", AQA 7447: every bulleted part read into its question, no key; 1 Jan) */
      /* (set wider under a "Qu   Pt   Marking guidance" head: AQA 8035 Nov 2020 Paper 1's "01          1    Which one…", its 1.1, 1.3, 1.4 and
         3.1 to 3.4 read with no scheme; paper walk, 31 Dec. tools/checks/ms-qu-pt.js) */
      .replace(/^(0\d)[ \t]{9,14}(\d{1,2})(?=[ \t]{2,}[A-Za-z‘'“\u2022])/gm, (m, q, p) => (QU_PT.test(msRaw) ? q + '.' + p : m))
      /* (a shape's `partLine`, AQA 8525's "Question | Part | Marking guidance" table sets them wider, and its 10 and over unboxed: "01         1      Mark is for AO2") */
      .replace(new RegExp(((MSF.shapeOf(readOf(pid).cells, pid) || {}).partLine || {}).source || '(?!)', 'gm'), '$1.$2')
      /* a page's number alone on its last line, the page break next (paper walk, 31 Dec: AQA 7152 June 2023 Paper 2's page "4" over the next
         page's "01" read as part 4, its scheme part 1's): never a part. tools/checks/ms-page-number.js */
      .replace(/^[ \t]*\d{1,3}[ \t]*\n(?=\f)/gm, '')
      /* a level grid's row, its level then its marks ("5       21-25     •  Detailed", AQA 7152 June 2023 Paper 2): its level is never a part */
      .replace(/^([ \t]*)\d(?=[ \t]{2,}\d{1,2}[ \t]*[-\u2013][ \t]*\d{1,2}[ \t]{2,})/gm, '$1 ')
      /* a number and its part printed together ("35a   Read the paragraph", STA): the number, then the part */
      .replace(/^([ \t]{0,3}[1-9]\d?)([a-h])(?=[ \t]{2,}\S)/gm, '$1 $2').split('\n');
    lines.forEach((l, i) => { if (/^\s{0,3}(?:0\s{0,6})?1(?!\d|\.\s{0,4}\d)/.test(l) || /^\s{0,3}(?:0\s{0,6})?1\s{0,4}\.\s{0,4}1(?!\d)/.test(l)) { [false, true] /* ("3." numbers tried on any paper, its parts or not: STA KS2 2008 Reading has 24a and 27b; the restating test below decides) */.forEach(dot => { const r = parts(lines.slice(i).join('\n'), pid, true, dot);
      /* a run read with "3." numbers stands only where each part restates its question, most of its words (a guidance list "1. Refer to ..." does not) */
      if (dot && !r.filter(x => qPlaces.has(placeOf(x.q, x.part))).every(x => { const L0 = x.text.split('\n'), long = t => norm(t).split(' ').filter(t => t.length > 2).length, f = norm(L0.slice(0, long(L0[0]) < 3 ? 2 : 1).join(' ')); /* (a first line of under three words, "Citronella said:", read with the next) */ const w = f.split(' ').filter(t => t.length > 2), qw = new Set(norm(qWords.get(placeOf(x.q, x.part)) || '').split(' ')); return w.length >= 3 && w.filter(t => qw.has(t)).length >= 0.6 * w.length; })) return;
      runs.push(r); if (score(r) > score(a)) a = r; }); } });
    /* a mark scheme that starts its numbers again (OCR's "1 a" ... "6 a", then "1 b" ... "6 b") reads its other parts in a later run:
       a part with a letter or a dot that the longest run lacks is taken from the run that reads it */
    const have = new Set(a.map(x => placeOf(x.q, x.part)));
    runs.forEach(r => { if (r === a) return; r.forEach(x => { const p = placeOf(x.q, x.part); if (/[a-z.]/.test(p) && !have.has(p)) { have.add(p); a.push(x); } }); });
    /* A PART THE SCHEME LISTS TWICE, FIRST AS ITS QUESTION ALONE (paper walk, 31 Dec: AQA 7152 Nov 2020 Paper 1 prints 01-03 together above one
       level grid, then each again over its indicative content; the first run read "01" as its question and nothing more, so its Mark scheme
       showed the question itself): a part whose scheme is only its question's words (and its marks) takes its text from a later run that reads
       more under its own restated question. tools/checks/ms-echo-later.js */
    a.forEach((x, k) => { if (!echoOnly(x.text, qWords.get(placeOf(x.q, x.part)))) return; const p = placeOf(x.q, x.part);
      const alt = runs.map(r => r.find(y => placeOf(y.q, y.part) === p)).find(y => y && !echoOnly(y.text, qWords.get(p)) && opensWith(y.text, qWords.get(p))); /* (one that restates the question, then reads on: never a level grid's "1   1–3" read as part 1) */ if (alt) a[k] = alt; });
    msLines = lines;
  }
  a.forEach(x => { x.text = schemeClean(x.text); });
  const answers = new Map(a.map(x => [placeOf(x.q, x.part), words(x.text)]));
  const schemeText = new Map(a.map(x => [placeOf(x.q, x.part), x.text]));
  /* AN STA PAPER WHOSE NUMBERS ARE DRAWN, NOT PRINTED (KS1 maths: a number in a black box, many questions pictures read aloud): where its own
     numbers read as a few parts, its mark scheme's numbered run is the paper's parts -- each with the marks the scheme gives it ("1m", "2m")
     -- when every one has its marks and they make the test's known total; each part's words are the paper's lines from its number at the
     left edge to the next number found. A question the scheme sets under "Aural questions" that prints no words is said to be read aloud;
     any other part with no words leaves the paper unread (never a short or wrong paper). */
  if (readOf(pid).drawn && q.filter(x => !x.id.startsWith('S-')).length < 6 && a.length >= 6 && knownTotal(pid)) {
    const mk = t => { const m = MARKS_SHORT_RE.exec(t); return m ? +m[1] : 0; };
    /* (a part whose run read the guidance's "1" in its place takes the marks on the scheme's last line numbered as it is: the paper's own, after the guidance) */
    const lineOf = x => { const re = new RegExp('^\\s{0,3}' + x.q + '\\s?' + (x.part || '') + '\\s{2,}'); let k = -1; msLines.forEach((l, i) => { if (re.test(l) && mk(l)) k = i; }); return k; };
    const mkLine = x => { const k = lineOf(x); return k < 0 ? 0 : mk(msLines[k]); };
    /* (and its answer is the scheme's lines from that line to the next numbered one, so a guidance line read as "1" is never an answer) */
    a.forEach(x => { const k = lineOf(x); if (k < 0) return; let e = k + 1; while (e < msLines.length && !/^\s{0,3}(?:\d{1,2}\s?[a-h]?|P)\s{2,}\S|^\s*\d{1,2}\.\s+(?:Mark schemes|Example)/.test(msLines[e])) e++;
      answers.set(placeOf(x.q, x.part), words(msLines.slice(k, e).filter(l => !/key stage \d .*mark schemes\s*$|^\s*Qu\.\s+Requirement/i.test(l)).join('\n').replace(/^\s{0,3}\d{1,2}\s?[a-h]?/, ''))); });
    const ms = a.filter(x => !x.id.startsWith('S-')).map(x => ({ q: x.q, part: x.part, id: x.id, marks: mkLine(x) || mk(x.text) }));
    if (ms.every(x => x.marks) && ms.reduce((t, x) => t + x.marks, 0) === knownTotal(pid)) {
      const L = pageLeft(qpText).split('\n'), nums = [...new Set(ms.map(x => +x.q))], at = new Map(); let from = 0;
      nums.forEach(n => { const re = new RegExp('^\\s{0,6}' + n + '(?:\\s*$|\\s{2,}(?=\\S))'); for (let i = from; i < L.length; i++) if (re.test(L[i])) { at.set(n, i); from = i + 1; break; } });
      const found = [...at.entries()].sort((x, y) => x[1] - y[1]);
      const textOf = n => { const k = found.findIndex(e => e[0] === n); if (k < 0) return ''; const end = k + 1 < found.length ? found[k + 1][1] : L.length;
        return L.slice(found[k][1], end).join('\n').replace(new RegExp('^\\s{0,6}' + n), '').split(/^\s*END OF TEST\b/im)[0]; };
      q = ms.map(x => ({ q: x.q, part: x.part, id: x.id, text: textOf(+x.q), marks: x.marks }));
      q.forEach(x => qText.set(x.id, x.text)); q.fromScheme = true;
    }
  }
  /* AN AQA TABLE (science: Answers | Extra information | Mark | AO / Spec. Ref.; computer science 8525: Question | Part | Marking guidance | Total
     marks, whose page text once became whole keys): each cell read by the one cell reader (tools/lib/ms-flow.js),
     its key taken only where it is sure, its "allow" notes as alternatives; any other cell gives no key (the row keeps what it holds, and an
     unkeyed one says "Can not be marked yet"), never the table's columns run together as a key */
  /* (a "Marking guidance" table is a cell table only for a paper a shape names, 8525: AQA Sociology 7191 heads its essay scheme "Qu  Marking
     guidance" too, and read as cells it lost every answer to the words-placed reading below, 02 holding 03's guidance; owner, 27 Dec.
     tools/checks/ms-guidance-table.js) */
  const aqaTable = cellTable(msLines.join('\n'), readOf(pid).cells /* a board whose source reads its scheme by cells (settings.json contentSources read.cells) */, pid) /* Extra information, or Marking guidance where shaped */, accepts = new Map(), cellRead = new Set();
  const shape = aqaTable ? MSF.shapeOf(readOf(pid).cells, pid) : null, csKey = new Map();
  if (aqaTable) a.forEach(x => { const p = placeOf(x.q, x.part), qw = words(qWords.get(p) || ''), mk = (q.find(y => placeOf(y.q, y.part) === p) || {}).marks;
    const tick = /\btick\b/i.test(qw), opts = ' ' + norm(qw.split(/\btick\b/i).pop()) + ' ', inQ = tick ? k => opts.includes(' ' + norm(k) + ' ') : null;
    const K = MSF.keyOf(MSF.rowsOfLayout(x.text), mk != null ? mk : marksOf(qWords.get(p) || ''), inQ, shape);
    cellRead.add(p); if (K && shape) csKey.set(p, K.answer); if (K) { answers.set(p, K.answer); if (K.accept) accepts.set(p, K.accept); } else answers.delete(p); });
  /* A PART THAT HOLDS A LATER QUESTION (owner, 13 Dec: never a wrong score): its marks are unknown, never the sum of what it swallowed; the
     paper is not made, and a held row of it has its marks emptied (judge) */
  /* AN ANSWER THAT IS ONLY THE SCHEME'S MARK CODES ("B1  1.1b\n( 11 marks)": Pearson 9MA0 June 2024 Paper 31 6f, its answer's words lost to the
     read): no key, so "can not be marked yet", never the codes taken for the answer. tools/checks/ms-codes-only.js */
  const keyOrNone = t => codesOnly(t) ? '' : t;
  const got = q.filter(x => !x.id.startsWith('S-')).map(x => ({ place: placeOf(x.q, x.part), id: x.id, swallowed: swallowed(x.text, x.q), marks: swallowed(x.text, x.q) ? null : x.marks != null ? x.marks : marksOf(x.text), sure: !swallowed(x.text, x.q) && sure(x.text), words: words(x.text), answer: keyOrNone(answers.get(placeOf(x.q, x.part)) || ''), accept: [accepts.get(placeOf(x.q, x.part)) || ''].concat(ftRules(schemeText.get(placeOf(x.q, x.part)) || '', x.part)).filter(Boolean).join(' | '), read: cellRead.has(placeOf(x.q, x.part)) }));
  /* A QUESTION'S PRINTED TOTAL ("(Total for Question 3 is 2 marks)", Pearson): a question of one part that prints no marks of its own
     takes its total; a question whose one unmarked part reads no marks takes what its total leaves after the others */
  const tot = {}; q.forEach(x => { const m = /\(Total for Question (\d+) (?:is|=) (\d+) marks?\)?/i.exec(x.text); if (m && m[1] === String(+x.q)) tot[x.q] = +m[2]; });
  const qs = q.filter(x => !x.id.startsWith('S-')), qOf = new Map(got.map((g, i) => [g, qs[i].q]));
  Object.keys(tot).forEach(n => { const mine = got.filter(g => qOf.get(g) === n); if (!mine.length) return;
    /* (a question of one part is worth its total, whatever stray bracket a line of it ends in) */
    if (mine.length === 1) { mine[0].marks = tot[n]; return; }
    /* (parts none of which prints marks, "Find (i) ... (ii) ..." under one total, are one question: read whole, under the question's own id) */
    if (mine.every(g => !g.marks)) { const one = Object.assign({}, mine[0], { place: String(+n), id: mine[0].id.slice(0, mine[0].id.lastIndexOf('-') + 1) + (+n), marks: tot[n],
      words: mine.map(g => g.words).filter(Boolean).join('\n'), answer: mine.map(g => g.answer).filter(Boolean).join('\n') });
      got.splice(got.indexOf(mine[0]), mine.length, one); return; }
    const zero = mine.filter(g => !g.marks); if (zero.length !== 1) return; const rest = tot[n] - mine.reduce((a, g) => a + (g.marks || 0), 0); if (rest > 0) { zero[0].marks = rest; return; }
    /* A PART'S MARK SET ON THE NEXT PART'S FIRST LINE ("(b) Find y.      (2)": (a)'s mark, printed beside (b)'s label): where the total is met, one part
       reads none and the part after it reads two marks, the first is the part before's */
    if (!rest) markBesideNext(mine, qText); });
  /* A QUESTION OFFERED AS ANOTHER'S ALTERNATIVE ("EITHER … 5 … (Total for Question 5 = 40 marks) OR 6 …", Pearson 1EN0's writing, 1 Jan: both
     counted, every paper 40 marks over its printed total, none made): a whole question after one whose words end in "OR", worth the same, is
     its alternative (`alt`), counted once in the paper's total (partsTotal) */
  { const qs0 = q.filter(x => !x.id.startsWith('S-')); got.forEach((g, i) => { if (i && qs0[i] && !qs0[i].part && !qs0[i - 1].part && /\n\s*OR\s*$/.test(qs0[i - 1].text) && +g.marks > 0 && +g.marks === +(got[i - 1].marks) ) g.alt = true; }); }
  /* (and a choice the paper states, "Answer EITHER Question 4 OR Question 5", "EITHER Question 4(c)(i) OR Question 4(c)(ii)", Pearson 1HI0, 1 Jan:
     45 papers read at twice their printed total): the second option, with every part under it, is the first's alternative, where the two are
     worth the same (choiceAlts) */
  choiceAlts(qpText, got); sectionAlts(qpText, got);
  /* THE ONE EXTRACTOR (tools/lib/extract.js): the paper's facts once (kept beside its text, never on each question), each answer's method marks and notes */
  /* A PART WHOSE PRINTED MARK THE PAPER LOST (a box drawn round "1", leaving "mark" alone: STA) takes the marks its scheme states for it:
     "1m" closing a line, or the most an "Award 2 marks" / "Up to 3 marks" gives; never a figure guessed where the scheme says none */
  /* (a question the scheme sets under "Aural questions", its words spoken and its page a picture, is said to be read aloud) */
  if (readOf(pid).aural && msLines.length) { const aural = auralOf(msLines.join('\n'));
    got.forEach(x => { if (aural.has(parseInt(x.place, 10))) x.words = 'This question is read aloud by the teacher.' + (x.words ? '\n' + x.words : ''); }); }
  /* PARTS UNDER ONE PRINTED MARK ("(c) (i) ... (ii) ...  (3)", "(i) ... (ii) ... (iii) ...  (4)": a part reads none, another all): split as the
     scheme's own marks ("M1", "A1", "B1ft", "M2") count them for each, only where every one of them counts some and together they make what
     the parts read (else left as read: never a guess) */
  const codes = t => [...String(t).matchAll(/(?<![\w.])d?[MAB]([1-9])(?:ft)?\*?(?![\w.])/g)].reduce((s, k) => s + +k[1], 0), stem = x => /\d[a-h]?[ivx]+$/.test(x.place) ? qOf.get(x) + '|' + x.place.replace(/[ivx]+$/, '') : x.place;
  got.forEach((x, i) => { if (i && stem(got[i - 1]) === stem(x) || stem(x) === x.place) return; let e = i; while (e + 1 < got.length && stem(got[e + 1]) === stem(x)) e++;
    const run = got.slice(i, e + 1), c = run.map(g => codes(g.answer)), sum = r => r.reduce((t, m) => t + (+m || 0), 0);
    if (run.length > 1 && run.some(g => !g.marks) && c.every(Boolean) && sum(c) === sum(run.map(g => g.marks))) run.forEach((g, k) => { g.marks = c[k]; });
    /* (else, where a part reads none, the parts share the one mark the paper prints: a held split of it stands where it makes that mark) */
    else if (run.length > 1 && run.some(g => !g.marks)) run.forEach(g => { g.shared = stem(x); }); });
  got.forEach(x => { if (!x.marks && x.answer) x.marks = schemeMarks(x.answer) || x.marks; });
  got.facts = EXTRACT.paperFacts(pdfText(path.join(CACHE, pid + '.pdf')));
  if (q === margin) { got.margin = true; got.gap = margin.gap; }
  /* a SATs paper's total: the page totals an old paper prints (schema.json extract page_total), added up, or the test's known total */
  if (pageTotal && !got.facts.total) got.facts = Object.assign({}, got.facts, { total: pageTotal });
  fs.writeFileSync(path.join(CACHE, pid + '.facts.json'), JSON.stringify(Object.assign({}, got.facts, (() => { try { return JSON.parse(fs.readFileSync(path.join(CACHE, pid + '.facts.json'), 'utf8')); } catch (e) { return {}; } })())));
  /* "(a) (i)" printed on one line is read as (a); where (a)(ii) follows and no (a)(i) was read, that part is (a)(i), and so is its answer */
  const at = new Set(got.map(x => x.place)), ans = new Map(a.map(x => [placeOf(x.q, x.part), words(x.text)]));
  /* (and a question read whole where its (b) follows and no (a) was read is (a): STA KS2 2008 Paper 2's "3  Here are two clock faces…", its
     3a box under the first clock, read as 3 and 3b, so 3a's scheme was never placed; paper walk, 31 Dec. tools/checks/ms-first-letter.js) */
  const first = firstOf(at);
  /* EACH PART'S SPEC POINT AS ITS SCHEME PRINTS IT (owner's learning web, 30 Dec: AQA's "AO / Spec. Ref." column, "AO1" over "4.2.4.3" beside
     each part's marks): read from the part's own scheme lines, every point after an AO, in order, once; its card's spec_ref "<board>-<spec>:<point>"
     (tools/lib/curriculum.js reads it), never guessed: a scheme with no such column gives none */
  { const head = SPEC_REF.head.test(msLines.join('\n')), board = (m => (m && m[1] ? [m[1], m[2]] : []))(PID.parse(pid));
    if (head && board.length) a.forEach(x => { const pts = [...new Set([...String(x.text).matchAll(SPEC_REF.point)].map(m => m[1]))];
      const g = got.find(y => y.place === first(placeOf(x.q, x.part))); if (g && pts.length && !g.spec) g.spec = pts.map(t => board[0].toLowerCase() + '-' + board[1] + ':' + t).join(' '); }); }
  got.forEach(x => { const p = first(x.place); if (p !== x.place) { x.place = p; x.answer = x.answer || ans.get(p) || ''; } });
  wholeTakesParts(got, ans, qText);
  if (ms) circledKeys(got, qText, circledOf(path.join(CACHE, pid + '.ms.pdf')));
  /* A MARK SCHEME THAT DOES NOT PRINT THE NUMBERS (AQA English: each question restated, then its marking) is placed by the question's own
     words: a part's answer runs from the last of its lines the mark scheme repeats to the first repeated line of the next part */
  /* (and a part the numbered run left without one, the others read: STA KS2 2008 Reading's 24a to 32, past its run's end) */
  if (msLines.length && got.length && got.some(x => !x.answer)) {
    const norm = l => l.replace(/\s+/g, ' ').trim(), ml = msLines.map(norm), at = new Map(); ml.forEach((l, i) => { if (l.length >= 25 && !at.has(l)) at.set(l, i); });
    const hits = got.map(x => (qText.get(x.id) || '').split('\n').map(norm).filter(l => l.length >= 25).map(l => at.get(l)).filter(i => i !== undefined));
    got.forEach((x, k) => { if (!hits[k].length) return; const from = Math.max(...hits[k]) + 1, next = hits.slice(k + 1).find(h => h.length), to = next ? Math.min(...next) : ml.length;
      if (to > from && !x.answer) x.answer = words(msLines.slice(from, to).join('\n')); });
  }
  nextLetterSplit(got);
  [...ans.keys()].forEach(p => { const f = p + 'i'; if (at.has(p + 'ii') && !ans.has(f)) { const g = got.find(x => x.place === f); if (g && !g.answer) g.answer = ans.get(p); } });
  /* AN AQA 8525 PAPER'S ANSWERS ARE ITS SURE KEYS ONLY (keyOf by its shape, data/settings/sources.json read.cells): every other part, whatever text a later step joined to it (a cell not read,
     a part read whole, a scheme page), is read with no key, so its held page is dropped (rowOf: `answer: null`) */
  if (shape) got.forEach(x => { x.answer = csKey.get(x.place) || ''; x.accept = ''; x.read = true; x.clear = true; });
  /* (and a key the question's own choices do not hold, where it asks to circle or tick one, is not its own: withheld) */
  if (msLines.some(l => ROW_HEAD.test(l))) got.forEach(x => { if (!x.answer) return; const o = {}, cell = rowCells.get(x.place), k = cell ? rowCellKey(cell, x.marks, o) : rowKey(x.answer, x.marks), w = String(x.words || '');
    /* (its marks adding up but its answer no one line, "Correct explanation", a table's cells: its answer cells' Answer column only, never its
       working's lines nor its Comments column, where a part answer's value, "or 45", "61.5", would mark it right; else withheld) */
    if (!k) { if (cell ? o.fit && o.cells.length : rowKey(x.answer, x.marks, 'fit')) { if (cell) x.answer = o.cells.join('\n'); } else x.answer = ''; x.accept = ''; return; }
    x.answer = /\b(?:Circle|Tick)\b[^\n]*\b(?:answer|one|box)/i.test(w) && w.replace(/\s+/g, ' ').indexOf(k.replace(/\s+/g, ' ')) === -1 ? '' : k; x.accept = x.answer && o.alts && o.alts.length ? o.alts.join('|') : ''; });
  require('../lib/key-cell.js').clean(got, pid); /* a key is its answer, not its scheme's page (tools/lib/key-cell.js) */
  /* A PAPER'S SHARED LEVEL GRID given to each part whose key holds none, after its key is cleaned (tools/lib/level-grids.js) */
  if (ms && !shape) require('../lib/level-grids.js').attach(got, pdfText(path.join(CACHE, pid + '.ms.pdf'))); /* (the scheme as printed: its grid's rows before any numbering step reads them as questions) */
  /* EACH PART'S EXAMINER REPORT, its words under its own head (tools/gen/paper-reports.js give): the row's examiner_report, a marker's extra */
  { const REP = require('./paper-reports.js');
    if (!shape && got.some(x => +x.marks >= REP.MIN) && chain.papers.some(x => x.paper_id === pid && x.role === 'report'))
      await REP.reportOf(chain, pid, CACHE).then(r => REP.give(got, r), e => console.log('report not read, ' + pid + ': ' + e.message)); }
  got.forEach(x => Object.assign(x, EXTRACT.marking(x.answer)));
  /* EACH QUESTION'S SHARED START, KEPT (owner, 25 Dec: the text, diagram or table above 7a and 7b is a card of its own, no answer box, no marks):
     a stem with words of its own becomes a preamble row (stemRows), joined to its parts by its paper and question (js/learn.js learnStems_) */
  got.stems = q.filter(x => x.id.startsWith('S-')).map(x => ({ q: x.q, id: x.id.slice(2), place: String(+x.q), words: words(x.text), from: x.from != null ? +x.from : null, stem: true }))
    .filter(x => /[A-Za-z]{3,}(?:\s+\S+){3,}/.test(x.words));
  return got;
}

const firstOf = at => p => at.has(p + 'ii') && !at.has(p + 'i') ? p + 'i' : /^\d+$/.test(p) && at.has(p + 'b') && !at.has(p + 'a') ? p + 'a' : p;
/* a question printed whole in the paper whose mark scheme answers it by part ("1 a", "1 b": either/or) takes all of them
   (and where its own scheme is only its heading, the question's words again: paper walk, 31 Dec, AQA 7672 Nov 2020 Paper 2 "01 Amos Oz: Don't
   Call it Night" over 01.1 or 01.2, and AQA 7637's Bengali set texts: the guidance under 01.1 and 01.2 was dropped, the scheme showed the question) */
function wholeTakesParts(got, ans, qText) {
  const paperQ = [...qText.values()].join('\n'); /* (its heading may be read onto the question before it: "02 Savyon Liebrecht…" at Q1's foot) */
  got.forEach(x => { if (x.answer && !echoOnly(x.answer, paperQ)) return; const kids = [...ans.keys()].filter(p => p.startsWith(x.place) && /^(?:[a-z]|\.\d)/.test(p.slice(x.place.length)) && !got.some(y => y !== x && y.place.startsWith(x.place))); if (kids.length) x.answer = kids.map(p => ans.get(p)).join('\n'); });
}
/* ONE PAPER'S PART OF A SCHEME BOOKLET FOR SEVERAL (paper walk, 31 Dec: STA KS2 2026's one booklet "7. Mark schemes for Paper 1: arithmetic",
   "8. … Paper 2: reasoning", "9. … Paper 3: reasoning"; Paper 1's run was read from Paper 3's answers, its 24 to 36 had none): where the
   booklet heads two or more papers' schemes so (its contents' lines, a page number at their end, are not heads), a paper named "-P<n>" reads
   its own, from its head to the next. Any other scheme is as it was. tools/checks/ms-own-paper.js */
function ownPaperOf(text, pid) {
  const n = (/-P(\d)$/.exec(pid) || [])[1], t = String(text || ''); if (!n) return t;
  const heads = [...t.matchAll(/^[ \t\f]*(?:\d{1,2}\.[ \t]+)?Mark schemes?[ \t]+for[ \t]+Paper[ \t]+(\d)\b.*$/gim)].filter(m => !/\s\d{1,3}\s*$/.test(m[0]));
  /* (or an older booklet's "Test A questions 1–4" … "Test B questions 1–2" over each page, STA KS2 2008 maths: Paper 1 is Test A, Paper 2 Test B;
     paper walk, 31 Dec, its Paper 1 missing 32 of 33 schemes) */
  if (new Set(heads.map(m => m[1])).size < 2) { const tests = [...t.matchAll(/^[ \t\f]*Test[ \t]+([A-C])[ \t]+questions?\b.*$/gim)], want = String.fromCharCode(64 + +n);
    if (new Set(tests.map(m => m[1].toUpperCase())).size < 2) return t; const i = tests.findIndex(m => m[1].toUpperCase() === want); if (i < 0) return t;
    const next = tests.slice(i + 1).find(m => m[1].toUpperCase() !== want); return t.slice(tests[i].index, next ? next.index : t.length); }
  const i = heads.findIndex(m => m[1] === n); if (i < 0) return t;
  const next = heads.slice(i + 1).find(m => m[1] !== n);
  return t.slice(heads[i].index, next ? next.index : t.length);
}
/* A PART'S SCHEME HOLDING ITS NEXT PART'S TOO (STA KS2 2008 Reading: 27a's guidance ran on into "b)   Copy the information…", and 27b had
   none): where a lettered part has no scheme and the part before it, its letter's last, holds a line opening with its letter ("b)" or
   "(b)"), that line on is the later part's. tools/checks/ms-letter-split.js */
function nextLetterSplit(got) {
  got.forEach((x, k) => { const m = /^(\d+)([b-h])$/.exec(x.place); if (x.answer || !m) return; const prev = got.find(y => y.place === m[1] + String.fromCharCode(m[2].charCodeAt(0) - 1));
    if (!prev || !prev.answer) return; const re = new RegExp('^\\s*\\(?' + m[2] + '\\)\\s', 'm'), at = String(prev.answer).search(re); if (at <= 0) return;
    x.answer = String(prev.answer).slice(at).replace(re, '').trim(); prev.answer = String(prev.answer).slice(0, at).trim(); });
  return got;
}
/* THE ANSWER A SCHEME RINGS (STA KS2 2008 Reading 1-6: "hot  cold  wet  mild", the right one circled in the drawing, its text only the
   question's options, so 1-4 had no scheme and 5-6 the question's words): tools/circled.py reads each ring and the number above it; a part
   whose scheme is none or only its question's words, and whose question offers the ringed words, takes them as its scheme and key. The
   rings are read only where a scheme draws any. tools/checks/ms-circled.js */
const circledOf = f => { if (!fs.existsSync(f)) return []; const r = require('child_process').spawnSync('python3', ['-P', path.join(ROOT, 'tools', 'circled.py'), f], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status || r.error) { console.log('::warning::tools/circled.py could not read ' + path.basename(f) + ': ' + String(r.error || r.stderr || '').trim().split('\n').pop()); return []; }
  try { return JSON.parse(r.stdout); } catch (e) { return []; } };
function circledKeys(got, qText, rings) {
  const n = t => echoN_(t);
  /* (only its question's words: each of them among the question's, wherever its lines broke, "hot   cold   wet   mild   morning.") */
  /* (a typesetter's slug and a page's number are no one's words: "2008 Rain And Shine Marksheme LIVE.qxp  13/12/07  14:33  Page 9") */
  const slug = t => String(t || '').split('\n').filter(l => !/\.qxp\b|^\s*Page\s+\d+\s*$/i.test(l)).join('\n');
  const onlyQ = (a, q) => { const Q = new Set(n(q).split(' ')); return n(slug(a)).split(' ').every(w => Q.has(w)); };
  got.forEach(x => { if (x.answer && !onlyQ(x.answer, qText.get(x.id))) return; const mine = (rings || []).filter(r => String(+r.q) === String(parseInt(x.place, 10)) && /^\d+$/.test(x.place));
    const hit = mine.filter(r => n(r.text) && onlyQ(r.text, qText.get(x.id))); /* (its words among the question's: a box's lines are laid between others') */
    if (hit.length) x.answer = hit.map(r => r.text.replace(/[.\s]+$/, '')).join('\n'); });
  return got;
}
/* A PAPER THE MACHINE NOW MAKES: every question we hold on it is read, at its place, with the same marks, with words and an answer.
   Then the machine's words and answers stand under our ids (ids never change) and the hand-made ones are gone. */
function judge(heldRows, got, noMs) {
  /* PER-PART ACCEPTANCE (9 Dec): a paper whose scheme keyed some of its parts goes through with those keys; a part with no answer read gets
     none ("Can not be marked yet"). A scheme that keyed nothing still holds the paper back, as do the guards for a real misread (a place not
     read, marks that differ, no words). */
  const partly = got.some(x => x.answer);
  const byPlace = new Map(got.map(x => [x.place, x]));
  const pre = heldRows[0].row_id.slice(0, heldRows[0].row_id.lastIndexOf('-', heldRows[0].row_id.length - 1) + 1);
  const prefix = heldRows.reduce((p, r) => { while (!r.row_id.startsWith(p)) p = p.slice(0, -1); return p; }, heldRows[0].row_id);
  const base = heldRows.length > 1 ? prefix.slice(0, prefix.lastIndexOf('-') + 1) : pre;
  /* A PART THE PAPER DOES NOT PRINT ("1.1ii" where the paper has only 1.1): a hand split of a printed part. It is retired (kept,
     inactive, so an answer saved under it stays attached) and its marks count to the printed part it came from. */
  /* A QUESTION HELD BY ITS NUMBER ALONE where the paper prints only its parts ("01" where AQA 7037 prints 01.1 ... 01.4): the row is its
     first part, when no other row holds that part. The id stays; only where it is read changes. because: word:derive (least work: code does it, not a person) */
  const place0 = r => placeOfId(r.row_id.slice(base.length)), heldAt = new Set(heldRows.map(place0));
  /* (and a part held by its letter where the paper prints its first numeral under it, "19b" held where 19(b)(i) and (ii) are printed, the
     (i) beside the (b) once missed: the row is its (i), when no row holds that) */
  const place = r => { const p = place0(r); return p && /^\d+$/.test(p) && !byPlace.has(p) && byPlace.has(p + '.1') && !heldAt.has(p + '.1') ? p + '.1'
    : p && /^\d+[a-h]$/.test(p) && !byPlace.has(p) && byPlace.has(p + 'i') && !heldAt.has(p + 'i') ? p + 'i' : p; };
  const printedAbove = p => got.filter(x => p !== x.place && p.startsWith(x.place) && !/^\d/.test(p.slice(x.place.length)) && !got.some(y => y.place !== x.place && y.place.startsWith(x.place)))
    .sort((a, b) => b.place.length - a.place.length)[0];
  const map = [], miss = [], retire = [], fix = [], extra = new Map();
  /* PARTS SHARING ONE PRINTED MARK (read()'s `shared`): their held marks stand where together they make what the parts read together */
  const sharedOk = new Set(), shareSum = (k, f) => got.filter(x => x.shared === k).reduce((t, x) => t + f(x), 0);
  [...new Set(got.filter(x => x.shared).map(x => x.shared))].forEach(k => { const rows = heldRows.filter(r => { const g = byPlace.get(place(r)); return g && g.shared === k; });
    if (rows.length === got.filter(x => x.shared === k).length && rows.reduce((t, r) => t + (Number(r.marks) || 0), 0) === shareSum(k, x => +x.marks || 0)) sharedOk.add(k); });
  heldRows.forEach(r => { const p = place(r); if (p && !byPlace.has(p)) { const up = printedAbove(p); if (up) { retire.push(r.row_id); extra.set(up.place, (extra.get(up.place) || 0) + (Number(r.marks) || 0)); } } });
  heldRows.forEach(r => {
    if (retire.includes(r.row_id)) return;
    const g = byPlace.get(place(r)), want = (Number(r.marks) || 0) + (g ? extra.get(g.place) || 0 : 0);
    /* (a part read as running into a later question: its held marks are emptied, never kept as a wrong score; owner, 13 Dec) */
    if (g && g.swallowed) { if (String(r.marks || '') !== '') fix.push([r.row_id, '']); miss.push(r.row_id); map.push([r.row_id, g]); return; }
    const why = !g ? 'place not read' : !g.words ? 'no words' : !g.answer && !noMs && !g.read && !partly ? 'no answer' : (want && g.marks && want !== g.marks && !(g.sure && !extra.get(g.place)) && !sharedOk.has(g.shared)) ? 'marks differ' : '';
    /* (a held figure the paper's own "[N mark(s)]" contradicts is corrected to it) */
    if (!why && want && g.marks && want !== g.marks && !sharedOk.has(g.shared)) fix.push([r.row_id, g.marks]);
    if (why) { miss.push(r.row_id); (judge.last = judge.last || []).push(r.row_id.split('-').pop() + ':' + why.split(' ')[0] + (g ? '(' + g.marks + 'v' + want + ')' : '')); (judge.why = judge.why || {})[why] = (judge.why[why] || 0) + 1; } else map.push([r.row_id, g]);
  });
  return { map, miss, retire, fix };
}

/* NEW PAPERS (a crawled paper no row holds yet): its cards are minted by the one id scheme -- the paper's document row D-<paper_id>, each
   part Q-<paper_id less P->-<label> as parts() reads it -- only if every part came with marks and an answer and no id is already used.
   Its card's subject, stage and level come from a held paper of the same board and code when there is one; otherwise from the paper's own
   cover (its first page) read against the register (the country chain's qualifications: board, type, subject) and the school ladder
   (isced.json school: each stage's exam), and its board's name from a held paper of that board or the register -- so a paper of any board
   or code mints. Existing ids are never touched: a paper with any row is not new. because: word:derive (least work: code does it, not a person) */
const MONTH = require('../lib/month-names.js');
const flat = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
/* A ROW'S PAPER BY THE ONE ID SCHEME: its paper_id when that is a P- id, else read from its own id (Q-1MA1-2406-1H-3a -> P-1MA1-2406-1H),
   so a paper held under a resource id (RS...: the hand-imported 1MA1 papers) is the same paper a board or a folder names (7 Dec: the
   uploaded June 2024 papers were made again as new, beside the held ones) */
const paperOfRow = r => { if (/^P-/.test(String(r.paper_id || ''))) return r.paper_id;
  return PID.ofQuestion(r.row_id) || r.paper_id; };
function mintFrom(all, chain, school) {
  /* A RETIRED PAPER (every row inactive: read short, job papers-short-7dec) is made again when it now reads whole: its ids are reused (the
     import replaces each by id, active again, full words), and an old part the new read lacks stays inactive. A paper with any active row is held. */
  const live = all.filter(r => r.active !== 'False');
  /* (a paper is held by its questions and its document card: a shared start left active, kind preamble, holds none; walk, 28 Dec: AQA 7677
     2206-1 retired to be made again kept its two passage starts, so it was neither held nor made, and left the site) */
  const papers = new Set(live.filter(r => r.kind === 'question' || r.kind === 'document').map(r => r.paper_id).concat(live.filter(r => r.kind === 'question').map(paperOfRow))), ids = new Set(live.map(r => r.row_id)), kin = new Map(), board = new Map(), subjects = new Set();
  /* a board's ids carry it (P-AQA-8300-...); a board whose held ids carry none (Pearson's P-1MA1-...) is the empty board */
  /* (every held subject is one a cover may name, whatever its papers' ids: "English", held on generated papers, names the STA's English tests) */
  all.forEach(r => { if (r.kind === 'document' && r.subject) subjects.add(r.subject); const m = PID.head(r.kind === 'document' && r.paper_id); if (!m) return;
    if (!kin.has(m[1] + '-' + m[2])) kin.set(m[1] + '-' + m[2], r); if (!board.has(m[1])) board.set(m[1], r); });
  const quals = (chain && chain.qualifications) || [], exams = (school && school.exams) || {};
  const levels = (require('../lib/one-settings.js').values().levels || {}).list || [];
  /* the cover read: the register's subjects and the held subjects found on it (longest first), the stage whose exam it names, its tier */
  function cover(bid, text) {
    const t = ' ' + String(text || '').slice(0, 4000).toLowerCase().replace(/\s+/g, ' ') + ' ', f = flat(t), out = {};
    const mine = quals.filter(q => flat(q.board).includes(flat(bid)) || String(q.board).toUpperCase().split(/\s+/).includes(bid));
    const names = [...subjects].concat(mine.map(q => q.subject), quals.map(q => q.subject)).filter(Boolean).sort((a, b) => b.length - a.length);
    /* the subject named first on the cover, the longer at one place (live, 26 Dec: KS1 2024 reading Paper 2's booklet, "English" in its heading and
       "history" later in a story, carded History: the longest name anywhere was taken, a tie going to whichever came first in the list) */
    const at = n => t.indexOf(' ' + n.toLowerCase() + ' '), sub = names.filter(n => at(n) !== -1).sort((a, b) => at(a) - at(b) || b.length - a.length)[0];
    /* the held name when the register's is it written out (Maths for mathematics: its letters in order, same first and last) */
    const short = (h, n) => { const a = flat(h), b = flat(n); let i = 0; for (const ch of b) if (ch === a[i]) i++; return a === b || (i === a.length && a[0] === b[0] && a.slice(-1) === b.slice(-1) && !/\s/.test(n.trim())); };
    if (sub) out.subject = [...subjects].find(h => short(h, sub)) || sub.replace(/\b[a-z]/g, c => c.toUpperCase());
    /* an exam's name as words of the cover, never letters run together across words (live walk, 25 Dec: OCR H167's "sampling C self-selected"
       read as "gcse", an AS paper carded GCSE) */
    const says = n => { const w = flat(n); return !!w && new RegExp('(?:^|[^a-z0-9])' + String(n).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').join('[\\s\\-]*') + '(?![a-z0-9])').test(t); };
    const stage = Object.keys(exams).filter(k => says(exams[k]) || mine.some(q => flat(q.type).includes(flat(exams[k])) && t.includes(String(q.subject).toLowerCase()) && says(q.type)));
    /* AN A LEVEL COVER (live walk, 25 Dec: Pearson's 9BS0 "Level 3 GCE Business Advanced" made as GCSE): the register's GCE qualifications are
       the A-Level's stage; a cover naming GCE (never GCSE) or Level 3 is that stage, whatever else its words hold */
    const gce = / gce | level 3 /.test(t) && !/ gcse /.test(t) && quals.some(q => /^GCE\b/.test(q.type || '')), a = Object.keys(exams).find(k => flat(exams[k]) === 'alevel');
    /* (an "Advanced Subsidiary GCE" cover is the ladder's AS, never the full A level) */
    const asL = gce && / advanced subsidiary /.test(t) && levels.find(L => L.level === 'AS' && (L.stages || []).length === 1);
    if (gce && a && !asL) stage.splice(0, stage.length, a);
    if (asL) Object.assign(out, { key_stage: asL.stages[0], level: asL.level, band_type: 'stage', band_value: asL.level });
    else if (stage.length === 1) Object.assign(out, { key_stage: stage[0], level: exams[stage[0]], band_type: 'stage', band_value: exams[stage[0]] });
    /* else a level of the settings ladder named on the cover, of one stage ("AS GEOGRAPHY": AS, KS5); a short name only in its own capitals */
    else { const raw = String(text || '').slice(0, 4000), named = n => n.length <= 3 ? new RegExp('(?:^|[^A-Za-z])' + n.replace(/[^A-Za-z0-9]/g, '\\$&') + '(?![A-Za-z])').test(raw) : t.includes(' ' + n.toLowerCase() + ' ');
      const lv = levels.filter(L => (L.stages || []).length === 1 && L.ladder !== false && [L.level].concat(L.says || []).some(named));
      if (lv.length === 1) Object.assign(out, { key_stage: lv[0].stages[0], level: lv[0].level, band_type: 'stage', band_value: lv[0].level }); }
    const tier = /\b(higher|foundation) tier\b/.exec(t); if (tier) out.tier = tier[1][0].toUpperCase() + tier[1].slice(1);
    const b = board.get(bid), reg = mine[0];
    out.exam_board = b && b.exam_board || bid; out.company = b && b.company || (reg ? reg.board : bid);
    return out;
  }
  const common = all.filter(r => r.kind === 'document' && r.document_type).map(r => r.document_type).sort((a, b, n = x => all.filter(r => r.document_type === x).length) => n(b) - n(a))[0];
  /* a cover read as a sixth-form level (A level or AS: the ladder's levels of KS5) */
  const sixth = c => !!(c && c.level && levels.some(L => L.level === c.level && (L.stages || []).join() === 'KS5'));
  function mint(pid, got, coverText, noMs, sheet, entry) {
    const facts = got.facts || {};
    /* (an old STA paper read by its margin codes with a question number skipped: a part the scan lost, so the paper is short) */
    if (got.gap) return { why: 'a question number skipped' };
    /* (a part that ran on into a later question: its marks are not settled, so nothing of the paper is made; owner, 13 Dec: never a wrong score) */
    if (got.some(g => g.swallowed)) return { why: 'a part holds a later question: marks not settled' };
    /* A WORKSHEET (W-<publisher>-<topic>: data/settings/sources.json, kind worksheet): its card is its source's layout card and what the source's index
       says of it (title, grade); its questions are read and checked as a paper's are, under Q-<publisher>-<topic>-<label> */
    if (/^W-/.test(pid)) {
      if (!sheet || !sheet.name) return { why: 'a worksheet with no index entry' };
      got = got.filter(g => g.marks || g.answer || !got.some(y => y.place.length > g.place.length && y.place.startsWith(g.place) && /^[a-z]/.test(y.place.slice(g.place.length))));
      if (!got.length) return { why: 'no parts' };
      if (got.some(g => !g.marks || (!noMs && !g.answer && !got.some(x => x.answer)) || !g.words)) return { why: 'some part lacks marks or answer' };
      if (got.some(g => ids.has(g.id)) || ids.has('D-' + pid)) return { why: 'an id already used' };
      const doc = Object.assign({ row_id: 'D-' + pid, paper_id: pid, kind: 'document', active: 'True' }, sheet.card || {}, { name: sheet.name, total_marks: String(partsTotal(got)) },
        sheet.grade != null ? { band_value: String(sheet.grade) } : {}, sheet.url ? { source_url: sheet.url } : {}, sheet.answers ? { description: 'Answers (marked by eye): ' + sheet.answers } : {});
      const rows = [doc].concat(got.map(g => { const p = NUMBERED_RE.exec(g.place) || [, g.place, '']; return Object.assign({ row_id: g.id, paper_id: pid, question: p[1] }, p[2] ? { part: p[2].replace(/\./g, '') } : {},
        { kind: 'question', marks: String(g.marks), active: 'True', lib_has: g.answer ? 'html answer' : 'html', worksheet: sheet.name, topics: sheet.name }); }));
      rows.forEach(r => ids.add(r.row_id)); papers.add(pid);
      return { rows };
    }
    const m = PID.parse(pid);
    if (!m) return { why: 'id not of the scheme' };
    /* a part printed over its own parts ("(a)" above "(a)(i)", "(a)(ii)"), with no marks and no answer of its own, is their stem */
    got = got.filter(g => g.marks || g.answer || !got.some(y => y.place.length > g.place.length && y.place.startsWith(g.place) && /^[a-z]/.test(y.place.slice(g.place.length))));
    if (!got.length) return { why: 'no parts' };
    /* A SATS PAPER READ AS A FEW PARTS (an old KS2 maths paper read as 2 questions worth 36 marks, 8 Dec): its numbering was lost. Every
       STA test has many short questions; an essay paper of two or three parts (GCSE English) is not touched */
    if (readOf(pid).few && got.length < readOf(pid).few) return { why: 'too few parts read' };
    /* A PAPER THAT PRINTS ITS TOTAL (data/settings/schema.json extract `total`) is made only when the parts read add up to it: a paper read short
       (its numbering lost after question 1) is never made (7 Dec: six 1MA1 papers went in with two or three parts) */
    if (facts.total && partsTotal(got) !== +facts.total) return { why: 'parts do not add up to the printed total' };
    /* NO MARK SCHEME YET (owner, 7 Dec): the questions are made without their key (shown, answered, "can not be marked yet"); the scheme attaches later by id */
    /* (a SATs paper read whole whose scheme does not give a part's answer: that part is made without its key, "can not be marked yet") */
    /* (a part its scheme gives no key leaves its paper: a keyless question is withheld, unmarkable, and a paper is offered whole or not at all,
       tools/machine-cards.js noMarksOrScheme, wholeOrNone; 1 Jan, tried and taken back) */
    if (got.some(g => partShort(g, noMs, readOf(pid).keyless))) return { why: 'some part lacks marks or answer' }; /* (a question its board withdrew has no key, and is made withheld: ENEM 2023 Q177 "Anulado") */
    got = madeParts(got); /* A WITHDRAWN QUESTION IS NOT MADE (walk, 28 Dec: ENEM 2023 Q177's row, no key, set broken at deploy, hid the whole paper) */
    if (readOf(pid).keyless && !noMs && !got.some(g => g.answer)) return { why: 'no answer read from its mark scheme' };
    if (got.some(g => ids.has(g.id)) || ids.has('D-' + pid)) return { why: 'an id already used' };
    /* A SOURCE THAT SAYS WHAT ITS PAPERS ARE (its `card`, settings.json contentSources: a country whose covers name no register's subject,
       OBMEP's "Nível 2"): its card, and each `by` pattern's fields where the paper's id matches it, over what the cover reads */
    const sc = sourceOf(pid).card, own = sc ? Object.assign({}, ...Object.entries(sc).filter(([f]) => f !== 'by').map(([f, v]) => ({ [f]: v })), ...(sc.by || []).filter(([re]) => new RegExp(re).test(pid)).map(([, v]) => v)) : null;
    /* (a tier's level is the one settings.json levels lists it under, of the source's country: never typed on the source) */
    const tierOf = own && own.tier && !own.level && (require('../lib/one-settings.js').values().levels.list || []).find(e => (e.tiers || []).indexOf(own.tier) !== -1 && e.country === ((require('../lib/one-settings.js').values().examCountries.countries || {})[sourceOf(pid).country] || {}).iso);
    if (tierOf) Object.assign(own, { level: tierOf.level, band_type: 'stage', band_value: tierOf.level });
    if (own && got.short) return { why: 'the questions read are not the paper\'s whole run' };
    const k = kin.get(m[1] + '-' + m[2]), seen = Object.assign(cover(m[1], coverText), own || {}), from = Object.assign({}, k || seen);
    /* a kin card of another subject (the STA's KS2 maths beside its KS2 reading): the subject the cover names, where it does not name the kin's */
    /* a kin card of a lower stage than its cover names (live walk, 25 Dec: 9BS0's first paper carded GCSE, its kin after it): the cover's
       sixth-form stage and level stand, with no tier */
    if (k && sixth(seen) && seen.key_stage !== k.key_stage) { ['key_stage', 'level', 'band_type', 'band_value'].forEach(f => { from[f] = seen[f]; }); delete from.tier; }
    /* (the tier its own cover prints, never its kin's: AQA 8462 June 2018 2F carded Higher from its 1H kin) */
    if (seen.tier) from.tier = seen.tier;
    if (k && seen.subject && seen.subject !== k.subject && !flat(String(coverText || '').slice(0, 4000)).includes(flat(k.subject || ''))) from.subject = seen.subject;
    /* a card that names its band but not its level ("KS2 SATs"): the level of the settings ladder that says it */
    if (!from.level) { const lv = levels.filter(L => [L.level].concat(L.says || []).includes(from.band_value)); if (lv.length === 1) { from.level = lv[0].level; from.band_value = lv[0].level; } } /* (a source's card names its stage by the ladder's short word, ENEM's "EM": the card says the level itself) */
    if (!from.subject || !from.level) return { why: 'cover names no subject and level of the register' };
    /* A SERIES WRITTEN AS ITS YEAR (P-STA-KS2-2025-R: a test sat once a year): the month its kin were sat, the name the source gives the paper */
    const year = +m[4] > 12 ? m[3] + m[4] : '20' + m[3], month = +m[4] > 12 ? +(k && k.month) || 0 : +m[4];
    const doc = { row_id: 'D-' + pid, paper_id: pid, kind: 'document', active: 'True', name: entry && entry.name ? entry.name : 'Paper ' + m[5] + ' — ' + (month ? MONTH[month - 1] + ' ' : '') + year };
    ['subject', 'key_stage', 'band_type', 'band_value', 'company', 'exam_board', 'level', 'document_type', 'tier'].forEach(f => { if (from[f] != null) doc[f] = from[f]; });
    if (doc.document_type == null && common) doc.document_type = common;
    Object.assign(doc, { year, month: month ? String(month) : '', series: seriesOf([entry && entry.name, coverText], year, month), paper: m[5], paper_code: m[2] + '/' + m[5], total_marks: String(partsTotal(got)) });
    const rows = [doc].concat(got.map(g => { const p = NUMBERED_RE.exec(g.place) || [, g.place, '']; return Object.assign({ row_id: g.id, paper_id: pid, question: p[1] }, p[2] ? { part: p[2].replace(/\./g, '') } : {}, { kind: 'question', marks: String(g.marks), active: 'True', lib_has: g.answer ? 'html answer' : 'html' }); }));
    rows.forEach(r => ids.add(r.row_id)); papers.add(pid);
    return { rows };
  }
  return { papers, mint, cover, sixth };
}

/* THE PAPER'S EXAM SERIES (owner, 29 Dec: "month stays; add the season so papers group by it"; 197 papers sat in May belong to the June
   series, AQA 8462 June 2024 1H): read from what the paper and its listing print, never typed per paper: a month and year the title names
   ("Paper 1 — June 2024"), not a sitting date ("Thursday 16 May 2024"); else AQA's series code in its footer ("IB/M/Jun24/8300/1H"); else
   the sitting month and year. `month` stays the sitting month. tools/checks/paper-series.js */
function seriesOf(texts, year, month) {
  const t = (texts || []).filter(Boolean).map(String);
  for (const s of t) { const m = new RegExp('(?<!\\d\\s{0,3})\\b(' + MONTH.join('|') + ')\\s+(\\d{4})\\b').exec(s.slice(0, 6000)); if (m) return m[1] + ' ' + m[2]; }
  for (const s of t) { const m = /\/M\/([A-Z][a-z]{2})(\d{2})\//.exec(s); const i = m ? MONTH.findIndex(n => n.slice(0, 3) === m[1]) : -1; if (i >= 0) return MONTH[i] + ' 20' + m[2]; }
  return month ? MONTH[month - 1] + ' ' + year : String(year || '');
}
/* A READING BOOKLET AS AN INSERT'S TEXT (docs/library.md: paragraphs, a blank line between): its pages less the cover and contents (a
   page of few words), the page numbers, and the publisher's notes (copyright, acknowledgements, product codes); each paragraph one line. */
function bookletText(raw) {
  const furniture = new RegExp(['©', 'crown copyright', 'acknowledg', 'product code', 'isbn', 'this page is intentionally', 'open government licence', 'downloaded from www\\.', '^\\s*(?:page\\s*)?\\d{1,3}\\s*$']
    .concat(...require('../lib/sources.js').load().list.map(s => (s.read || {}).furniture || [])).join('|'), 'i');
  /* A PICTURE READ AS LETTERS (walk, 25 Dec: the KS1 reading booklets' illustrations OCR'd as "ee a ye Lie Sd : Bah de MonyaRoss <5. y="):
     on a page where more than a fifth of the lines do not read as words, only the lines that do are kept (a clean page is never touched) */
  /* (a line in another script, a Hebrew booklet's (AQA 7677, 27 Dec), reads: these tests are for Latin letters) */
  const reads = l => { const t = l.split(' ').filter(Boolean); if (!t.length || (!/[A-Za-z]/.test(l) && /\p{L}/u.test(l))) return true;
    const ok = t.filter(w => /^[“"‘'(]?(?:[A-Z]?[a-z’']+|[A-Z]+|\d+(?:[.,:]\d+)*)[.,;:!?”"’')]*$/.test(w) && (/[aeiouy]/i.test(w) || /^[“"‘'(]?\d/.test(w)));
    const ws = t.filter(w => /[A-Za-z]/.test(w)), len = ws.reduce((n, w) => n + w.replace(/[^A-Za-z]/g, '').length, 0) / (ws.length || 1);
    return t.length < 4 ? ok.length === t.length && ws.some(w => w.replace(/[^A-Za-z]/g, '').length >= 3) : ok.length / t.length >= 0.8 && len >= 2.5; };
  const pages = String(raw || '').split('\f').map(p => p.split('\n').filter(l => !furniture.test(l)).map(l => l.replace(/\s+/g, ' ').trim()))
    .map(L => { const full = L.filter(Boolean); return full.filter(l => !reads(l)).length > full.length / 5 ? L.map(l => (reads(l) ? l : '')) : L; })
    /* (and a long line of them anywhere, a whole picture read as one line: KS2 2016's "6 . > ®V v2 … Kod ORE Ga walk", on a page otherwise clean) */
    .map(L => L.map(l => (l.split(' ').length >= 6 && !reads(l) ? '' : l)));
  const out = [];
  /* the back page (where to get copies, whose texts these are) is the publisher's, not the booklet's */
  pages.filter(L => L.join(' ').replace(/[^\p{L}]/gu, '').length >= 300 && !/for more copies|third-party (?:texts|copyright)/i.test(L.join(' '))).forEach(L => {
    let cur = []; const flush = () => { if (cur.length) out.push(cur.join(' ').replace(/(\w)- (\w)/g, '$1$2')); cur = []; };
    L.forEach(l => { if (!l) flush(); else cur.push(l); }); flush(); });
  return out.join('\n\n').trim();
}
/* THE INSERT'S ID a paper's booklet goes under (its card in data/inserts.json or derived from the chain, tools/lib/insert-cards.js; `for_papers` the paper), as the AQA's: INS-<board>-<paper id> */
/* the id is the card's own: the card in data/inserts.json whose `for_papers` names the paper (INS-AQA-8700-P-…, INS-STA-P-…); '' when no card
   names it, so no booklet is ever sent under an id the site has not got (the backend refused whole packs over that, 8 Dec) */
/* A RIGHT-TO-LEFT BOOKLET READ IN LOGICAL ORDER (tools/rtl-text.py): a booklet whose text holds Hebrew is read by its spans, each point on its
   letter, never by position; any other by pdfText. tools/checks/rtl-heads.js */
const HEBREW = /[\u05d0-\u05ea]/;
const rtlText = (f, layout) => { const r = require('child_process').spawnSync('python3', [path.join(ROOT, 'tools', 'rtl-text.py'), f].concat(layout ? ['--layout'] : []), { encoding: 'utf8', maxBuffer: Infinity }); if (r.status || r.error) { console.log('::warning::tools/rtl-text.py could not read ' + path.basename(f) + ': ' + String(r.error || r.stderr || '').trim().split('\n').pop()); return ''; } return r.stdout; }; /* (said, never quiet: papers run 28 Dec sent no booklet anew) */
const rtlOr = f => { const t = pdfText(f); return HEBREW.test(t) ? rtlText(f) || t : t; };
/* (its reading kept beside the paper's text, <file>.rtl.txt, as the text is: a later run keeps only text, the PDF gone, so the PDF is fetched
   again once to read it; the papers run of 28 Dec read the booklets' old text so, and sent none) */
/* A PAPER OR SCHEME HOLDING HEBREW, read by position with each Hebrew word whole (tools/rtl-text.py --layout; 28 Dec: 7677's questions read
   "( וַ יִּ וָּ ֵ֞תרline 2)"): its numbers and marks where pdftotext puts them; kept as <file>.lay.txt, the PDF fetched again when only text is
   kept; any other paper its pdfText. tools/rtl-booklet.js */
/* (each kept reading named by the reader's own version, so a change to tools/rtl-text.py reads every page again: 28 Dec, the booklets' split words) */
const RTL_V = () => require('crypto').createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'tools/rtl-text.py'))).digest('hex').slice(0, 8);
const hebrewLaid = async (url, f) => { const t = pdfText(await fetchTo(url, f)), c = f + '.' + RTL_V() + '.lay.txt'; if (!HEBREW.test(t)) return t;
  if (fs.existsSync(c)) return fs.readFileSync(c, 'utf8');
  if (!fs.existsSync(f)) FETCH.to(url, f);
  const r = rtlText(f, true); if (!r) return t; const out = unrun(dotted(unbidi(r))); fs.writeFileSync(c, out); return out; };
const rtlBooklet = async (url, f) => { const t = pdfText(await fetchTo(url, f)), c = f + '.' + RTL_V() + '.rtl.txt'; if (!HEBREW.test(t)) return t;
  if (fs.existsSync(c)) return fs.readFileSync(c, 'utf8');
  if (!fs.existsSync(f)) FETCH.to(url, f);
  const r = rtlText(f); if (r) fs.writeFileSync(c, r); return r || t; };
/* a paper whose words send its reader to a separate booklet or insert ("in the separate Resource Booklet", "in the resources booklet", "the
   Insert"), none listed for it */
const BOOKLET_NAMED = /\b(?:separate\s+)?(?:resources?|source)\s+booklet\b|\bin\s+the\s+insert\b|\bthe\s+insert\s+(?:provided|which)\b/i;
const wantsBooklet = (pids, textOf, papers) => { const has = new Set(papers.filter(x => x.role === 'insert').map(x => x.paper_id));
  return pids.filter(pid => !has.has(pid) && BOOKLET_NAMED.test(textOf(pid) || '')); };
let insertCards_ = null;
const insertIdOf = pid => {
  if (!insertCards_) { insertCards_ = new Map(); try { require(path.join(ROOT, 'tools/lib/insert-cards.js')).all(ROOT).forEach(c => String(c.for_papers || '').split(',').map(s => s.trim()).filter(Boolean)
    .forEach(p => { if (!insertCards_.has(p)) insertCards_.set(p, c.insert_id); })); } catch (err) { /* no inserts file: no ids */ } }
  return insertCards_.get(String(pid)) || '';
};

/* A NEW PAPER'S ROWS FOR THE LEDGER: each minted card rides with its words (the document card alone), a row's answer only where there is one */
/* A CELL READ BY A SHAPE (data/settings/sources.json read.cells) WITH NO SURE KEY sends `answer: null` (owner, 9 Dec: AQA 8525's whole scheme pages stayed as keys, a row sent without an answer
   keeping the one it held): the Ledger drops a held answer that is not firm (js/shared-marking.js markKeyFirm_), its old value kept in the
   backup first (backend/library-machine.gs), and keeps a firm one */
/* A TABLE AS ITS ROWS AND COLUMNS (owner, 22 Dec: "Australia 110 108" lost its columns, shown as lines): three or more lines in a run that each
   split, at gaps of three spaces or more, into the same number of cells (two or more; its heading row may hold one fewer) are a table */
const cellsOf = l => l.trim().split(/\s{3,}/);
function wordsHtml(s) {
  const L = String(s).split('\n'), out = []; let i = 0;
  while (i < L.length) { const n = cellsOf(L[i]).length; let j = i + 1;
    if (n >= 2) while (j < L.length && cellsOf(L[j]).length === n) j++;
    if (n >= 2 && j - i >= 3 && !L.slice(i, j).every(l => /^[A-H]$/.test(cellsOf(l)[0]))) { /* (never a choice's letters, "A   Australia") */ const head = out.length && i > 0 && cellsOf(L[i - 1]).length === n - 1 && !cellsOf(L[i - 1]).some(c => /[.?!]$/.test(c.trim())) /* (never the sentence above it: AQA 8300 Nov 2017 3H Q7's "Here is some information … a form." read as the table's head) */ ? out.pop() && cellsOf(L[i - 1]) : null;
      out.push('<table>' + (head ? '<tr><td></td>' + head.map(c => '<th>' + MATHS.toHtml(esc(c)) + '</th>').join('') + '</tr>' : '') + L.slice(i, j).map(l => '<tr>' + cellsOf(l).map(c => '<td>' + MATHS.toHtml(esc(c)) + '</td>').join('') + '</tr>').join('') + '</table>'); i = j; continue; }
    out.push(html(L[i])); i++; }
  return out.join('');
}
/* (a line that is only a bullet, AQA's answer-space mark "•" (25 Dec, 2019 1H 18b), is no words) */
/* A PART TOO SHORT TO MAKE: no marks, no words, or (with a scheme) no answer, unless the board withdrew it or the paper keeps no key */
const madeParts = got => got.filter(g => !g.void); /* the parts made into rows: never one its board withdrew (tools/checks/void-part.js) */
const partShort = (g, noMs, keyless) => !g.marks || (!noMs && !g.answer && !g.void && !keyless) || !g.words;
/* ITS CARDS RETIRED, AS THE LEDGER'S DOOR TAKES THEM (backend/library-machine.gs libMachineRowOk_): a question's with words, a document's card alone */
const retireRows = cards => cards.map(c => Object.assign({ id: c.row_id }, /^Q-/.test(c.row_id) ? { html: '<p>Retired.</p>' } : {}, { card: JSON.stringify(Object.assign({}, c, { active: 'False' })) }));
/* A MACHINE PAPER TO MAKE AGAIN: every held row minted by the machine, and every read part with its marks */
/* (a part printed over its own parts, "17 (c)" above (c)(i) and (ii), no marks of its own, is their stem, as mint drops it: never a part
   without marks; 1 Jan, OCR J249 June 2024 4 read whole, 90 of 90, held back for ever by its stems) */
const stemOver = (g, got) => !(+g.marks > 0) && !g.answer && !!g.place && got.some(y => !!y.place && y.place.length > g.place.length && y.place.startsWith(g.place) && /^[a-z]/.test(y.place.slice(g.place.length)));
const remintable = (held, got, minted) => !!(held && held.length && got && got.length && held.every(r => minted(r.row_id)) && got.every(g => +g.marks > 0 || stemOver(g, got)));
/* A SCHEME'S SENTENCES WHOLE (live walk, 27 Dec: AQA 7191's level descriptors and 7677's accepts came one printed line a paragraph, "on some of
   the" / "advantages of ..."): a line that ends no sentence, followed by one that begins in lower case (or after a trailing "/", or a line ending on "of", "from", "the"...), is the same line */
const unwrap = s => String(s).replace(/[ \t]*\n+[ \t]*(?=[a-z(])/g, (m, at, all) => (/[.!?:;]$/.test(all.slice(0, at).trimEnd()) ? m : ' ')).replace(/\/[ \t]*\n+[ \t]*/g, '/ ')
  .replace(/\b(of|the|a|an|from|to|in|and|or|by|with|for)[ \t]*\n+[ \t]*(?=\S)/g, '$1 ');
/* (and options printed on one line moved to `choices`, keyed: tools/lib/shape.js lineOptions) */
const rowOf = (id, g) => { const w = Object.assign({ id, html: wordsHtml(g.words).replace(/<p>\s*[•·▪]\s*<\/p>/g, '') }, g.answer ? { answer: html(unwrap(g.answer)) } : g.clear ? { answer: null } : {}, g.answer && g.accept ? { accept: g.accept } : {}, g.report ? { examiner_report: g.report } : {}), o = require('../lib/shape.js').lineOptions(w);
  if (o) delete w.accept; /* (one key: the choice's letter, no typed key beside it, tools/lib/shape.js two-keys) */
  return o ? Object.assign(w, { html: o.html, choices: o.choices.join(' | '), choice_right: o.choice_right }) : w; };
/* EACH QUESTION'S KEY AT IMPORT, ONE STEP FOR A NEW SHEET AND A HELD ONE READ AGAIN (owner, 21 Dec: the answer sheets of held worksheets were
   never read, so 1st Class Maths and Corbettmaths stayed unmarkable): a sheet whose answers are handwritten (data/settings/sources.json
   `solutions.read: "handwritten"`; tools/worksheets.js fetched them to <id>.hw.pdf) gives each question its reads of its answer line
   (tools/hand-read.py), none where the reader can not run here. keyer(pid, got, sheet) -> (w, g) => w given its rule and key. */
function keyer(pid, got, sheet) {
  const MI = require('../lib/mark-import.js'), hwPdf = path.join(CACHE, pid + '.hw.pdf');
  const hand = /^W-/.test(pid) && sheet && sheet.hand && fs.existsSync(hwPdf) ? MI.handFor(got, MI.handLines(hwPdf, path.join(CACHE, pid + '.pdf'))) : null;
  /* EVERY QUESTION GETS ITS RULE AT IMPORT, a past paper's as a worksheet's (tools/lib/mark-import.js; owner, 8 Dec: one marker, one path):
     its type's, or its key computed from its own numbers where no answer was read (the scheme's key wins); none where neither decides
     ("can not be marked yet", never a wrong score). A handwritten answer confirms a computed key or, where its source trusts two engines
     agreeing, stands where none was computed (handKey); a read that disagrees with a computed key leaves it unmarked */
  /* (a past paper's figures too, by the same cut, its question paper's address the one read gave: owner, 22 Dec, ~2,400 board questions withheld for
     a figure their words name and no row held) */
  const figs = sheetFigs(pid, /^W-/.test(pid) ? sheet : { url: qpUrl.get(pid) }), figDone = new Set();
  /* A FIGURE IN THE RESOURCE BOOKLET (22 Dec: OCR Geography's "labelled on Fig. 3" withheld, its figure in the insert): the insert's figures by
     their captions, each given to the question that names it and shows no figure of that name itself */
  const bookFigs = insertUrl.has(pid) && !/^W-/.test(pid) ? sheetFigs(pid + '.insert', { url: insertUrl.get(pid) }, true) : null, bookDone = new Set();
  return (w, g) => { if (!g || !w.html) return w;
    if (figs) withFigs(w, g, figs, figDone);
    if (bookFigs) withBookFigs(w, g, figs || [], bookFigs, bookDone);
    graphKey(w, g.marks, (figs || []).filter(f => w.html.indexOf(f.svg || '\u0000') !== -1), (figs || []).filter(f => f.q === parseInt(String(g.place), 10)));
    let rule = MI.sheetRule({ row_id: w.id, kind: 'question', html: w.html, answer: w.answer });
    if (hand && hand.has(g.id)) { const h = hand.get(g.id), k = MI.handKey(w, h, rule, sheet.hand.trust); rule = k.rule; if (k.answer && !w.answer) w.answer = k.answer; (keyer.hand = keyer.hand || []).push([w.id, h.reads, k.why]); }
    if (rule && !w.accept && !w.choice_right) w.accept = rule; /* (a question keyed by a choice's letter takes no typed rule beside it) */
    /* (a figure's place held in the words, ⟦fig<n>⟧, whose figure did not fit: the placeholder the site withholds a question for, never the token shown) */
    w.html = w.html.replace(/⟦fig\d+⟧/g, '[MISSING: a figure too large to hold]');
    return w; };
}
/* A WORKSHEET'S FIGURES (tools/sheet-figures.py; owner, 22 Dec: SOHCAHTOA Q1 showed its triangle's labels as lines, no triangle): each region the
   sheet draws (a triangle, a grid, a table, an equation set as a picture) cut from its page as a PNG, read once a file and kept beside it
   (<pdf>.figs.json); the sheet fetched again where only its text was kept. None where PyMuPDF can not run here. */
function sheetFigs(pid, sheet, booklet) {
  const pdf = path.join(CACHE, pid + '.pdf'), keep = pdf + '.figs.json';
  try { const k = JSON.parse(fs.readFileSync(keep, 'utf8')); if (k.v >= 24 || (k.v >= 7 && (k.figs || []).length && !k.figs.some(f => !f.name && !f.eq) && !booklet) || k.columns) return k.figs; /* (v24: sources before the first question; v23: a figure for the questions after it; v22: lettered dots one figure; v21: a formulae sheet's untitled next page; v20: a scanned page's every captioned figure; v19: a figure above the board's copyright notes, a caption's capital letter (4A), a page's photograph smaller before dropped; v18: a roman (i) no part, a quadrilateral's corners, a stem never takes an unnamed figure; v17: a part's label first on its line; v16: a drawing across a number, most below, is that question's; v15: a lettered rectangle and a North line kept; v14: a redrawing too large to hold drawn as its picture; v13: a booklet page's one named figure names every figure on it; v12: a booklet's titled figure named, "Figure 1" over its title's line; its coloured cells never answer boxes: AQA 7037's inserts; a cut holding an unnamed figure, or a booklet's, is cut again) */ /* (v11: a caption on its own line well above its figure, AQA's "Figure 2" 70 points over its graph; a cut with an unnamed figure is cut again, 30 Dec) */ /* (v10: a question on the paper's last page, above its end, read) (v9: a scanned booklet page read by tesseract, numbers read by line; a read that found no figure is read again) (v8: a word's own spacing read as spacing, OCR's "2\u2002"; a v7 read that found no figure is read again, 29 Dec) */ /* (v7: a paper's furniture no figure, tools/figs-furniture.js; a columns paper's own figures, tools/lib/columns-paper.js) (v6: redrawn as SVG by the site, tools/pdf_redraw.py, each on its part) (v4: one figure one picture, with its words; a large rectangle is a figure; v5: OCR's starred numbers, tables to complete) */ } catch (e) { /* not read yet */ }
  if (!fs.existsSync(pdf) && sheet && sheet.url) try { FETCH.to(sheet.url, pdf); } catch (e) { return null; }
  if (!fs.existsSync(pdf)) return null;
  const r = require('child_process').spawnSync('python3', [path.join(ROOT, 'tools', 'sheet-figures.py'), pdf].concat(booklet ? ['--booklet'] : []), { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (r.status) { console.log('sheet-figures: ' + pid + ' not read (' + String(r.stderr || '').trim().split('\n').pop() + ')'); return null; }
  fs.writeFileSync(keep, r.stdout); return JSON.parse(r.stdout).figs;
}
/* ITS FIGURES ON ITS QUESTION'S FIRST PART (in the words, so the one door takes them): each figure a picture before the words; with a drawn
   figure, its labels read as lines ("8 cm", "28°", "x", "Not drawn accurately") and the printed answer line ("Answer ……… cm") leave the words */
const PIC_SIGNS = /[=+\u2212\u2260\u2208\u21d2\u222b\u2264\u2265()\u239b-\u23ad]/g; /* the signs a redrawing may lack (inPic) */
const FIG_TOK = '(?:-?\\d+(?:\\.\\d+)?\\s?(?:mm|cm|m|km|°)|[A-Za-z]°?|\\d+(?:\\.\\d+)?°)';
const FIG_LABEL_P = new RegExp('^\\s*(?:' + FIG_TOK + '(?:\\s{2,}' + FIG_TOK + ')*|not drawn(?: accurately)?|diagram not (?:drawn )?(?:accurately|to scale)|not to scale|(?:answer\\b[\\s.…_]*)?(?:mm|cm|m|km|°|cm²|cm³|m²|m³|degrees)?)\\s*\\.?\\s*$', 'i');
const FIG_LABEL_TAIL = new RegExp('(\\S)\\s{3,}' + FIG_TOK + '(?:\\s{2,}' + FIG_TOK + ')*\\s*(?=<\\/p>)', 'g');
/* a figure's size in the item: its redrawing, else its picture */
const figLen = f => (f.svg || f.png || '').length;
/* A PICTURE MADE TO FIT `room` characters of base64: scaled down and set as a JPEG (pillow), each try smaller, until it fits; unchanged where it
   can not be (no pillow here: it stays too large, and its question withheld as before) */
const SHRINK_PY = `
import sys, io, base64
from PIL import Image
room = int(sys.argv[1]); im = Image.open(io.BytesIO(base64.b64decode(sys.stdin.read()))).convert('RGB')
for k in range(12):
    b = io.BytesIO(); im.save(b, 'JPEG', quality=max(40, 85 - 5 * k)); t = base64.b64encode(b.getvalue()).decode()
    if len(t) <= room: print(t); break
    im = im.resize((max(1, int(im.width * 0.8)), max(1, int(im.height * 0.8))))
`;
function shrinkPic(f, room) {
  if (!(room > 0)) return f;
  const r = require('child_process').spawnSync('python3', ['-c', SHRINK_PY, String(room)], { input: f.png, encoding: 'utf8', maxBuffer: Infinity });
  const t = String(r.stdout || '').trim(); if (!r.status && t && t.length <= room) { f.png = t; f.mime = 'jpeg'; }
  return f;
}
/* A FIGURE AS THE CARD SHOWS IT: redrawn by the site (tools/pdf_redraw.py: its lines, shapes and words in the site's look, full width, a grid
   keeping its coordinates), else -- a photograph, scanned art the tracer can not read -- its picture */
/* (a private-use code a redrawing kept from before tools/pdf_redraw.py glyphs, Wingdings' pen U+F0C0, is dropped: a lost glyph withholds the paper whole) */
const figHtml = (f, alt) => (f.svg ? '<div class="paper-fig">' + f.svg.replace(new RegExp(require('../../js/shared-lost.js').LOST_GLYPH_.source, 'g'), '') + '</div>' : '<p><img src="data:image/' + (f.mime || 'png') + ';base64,' + f.png + '" alt="' + alt + '"></p>');
/* the part a row is (its place's letter: "17b" b), '' for a whole question */
const partLetter = place => (/^\d+(?:\.\d+)?([a-z]*)/.exec(String(place)) || [])[1] || '';
const edgeStrip = f => { const c = f.clip || []; if (c.length < 4 || (f.words || []).length) return false; const w = c[2] - c[0], h = c[3] - c[1]; return w > 0 && w <= 30 && h >= 10 * w; };
function withFigs(w, g, figs, done) {
  /* EACH FIGURE ON ITS OWN PART (owner, 25 Dec: 17(b)'s working came on 17(a)): a figure the paper sets under "(b)" on the first row from (b)
     on; one in the question's own words on its first row */
  const q = parseInt(String(g.place), 10), me = partLetter(g.place);
  let mine = figs.filter(f => f.q === q && !done.has(f) && (g.stem ? !f.part : !f.part || !me || me >= f.part));
  /* (a shared start read from under the question above, `from`: the figure it names there, "Table 1", is its own) */
  if (g.stem && g.from) mine = mine.concat(figs.filter(f => f.q === g.from && !done.has(f) && f.name /* (never an unnamed one, whose empty name any "Fig. 1" matched: 31 Dec, OCR H060 June 2023 02 Q16's case study took Q15's supply diagram) */ && new RegExp('\\b(?:Table|Figure|Fig\\.?)\\s+' + String(f.name).replace(/\./g, '\\.') + '\\b').test(g.words)));
  /* A FIGURE A LATER PART NAMES (walk, 25 Dec: AQA 7132 Nov 2021 17.2 "the other data in Figure 3", the decision tree given only on 17.1):
     a figure of its question, captioned with the name the part's words give it ("Figure 3", "Fig. 6.3", "Table 2", "Item C"), is shown
     on that part too */
  const named = new Set([...String(g.words || '').matchAll(/\b(?:Figure|Fig\.?|Table|Item|Extract|Source)\s+([A-Z]\b|\d+(?:\.\d+)?)/g)].map(m => m[1]));
  /* (and one a later part sets, its lead-in read onto this part's end: AQA 8464B Nov 2021 1F 04.4 "…Figure 5 shows the surface of a leaf.",
     the micrograph set under 04.5; shown here too, and still given to its own part: 31 Dec) */
  const early = new Set(named.size ? figs.filter(f => f.q === q && !done.has(f) && f.name != null && named.has(String(f.name)) && !mine.includes(f)) : []);
  if (named.size) mine = mine.concat(figs.filter(f => f.q === q && (done.has(f) || early.has(f)) && f.name != null && named.has(String(f.name)) && !mine.includes(f)));
  /* (never a page's margin strip: a redrawing no wider than a margin and ten times as tall, with no words of its own, is the page's edge, the
     barred "DO NOT WRITE IN THIS AREA" column drawn as paths, never the question's figure: Edexcel 1MA1 Nov 2019 3H Q17's graph shown beside
     a strip a page tall; tools/checks/fig-edge-strip.js) */
  mine = mine.filter(f => (edgeStrip(f) ? (done.add(f), false) : true));
  if (!q || !mine.length) return;
  /* (each block its own: a table's end too, so the line after a table, ENEM 2023 Q146's "⟦fig10⟧", is read as its own; walk, 28 Dec) */
  const P = String(w.html).split(/(?<=<\/p>|<\/table>|<\/[ou]l>)/), drawn = mine.some(f => !f.eq);
  /* (and a short line whose every word the picture holds, "Costs /", "MC", "Q1 Q2Q3 Q4 Quantity": the picture shows it, never twice) */
  const wordsOf = F => new Set(F.flatMap(f => f.words || [])), made = (shown, x) => { for (let i = x.length; i > 0; i--) if (shown.has(x.slice(0, i)) && (i === x.length || made(shown, x.slice(i)))) return true; return false; };
  /* (a line the redrawing holds whole, any length: AQA's choices "11 7.5 9 4", a table's row; a picture's, six words at most) */
  /* (a sign the picture's own words lack is no word of the line: the redrawing reads the PDF as printed, where a custom-encoded SymbolMT subset
     keeps its =, −, + and brackets as bare codes, while the words read them from the mended copy, tools/lib/pdf-encodings.js SYMBOLMT_GLYPHS;
     29 Dec, 9MA0 June 2024 Paper 1's equations shown twice, as the picture and again as words) */
  const inPic = (t, F) => { if (t.trim() && !t.replace(PIC_SIGNS, '').trim() && F.some(f => f.svg) && ![...wordsOf(F)].some(x => new RegExp(PIC_SIGNS.source).test(x))) return true; /* (a line of signs alone beside a redrawing, a lone "∫": the picture's) */
    const sh = wordsOf(F), lost = ![...sh].some(x => new RegExp(PIC_SIGNS.source).test(x)) /* (only a picture holding no sign at all has lost them) */;
    const ws = t.trim().split(/\s+/).map(x => (lost ? x.replace(PIC_SIGNS, '') : x)).filter(Boolean); if (ws.length > 0 && (ws.length <= 6 || F.some(f => f.svg)) && ws.every(x => made(sh, x))) return true;
    /* (or the line as the words read it with its powers lost, where the redrawing keeps them: AQA 8300 Nov 2017 3H Q15's choices "2xy  2xy  12x y
       24x y" under the picture's "2xy² 2xy 12x³y² 24x⁴y³", Nov 2021 2F Q27's "Volume of a sphere =  πr where r is the radius" under its
       "4/3 πr³": the picture's words run together, each power after a letter dropped (and a fraction's lone figures, set above and below), hold the line run together; tools/checks/fig-power-line.js) */
    const flat = x => x.replace(/\s+/g, ''), pic = F.filter(f => f.svg).map(f => flat((f.words || []).filter(x => !/^\d+$/.test(x)).map(x => x.replace(/(\p{L})\d+/gu, '$1')).join(' ')));
    return flat(t).length >= 8 && pic.some(x => x.indexOf(flat(t)) !== -1); };
  const text = p => p.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  /* ITS FIGURES WITHIN WHAT ONE LEDGER ITEM HOLDS (22 Dec: a question with many figures was 289,208 characters, over the 6 cells an item
     holds, and the Ledger refused its whole pack): figures are taken in order while they fit half the item's room (its words and answer the
     rest); one left out leaves its question withheld as missing a figure, never a pack refused */
  const room = 3 * require('../lib/one-settings.js').values().storeLimits.libCell; let used = 0;
  /* (a photograph over what is left is drawn smaller, never dropped: walk, 28 Dec, ENEM 2023 Q146's cistern photo held "[MISSING: a figure too
     large to hold]" and hid the paper whole; tools/checks/fig-room.js) */
  mine.forEach(f => { if (!f.svg && f.png && used + figLen(f) > room) shrinkPic(f, room - used); if (used + figLen(f) <= room) used += figLen(f); });
  used = 0;
  mine = mine.filter(f => (used + figLen(f) <= room ? (used += figLen(f), true) : false));
  mine.forEach(f => { if (!early.has(f)) done.add(f); });
  /* EACH FIGURE WHERE ITS WORDS WERE (the line the flat text read it as), else before the words */
  const at = new Map(), out = [];
  P.forEach((p, i) => { const t = text(p), f = drawn && (FIG_LABEL_P.test(t) ? mine.find(x => !x.eq && !at.has(x) && (x.words || []).length === 0) || true : mine.find(x => !x.eq && inPic(t, [x])) || (inPic(t, mine.filter(x => !x.eq)) ? true : null));
    if (f && f !== true && !at.has(f)) at.set(f, out.length);
    /* (a figure's label alone on its line (FIG_LABEL_P) beside a sum the sheet prints as a picture: the picture's too, as beside a redrawing; 1MA1 Nov 2019 3H Q10a's "x" and
       "y" left of its simultaneous equations, shown only while a margin strip stood beside them: 1 Jan, tools/checks/fig-edge-strip.js) */
    if (!f && !drawn && mine.some(x => x.eq && x.svg) && FIG_LABEL_P.test(t)) return;
    if (!f) out.push(p.replace(FIG_LABEL_TAIL, '$1')); });
  const alt = f => (f.eq ? 'The sum as the sheet prints it' : 'The figure from the sheet');
  /* (in the paper's order: by page, then down it) */
  const ord = f => f.page * 1e4 + (f.clip || [0, 0])[1];
  mine.forEach(f => { if (!at.has(f)) at.set(f, 0); }); /* (one its words do not place: before the words) */
  /* (never out of the paper's order: a figure is set no earlier than the one above it on the paper) */
  const placed = [...at.entries()].sort((a, b) => ord(a[0]) - ord(b[0])); placed.forEach((e, i) => { if (i) e[1] = Math.max(e[1], placed[i - 1][1]); });
  placed.reverse().forEach(([f, k]) => out.splice(k, 0, figHtml(f, alt(f))));
  w.html = out.join('');
  (keyer.figs = keyer.figs || []).push(w.id);
  mine.forEach(f => { const k = keyer.kinds = keyer.kinds || { vector: 0, traced: 0, picture: 0 }; k[!f.svg ? 'picture' : /data-traced/.test(f.svg) ? 'traced' : 'vector']++; });
}
/* A GRAPH DRAWN ON THE PAPER'S OWN GRID, ITS KEY WORKED OUT FROM ITS WORDS (owner, 25 Dec: drawing answers go straight onto the paper's
   own grid, marked by code): "draw the graph of y = 2x – 5 for values of x from –2 to 5" names the curve and its run, so its points are
   computed (every half step of the run) and the key is a curve through them, read in the grid's own numbers (frame from its labels,
   js/mark-draw.js frameOf). The redrawn grid becomes the row's `diagram`, the answering space; a key whose own right drawing does not score
   full, or a near miss not less (markDrawnSound_, the marker's self-test), is never made. Nothing where the words name no such graph. */
const GRAPH_RE = /draw the graph of\s+([a-zA-Z])\s*=\s*(.+?)\s+for values of\s+([a-zA-Z])\s+from\s+([-–−]?\d+(?:\.\d+)?)\s+to\s+([-–−]?\d+(?:\.\d+)?)/i;
/* the expression as the words hold it ("2x – 5", "x<sup>2</sup> − x − 2", a fraction set as m-frac) to a function of v; null where any token is not maths */
function exprFn(h, v) {
  const t = String(h).replace(/<span class="m-frac"[^>]*><span[^>]*>([^<]*)<\/span><span[^>]*>([^<]*)<\/span><\/span>/g, '(($1)/($2))').replace(/<sup>([^<]*)<\/sup>/g, '^($1)').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')
    .replace(/[–−]/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, ' ').trim();
  const tok = t.match(/\d+(?:\.\d+)?|[a-zA-Z]|[-+*/^()]/g); if (!tok || tok.join('') !== t.replace(/\s/g, '')) return null;
  if (tok.some(k => /^[a-zA-Z]$/.test(k) && k !== v)) return null;
  let i = 0; const peek = () => tok[i], eat = () => tok[i++];
  const atom = () => { const k = eat(); if (k === '(') { const e = sum(); if (eat() !== ')') throw 0; return e; } if (k === '-') { const a = pow(); return x => -a(x); } if (k === v) return x => x; if (/^\d/.test(k)) { const n = +k; return () => n; } throw 0; };
  const pow = () => { const a = atom(); if (peek() === '^') { eat(); const b = atom(); return x => Math.pow(a(x), b(x)); } return a; };
  const prod = () => { let a = pow(); for (;;) { const k = peek(); if (k === '*' || k === '/') { eat(); const b = pow(), c = a; a = k === '*' ? x => c(x) * b(x) : x => c(x) / b(x); } else if (k && (k === '(' || k === v || /^\d/.test(k))) { const b = pow(), c = a; a = x => c(x) * b(x); } else return a; } };
  const sum = () => { let a = prod(); for (;;) { const k = peek(); if (k === '+' || k === '-') { eat(); const b = prod(), c = a; a = k === '+' ? x => c(x) + b(x) : x => c(x) - b(x); } else return a; } };
  try { const f = sum(); return i === tok.length ? f : null; } catch (e) { return null; }
}
let MARKER_ = null;
function marker() { return MARKER_ || (MARKER_ = require('../lib/marker-vm.js').load(['markDrawnSound_', 'drawFig_'])); }
function graphKey(w, marks, figs, qFigs) {
  /* (its words as the page reads them: the row's, and those its redrawn figures hold, a fraction read as (top)/(bottom)) */
  const m = GRAPH_RE.exec(String(w.html).replace(/<div class="paper-fig">[\s\S]*?<\/div>/g, ' ').replace(/<\/p>/g, ' ').replace(/<p>/g, ' ') + ' ' + (figs || []).map(f => f.read || '').join(' ')); if (!m || w.draw_answer) return;
  const num = x => +String(x).replace(/[–−]/, '-'), a = num(m[4]), b = num(m[5]), f = exprFn(m[2], m[3]); if (!f || !(b > a)) return;
  const grids = [...String(w.html).matchAll(/<div class="paper-fig">(<svg[\s\S]*?<\/svg>)<\/div>/g)].map(x => x[1]).filter(svg => { try { const g = marker().drawFig_(svg).grid; return !!g && g.xs.length > 3 && g.ys.length > 3; } catch (e) { return false; } });
  /* (a grid the words place elsewhere, "On the grid opposite": the one grid among its question's figures) */
  const isGrid = svg => { try { const g = marker().drawFig_(svg).grid; return !!g && g.xs.length > 3 && g.ys.length > 3; } catch (e) { return false; } };
  if (!grids.length) (qFigs || []).forEach(f => { if (f.svg && isGrid(f.svg)) grids.push(f.svg); });
  if (grids.length !== 1) return;
  const at = []; for (let k = 0; k <= 2 * (b - a) + 1e-9; k++) { const x = a + k / 2, y = f(x); if (!isFinite(y)) return; at.push([x, Math.round(y * 1e4) / 1e4]); }
  const straight = at.every(p => Math.abs((p[1] - at[0][1]) * (b - a) - (at[at.length - 1][1] - at[0][1]) * (p[0] - a)) < 1e-6);
  const key = JSON.stringify({ one: 1, frame: { is: 'grid' }, pieces: [straight ? { is: 'line', as: 'through', at: [at[0], at[at.length - 1]] } : { is: 'curve', as: 'through', at }], marks: Number(marks) || 1 });
  try { if (!marker().markDrawnSound_(key, grids[0], Number(marks) || 1)) return; } catch (e) { return; }
  w.draw_answer = key; w.diagram = grids[0]; w.html = w.html.replace('<div class="paper-fig">' + grids[0] + '</div>', '');
  (keyer.graphs = keyer.graphs || []).push(w.id);
}
/* the figures a question's words name ("Fig. 3", "Figure 2.1"), not among its own page's figures, from the booklet's: before its words, within its room */
const FIG_NAME_RE = /\bFig(?:ure|\.)?\s?(\d{1,2}(?:\.\d{1,2})?[a-z]?)\b/gi;
function withBookFigs(w, g, own, book, done) {
  const q = parseInt(String(g.place), 10), names = [...new Set([...String(w.html).replace(/<[^>]*>/g, ' ').matchAll(FIG_NAME_RE)].map(m => m[1]))];
  const mineNamed = new Set(own.filter(f => f.q === q).map(f => f.name).filter(Boolean)), room = 3 * require('../lib/one-settings.js').values().storeLimits.libCell;
  let used = (String(w.html).match(/data:image\/(?:png|jpeg);base64,[A-Za-z0-9+\/=]+/g) || []).reduce((t, x) => t + x.length, 0);
  const add = names.filter(n => !mineNamed.has(n) && !done.has(q + '|' + n)).flatMap(n => book.filter(f => f.name === n).sort((x, y) => figLen(y) - figLen(x))).filter(f => f && (used + figLen(f) <= room ? (used += figLen(f), true) : false));
  if (!add.length) return; add.forEach(f => done.add(q + '|' + f.name)); /* (all of one name, the largest first: a map and its key) */
  w.html = add.map(f => figHtml(f, 'Fig. ' + f.name + ' from the resource booklet')).join('') + w.html;
}
/* a held paper's printed questions no id holds, as new cards (main: A HELD PAPER'S PRINTED QUESTIONS NO ROW HOLDS): the numbers after the last
   held one, none skipped, each a whole question or part with words; none when the run breaks. Pure. */
/* (and A PART PRINTED WHOLE WHERE ITS HELD ROWS WERE A HAND SPLIT, `retired` (judge: "10a" and "10b" held where STA KS2 2024 Paper 3 prints 10
   whole; 29 Dec, 10a held keyless for ever): its read row is made, worth what the paper prints, and the split rows retired beside it, so the
   printed part carries the scheme's key. tools/checks/split-whole.js) */
function newPrinted(pid, heldRows, got, ids, retired) {
  const have = new Set(heldRows.map(r => r.row_id));
  const cards = got.filter(g => !have.has(g.id) && !ids.has(g.id) && g.words && !got.some(y => y.place.length > g.place.length && y.place.startsWith(g.place))).map(g => { const p = NUMBERED_RE.exec(g.place) || [, g.place, ''];
    return Object.assign({ row_id: g.id, paper_id: pid, question: p[1] }, p[2] ? { part: p[2].replace(/\./g, '') } : {}, { kind: 'question', marks: g.marks ? String(g.marks) : '', active: 'True', lib_has: g.answer ? 'html answer' : 'html' }); });
  /* (only the printed run carried on: the new questions are the numbers after the last held one, none skipped, so a stray figure is never a question) */
  /* (and a part newly read inside a question already held, with its own marks: 9BS0 June 2023 Paper 1's 2c, read once its far-set letter was
     known, never got a row because only numbers after the last held one were added) */
  const heldQ = new Set(heldRows.map(r => String(+r.question || ''))), part = cards.filter(c => heldQ.has(String(+c.question)) && c.part && +c.marks > 0), rest = cards.filter(c => !heldQ.has(String(+c.question)));
  const qn = [...new Set(rest.map(c => +c.question))].sort((x, y) => x - y), top = Math.max(0, ...heldRows.map(r => +r.question || 0));
  const gone = new Set(retired || []), whole = cards.filter(c => !c.part && +c.marks > 0 && heldQ.has(String(+c.question))
    && heldRows.filter(r => String(+r.question) === String(+c.question)).every(r => gone.has(r.row_id)));
  return part.concat(whole, qn.some((n, i) => n !== top + 1 + i) ? [] : rest);
}
/* A PAPER'S SHARED STARTS AS PREAMBLE ROWS (read: got.stems), each before the parts it stands over so its figures are its own: no marks, no
   answer; its id the stem's, or with STEM_OWN where its question is a single part of that id */
const heldEmptyStems = (all, pid, sent) => (all || []).filter(r => r.paper_id === pid && r.kind === 'preamble' && r.active !== 'False' && /^S-/.test(r.row_id) && !sent.has(r.row_id) && !r.lib_has && !r.figure && !r.diagram);
function stemRows(pid, got, key, held) {
  const ids = new Set(got.map(g => g.id));
  return (got.stems || []).slice().sort((a, b) => (b.from != null) - (a.from != null)).filter(st => /^P-/.test(pid) && got.some(g => +g.place.split(/[.a-z]/)[0] === +st.q)).map(st => {
    /* (a start the Ledger already holds, S-Q-… from before the machine read papers: its words go under that id, no card, so no second start) */
    const old = held && held.has('S-' + st.id), id = old ? 'S-' + st.id : ids.has(st.id) ? st.id + STEM_OWN : st.id, w = key({ id, html: wordsHtml(st.words) }, Object.assign({}, st, { id, marks: 0 }));
    delete w.accept; delete w.answer; delete w.draw_answer; delete w.diagram;
    if (old) return w;
    return Object.assign(w, { card: JSON.stringify({ row_id: id, paper_id: pid, question: String(+st.q), kind: 'preamble', active: 'True', lib_has: 'html' }) }); });
}
function newRows(pid, got, cards, sheet, stems) {
  const word = new Map(got.map(g => [g.id, g])), key = keyer(pid, got, sheet);
  return (stems ? stemRows(pid, got, key, stems instanceof Set ? stems : null) : []).concat(cards.map(r => { const g = word.get(r.row_id), w = key(g ? rowOf(r.row_id, g) : { id: r.row_id }, g);
    return Object.assign(w, { card: JSON.stringify(g && g.spec && !r.spec_ref ? Object.assign({}, r, { spec_ref: g.spec }) : r) }); }));
}
/* THE PACKS the papers workflow posts to the Ledger (backend/library-machine.gs), from the rows made (each with its paper in paperOf) and the
   reading booklets; the minted papers' count is returned (the run deploys when any went) */
function packs(packDir, made_rows, paperOf, booklets, asked) {
  let minted = 0; fs.mkdirSync(packDir, { recursive: true }); /* a paper is never split between packs, so a refused pack leaves no paper half in */
    /* what was sent is kept per paper (its id and the hash of its rows, in the cache's sent.json): a paper sent unchanged is not packed again */
    const sentF = path.join(CACHE, 'sent.json'), sent = fs.existsSync(sentF) ? JSON.parse(fs.readFileSync(sentF, 'utf8')) : {};
    /* ONE ROW PER ID (25 Dec: a re-carded document card and its new total both went, "questions has D-P-AQA-7366-1906-2M twice", refusing the
       pack): each later row of an id was made from the card as the earlier one left it, so the last is the whole of it */
    made_rows = [...new Map(made_rows.map(r => [r.id, r])).values()];
    const byPaper = new Map(); made_rows.forEach(r => { const pid = paperOf.get(r.id); (byPaper.get(pid) || byPaper.set(pid, []).get(pid)).push(r); });
    const hashOf = rs => require('crypto').createHash('sha256').update(JSON.stringify(rs)).digest('hex');
    /* A PAPER ASKED FOR BY NAME IS SENT AGAIN though sent unchanged (24 Dec, rows written to a questions book since replaced): its record of
       being sent is forgotten, kept so, so a pack left for the next run, or a paper the budget left unread, still goes */
    if (asked && asked.size) { asked.forEach(pid => delete sent[pid]); fs.writeFileSync(sentF + '.part', JSON.stringify(sent)); fs.renameSync(sentF + '.part', sentF); }
    /* A ROW TOO BIG FOR THE LEDGER (25 Dec: OCR H420 2021 01 16bi, 303,376 characters, refused its whole pack of papers): its paper stays out
       of the packs, named, so it never sinks the papers packed with it (six cells of 50,000 are what a row may hold) */
    const BIG = 290000, big = [...byPaper].filter(([, rs]) => rs.some(r => JSON.stringify(r).length > BIG)).map(([pid, rs]) => pid + ' (' + rs.filter(r => JSON.stringify(r).length > BIG).map(r => r.id).join(' ') + ')');
    if (big.length) { console.log('paper-parse --words: ' + big.length + ' paper(s) hold a row too big for the Ledger, not sent: ' + big.join(', ')); big.forEach(b => byPaper.delete(b.split(' ')[0])); }
    const todo = [...byPaper].map(([pid, rs]) => [pid, rs, hashOf(rs)]).filter(([pid, , h]) => sent[pid] !== h);
    /* a paper sent before whose words changed (a parser fix) goes ahead of new papers, so a correction never waits behind a crawl's backlog */
    todo.sort((a, b) => (sent[b[0]] ? 1 : 0) - (sent[a[0]] ? 1 : 0));
    minted = todo.filter(([, rs]) => rs.some(r => r.card)).length;
    console.log('paper-parse --words: ' + (byPaper.size - todo.length) + ' papers sent before, unchanged; ' + todo.length + ' to send');
    /* (only the rows the Ledger does not already hold as they are: tools/lib/row-sent.js; a paper none of whose rows changed is sent as it is) */
    const RS = require('../lib/row-sent.js'), sentRows = RS.read(CACHE); let rowsSame = 0;
    todo.forEach(t => { if (asked && asked.has(t[0])) return; /* (a paper asked for by name goes whole, as above) */ const ch = RS.changed(t[1], sentRows); rowsSame += t[1].length - ch.length; t[1] = ch; });
    todo.filter(([, rs]) => !rs.length).forEach(([pid, , h]) => { sent[pid] = h; });
    if (todo.some(([, rs]) => !rs.length)) { fs.writeFileSync(sentF + '.part', JSON.stringify(sent)); fs.renameSync(sentF + '.part', sentF); }
    for (let i = todo.length - 1; i >= 0; i--) if (!todo[i][1].length) todo.splice(i, 1);
    /* A PAPER READ IS NOT DONE UNTIL IT LANDS (drain 53170087280, 1 Jan: ~400 papers read at the stale list's head, 25 sent, 206 packs left;
       each read was written in fresh.json, so the stale tier passed over the rest and their fixes waited behind every other paper): a paper
       with rows to send is struck from fresh.json here, and tools/send-packs.js writes it back when its part lands. tools/checks/fresh-sent.js */
    { const fr = readJson(FRESH_FILE(), {}); let n = 0; todo.forEach(([pid]) => { if (fr[pid]) { delete fr[pid]; n++; } });
      if (n) { fs.writeFileSync(FRESH_FILE() + '.part', JSON.stringify(fr)); fs.renameSync(FRESH_FILE() + '.part', FRESH_FILE()); } }
    if (rowsSame) console.log('paper-parse --words: ' + rowsSame + ' rows the Ledger holds as they are, not sent');
    const packs = []; let cur = [], keys = {};
    todo.forEach(([pid, rs, h]) => { if (cur.length && cur.length + rs.length > 100) /* (100 rows: 300 ran past a call's six minutes, 28 Dec; tools/send-packs.js halves any that still does) */ { packs.push([cur, keys]); cur = []; keys = {}; } cur.push(...rs); keys[pid] = h; });
    if (cur.length) packs.push([cur, keys]);
    for (let i = 0; i < packs.length; i++) { const [part, k] = packs[i], vouch = part.filter(r => r.card).map(r => ({ id: r.id })), name = path.join(packDir, 'machine-' + String(i).padStart(3, '0'));
      fs.writeFileSync(name + '.json', JSON.stringify(Object.assign({ version: 1, note: Object.keys(k).length + ' papers', files: { questions: part } }, vouch.length ? { cards: { questions: vouch } } : {})));
      fs.writeFileSync(name + '.sent', JSON.stringify(k)); }
    /* THE BOOKLETS in packs of their own, after the papers (a door that does not take them yet refuses only these), each sent once per text */
    const bk = [...booklets.values()].map(b => [b.id, b, hashOf(b)]).filter(([id, , h]) => sent[id] !== h);
    for (let i = 0; i < bk.length; i += 10) { const part = bk.slice(i, i + 10), name = path.join(packDir, 'machine-' + String(packs.length + i / 10).padStart(3, '0'));
      fs.writeFileSync(name + '.json', JSON.stringify({ version: 1, note: part.length + ' reading booklets', files: { inserts: part.map(x => x[1]) } }));
      fs.writeFileSync(name + '.sent', JSON.stringify(Object.fromEntries(part.map(([id, , h]) => [id, h])))); }
    if (bk.length) console.log('paper-parse --words: ' + bk.length + ' reading booklets to send');
    /* how many new papers' cards went with them, so the run deploys once they are in the Ledger */
    fs.writeFileSync(path.join(packDir, '..', 'minted.txt'), String(minted) + '\n');  return minted;
}

async function words_main(argv) {
  /* --budget M: the reader stops itself after M minutes and writes the packs of what it read, so a long read never dies mid-file (each
     PDF and OCR is cached whole as it goes) and the next run starts where this one stopped */
  const bAt = argv.indexOf('--budget'), end = bAt < 0 ? Infinity : Date.now() + +argv[bAt + 1] * 60e3; if (bAt >= 0) argv = argv.filter((a, i) => i !== bAt && i !== bAt + 1);
  /* THE BUDGET HOLDS THE WORK AFTER THE PAPERS TOO (papers run 52405464270, 28 Dec: the papers stopped at 55 minutes, then their reading booklets
     were read for 20 more and the step was killed at 75, nothing packed, the cache's save lost): the papers stop at three quarters of the budget,
     the booklets at the budget, so the packs are written inside it. tools/checks/papers-budget.js */
  const readEnd = end === Infinity ? Infinity : end - (end - Date.now()) * 0.25;
  const at = argv.indexOf('--pack'), packDir = at < 0 ? '' : argv[at + 1], args = argv.filter((a, i) => a !== '--revive' && (at < 0 || (i !== at && i !== at + 1)));
  let minted = 0; const paperOf = new Map(), sheetRules = [0, 0];
  const made_rows = [];
  /* (a card the machine sends again keeps its paper, and the door takes a card only on a P-/W- paper: a row minted on a hand-made
     paper (RS…, 29 Dec: P-1MA1-1906-1F 17i, P-1MA1-2211-3H, P-AQA-7408-2011-3BD refused every run, the pack with it) has its marks set by
     --revive as a row of data/questions.json, never by its card) */
  const doorCard = c => /^[PW]-/.test(String(c.paper_id || ''));
  const revived = [], machineCard = new Map((() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/machine/cards.json'), 'utf8')); } catch (e) { return []; } })().map(c => [c.row_id, c]));
  const chain = chainOf('england');
  /* HELD PAPERS READ AS HELD (31 Dec: a read with the Ledger's cards fetched but never merged, tools/machine-cards.js not run, took every held
     paper for a new one and left 13 of a 59-paper sample whole, "left, new paper", no row of theirs read): stop, said, where data/questions.json
     holds under half the machine's papers. tools/checks/papers-held-merged.js */
  { const u = unmerged(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')), [...machineCard.values()]); if (u) throw new Error('paper-parse --words: ' + u); }
  const held = new Map();
  const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')), allIds = new Set(all.map(r => r.row_id)), M = mintFrom(all, chain, (require('../lib/one-settings.js').values().iscedLevels.school || {}).uk);
  all.forEach(r => { const pid = paperOfRow(r); if (r.kind === 'question' && pid && r.active !== 'False') (held.get(pid) || held.set(pid, []).get(pid)).push(r); });
  /* A CHAIN PAPER HELD UNDER ANOTHER ID OF ITS SERIES (1 Jan: P-9MA0-2306-P1 held as P-9MA0-2306-01): read as the held id, so its words go
     to the held rows and no card is made beside them (tools/lib/paper-id.js key; tools/checks/paper-key.js) */
  heldAs(chain.papers, held, M.papers);
  all.forEach(r => { if (r.kind === 'document' && r.paper_id && MATHS_SUBJECTS.test(r.subject || '')) mathsPapers.add(r.paper_id); });
  all.forEach(r => { if (r.kind === 'question' && mathsPapers.has(r.paper_id)) mathsPapers.add(paperOfRow(r)); });
  /* a worksheet of a maths source (its layout card's subject) is read with its maths too */
  chain.papers.forEach(x => { if (x.sheet && /\bmath/i.test(String((x.sheet.card || {}).subject || ''))) mathsPapers.add(x.paper_id); });
  /* (and a past paper the chain names as maths, before any row of it is held: 30 Dec, Edexcel 9MA0 June 2023 Paper 2 and 9FM0's papers,
     no document row yet and no subject in their covers' facts, were read as words, their brackets kept as lost glyphs in every key) */
  chain.papers.forEach(x => { if (/^P-/.test(x.paper_id) && /\bmath/i.test(String(x.name || ''))) mathsPapers.add(x.paper_id); });
  const priv = path.join(ROOT, 'data-private/questions.json'), W = fs.existsSync(priv) ? JSON.parse(fs.readFileSync(priv, 'utf8')) : null;
  /* (an id ending in * names every paper of the chain it starts: "W-CBM-*", a whole worksheet source read again, its ids kept short in the run's name) */
  const globbed = args.flatMap(a => a.endsWith('*') ? [...new Set(chain.papers.filter(x => x.role === 'qp' && x.paper_id.startsWith(a.slice(0, -1))).map(x => x.paper_id))] : [a]);
  const pids = args.length ? globbed : readOrder([...held.keys()], chain.papers, M.papers, new Set([...held].filter(([, rs]) => rs.some(awaitsKey)).map(([p]) => p)), new Set([...lostPapers(all), ...askedPapers(ASKED_FILE, all)]), walkFailed(WALK_FILE), staleLeft(readJson(STALE_FILE, {}), readJson(FRESH_FILE(), {})));
  /* (a retired source's sheets are read no more: owner, 22 Dec, every company worksheet retired) */
  { const off = require('../lib/sources.js').load().retired().flatMap(id => ['W-' + id + '-', 'P-' + id + '-']); for (let i = pids.length - 1; i >= 0; i--) if (off.some(p => pids[i].startsWith(p))) pids.splice(i, 1); }
  let made = 0, rows = 0, left = 0, retired = 0; const whyPaper = {}, show = {}, tally = (k, pid) => (whyPaper[k] = whyPaper[k] || []).push(pid);
  const hasMs = pid => chain.papers.some(x => x.paper_id === pid && x.role === 'ms');
  /* a row's words, and its answer only where there is one: a row sent without `answer` keeps the one it holds, and gains it when the scheme comes */
  const row = rowOf;
  const pidsRead = [];
  /* A PAPER WHOSE READ NEVER ENDS IS LEFT, SAID (papers run 52896536656, 31 Dec: one paper's read hung past the budget, the step was killed at
     70 minutes with nothing packed, and the ~4,600 papers waiting to be read again under the new font tables were never asked for again): the
     paper being read is written down before its read (reading.json) and struck after; one still written down when a run starts was the one a
     killed run was reading, kept in hung.json and read no more unless asked for by name. tools/checks/papers-budget.js */
  /* (and a paper whose file could not be fetched, 1 Jan: 35 cdn.sanity.io PDFs fetched and failed every run, is left the same way: its stamp
     is the reader's and its files' addresses, so a changed address, or another reader, fetches it again. tools/checks/papers-left-fetch.js) */
  const leftStamp = pid => leftStampOf(READER_V(), chain.papers, pid);
  const leftF = path.join(CACHE, 'left.json'), leftNew = (() => { try { return JSON.parse(fs.readFileSync(leftF, 'utf8')); } catch (e) { return {}; } })(), keepLeft = () => { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(leftF + '.part', JSON.stringify(leftNew)); fs.renameSync(leftF + '.part', leftF); };
  const readingF = path.join(CACHE, 'reading.json'), hungF = path.join(CACHE, 'hung.json'), hung = (() => { try { return JSON.parse(fs.readFileSync(hungF, 'utf8')); } catch (e) { return {}; } })();
  { let was = null; try { was = JSON.parse(fs.readFileSync(readingF, 'utf8')).pid; } catch (e) { was = null; }
    if (was) { hung[was] = new Date().toISOString(); fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(hungF, JSON.stringify(hung)); fs.rmSync(readingF, { force: true }); console.log('::warning::paper-parse --words: ' + was + ' was being read when the last run was killed: read no more unless asked for by name'); }
    if (!args.length) for (let i = pids.length - 1; i >= 0; i--) if (hung[pids[i]]) pids.splice(i, 1);
    /* A NEW PAPER LEFT UNMADE IS READ AGAIN ONLY UNDER ANOTHER READER (31 Dec: 1,789 crawled papers no card holds were read first every run,
       each left again for the same reason, "some part lacks marks", so every run's budget went on them and the ~4,450 held papers waiting to
       be read again under the new font tables moved 16-38 a run): one left is kept in left.json with the reader's stamp (READER_V, the
       reader and the files it requires hashed) and passed over while the stamp holds: a change to the reader reads them again, an edit
       elsewhere in main does not (a stamp of every tools/lib file changed most hours: run 53039694458 left 980, the next run read them all again) */
    if (!args.length) { const n0 = pids.length; for (let i = pids.length - 1; i >= 0; i--) if (leftNew[pids[i]] && leftNew[pids[i]].v === leftStamp(pids[i])) pids.splice(i, 1);
      if (n0 > pids.length) console.log('paper-parse --words: ' + (n0 - pids.length) + ' new paper(s) left unmade under this reader before, passed over'); }
    if (Object.keys(hung).length) console.log('paper-parse --words: ' + Object.keys(hung).length + ' paper(s) whose read never ended, left: ' + Object.keys(hung).join(' ')); }
  /* READ NO MORE THAN THE SEND STEP TAKES (drain 53170087280, 1 Jan: 437 papers read in 41 minutes, 25 sent in the send step's 40, 206 packs
     left and read again next run): the rows to send are counted as papers are read (tools/lib/row-sent.js), and reading stops once they
     would fill the send step's budget at its last pace (.cache/papers/send-rate.json, tools/send-packs.js), so the run ends sooner and the
     next begins; no budget is raised. tools/checks/read-send-balance.js */
  const sendRate = readJson(path.join(CACHE, 'send-rate.json'), null), sendMs = +process.env.SEND_BUDGET_MS || 0, sentRowsR = require('../lib/row-sent.js').read(CACHE);
  let toSend = 0, seenRows = 0;
  for (const [n, pid] of pids.entries()) {
    if (!args.length) { toSend += require('../lib/row-sent.js').changed(made_rows.slice(seenRows), sentRowsR).length; seenRows = made_rows.length;
      if (sendFull(toSend, sendRate, sendMs)) { left += pids.length - n; console.log('paper-parse --words: budget spent: the send step is full (' + toSend + ' rows to send); ' + (pids.length - n) + ' papers wait for the next run'); break; } }
    if (Date.now() > readEnd) { left += pids.length - n; console.log('paper-parse --words: budget spent; ' + (pids.length - n) + ' papers wait for the next run'); break; }
    pidsRead.push(pid); let got; fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(readingF, JSON.stringify({ pid, at: Date.now() })); try { got = await read(chain, pid); } catch (e) { fs.rmSync(readingF, { force: true }); left++; tally('paper not read: ' + String(e.message).slice(0, 40), pid); if (!M.papers.has(pid)) { leftNew[pid] = { v: leftStamp(pid), why: String(e.message).slice(0, 80) }; keepLeft(); } continue; } /* (the mark stands through the paper's figures and rows too, and goes when the next paper's is written or the papers end) */
    if (got) { const fr = readJson(FRESH_FILE(), {}); fr[pid] = new Date().toISOString(); fs.writeFileSync(FRESH_FILE() + '.part', JSON.stringify(fr)); fs.renameSync(FRESH_FILE() + '.part', FRESH_FILE()); }
    if (got && !M.papers.has(pid)) { const c = M.mint(pid, got, pdfText(path.join(CACHE, pid + '.pdf')), !hasMs(pid), (chain.papers.find(x => x.paper_id === pid && x.role === 'qp') || {}).sheet, chain.papers.find(x => x.paper_id === pid && x.role === 'qp')); if (c.why) { left++; tally('new paper: ' + c.why, pid); leftNew[pid] = { v: leftStamp(pid), at: Date.now() }; keepLeft(); continue; }
      if (leftNew[pid]) { delete leftNew[pid]; keepLeft(); }
      made++; rows += c.rows.length - 1; minted++;
      newRows(pid, got, c.rows, (chain.papers.find(x => x.paper_id === pid && x.role === 'qp') || {}).sheet, allIds).forEach(w => { paperOf.set(w.id, pid); if (/^W-/.test(pid) && w.html) sheetRules[MARKER.markable(w) ? 1 : 0]++; made_rows.push(w); }); continue; }
    /* A HELD PAPER CARDED BELOW THE STAGE ITS COVER NAMES (live walk, 25 Dec: every 9BS0 paper carded GCSE from its first one's misread):
       its document card goes again with the cover's sixth-form stage and level and no tier (the Ledger replaces it by id) */
    { const dc = got && /^P-/.test(pid) && machineCard.get('D-' + pid), hm = dc && PID.head(pid), s = hm && M.cover(hm[1], pdfText(path.join(CACHE, pid + '.pdf')));
      const lv = s && M.sixth(s) && (s.key_stage !== dc.key_stage || s.level !== dc.level), tr = s && !M.sixth(s) && s.tier && dc.tier && s.tier !== dc.tier;
      /* (and a held card whose subject its cover's heading does not name: KS1 2024 reading Paper 2 carded History, cover() then taking the longest name anywhere) */
      const nm = String((chain.papers.find(x => x.paper_id === pid && x.role === 'qp') || {}).name || '').toLowerCase(), sj = s && s.subject && dc.subject && s.subject !== dc.subject && nm.includes(String(s.subject).toLowerCase()) && !nm.includes(String(dc.subject).toLowerCase()); /* (only where the paper's own name says the cover's subject and not the card's) */
      if (lv || tr || sj) { const c = Object.assign({}, dc, lv ? { key_stage: s.key_stage, level: s.level, band_type: s.band_type, band_value: s.band_value } : {}, tr ? { tier: s.tier } : {}, sj ? { subject: s.subject } : {}); if (lv) delete c.tier;
        paperOf.set(dc.row_id, pid); machineCard.set(dc.row_id, c); made_rows.push({ id: dc.row_id, card: JSON.stringify(c) }); console.log('paper-parse --words: ' + pid + ': document card re-carded ' + (dc.subject || '?') + ' ' + (dc.level || '?') + '/' + (dc.tier || '-') + ' to its cover\'s ' + c.subject + ' ' + c.level + '/' + (c.tier || '-')); } }
    /* A HELD PAPER MINTED AS ONE PART HOLDING THE WHOLE PAPER (walk, 25 Dec: AQA 8462 2F as one 73-mark "10", 7366 2M one 40-mark "1", 8688 4F
       one 48-mark "01"; none reachable in the Finder) that now reads as three or more marked parts: its cards are retired (inactive, marks kept
       in the Ledger's backup), so the next run makes the paper again whole, its ids reused (mintFrom: a retired paper) */
    { const hq = held.get(pid) || [], one = got && hq.length === 1 && machineCard.get(hq[0].row_id), dc = one && machineCard.get('D-' + pid);
      if (dc && +one.marks >= 30 && got.filter(g => g.marks).length >= 3) {
        /* (a question's card rides with words, as the Ledger's door takes it: the read part of its place, else the paper's first) */
        [one, dc].forEach(x => { paperOf.set(x.row_id, pid); const g = /^Q-/.test(x.row_id) && (got.find(y => y.id === x.row_id) || got.find(y => y.words));
          made_rows.push(Object.assign(g ? rowOf(x.row_id, g) : { id: x.row_id }, { card: JSON.stringify(Object.assign({}, x, { active: 'False' })) })); });
        console.log('paper-parse --words: ' + pid + ': one held part of ' + one.marks + ' marks now reads as ' + got.length + ' parts: retired, to be made again whole'); continue; } }
    if (!got || !held.has(pid)) { left++; tally(got ? 'not held' : 'no text', pid); continue; }
    /* (a source whose parts are its answer boxes is read both ways, and the read that leaves fewer held parts unmatched, then matches more, is
       kept: a question whose second mark line is another's is never split against the held set, 23 Dec) */
    if (readOf(pid).boxes) { let flat = null; try { flat = await read(chain, pid, { noBoxes: true }); } catch (e) { flat = null; }
      if (flat) { const score = g => { const j = judge(held.get(pid), g, !hasMs(pid)); return [j.miss.length, -j.map.length]; }, a = score(got), b = score(flat);
        if (b[0] < a[0] || (b[0] === a[0] && b[1] < a[1])) got = flat; } }
    judge.last = []; const { map, miss, retire, fix } = judge(held.get(pid), got, !hasMs(pid));
    /* A MACHINE-MADE PAPER ITS OWN FIXED READ NO LONGER MATCHES (live, 27 Dec: AQA 7677 minted while its direction marks hid "0 3", question 2
       holding 102 marks; read again, "marks differ" left it so for ever): when every held row is a card the machine minted (none typed by hand)
       and the read gives every part its marks, its cards are retired (inactive, kept in the Ledger's backup) and the next run makes it again
       from the read, as a paper read whole as one part is (above). tools/checks/remint.js */
    if (miss.length && remintable(held.get(pid), got, id => machineCard.get(id)) && machineCard.get('D-' + pid)) {
      retireRows(held.get(pid).concat([machineCard.get('D-' + pid)], all.filter(r => r.kind === 'preamble' && r.active !== 'False' && paperOfRow(r) === pid)).map(x => machineCard.get(x.row_id) || x)) /* (its shared starts with it) */.forEach(w => { paperOf.set(w.id, pid); made_rows.push(w); });
      console.log('paper-parse --words: ' + pid + ': its machine cards no longer match its read (' + miss.length + ' unmatched): retired, to be made again'); continue; }
    if (miss.length) { left++; if (!args.length && (show[pid.split('-')[1]] = (show[pid.split('-')[1]] || 0) + 1) <= 6) console.log('  e.g. ' + pid + ': held ' + held.get(pid).map(r => r.row_id.split('-').pop() + '/' + r.marks).slice(0, 12).join(' ') + ' | failing ' + judge.last.slice(0, 10).join(' ') + ' | read ' + got.map(x => x.place + '/' + x.marks + (x.answer ? '' : '!a')).slice(0, 16).join(' ')); if (!args.length && miss.length === held.get(pid).length && (show['t' + pid.split('-')[2]] = (show['t' + pid.split('-')[2]] || 0) + 1) === 1 && Object.keys(show).filter(k => k[0] === 't').length <= 8) {
      /* how this paper prints its numbers: the first 20 characters of the lines that open with a digit, shown as structure only */
      const t = pdfText(path.join(CACHE, pid + '.pdf')).split('\n').filter(l => /^\s{0,12}\d/.test(l)).slice(0, 14).map(l => JSON.stringify(l.slice(0, 20)));
      console.log('  lines of ' + pid + ': ' + t.join(' '));
    }
    const noAns = judge.last.find(x => /:no\(/.test(x));
    if (!args.length && noAns && (show['m' + pid.split('-')[1]] = (show['m' + pid.split('-')[1]] || 0) + 1) <= 4 && fs.existsSync(path.join(CACHE, pid + '.ms.pdf'))) {
      /* where the mark scheme prints the part whose answer was not read: structure only, 24 characters a line */
      const qn = String(+placeOfId(noAns.split(':')[0]).split(/[.a-z]/)[0]), L = pdfText(path.join(CACHE, pid + '.ms.pdf')).split('\n');
      const i = L.findIndex((l, k) => k > 40 && new RegExp('^\\s{0,12}0?\\s{0,4}' + qn.split('').join('\\s{0,4}') + '\\b').test(l));
      console.log('  ms of ' + pid + ' at ' + noAns + ': ' + L.slice(Math.max(0, i), i + 10).map(l => JSON.stringify(l.slice(0, 24))).join(' '));
    }
    /* THE LESSON OF 21 DEC (1st Class Maths Edexcel vs rows held under its id): parts that do not match a held set are first asked WHY: a
       held set from another origin (another board, publisher, or a copy from elsewhere: tools/worksheets.js clashOf) is a clash of identity,
       never a misread; the importer gives such a sheet its own id (idOf) and this line says so, so no one fixes a reader that read right */
    const qpE = chain.papers.find(x => x.paper_id === pid && x.role === 'qp') || {}, heldDoc = all.find(r => r.paper_id === pid && r.kind === 'document');
    const WS = require('../worksheets.js'), clash = qpE.sheet && heldDoc ? WS.clashOf(heldDoc, { company: (qpE.sheet.card || {}).company }, { board: (qpE.sheet.card || {}).exam_board || '' }, WS.hostOf(qpE.sheet.url)) : '';
    if (clash) { tally('held set is another ' + clash + ' (a clash of identity, not a misread)', pid); if (args.length) console.log(pid + ': held set is another ' + clash + ' (held from ' + (heldDoc.source_url || '?') + '): not compared; its sheet takes its own id'); continue; }
    tally(miss.length === held.get(pid).length ? 'no part matched (a misread)' : miss.length > held.get(pid).length / 2 ? 'most parts unmatched' : 'some parts unmatched', pid); if (args.length) console.log(pid + ': ' + miss.length + ' of ' + held.get(pid).length + ' not yet made (' + judge.last.join(' ') + ' ' + miss.slice(0, 5).join(' ') + ')');
      /* A PAPER WITH A FEW PARTS UNMATCHED (25 Dec: 1MA1 Nov 2017 1F, 37 of 40 parts read right, held back whole for 7a's marks, its 40 rows
         wordless on the site): the parts that matched go; the unmatched stay as they are, named above. Most unmatched: a misread, nothing goes */
      if (miss.length > held.get(pid).length / 2) continue; }
    made++; rows += map.length; retired += retire.length;
    /* A PRINTED QUESTION NO LIVE ROW HOLDS (every row of it inactive, e.g. a hand split "8"/"8ii" of a question printed whole): its row of
       the read id comes back, active, worth what the paper prints (part dropped when the paper prints none); written to data/questions.json by
       --revive, its words sent like any other */
    const mine = new Set(map.map(x => x[1]));
    all.filter(r => r.paper_id === pid && r.kind === 'question' && r.active === 'False').forEach(r => { const g = got.find(x => x.id === r.row_id);
      if (!g || mine.has(g) || !g.marks || !g.words) return; mine.add(g); revived.push({ id: r.row_id, marks: String(g.marks), part: (/^\d+\.?(.*)$/.exec(g.place) || [])[1] || '' });
      paperOf.set(r.row_id, pid); made_rows.push(row(r.row_id, g)); });
    /* MARKS CORRECTED BY THE PAPER: a minted row's card goes again with the printed marks (the Ledger replaces it by id); a row of
       data/questions.json is rewritten there by --revive */
    const fixed = new Map(fix), key = keyer(pid, got, (chain.papers.find(x => x.paper_id === pid && x.role === 'qp') || {}).sheet);
    { const sent = new Set(); stemRows(pid, got, key, allIds).forEach(w => { sent.add(w.id); paperOf.set(w.id, pid); made_rows.push(w); });
      /* A START THE MACHINE MADE BEFORE AND NO LONGER READS (7182 Nov 2020's "02-s", Q1's choices, read before the answer rule): retired, inactive */
      [...machineCard.values()].filter(c => c.paper_id === pid && c.kind === 'preamble' && c.active !== 'False' && !sent.has(c.row_id)).forEach(c => {
        paperOf.set(c.row_id, pid); made_rows.push(Object.assign({ id: c.row_id }, /^Q-/.test(c.row_id) ? { html: '<p>Retired.</p>' } : {}, { card: JSON.stringify(Object.assign({}, c, { active: 'False' })) })); }); /* (a document's card rides alone, no words: the door's rule) */
      /* (and a held start, S-Q-… from before the machine, with no words or figure of its own, that the reader reads no start for: STA KS2 2018
         Paper 2's "S-Q-…-5", its words read onto 5a, an empty card above it; paper walk, 31 Dec. tools/checks/stem-held-empty.js) */
      retireRows(heldEmptyStems(all, pid, sent)).forEach(w => { paperOf.set(w.id, pid); made_rows.push(w); }); }
    map.forEach(([id, g]) => { paperOf.set(id, pid); const c = machineCard.get(id), r = key(row(id, g), g);
      if (fixed.has(id) && c && doorCard(c)) r.card = JSON.stringify(Object.assign({}, c, { marks: String(fixed.get(id)) }, g.spec && !c.spec_ref ? { spec_ref: g.spec } : {}));
      else if (g.spec && c && doorCard(c) && !c.spec_ref) r.card = JSON.stringify(Object.assign({}, c, { spec_ref: g.spec })); /* (a held card its scheme's spec point reaches for the first time) */
      else if (fixed.has(id)) revived.push({ id, marks: String(fixed.get(id)), keep: true });
      made_rows.push(r); });
    /* A HELD WORKSHEET READ WHOLE AGAIN (owner, 13 Dec: the AQA sheets whose part swallowed the rest): each question it prints that no row
       holds becomes its own row, worth only the mark the sheet prints for it (blank where it prints none, never guessed); a machine row the
       sheet does not print ("5b" where it prints 5 whole) is retired, inactive and its marks emptied; the sheet's card carries the new total.
       Only where no part ran on into another (swallowed). The Ledger backs up every row it replaces first (backend/library-machine.gs). */
    /* A HELD PAPER'S PRINTED QUESTIONS NO ROW HOLDS (22 Dec: OCR H474's set-text options "3   Seamus Heaney" … read into question 2, the
       Ledger holding 2 cards of 12): once every held row is matched and no part ran on, each printed question no id holds gets its own new
       card by the one id scheme, worth the mark it prints (blank where none); nothing held is changed but by its own id's words */
    if (/^P-/.test(pid) && !miss.length && !got.some(g => g.swallowed)) {
      const cards = newPrinted(pid, held.get(pid), got, new Set(all.map(r => r.row_id)), retire);
      /* (a hand split retired under a part now made whole goes inactive with it: its saved answers stay attached) */
      const wholeQ = new Set(cards.filter(c => !c.part).map(c => String(+c.question)));
      retireRows(held.get(pid).filter(r => retire.includes(r.row_id) && wholeQ.has(String(+r.question))).map(r => machineCard.get(r.row_id) || r)).forEach(w => { paperOf.set(w.id, pid); made_rows.push(w); });
      if (cards.length) { newRows(pid, got, cards, null).forEach(w => { paperOf.set(w.id, pid); made_rows.push(w); }); console.log('paper-parse --words: ' + pid + ': ' + cards.length + ' printed questions no row held made new cards'); }
    }
    if (/^W-/.test(pid) && !got.some(g => g.swallowed)) {
      const have = new Set(held.get(pid).map(r => r.row_id)), all_ids = new Set(all.map(r => r.row_id)), first = held.get(pid)[0] || {};
      const fresh = got.filter(g => !have.has(g.id) && !all_ids.has(g.id) && g.words);
      const cards = fresh.map(g => { const p = NUMBERED_RE.exec(g.place) || [, g.place, ''];
        return Object.assign({ row_id: g.id, paper_id: pid, question: p[1] }, p[2] ? { part: p[2].replace(/\./g, '') } : {},
          { kind: 'question', marks: g.marks ? String(g.marks) : '', active: 'True', lib_has: g.answer ? 'html answer' : 'html' }, first.worksheet ? { worksheet: first.worksheet, topics: first.topics || first.worksheet } : {}); });
      if (cards.length) newRows(pid, got, cards, (chain.papers.find(x => x.paper_id === pid && x.role === 'qp') || {}).sheet).forEach(w => { paperOf.set(w.id, pid); made_rows.push(w); });
      const gone = retire.filter(id => machineCard.get(id) && doorCard(machineCard.get(id)));
      gone.forEach(id => { const r = held.get(pid).find(x => x.row_id === id), up = got.find(g => id.startsWith(g.id) && g.id !== id);
        if (!up) return; const w = row(id, up); w.card = JSON.stringify(Object.assign({}, machineCard.get(id), { active: 'False', marks: '' })); paperOf.set(id, pid); made_rows.push(w); });
      /* A HELD SET'S GRADE FROM ITS PUBLISHER'S OWN LABEL (owner, 22 Dec: 1st Class Maths labels each sheet by grade): a held set's card that
         lacks the grade its index gives (tools/worksheets.js, the layout's `grade`) takes it, as a new set's card does at mint; never guessed */
      const qS = (chain.papers.find(x => x.paper_id === pid && x.role === 'qp') || {}).sheet || {}, dG = machineCard.get('D-' + pid);
      if (dG && qS.grade != null && (qS.card || {}).band_type === 'grade' && String(dG.band_value || '') !== String(qS.grade)) { paperOf.set('D-' + pid, pid); const g2 = Object.assign({}, dG, { band_type: 'grade', band_value: String(qS.grade) }); machineCard.set('D-' + pid, g2); made_rows.push({ id: 'D-' + pid, card: JSON.stringify(g2) }); (keyer.graded = keyer.graded || []).push(pid); }
      const doc = machineCard.get('D-' + pid), total = got.every(g => g.marks) ? String(partsTotal(got)) : '';
      if (doc && (cards.length || gone.length || fix.length) && String(doc.total_marks) !== total) { paperOf.set('D-' + pid, pid); made_rows.push({ id: 'D-' + pid, card: JSON.stringify(Object.assign({}, doc, { total_marks: total })) }); }
      if (cards.length || gone.length) console.log('paper-parse --words: ' + pid + ': ' + cards.length + ' printed questions made rows (' + cards.filter(c => !c.marks).length + ' with no printed mark), ' + gone.length + ' retired, total ' + (total || 'unknown (a part prints no mark)'));
    }
    if (fix.length) console.log('paper-parse --words: marks corrected by the paper: ' + fix.map(([id, m]) => id + '->' + m).join(' '));
    if (W) map.forEach(([id, g]) => { W[id] = Object.assign({}, W[id], row(id, g)); delete W[id].id; });
  }
  if (revived.length) console.log('paper-parse --words: ' + revived.length + ' printed question(s) no live row held, revived: ' + revived.map(v => v.id + '/' + v.marks).join(' '));
  if (revived.length && argv.includes('--revive')) { const f = path.join(ROOT, 'data/questions.json'), by = new Map(revived.map(v => [v.id, v]));
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split('\n').map(l => { const m = /^\{"row_id":"([^"]+)"/.exec(l), v = m && by.get(m[1]); if (!v) return l;
      const r = JSON.parse(l.replace(/,\s*$/, '')), o = {}; Object.keys(r).forEach(k => { if (k !== 'part' || v.part || v.keep) o[k] = k === 'active' && !v.keep ? 'True' : k === 'marks' ? v.marks : k === 'part' && !v.keep ? v.part.replace(/\./g, '') : r[k]; });
      return JSON.stringify(o) + (/,\s*$/.test(l) ? ',' : ''); }).join('\n')); }
  /* why each paper still waits, so the next fix aims at the biggest group */
  Object.entries(whyPaper).sort((a, b) => b[1].length - a[1].length).forEach(([k, v]) => console.log('  left, ' + k + ': ' + v.length + ' (' + v.slice(0, 4).join(' ') + ')'));
  console.log('  unmatched parts by cause: ' + JSON.stringify(judge.why || {}));
  if (W) fs.writeFileSync(priv, JSON.stringify(W) + '\n');
  /* EACH MADE PAPER'S READING BOOKLET (the chain's `insert`): its text rides with the paper's words, under its insert's id */
  const booklets = new Map(), noCard = [];
  /* (every paper read this run, made or held back: 25 Dec, the SATs reading booklets kept their old scanned garbage live, never sent again
     because their papers' questions were held back) */
  /* (only papers this run reached before its budget: run 51868177461 read every one of 4,176 waiting papers' booklets after its budget and timed out, sending nothing) */
  fs.rmSync(readingF, { force: true });
  /* (a booklet's read is watched the same way: its paper written down while it is read, tools/import.js readWatched) */
  { const bks = [...new Set([...paperOf.values(), ...pidsRead])]; for (const [k, pid] of bks.entries()) { const e = chain.papers.find(x => x.paper_id === pid && x.role === 'insert'); if (!e) continue; fs.writeFileSync(readingF, JSON.stringify({ pid, at: Date.now() }));
    if (Date.now() > end) { console.log('paper-parse --words: budget spent; ' + (bks.length - k) + ' papers\' booklets wait for the next run'); break; }
    try { const t = bookletText(await rtlBooklet(e.url, path.join(CACHE, pid + '.insert.pdf'))); if (!insertIdOf(pid)) noCard.push(pid); else if (t) booklets.set(pid, { id: insertIdOf(pid), source_text: t }); else console.log(pid + ' insert: no text read'); }
    catch (err) { console.log(pid + ' insert: ' + err.message); } } fs.rmSync(readingF, { force: true }); }
  /* THE BOOKLETS NO LISTING GAVE (31 Dec: OCR J384 June 2019 01 sends its reader to "Fig. 1 in the separate Resource Booklet", a booklet
     no chain or crawl entry names, so its questions wait withheld unseen): each paper read whose own words name a booklet or insert with none
     listed for it, counted and named, the crawl's next work (tools/gen/board-sitemaps.js) */
  { const want = wantsBooklet([...new Set([...paperOf.values(), ...pidsRead])], pid => { try { return fs.readFileSync(path.join(CACHE, pid + '.pdf.txt'), 'utf8'); } catch (e) { return ''; } }, chain.papers);
    if (want.length) console.log('paper-parse --words: ' + want.length + ' paper(s) name a booklet no listing gives (' + want.slice(0, 8).join(' ') + (want.length > 8 ? ' …' : '') + ')'); }
  if (noCard.length) console.log('::warning::paper-parse --words: ' + noCard.length + ' booklet(s) with no card in data/inserts.json, not sent (' + noCard.join(' ') + ')');
  if (booklets.size) console.log('paper-parse --words: ' + booklets.size + ' reading booklets read (' + [...booklets.keys()].join(' ') + ')');
  /* (EACH MADE PAPER'S EXAMINER REPORT is not packed yet: the Ledger takes a row only under a card the site holds, and a report has none
     yet, so run 51830016337's pack of papers was refused over R-P-OCR-H156-1806-02; tools/gen/paper-reports.js reads them per question) */
  /* THE PACKS the papers workflow posts to the Ledger (backend/library-machine.gs): 300 rows each, never inside the repository */
  /* EVERY CARD SENT IS ONE THE DOOR TAKES (30 Dec: a whole question retired, retireRows, sent its held card on a hand-made paper again,
     after the marks fix and the part retirement had been mended: the pack refused again). A row whose card is on a paper the door
     refuses is left out, named, wherever it was made. tools/checks/door-cards.js */
  { const off = []; for (let i = made_rows.length - 1; i >= 0; i--) { const w = made_rows[i]; if (w.card == null) continue; let c = null; try { c = JSON.parse(w.card); } catch (e) { c = null; }
      if (c && c.kind !== 'document' && c.paper_id != null && !doorCard(c)) { off.push(w.id); made_rows.splice(i, 1); } }
    if (off.length) console.log('paper-parse --words: left out, a card on a paper the door takes none on (hand-made): ' + off.length + ' (' + off.slice(0, 6).join(' ') + (off.length > 6 ? ' …' : '') + ')'); }
  if (packDir) minted = packs(packDir, made_rows, paperOf, booklets, args.length ? new Set(pids) : null);
  /* the handwritten answers read (tools/hand-read.py): how many each way, so a run says what the reads gave */
  if (keyer.graded) console.log('paper-parse --words: held sets given their publisher\'s grade: ' + keyer.graded.length);
  if (keyer.figs) console.log('paper-parse --words: questions given their sheet\'s figures: ' + keyer.figs.length);
  if (keyer.kinds) console.log('paper-parse --words: figures redrawn from the PDF\'s paths ' + keyer.kinds.vector + ', traced from line-art pictures ' + keyer.kinds.traced + ', kept as pictures (photographs) ' + keyer.kinds.picture);
  if (keyer.graphs) console.log('paper-parse --words: graphs drawn on the paper\'s own grid, keyed from their words: ' + keyer.graphs.length);
  if (keyer.hand) { const t = {}; keyer.hand.forEach(h => { t[h[2]] = (t[h[2]] || 0) + 1; }); console.log('paper-parse --words: handwritten answers read: ' + Object.keys(t).map(k => t[k] + ' ' + k).join('; ')); }
  if (sheetRules[0] + sheetRules[1]) console.log('paper-parse --words: worksheet questions made: ' + (sheetRules[0] + sheetRules[1]) + ', ' + sheetRules[1] + ' given a rule at import (markable), ' + sheetRules[0] + ' can not be marked yet');
  if (NOT_FETCHED.size || unfetchedSaid.size) { const by = {}; NOT_FETCHED.forEach(w => { by[w.host] = (by[w.host] || 0) + 1; }); console.log('paper-parse --words: files never fetched ' + NOT_FETCHED.size + (Object.keys(by).length ? ' (' + Object.keys(by).map(h => h + ' ' + by[h]).join(', ') + ')' : '') + '; read with none ' + unfetchedSaid.size); }
  console.log('paper-parse --words: ' + made + ' papers now made by the machine (' + rows + ' questions, ' + retired + ' hand parts the papers do not print retired' + (W ? ', their hand-made words replaced' : '; no data-private here, nothing written') + '); ' + left + ' hand-made papers left');
}

/* --shape <paper_id>...: how a paper and its mark scheme print their numbers, marks and alternatives -- structure only (a line's first
   24 and last 10 characters, for lines that open with a label, a part or OR), so a parser fix can be aimed from CI without the words */
async function shape(pids) {
  const chain = chainOf('england');
  for (const pid of pids) for (const role of ['qp', 'ms']) {
    const e = chain.papers.find(x => x.paper_id === pid && x.role === role); if (!e) { console.log(pid + ' ' + role + ': none'); continue; }
    let t; try { t = pdfText(await fetchTo(e.url, path.join(CACHE, pid + (role === 'ms' ? '.ms' : '') + '.pdf'))); } catch (err) { console.log(pid + ' ' + role + ': ' + err.message); continue; }
    const L = t.split('\n').filter(l => /^\s{0,40}(?:\d|\(|or\b|either\b)/i.test(l) || /[[(]\d{1,2}(?: marks?)?[\])]\s*$/.test(l));
    console.log('== ' + pid + ' ' + role + ' (' + t.length + ' chars, ' + L.length + ' lines)');
    L.slice(0, 140).forEach(l => console.log('  ' + JSON.stringify(l.slice(0, 24)) + (l.length > 24 ? ' … ' + JSON.stringify(l.trimEnd().slice(-10)) : '')));
  }
}

async function main() {
  if (process.argv[2] === '--words') return words_main(process.argv.slice(3));
  if (process.argv[2] === '--shape') return shape(process.argv.slice(3));
  const chain = chainOf('england');
  const known = {};
  /* our answerable parts per paper (a stem holds no answer: where a transcriber put a stem's words varies, so stems are counted apart) */
  for (const l of fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8').split('\n')) { const m = /"row_id":"((?:S-)?Q-[^"]*)","paper_id":"(P-[^"]*)"/.exec(l); if (m && !/"kind":"preamble"/.test(l)) (known[m[2]] = known[m[2]] || new Set()).add(m[1]); }
  let all = [0, 0, 0];
  for (const pid of process.argv.slice(2)) {
    const qp = chain.papers.find(x => x.paper_id === pid && x.role === 'qp');
    if (!qp) { console.log(pid + ': not among the public papers'); continue; }
    const file = await fetchTo(qp.url, path.join(CACHE, pid + '.pdf'));
    const text = pdfText(file);
    const got = parts(text, pid).filter(x => !x.id.startsWith('S-')), ids = new Set(got.map(x => x.id)), have = known[pid] || new Set();
    const same = [...ids].filter(x => have.has(x)), fresh = [...ids].filter(x => !have.has(x)), miss = [...have].filter(x => !ids.has(x));
    all[0] += same.length; all[1] += fresh.length; all[2] += miss.length;
    console.log(pid + ': ' + ids.size + ' parts read; ' + same.length + ' match our ids, ' + fresh.length + ' new' + (fresh.length ? ' (' + fresh.slice(0, 6).join(' ') + ')' : '') + ', ' + miss.length + ' of ours not read' + (miss.length ? ' (' + miss.slice(0, 6).join(' ') + ')' : ''));
  }
  console.log('paper-parse: ' + all[0] + ' ids reproduced, ' + all[1] + ' new, ' + all[2] + ' not read');
}
/* A SHAPE OF tools/gen.js: its card's `args` (and any given after the file on gen.js's line) are this reader's own words, as process.argv. */
const shape_ = async () => { await main(); return null; };
module.exports = Object.assign(shape_, { centredRows, rowKey, rowCellKey, MS_INDENT, sendFull, heldAs, rowOf, staleLeft, STALE_FILE, askedPapers, ASKED_FILE, optionEnd, OCR_ENV, choiceAlts, sectionAlts, leftStampOf, WALK_FILE, wantsBooklet, walkFailed, QU_PT, heldEmptyStems, firstOf, URL_OF, NOT_FETCHED, notFetched, pdfText, pdfTextOf, unseenCopy, marginParts, boxParts, circledKeys, circledOf, nextLetterSplit, ownPaperOf, wholeTakesParts, echoOnly, opensWith, readOrder, lostPapers, unmerged, awaitsKey, seriesOf, codesOnly, TEXT_RULES, keptFresh, shrinkPic, withFigs, hebrewLaid, rtlBooklet, mintFrom, madeParts, rtlText, rtlOr, partShort, remintable, retireRows, unwrap, unbidi, schemeClean, unrun, newPrinted, withBookFigs, MATHS_PRINT, picturedPages, misprints, quHeads, QU_HEAD, swallowed, stopRead, partsTotal, sourceOf, readOf, useCache, packs, newRows, chainOf, schemeMarks, auralOf, knownTotal, marginParts, bookletText, insertIdOf, paperOfRow, markBesideNext, marksOf, parts, read, judge, ftRules, placeOf, placeOfId, words, mintFrom, pdfText, fetchTo, html, wordsHtml, mathsPapers, MATHS_SUBJECTS });
