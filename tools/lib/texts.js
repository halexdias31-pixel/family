/* @family. — tools/lib/texts.js THE ONE READER OF TEXTS (owner, 5 Dec, Mark 2 step 12): data/texts/index.json lists each text (a work: the Bible,
   the Apostolic Fathers, ...), its books (`works`, each a file) in order, and each book's chapters (`parts`); a book's file holds `chapters`,
   each a list of lines. work › book › chapter › lines, read here and nowhere else. because: site.form (every thing has one parent only) */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, RE_SPECIAL } = require('./gen.js');
const DIR = 'data/texts';
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, DIR, f), 'utf8'));
const index = () => read('index.json');
/* a work by its id. */
const work = id => (index().texts || []).find(t => t.id === id) || null;
/* its books, in the work's own order. */
const books = id => ((work(id) || {}).works || []).slice();
/* A TEXT KEPT IN ITS OWN SHAPE (the Quran, Hadith, Talmud, Orthodox texts, hymns: each folder as its importer wrote it, never copied into a
   second file): the index names the text's `shape`, and a part may name its own file (a part's 4th place); each shape gives a chapter's lines.
   `numbered`: its lines carry their own numbers (a hadith's, a daf's), so none is put before them. */
const tags = s => String(s == null ? '' : s).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const SHAPES = {
  'quran-ar': j => [j.ar || []], 'quran-en': j => [j.en || []],
  hadith: j => [(j.h || []).map(([n, t]) => n + ' ' + tags(t)).filter(l => l.length > 2)],
  talmud: j => [[].concat(...Object.keys(j.amudim || {}).sort((a, b) => parseFloat(a) - parseFloat(b)).map(k => ['Daf ' + k].concat(((j.amudim[k] || {}).g || []).map(tags).filter(Boolean))))],
  orthodox: j => (j.chapters || []).map(c => String(c.en || '').split(/\n+/).map(l => l.trim()).filter(Boolean)),
  hymns: (j, part) => [((j.hymns || {})[part[1]] || []).map(v => String(v).replace(/\n/g, ' / '))]
};
const NUMBERED = new Set(['hadith', 'talmud']);
const shapeOf = b => ((b.t || work(b.text || '') || {}).shape) || b.shape || '';
/* a book's chapters, each a list of lines. */
/* A TEXT'S OWN SOURCE MARKS NEVER REACH A READING (checks sweep, seed 1022, 30 Dec: Quran 22:77 read "returned. $$A"; scan of every built
   reading, 30 Dec): a "$$" verse mark, a Latin letter with it ("$$A"); an underscore (a Gutenberg file's _italic_, 235 in the Fathers and Gilgamesh; import-texts tidy drops them too); an HTML entity
   (&gt;) left encoded; a note mark glued to a word ("For* although", the Summa's). Each leaves the line in this one reader.
   tools/checks/text-markup.js */
const ENT_ = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const MARKS_ = [[/\s*\$\$(?:[A-Z](?=\s|$))?\s*/g, ' '], [/_+/g, ''],
  [/&(#\d+|#x[0-9a-f]+|[a-z]{2,6});/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? Number('0' + e.slice(1).toLowerCase()) : +e.slice(1)) : (ENT_[e.toLowerCase()] || m)],
  [/([A-Za-z]{2,}[\])]?)\*(?=[\s,.;:\]]|$)/g, '$1']];
/* GREEK IN GREEK LETTERS (text scan, 30 Dec: Schaff's History kept its Greek in its edition's ASCII Greek font, "pro;” tou;” diabavllonta” ta;”
   aJgiva” eijkovna”", "ejn qevlhma"): the font's table, letter for letter (q θ, h η, c χ, y ψ, w ω, x ξ, s σ, ” ς at a word's end) and its marks
   after the letter (j ̓ smooth, J ̔ rough, v ́ acute, ; ̀ grave, = ͂ circumflex, | ͅ iota subscript, [ ̓́, ] ̔́, { ̓̀, } ̔̀, \ ̓͂, ` ̔͂), then
   composed (NFC). Only a run of such words that holds a breathing and one of the font's other marks is Greek: English "over" or "ajar" is
   never read so. tools/checks/greek-ascii.js */
