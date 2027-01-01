/* @family. — tools/checks/figure-cut.js THE FIGURE CUTTER KEEPS ITS LESSONS (31 Dec: a coloured cell no answer box, a booklet's titled figure named; owner, 22 Dec: board papers' figures went to the wrong question or none,
   and answer boxes were cut as figures; 29 Dec: OCR's en space after a number lost every figure of a paper). tools/sheet-figures.py runs where PyMuPDF does (the papers run), not here, so this check reads that
   its rules stand: a board paper's cover, back page and formulae sheet are skipped; a question number is first on its line, in the paper's
   own run, never in the page's foot, AQA's boxed digits joined; a figure goes by where its drawing starts; an empty answer box is no figure;
   and it serves past papers as worksheets (tools/gen/paper-pdfs.js keyer). Planted: each rule taken out. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
const RULES = [
  ['a board paper\'s cover skipped', /instructions\\b.*information\\b/],
  ['its back page skipped', /copyright information/],
  ['its formulae sheet skipped', /formula\(\?:e\|s\)/],
  ['a number first on its line', /a word before it on its line/],
  ['numbers in the paper\'s own run', /last <= n <= last \+ 3/],
  ['never a number in the page\'s foot', /y0 > 0\.92 \* H/],
  ['AQA\'s boxed digits joined', /boxes each digit/],
  ['a figure goes by where its drawing starts', /y <= at\[1\] \+ 4/],
  ['one figure, one picture (a flow chart whole)', /ONE FIGURE, ONE PICTURE/],
  ['never part of a sentence in a crop', /a word on a sentence's line/],
  ['a table ruled across the page kept whole', /A TABLE RULED ACROSS THE PAGE/],
  ['an empty answer box is no figure', /if boxy\(d\) and not coloured\(d\.get\('fill'\)\) and r\.width < 0\.2 \* W/],
  ['a coloured cell is never an answer box (AQA 7037 Nov 2021 insert Figure 1, a grid of coloured squares, 31 Dec)', /return c is not None and len\(c\) == 3 and max\(c\) - min\(c\) > 0\.1/],
  ['a rectangle lettered at its corners a figure, never a box around words (J560 Nov 2024 01 Q24)', /a shape whose corners carry the paper's letters/],
  ['a drawing across a question\'s number, most of it below, is that question\'s (J250 Nov 2021 10 Q11)', /if span and at\[3\] - span\[0\]\[0\] > span\[0\]\[0\] - at\[1\]: q = span\[0\]\[1\]/],
  ['a quadrilateral lettered at its own corners a figure (J560 Nov 2020 01 Q23 ABCD)', /if len\(it\) == 1 and it\[0\]\[0\] == 'qu': q = it\[0\]\[1\]/],
  ['sources printed before the first question are its (H408 Nov 2021 21 Source A)', /if not f\['q'\] and f\['page'\] <= firsts\[0\]\[0\]: f\['q'\] = firsts\[0\]\[1\]/],
  ['a figure over "Use the diagram to answer questions 6 and 7" is theirs (H020 June 2025 01 Q6)', /for n_ in serves\[1:\]: pend\.append/],
  ['points set as lettered dots are one figure (J560 Nov 2017 01 Q20)', /regs\.append\(\(min\(xs\) - 4/],
  ['a formulae sheet\'s untitled next page skipped too (H640 Nov 2021 01 page 3)', /if sheet_prev == pn - 1 and len\(set\(/],
  ['a scanned page\'s picture named for each figure captioned on it (H406 June 2022 02 booklet Fig. 9)', /figs\.append\(dict\(figs\[-1\], name=n_\)\)/],
  ['a figure above the board\'s copyright notes on its page read (J383 Nov 2021 02 booklet Fig. 4)', /end \+= \[w\[1\] for w in ws0 if w\[4\] == 'Copyright'/],
  ['a caption\'s capital letter read (H081 booklet "Fig. 4A")', /\[a-zA-Z\]\?\|\[A-Z\]', ws\[i \+ 1\]/],
  ['a page-sized photograph smaller before it is left out (H081 booklet Fig. 5)', /for sc in \(1\.0, 0\.75, 0\.6, 0\.45, 0\.35\)/],
  ['a roman (i) no part letter, unless after (h) (J257 June 2018 02 Q4(a)(i))', /not \(w\[4\]\[1\] in 'ivx' and got != chr\(ord\(w\[4\]\[1\]\) - 1\)\)/],
  ['a part\'s label first on its line, never a unit (J560 June 2023 02 Q21 "Height (m)")', /and w\[0\] < 0\.2 \* W and not any\(o\[2\] <= w\[0\] \+ 1/],
  ['one line alone is no answer box', /if len\(it\) == 1 and it\[0\]\[0\] == 'l': return False/],
  ['a tall narrow mark kept (a North line: J560 Nov 2022 01 Q24)', /\(x1 - x0\) < 25 and \(y1 - y0\) < 40 or \(x1 - x0\) < 4\)/],
  ['a redrawing too large to hold drawn as its picture (8464B Nov 2021 1F Figure 5)', /if svg is not None and len\(svg\) > SVG_MAX: svg = None/],
  ['a booklet page naming one figure names each figure on it (7037 insert Figure 11 sideways, Figure 1\'s key)', /caption\(words, clip, booklet or None,/],
  ['a booklet\'s figure named by the "Figure N" line opening its title above it (AQA 7037 inserts, 31 Dec)', /A BOOKLET'S TITLED FIGURE/],
  ['OCR\'s starred number ("16*") read', /\(\\d\{1,2\}\)\[\.\*\]\?/],
  ['numbers in the paper\'s own column ("10 minutes." is no question)', /abs\(x0 - MARGIN\[0\]\) > 15/],
  ['a table to complete (short rules an upright crosses) kept', /A TABLE TO COMPLETE/],
  ['a pair of axes (not a closed box) kept', /A PAIR OF AXES/],
  ['a resource booklet\'s figures named by their captions', /def caption\(words, clip/],
  ['a photograph or map kept as a JPEG before it is left out', /tobytes\('jpeg'/],
  ['a word\'s own spacing read as spacing (OCR\'s "2\\u2002", 29 Dec)', /t = re\.sub\(r'\\s\+', ' ', w\[4\]\)\.strip\(\)/],
  ['a scanned booklet page read by tesseract (OCR\'s scanned Fig. 1–5, 29 Dec)', /words = words_of\(page\) or scan/],
  ['a scan\'s picture a figure, never a sum', /\(pic or \(y1 - y0\) < 40\) and not scan/],
  ['a scan\'s footer no publisher\'s box', /if not scan and any\(re\.search/],
  ['numbers read by line (AQA\'s raised point, "0 1 . 1", 29 Dec)', /ws = in_lines\(words_of\(page\)\)/],
  ['a boxed digit joined to one digit only (Edexcel\'s "20" beside a "2", 29 Dec)', /re\.fullmatch\(r'\\d', w\[4\]\) and re\.fullmatch\(r'\\d', j\[-1\]\[4\]\)/],
  ['a scanned page kept as its picture, never traced', /svg = None if scan else/],
  ['a question above the paper\'s end on its last page read (OCR J567 Q21, 29 Dec)', /if end_y is not None: txt = page\.get_text\(clip=/],
  ['nothing below the paper\'s end cut', /if end_y is not None and y0 >= end_y - 2: continue/],
  ['a caption on its own line well above its figure (AQA 8465 June 2022 2F "Figure 2", 30 Dec)', /A CAPTION ON ITS OWN LINE, SET WELL ABOVE/],
  ['never another figure\'s caption below it (OCR "Fig. 37.1")', /clear = not any\(o is not clip/],
  ['a caption line read whole across the page, never only its words over the figure (8464B "…in Figure 8 starts…" over a tick box, J384 "Study Fig. 2 in the separate Resource Booklet" over a map)', /L = sorted\(\[w for w in words if abs\(round\(\(w\[1\] \+ w\[3\]\) \/ 2\) - mid\) <= 2\]/]];
function faults(plant) {
  let py = fs.readFileSync(path.join(__dirname, '..', 'sheet-figures.py'), 'utf8'); const js = fs.readFileSync(path.join(__dirname, '..', 'gen', 'paper-pdfs.js'), 'utf8');
  if (plant) py = py.replace(RULES[+plant][1], 'gone');
  const out = RULES.filter(r => !r[1].test(py)).map(r => 'tools/sheet-figures.py lost its rule: ' + r[0]);
  if ((py.match(/get_text\('words'\)/g) || []).length > 1) out.push('tools/sheet-figures.py reads a page\'s words other than through words_of (a number set with an en space is lost)');
  if (!/k\.v >= 24 \|\| \(k\.v >= 7 && \(k\.figs \|\| \[\]\)\.length && !k\.figs\.some\(f => !f\.name && !f\.eq\) && !booklet\)/.test(js)) out.push('a paper whose figures were cut before v24 with one unnamed, a booklet\'s, or none found, is never cut again');
  if (!/sheetFigs\(pid, \/\^W-\/\.test\(pid\) \? sheet : \{ url: qpUrl\.get\(pid\) \}\)/.test(js)) out.push('a past paper no longer gets its figures cut (tools/gen/paper-pdfs.js keyer)');
  if (!/used \+ (?:f\.png\.length|figLen\(f\)) <= room/.test(js)) out.push('a question\'s figures are not kept within what one Ledger item holds (a whole pack refused)');
  if (!/inPic\(t(?:, \[?\w+\]?)?\)/.test(js)) out.push('a figure\'s label lines are shown twice (as words and in the picture)');
  return out;
}
module.exports = { fail: 'the figure cutter lost a rule it learned', pass: 'covers, back pages and formulae sheets skipped; numbers in their run; answer boxes no figures; past papers cut too',
  run: (t, tr, p) => faults(p && p.p), breaks: RULES.map((r, i) => ({ what: r[0] + ' taken out', p: String(i) })) };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('figure-cut: ' + x)); console.log('figure-cut: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
