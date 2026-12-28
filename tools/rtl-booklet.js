#!/usr/bin/env node
/* @family. — tools/rtl-booklet.js A HEBREW BOOKLET READ AS IT IS WRITTEN (owner, 27 Dec: AQA 7677's booklets read by position as "ל־ה ִבּ ְק ֔ ָﬠה",
   every vowel and accent a word of its own). A made-up booklet drawn here with pymupdf as those booklets are set (each letter, then each point on
   it, placed by itself; a point no wider than nothing at its letter's edge), read through tools/gen/paper-pdfs.js (rtlOr, then bookletText):
   each line comes whole and pointed, "וַתְּהִי עָלַי"; and a question paper's line (below). `--plants`: the booklet read by position (pdfText), a presentation form kept, a run of Hebrew words taken left to right. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const WORD = '\u05d5\u05b7\u05ea\u05b0\u05bc\u05d4\u05b4\u05d9 \u05e2\u05b8\u05dc\u05b7\u05d9', DRAWN = WORD.replace('\u05e2', '\ufb20'); /* (its ayin drawn as the booklets draw it, a presentation form) */
const PLANTS = {
  position: ['tools/gen/paper-pdfs.js', 'HEBREW.test(t) ? rtlText(f) || t : t', 't'],
  forms: ['tools/rtl-text.py', "unicodedata.normalize('NFKC', c) if 0xFB1D", "c if 0xFB1D"],
};
const MAKE = `
import sys, pymupdf
d = pymupdf.open(); p = d.new_page(width=595, height=842)
f = pymupdf.Font(fontfile=sys.argv[2])
word = sys.argv[3]
for row in range(48):
    x, y = 500, 50 + 16 * row
    for ch in word:
        if not (0x0591 <= ord(ch) <= 0x05C7):
            x -= f.text_length(ch, fontsize=14)
        tw = pymupdf.TextWriter(p.rect); tw.append((x, y), ch, font=f, fontsize=14); tw.write_text(p)
d.save(sys.argv[1])
`;
/* AND A QUESTION PAPER'S LINE (28 Dec: 7677's questions read "( וַ יִּ וָּ ֵ֞תרline 2)"): its number left, its Hebrew words set letter by letter
   right to left, its marks right; read by position (tools/rtl-text.py --layout, paper-pdfs hebrewLaid) the line keeps "0 1" and "[1 mark]" in
   place and the two words whole, in their order. Plant `runs`: a run of Hebrew words taken left to right. */