const GK_L_ = 'abgdezhqiklmnxoprstufcyw', GK_U_ = 'αβγδεζηθικλμνξοπρστυφχψω';
const GK_M_ = { j: '\u0313', J: '\u0314', v: '\u0301', ';': '\u0300', '=': '\u0342', '|': '\u0345', '[': '\u0313\u0301', ']': '\u0314\u0301', '{': '\u0313\u0300', '}': '\u0314\u0300', '\\': '\u0313\u0342', '`': '\u0314\u0342' };
const GK_TOK_ = /[A-Za-z;=|[\]{}\\`”]+/g, GK_WORD_ = /^[A-Za-z]*[aehiouwr][jJv;=|[\]{}\\`”A-Za-z]*$/;
const gkSign_ = w => /^[aehiouwAEHIOUW][aehiouw]?[jJ[\]{}\\`]|^[rR]J|^j$/.test(w), gkMark_ = w => /[aehiouw]v(?![ei])|[aehiouw][=|;]/.test(w) || (/[a-z]”$/.test(w) && /[vjJ;=|[\]{}\\`]/.test(w)); /* a closing quote after an English word is no final sigma */
const gkOne_ = w => w === 'j' ? '\u2019' : Array.from(w).map((ch, k, a) => { const lo = GK_L_.indexOf(ch.toLowerCase());
  if (ch === '”') return 'ς'; if (GK_M_[ch] && k > 0) return GK_M_[ch]; if (lo === -1) return ch;
  const g = GK_U_[lo]; return ch === ch.toUpperCase() ? g.toUpperCase() : g; }).join('').normalize('NFC');
const greek = l => { if (!/[aehiouwr][jJ[\]{}\\`]|^j$/m.test(l) && !/(?:^|\s)j(?=\s)/.test(l)) return l;
  const T = []; let m; GK_TOK_.lastIndex = 0; while ((m = GK_TOK_.exec(l))) T.push({ w: m[0], at: m.index, gk: (m[0] === 'j' || GK_WORD_.test(m[0])) && (gkSign_(m[0]) || gkMark_(m[0])) });
  const runs = []; T.forEach((t, k) => { const p = runs[runs.length - 1]; if (!t.gk) return; if (p && p.end === k - 1 && /^[\s,.()’'·]*$/.test(l.slice(T[k - 1].at + T[k - 1].w.length, t.at))) { p.end = k; } else runs.push({ start: k, end: k }); });
  let out = l; runs.filter(r => { const ws = T.slice(r.start, r.end + 1).map(t => t.w); return ws.some(gkSign_) && ws.some(gkMark_); }).reverse()
    .forEach(r => T.slice(r.start, r.end + 1).reverse().forEach(t => { out = out.slice(0, t.at) + gkOne_(t.w) + out.slice(t.at + t.w.length); }));
  return out; };
const plain = c => (c || []).map(l => (typeof l !== 'string' ? l : greek(/\$\$|_|&|\*/.test(l) ? MARKS_.reduce((t, [re, to]) => t.replace(re, to), l).replace(/[ \t]{2,}/g, ' ').trim() : l)));
/* AN OCR BOOK'S RUNNING HEADS LEAVE IT (text scan, 30 Dec: Hapgood's Service Book, uncorrected OCR, read "196 THE EPIPHANY" and "THE FIRST HOUR 41"
   between its prayers): in a book the index marks `ocr`, a line that is a page number alone, or an all-capitals title with a page number (as the OCR read it) before
   or after it where that title heads two or more pages of the book, is the printed page's head, never the text; one glued to a line's start is
   cut off it. Nothing else is guessed. tools/checks/ocr-heads.js */
const PG_ = '[0-9ilIoO|]{0,3}[0-9][0-9ilIoO|]{0,3}', PG_OCR_ = '[0-9ilIoOSsg|^]{1,4}' /* a page number as the OCR misread it (5 as S, 0 as o, 1 as l): beside a running title only */, HEAD_ = new RegExp('^(?:(' + PG_OCR_ + ')\\s+)?([A-Z][A-Z ,.\'’&-]{5,}?)(?:\\s+(' + PG_OCR_ + '))?$');
const heads = C => { const n = {}, key = t => t.replace(/[ .,]+$/, ''); C.forEach(L => L.forEach(l => { const m = HEAD_.exec(String(l).trim()); if (m) n[key(m[2])] = (n[key(m[2])] || 0) + 1; }));
  const T = Object.keys(n).filter(k => n[k] > 1).sort((a, b) => b.length - a.length), glued = T.length ? new RegExp('^(?:' + T.map(t => t.replace(RE_SPECIAL, '\\$&')).join('|') + ')[ .,]*\\s(?:' + PG_OCR_ + ')\\s+(?=\\S)') : null;
  return C.map(L => L.filter(l => { const t = String(l).trim(), m = HEAD_.exec(t); return !(new RegExp('^(?:' + PG_ + ')$').test(t) || (m && (m[1] || m[3]) && n[key(m[2])] > 1)); })
    .map(l => (glued ? String(l).replace(glued, '') : l))); };
const chapters = b => { const C = chaptersRead_(b); return b.ocr ? heads(C) : C; };
const chaptersRead_ = b => { const sh = SHAPES[shapeOf(b)];
  if (!sh) return (read(b.file).chapters || []).map(plain);
  if ((b.parts || []).some(p => p[3])) return b.parts.map(p => plain(sh(read(p[3]), p)[0] || []));
  return sh(read(b.file), null).map(plain); };
const numbered = b => NUMBERED.has(shapeOf(b));
module.exports = { DIR, index, work, books, chapters, numbered, SHAPES, plain, greek, heads };
