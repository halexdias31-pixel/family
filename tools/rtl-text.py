#!/usr/bin/env python3
"""@family. — tools/rtl-text.py A RIGHT-TO-LEFT PAGE'S TEXT IN LOGICAL ORDER, EACH POINT ON ITS LETTER (owner, 27 Dec: AQA 7677 Biblical Hebrew
booklets read by pdftotext -layout as "ל־ה ִבּ ְק ֔ ָﬠה", their vowels and accents set apart by position). The text layer already holds each
span's characters in reading order, a point after its letter: a line holding Hebrew is its spans right to left, each span's characters as
stored; any other line its spans left to right; a presentation form (U+FB1D-FB4F) its letter and points. Pages split by form feeds, a gap of
more than a line a blank line, as pdftotext's own text. Usage: python3 tools/rtl-text.py <file.pdf>  (tools/gen/paper-pdfs.js rtlText)"""
import sys, unicodedata, pymupdf
HEB = lambda t: any(0x05D0 <= ord(c) <= 0x05EA or 0xFB1D <= ord(c) <= 0xFB4F for c in t)
FORM = lambda t: unicodedata.normalize('NFC', ''.join(unicodedata.normalize('NFKC', c) if 0xFB1D <= ord(c) <= 0xFB4F else c for c in t))
for pg in pymupdf.open(sys.argv[1]):
    spans = [s for b in pg.get_text('rawdict')['blocks'] for l in b.get('lines', []) for s in l['spans'] if s['chars']]
    spans = [(s['bbox'], ''.join(c['c'] for c in s['chars']), s['size']) for s in spans]
    spans = [s for s in spans if s[1].strip()]
    spans.sort(key=lambda s: (s[0][1] + s[0][3]) / 2)
    lines = []
    for s in spans:
        cy = (s[0][1] + s[0][3]) / 2
        if lines and abs(lines[-1][0] - cy) <= max(3, s[2] * 0.45):
            lines[-1][1].append(s)
        else:
            lines.append([cy, [s]])
    last = None
    for cy, ss in lines:
        if last is not None and cy - last > 1.8 * ss[0][2]:
            print('')  # (a gap of more than a line: a new paragraph, as the layout text keeps it)
        last = cy
        rtl = HEB(''.join(s[1] for s in ss))
        ss.sort(key=lambda s: -s[0][2] if rtl else s[0][0])
        out, prev = '', None
        for s in ss:
            gap = (prev[0][0] - s[0][2]) if rtl and prev else (s[0][0] - prev[0][2]) if prev else 0
            if prev and gap > s[2] * 0.2 and not out.endswith(' ') and not s[1].startswith(' '):
                out += ' '
            out += s[1]; prev = s
        print(' '.join(FORM(out).split()))
    print('\f', end='')
