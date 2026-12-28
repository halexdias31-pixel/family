#!/usr/bin/env python3
"""@family. — tools/rtl-text.py A RIGHT-TO-LEFT PAGE'S TEXT IN LOGICAL ORDER, EACH POINT ON ITS LETTER (owner, 27 Dec: AQA 7677 Biblical Hebrew
booklets read by pdftotext -layout as "ל־ה ִבּ ְק ֔ ָﬠה", their vowels and accents set apart by position). The text layer already holds each
span's characters in reading order, a point after its letter: a line holding Hebrew is its spans right to left, each span's characters as
stored; any other line its spans left to right; a presentation form (U+FB1D-FB4F) its letter and points. Pages split by form feeds, a gap of
more than a line a blank line, as pdftotext's own text. Usage: python3 tools/rtl-text.py <file.pdf> [--layout]  (tools/gen/paper-pdfs.js rtlText)
`--layout` (a question paper or scheme, read by position as pdftotext -layout reads it: numbers left, marks right): every line's spans set
at their columns left to right (a column a page's median character wide), a run of Hebrew spans side by side in its own order, right to left,
each still as stored; so the reader's numbers and marks keep their places and each Hebrew word comes whole (28 Dec: 7677 papers' questions
read "( וַ יִּ וָּ ֵ֞תרline 2)")."""
import re, sys, unicodedata, pymupdf
HEB = lambda t: any(0x05D0 <= ord(c) <= 0x05EA or 0xFB1D <= ord(c) <= 0xFB4F for c in t)
FORM0 = lambda t: unicodedata.normalize('NFC', ''.join(unicodedata.normalize('NFKC', c) if 0xFB1D <= ord(c) <= 0xFB4F else c for c in t))
# (and within a word, no gap: a thin or hair space the setter put between a meteg's letters is no word's end; and a point standing before any letter,
# a pashta set at a word's left edge, has no letter of its own and is dropped: 28 Dec, 7677 June 2023 booklet "וַֽ יְחַזְּ קֵֽנִי", lines opening "֙")
NOGAP = re.compile('(?<=[\u0591-\u05ea])[\u2009\u200a\u200b\u202f](?=[\u0591-\u05ea])')
PT = '[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]'  # (a point or accent: not the maqaf, paseq or sof pasuq, which stand alone)
LONE = re.compile('(?:(?<=^)|(?<=\\s))' + PT + '+(?:(?=[\u05d0-\u05ea\ufb1d-\ufb4f])|\\s+(?=' + PT + '*[\u05d0-\u05ea\ufb1d-\ufb4f])|\\s*$)', re.M)  # (or its own span, a space after it, or a line's last: 7677 June 2022 "8 ֙ אוֹתָ֖ם")
FORM = lambda t: LONE.sub('', NOGAP.sub('', FORM0(t)))
LAYOUT = '--layout' in sys.argv[2:]


def laid(ss):
    """one line's spans set at their columns: (x0, x1, text) left to right, Hebrew runs reversed as runs -> the line"""
    ss = sorted(ss, key=lambda s: s[0][0])
    runs = []
    for s in ss:
        h = HEB(s[1]) or (runs and runs[-1][0] and not re.search('[A-Za-z0-9]', s[1]) and s is not ss[-1] and HEB(ss[ss.index(s) + 1][1]))
        if runs and runs[-1][0] and h:
            runs[-1][1].append(s)
        else:
            runs.append([bool(h), [s]])
    out = []
    for h, rs in runs:
        x0 = min(r[0][0] for r in rs)
        ts = [r[1].strip() for r in (reversed(rs) if h else rs)]
        # (a span of points alone, a postpositive accent set apart, joins the word beside it, at its end)
        mark = lambda t: t and all(unicodedata.combining(c) for c in t)
        words = []
        for t in ts:
            if mark(t) and words:
                words[-1] += t
            elif words and mark(words[-1]):
                words[-1] = t + words[-1]
            else:
                words.append(t)
        text = ' '.join(words)
        out.append((x0, text))
    return out


for pg in pymupdf.open(sys.argv[1]):
    spans = [s for b in pg.get_text('rawdict')['blocks'] for l in b.get('lines', []) for s in l['spans'] if s['chars']]
    spans = [(s['bbox'], ''.join(c['c'] for c in s['chars']), s['size']) for s in spans]
    spans = [s for s in spans if s[1].strip()]
    spans.sort(key=lambda s: (s[0][1] + s[0][3]) / 2)
    ws = sorted((s[0][2] - s[0][0]) / len(s[1]) for s in spans if len(s[1]) > 2 and not HEB(s[1]))
    CW = [ws[len(ws) // 2] if ws else 5.0]  # (a column: the page's median Latin character's width)
    X0 = min((s[0][0] for s in spans), default=0)  # (the page's leftmost text its first column, as pdftotext sets it)
    lines = []
    for s in spans:
        cy = (s[0][1] + s[0][3]) / 2
        if lines and abs(lines[-1][0] - cy) <= (max(1.5, s[2] * 0.2) if LAYOUT else max(3, s[2] * 0.45)):  # (by position, a line is one baseline: a margin's word beside it is its own)
            lines[-1][1].append(s)
        else:
            lines.append([cy, [s]])
    last = None
    for cy, ss in lines:
        if last is not None and cy - last > 1.8 * ss[0][2]:
            print('')  # (a gap of more than a line: a new paragraph, as the layout text keeps it)
        last = cy
        if LAYOUT:
            cw = CW[0]
            line = ''
            for x0, t in laid(ss):
                col = int(round((x0 - X0) / cw))
                pad = col - len(line)
                tight = line and pad <= 2 and (t[:1] in '.,;:?!)]' or line[-1:] in '([') and pad < 1.5  # (a stop or bracket against its word)
                line += ('' if tight else ' ' * (pad if not line or pad > 2 else 1)) + t  # (a word's own gap one space, as the text has it; a column's gap kept)
            print(FORM(line).rstrip())
            continue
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