const PAPER_PLANTS = { runs: ["(reversed(rs) if h else rs)", "rs"], baseline: ["cy = s[3] if LAYOUT else", "cy = (s[0][1] + s[0][3]) / 2 if LAYOUT else"] };
const MAKE_PAPER = `
import sys, pymupdf
d = pymupdf.open(); p = d.new_page(width=595, height=842)
f = pymupdf.Font(fontfile=sys.argv[2])
words = sys.argv[3].split(' ')
L = pymupdf.Font('helv')  # (its English in a font of its own, as the papers set it, so each run is its own span)
def put(x, y, t, font=None, size=11):
    tw = pymupdf.TextWriter(p.rect); tw.append((x, y), t, font=font or f, fontsize=size); tw.write_text(p)
for row in range(40):
    y = 60 + 18 * row
    put(50, y, '0', L); put(58, y, '1', L, 30)  # (its number's last digit set taller, on the same baseline, as 2206 Paper 3's "0 1 . 3")
    put(90, y, 'Explain', L)
    x = 300
    for i, w in enumerate(words):
        z = 11 + 0.5 * i  # (each word its own span, as the papers' are)
        for ch in w:
            if not (0x0591 <= ord(ch) <= 0x05C7):
                x -= f.text_length(ch, fontsize=z)
            put(x, y, ch, size=z)
        x -= f.text_length(' ', fontsize=11) * 1.2
    put(306, y, '(line 2)', L); put(480, y, '[1 mark]', L)
d.save(sys.argv[1])
`;
function paper(plant) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rtlp-')), pdf = path.join(tmp, 'p.pdf');
  try {
    if (!FONT) return ['no font with Hebrew letters here (DejaVu Sans)'];
    fs.writeFileSync(path.join(tmp, 'make.py'), MAKE_PAPER);
    const m = spawnSync('python3', [path.join(tmp, 'make.py'), pdf, FONT, WORD], { encoding: 'utf8' });
    if (m.status) return ['the made-up paper was not drawn: ' + m.stderr];
    const py = fs.readFileSync(path.join(ROOT, 'tools/rtl-text.py'), 'utf8'), P0 = PAPER_PLANTS[plant];
    fs.writeFileSync(path.join(tmp, 'rtl.py'), P0 ? py.replace(P0[0], P0[1]) : py);
    const r = spawnSync('python3', [path.join(tmp, 'rtl.py'), pdf, '--layout'], { encoding: 'utf8' });
    if (r.status) return ['tools/rtl-text.py --layout failed: ' + String(r.stderr).split('\n').filter(Boolean).pop()];
    const lines = String(r.stdout).split('\n').filter(l => l.trim()), good = l => /^0 1\s+Explain\s/.test(l) && l.indexOf(WORD) !== -1 && /\(line 2\)\s+\[1 mark\]$/.test(l);
    if (!lines.length || !lines.every(good)) return ['a paper\'s line is not read with its number, its Hebrew words whole and in order, and its marks: ' + JSON.stringify(lines[0])];
    return [];
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
/* AND A LINE AS THE 7677 BOOKLETS STORE IT (28 Dec: "וַֽ יְחַזְּ קֵֽנִי", lines opening "֙"): a hair space inside a word where its
   setter spaced a meteg, a pashta stored before the line's first letter: read with the word whole and no point before any letter. Plants:
   the inner gap kept; the lone point kept. */
/* AND A SPAN AS THE TAAMEYDAVID FACE STORES IT (28 Dec: June 2022 Paper 3's divine name "א- ֱ֝ āה", June 2024 Paper 1's line 1 letters stored out of
   order with a dagesh twice): its letters by position, each point on its letter, the face's lamed-holam ligature (U+0101) its letter and
   point, a point once. Plants: the ligature unread; the store's order kept. */
const SPAN_PLANTS = { glyph: ["GLYPH = GLYPH0 if", "GLYPH = {} if"], order: ["and any(b['bbox'][2] > a['bbox'][2] + 0.5", "and False and any(b['bbox'][2] > a['bbox'][2] + 0.5"] };
const SPAN = { font: 'TaameyDavidCLM-Medium', chars: '05d0:407:414.5 -:402.3:406.9 _:407:411.2 05b1:411.2:411.2 05d4:389.3:396.5 05b4:389.4:389.4 0101:396.5:402.4 05d9:385.8:389.4 05bc:385.8:385.8 05bc:385.8:385.8 fffd:385.8:385.8'.split(' ').map(w => w.split(':')).map(([c, a, b]) => ({ c: c === '_' ? ' ' : c === '-' ? '-' : String.fromCharCode(Number('0x' + c)), bbox: [+a, 0, +b, 1] })) }; /* (each character: its code, its left and right edge) */
const SPAN_WANT = '\u05d0\u05b1-\u05dc\u05b9\u05d4\u05b4\u05d9\u05bc';
function span(plant) {
  const py = fs.readFileSync(path.join(ROOT, 'tools/rtl-text.py'), 'utf8'), P0 = SPAN_PLANTS[plant];
  if (P0 && py.indexOf(P0[0]) === -1) return ['plant ' + plant + ' did not apply'];
  const head = (P0 ? py.replace(P0[0], P0[1]) : py).split('\nDOC = pymupdf.open').shift().replace(/^#!.*\n/, '').replace("LAYOUT = '--layout' in sys.argv[2:]", 'LAYOUT = False');
  const r = spawnSync('python3', ['-c', head + '\nimport json\nsys.stdout.write(" ".join(FORM(spanText(json.loads(sys.argv[1]))).split()))', JSON.stringify(SPAN)], { encoding: 'utf8' });
  if (r.status) return ['tools/rtl-text.py span step failed: ' + String(r.stderr).split('\n').filter(Boolean).pop()];
  if (r.stdout !== SPAN_WANT) return ['a span the face stores out of order, or with its ligature, is not read by position with its letters: ' + JSON.stringify(r.stdout)];
  return [];
}
/* AND A LINE READ FROM THE GLYPHS DRAWN (28 Dec: each point placed by where its ink is set against each letter's box, not by the order the face stores it):
   a letter given two vowels passing the one at its edge to a neighbour with none (2023 Paper 1's "לֹוֶה", 2023 Paper 3's "יַחְדָּו"), a holam at its letter's upper left (2024 Paper 1's "וַיֹּא"); a space drawn over a letter's box no gap (2023 Paper 1's scheme, "וְכִ י"). Each glyph as the June booklets
   draw it: its code points, its box's left and right edge, its ink's. */
const DRAWN_PLANTS = { space: ["or not any(ov(b, l) > 0.5", "or True or not any(ov(b, l) > 0.5"], holam: ["if c['c'] in '\\u05b9\\u05c2':", "if False:"], two: ["if len(vs) < 2 or not HEB(b['c']): continue", "continue"] };
const GLYPHED = ['17 05d4:0.0:10.1:0.9:9.1 05a3:10.6:10.6:9.4:11.8 05b6:14.7:14.7:12.8:16.5 05d5:10.1:15.0:10.6:14.0 05dc.05b9:15.0:23.3:13.6:22.4',
  '17 05d5:0.0:4.7:0.5:3.8 05b8:10.3:10.3:8.8:11.7 fb33:4.7:13.7:5.4:13.1 05b0:18.8:18.8:18.1:19.5 05d7:13.7:23.3:14.9:22.6 05b7:22.9:22.9:21.5:24.3 0596:26.0:26.0:25.2:26.7 05d9:23.3:28.1:24.0:27.4',
  '17 05d0:3.6:14.2:4.5:13.8 05a7:16.9:16.9:15.8:17.9 05b9:14.5:14.5:12.0:13.5 05d9.05bc:14.2:19.9:15.0:19.1 05b7:23.0:23.0:21.5:24.5 05d5:19.9:24.8:20.4:23.8',
  '17 05d9:0.0:5.3:0.5:4.8 0020:5.3:11.6:5.3:5.3 05b4:7.0:7.0:6.0:8.0 05db:5.3:14.3:5.8:13.8 05b0:16.5:16.5:15.8:17.2 05d5:14.3:19.4:14.8:18.9']
  .map(w => w.split(' ')).map(([size, ...gs]) => ({ font: 'TaameyDavidCLM-Medium', size: +size, drawn: true, chars: gs.map(g => g.split(':')).map(([c, a, b, i, j]) => ({ c: c.split('.').map(h => String.fromCharCode(Number('0x' + h))).join(''), bbox: [+a, 0, +b, 1], ink: [+i, +j], y: 0, size: +size })) })); /* (each word: its size, then its glyphs) */
const DRAWN_WANT = ['\u05dc\u05b9\u05d5\u05b6\u05a3\u05d4', '\u05d9\u05b7\u0596\u05d7\u05b0\u05d3\u05b8\u05bc\u05d5', '\u05d5\u05b7\u05d9\u05b9\u05bc\u05a7\u05d0', '\u05d5\u05b0\u05db\u05b4\u05d9'].join(' ');
function drawnLine(plant) {
  const py = fs.readFileSync(path.join(ROOT, 'tools/rtl-text.py'), 'utf8'), P0 = DRAWN_PLANTS[plant];
  if (P0 && py.indexOf(P0[0]) === -1) return ['plant ' + plant + ' did not apply'];
  const head = (P0 ? py.replace(P0[0], P0[1]) : py).split('\nDOC = pymupdf.open').shift().replace(/^#!.*\n/, '').replace("LAYOUT = '--layout' in sys.argv[2:]", 'LAYOUT = False');
  const r = spawnSync('python3', ['-c', head + '\nimport json\nsys.stdout.write(" ".join(" ".join(FORM(spanText(s)).split()) for s in json.loads(sys.argv[1])))', JSON.stringify(GLYPHED)], { encoding: 'utf8' });
  if (r.status) return ['tools/rtl-text.py drawn step failed: ' + String(r.stderr).split('\n').filter(Boolean).pop()];
  if (r.stdout !== DRAWN_WANT) return ['a line read from its drawn glyphs does not put each point on the letter its place shows: ' + JSON.stringify(r.stdout)];
  return [];
}
const STORED_PLANTS = { nogap: ["NOGAP.sub('', FORM0(t))", "FORM0(t)"], lone: ["LONE.sub('', HOP.sub(", "(lambda x: x)(HOP.sub("] };
const STORED = '\u0599 \u0599\u05d5\u05b7\u05bd\u2009\u05d9\u05b0\u05d7\u05b7\u05d6\u200a\u05e7\u05b5\u05e0\u05b4\u05d9 \u0599', STORED_WANT = '\u05d5\u05b7\u05bd\u05d9\u05b0\u05d7\u05b7\u05d6\u05e7\u05b5\u05e0\u05b4\u05d9';
function stored(plant) {
  /* the reader's own words step (FORM) on the line as the booklet stores it, run alone */
  const py = fs.readFileSync(path.join(ROOT, 'tools/rtl-text.py'), 'utf8'), P0 = STORED_PLANTS[plant];
  if (P0 && py.indexOf(P0[0]) === -1) return ['plant ' + plant + ' did not apply'];
  const head = (P0 ? py.replace(P0[0], P0[1]) : py).split('\nLAYOUT =')[0].replace(/^#!.*\n/, '');
  const r = spawnSync('python3', ['-c', head + '\nimport sys\nsys.stdout.write(" ".join(FORM(sys.argv[1]).split()))', STORED], { encoding: 'utf8' });
  if (r.status) return ['tools/rtl-text.py words step failed: ' + String(r.stderr).split('\n').filter(Boolean).pop()];
  if (r.stdout !== STORED_WANT) return ['a stored line is not read with its word whole and no point before a letter: ' + JSON.stringify(r.stdout)];
  return [];
}
const FONT = ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'].find(f => fs.existsSync(f));
function check(plant) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rtlb-')), pdf = path.join(tmp, 'b.pdf');
  try {
    if (!FONT) return ['no font with Hebrew letters here (DejaVu Sans)'];
    fs.writeFileSync(path.join(tmp, 'make.py'), MAKE);
    const m = spawnSync('python3', [path.join(tmp, 'make.py'), pdf, FONT, DRAWN], { encoding: 'utf8' });
    if (m.status) return ['the made-up booklet was not drawn: ' + m.stderr];
    /* the reader and its helper as they are, or with the plant, in a copy of the tree's two files */
    const P0 = PLANTS[plant] || null, root = path.join(tmp, 'r'); fs.mkdirSync(path.join(root, 'tools', 'gen'), { recursive: true });
    const py = fs.readFileSync(path.join(ROOT, 'tools/rtl-text.py'), 'utf8');
    fs.writeFileSync(path.join(root, 'tools/rtl-text.py'), P0 && P0[0] === 'tools/rtl-text.py' ? py.replace(P0[1], P0[2]) : py);
    const r = spawnSync('python3', [path.join(root, 'tools/rtl-text.py'), pdf], { encoding: 'utf8' });
    if (r.status) return ['tools/rtl-text.py failed: ' + String(r.stderr).split('\n').filter(Boolean).pop()];
    let text = r.stdout || '';
    const P = require('./gen/paper-pdfs.js');
    if (P0 && P0[0] === 'tools/gen/paper-pdfs.js') text = P.pdfText(pdf); else if (!P0) text = P.rtlOr(pdf);
    const words = P.bookletText(text).split(/\s+/).filter(Boolean), want = WORD.split(' ');
    if (!words.length || !words.every((w, i) => w === want[i % want.length])) return ['the booklet is not read whole and pointed: ' + JSON.stringify(words.slice(0, 4))];
    return [];
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
const bad = check(null).concat(paper(null), stored(null), span(null), drawnLine(null)); bad.forEach(b => console.log('rtl-booklet: ' + b));
let missed = 0;
if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) { const g = check(p); if (!g.length) { missed++; console.log('rtl-booklet: planted break "' + p + '" was NOT caught'); } else console.log('rtl-booklet: planted "' + p + '" caught: ' + g[0]); }
if (process.argv.includes('--plants')) for (const p of Object.keys(PAPER_PLANTS)) { const g = paper(p); if (!g.length) { missed++; console.log('rtl-booklet: planted break "' + p + '" was NOT caught'); } else console.log('rtl-booklet: planted "' + p + '" caught: ' + g[0]); }
if (process.argv.includes('--plants')) for (const p of Object.keys(SPAN_PLANTS)) { const g = span(p); if (!g.length) { missed++; console.log('rtl-booklet: planted break "' + p + '" was NOT caught'); } else console.log('rtl-booklet: planted "' + p + '" caught: ' + g[0]); }
if (process.argv.includes('--plants')) for (const p of Object.keys(DRAWN_PLANTS)) { const g = drawnLine(p); if (!g.length) { missed++; console.log('rtl-booklet: planted break "' + p + '" was NOT caught'); } else console.log('rtl-booklet: planted "' + p + '" caught: ' + g[0]); }
if (process.argv.includes('--plants')) for (const p of Object.keys(STORED_PLANTS)) { const g = stored(p); if (!g.length) { missed++; console.log('rtl-booklet: planted break "' + p + '" was NOT caught'); } else console.log('rtl-booklet: planted "' + p + '" caught: ' + g[0]); }
console.log('rtl-booklet: ' + (bad.length || missed ? 'FAIL' : 'a Hebrew booklet read whole and pointed, in its own order'));
process.exit(bad.length || missed ? 1 : 0);
