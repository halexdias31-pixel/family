"""@family. tools/glyph-dump.py EVERY GLYPH WHERE THE PAGE DRAWS IT, on the pages of a maths paper that print a tall bracket in pieces:
JSON {page (from 0): [[char, x0, y0, x1, y1, size, baseline, font], ...]} in points, as pdftotext -bbox and pdftocairo -svg measure them, only
characters the page shows (MuPDF's TEXT_CLIP). Read by tools/lib/glyph-brackets.js, which builds such a bracket from where its glyphs
are, not from the order the layout text sets its rows in. Usage: python3 glyph-dump.py IN.pdf"""
import json
import re
import sys
import pymupdf as fitz

PIECE = re.compile('[\uf8eb-\uf8fe\u239b-\u23ad\uf0e6-\uf0ef\uf0f6-\uf0fe]')  # (Symbol's own pieces too, at its code plus F000)


def main(src):
    d = fitz.open(src)
    out = {}
    for p in d:
        if not PIECE.search(p.get_text('text')):
            continue
        g = []
        for b in p.get_text('rawdict', flags=fitz.TEXTFLAGS_RAWDICT | fitz.TEXT_CLIP)['blocks']:
            for l in b.get('lines', ()):
                for s in l['spans']:
                    for c in s['chars']:
                        if c['c'].strip():
                            g.append([c['c']] + [round(v, 2) for v in c['bbox']] + [round(s['size'], 2), round(c['origin'][1], 2), s['font']])
        out[p.number] = g
    print(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__':
    main(sys.argv[1])
