#!/usr/bin/env node
/* @family. — tools/rtl-booklet.js A HEBREW BOOKLET READ AS IT IS WRITTEN (owner, 27 Dec: AQA 7677's booklets read by position as "ל־ה ִבּ ְק ֔ ָﬠה",
   every vowel and accent a word of its own). A made-up booklet drawn here with pymupdf as those booklets are set (each letter, then each point on
   it, placed by itself; a point no wider than nothing at its letter's edge), read through tools/gen/paper-pdfs.js (rtlOr, then bookletText):
   each line comes whole and pointed, "וַתְּהִי עָלַי". `--plants`: the booklet read by position (pdfText), a presentation form kept. */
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
    const r = spawnSync('python3', ['-I', path.join(root, 'tools/rtl-text.py'), pdf], { encoding: 'utf8' });
    if (r.status) return ['tools/rtl-text.py failed: ' + String(r.stderr).split('\n').filter(Boolean).pop()];
    let text = r.stdout || '';
    const P = require('./gen/paper-pdfs.js');
    if (P0 && P0[0] === 'tools/gen/paper-pdfs.js') text = P.pdfText(pdf); else if (!P0) text = P.rtlOr(pdf);
    const words = P.bookletText(text).split(/\s+/).filter(Boolean), want = WORD.split(' ');
    if (!words.length || !words.every((w, i) => w === want[i % want.length])) return ['the booklet is not read whole and pointed: ' + JSON.stringify(words.slice(0, 4))];
    return [];
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
const bad = check(null); bad.forEach(b => console.log('rtl-booklet: ' + b));
let missed = 0;
if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) { const g = check(p); if (!g.length) { missed++; console.log('rtl-booklet: planted break "' + p + '" was NOT caught'); } else console.log('rtl-booklet: planted "' + p + '" caught: ' + g[0]); }
console.log('rtl-booklet: ' + (bad.length || missed ? 'FAIL' : 'a Hebrew booklet read whole and pointed, in its own order'));
process.exit(bad.length || missed ? 1 : 0);
