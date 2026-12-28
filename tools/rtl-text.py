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
DASH = re.compile('(?<=[\u0591-\u05ea]) +(?=-[\u05d0-\u05ea])')  # (and a divine name's hyphen against its first letter: "אֱ -לֹהִים" as "אֱ-לֹהִים")
HOP = re.compile('([\u05d0-\u05ea])-\\s+(' + PT + '+)\\s*')  # (its first letter's point set beyond the hyphen: "א- ֱ לֹהִים" as "אֱ-לֹהִים")
DASH2 = re.compile('(?<=[\u0591-\u05ea]-) +(?=[\u05d0-\u05ea])')
FORM = lambda t: DASH2.sub('', DASH.sub('', LONE.sub('', HOP.sub('\\1\\2-', NOGAP.sub('', FORM0(t))))))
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



# A SPAN'S CHARACTERS (28 Dec, 7677 booklets): as stored, each point after its letter; but where the store's order is not the page's (a letter
# stored left of the one after it: June 2024 Paper 1 line 1 read "תִמְנָ֔תָהוָּּּיָבֹ֙אִַּּ"), its letters by position right to left, each point on
# the letter it sits over (the nearest whose left edge it stands at), a space drawn inside a letter dropped. Always: a point stored twice once,
# a glyph with no character (U+FFFD) none, and the TaameyDavid face's lamed-holam ligature, stored as U+0101 "ā" (June 2022 Paper 3's divine
# name "א- ֱ֝ āה"), its letter and point.
SOLO = '\u05be\u05c0\u05c3\u05c6'
ISPT = lambda c: '\u0591' <= c <= '\u05c7' and c not in SOLO
GLYPH0 = {'\u0101': '\u05dc\u05b9', '\u0100': '\u05da\u05b8', '\u00ff': '\u05da\u05b0', '\u00fe': '\u05d5\u05b9', '\u00e5': '\u05d5\u05bc', '\u016c': '\u05b1'}
# (the face's other ligatures, seen drawn: Ā final kaf with qamats, ÿ with sheva, þ vav with holam, å vav with dagesh, Ŭ a hataf segol; only in that face)
def spanText(sp):
    GLYPH = GLYPH0 if 'Taamey' in sp.get('font', '') or sp.get('font', '').split('-')[0] == 'David' else {}
    cs = [c for c in sp['chars'] if c['c'] != '\ufffd']
    t = ''.join(c['c'] for c in cs)
    if HEB(t) or any(c['c'] in GLYPH for c in cs):
        base = [c for c in cs if not ISPT(c['c'])]
        if any(b['bbox'][2] > a['bbox'][2] + 0.5 for a, b in zip(base, base[1:])):
            lets = [b for b in base if b['c'].strip()]
            keep = [b for b in base if b['c'].strip() or not any(l['bbox'][0] - 0.3 <= b['bbox'][0] and b['bbox'][2] <= l['bbox'][2] + 0.3 for l in lets)]
            keep.sort(key=lambda b: (-b['bbox'][2], -b['bbox'][0]))
            on = {id(b): [] for b in keep}
            ok = {id(b) for b in keep if HEB(b['c']) or b['c'] in GLYPH}  # (a letter: a maqaf or hyphen holds no point)
            for i, c in enumerate(cs):
                if not ISPT(c['c']): continue
                x = c['bbox'][0]  # (its letter: the one stored before it if it stands at that letter's left edge, else the one stored after it if at its right)
                prev = next((cs[j] for j in range(i - 1, -1, -1) if not ISPT(cs[j]['c'])), None); nxt = next((cs[j] for j in range(i + 1, len(cs)) if not ISPT(cs[j]['c'])), None)
                takes = lambda l: l is not None and id(l) in ok and not (c['c'] == '\u05bc' and l['c'] in '\u05d0\u05d7\u05e2\u05e8')  # (a dagesh never in alef, het, ayin or resh)
                if takes(prev) and abs(x - prev['bbox'][0]) <= 0.6: on[id(prev)].append(c['c']); continue
                if takes(nxt) and abs(x - nxt['bbox'][2]) <= 0.6: on[id(nxt)].append(c['c']); continue
                near = [l for l in keep if takes(l) and l['bbox'][0] - 0.6 <= x <= l['bbox'][2] + 0.1]
                if near: on[id(min(near, key=lambda l: abs(x - l['bbox'][0])))].append(c['c'])
            t = ''.join(b['c'] + ''.join(dict.fromkeys(on[id(b)])) for b in keep)  # (each point once on its letter)
    t = ''.join(GLYPH.get(c, c) for c in t)
    return re.sub('([\u0591-\u05c7])\\1+', '\\1', t)

for pg in pymupdf.open(sys.argv[1]):
    spans = [s for b in pg.get_text('rawdict')['blocks'] for l in b.get('lines', []) for s in l['spans'] if s['chars']]
    spans = [(s['bbox'], spanText(s), s['size']) for s in spans]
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
