#!/usr/bin/env python3
"""@family. -- tools/sheet-figures.py A WORKSHEET'S FIGURES, CUT FROM ITS OWN PAGES (owner, 21-22 Dec: "every question shown whole, looking like
the paper"; 1st Class Maths SOHCAHTOA Q1 showed its triangle's labels as lines and no triangle; its equations are pictures over a hidden text
layer, so a root or a subscript was lost). On each page, what the paper draws in a question's body is found -- vector drawing (a triangle, a
grid, a table's rules, a tree) and pictures (an equation set as an image) -- the parts lying close together joined into one region, its labels
(short words beside it: "8 cm", "28°", "x", "Not drawn accurately") taken in, and the region drawn as a PNG. Left out: the page's frame and
header and footer (logos, QR codes, the web address), and answer lines (long thin rules, dotted lines). Each region is given to the question
whose number (the sheet's text at its left margin) is the last above it.
  python3 tools/sheet-figures.py <sheet.pdf> [--booklet]   ->  {"v": 2, "figs": [{"q": 1, "page": 2, "clip": [x0, y0, x1, y1], "eq": false, "png": "<base64>"}]}
`eq`: the region is a picture lying over the page's words (an equation set as an image), not a drawing. Needs PyMuPDF."""
import base64, json, re, subprocess, sys, warnings
warnings.filterwarnings('ignore')
import fitz
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pdf_redraw import redraw, trace, struct_lines

SCALE = 2.0  # (the PNG at twice the page's size: sharp on a phone)
JOIN = 14  # (parts nearer than this, in points, are one figure)
LABEL = 22  # (a short word this near a figure is its label)
SVG_MAX = 100000  # (the most characters a redrawing may take: tools/gen/paper-pdfs.js withFigs holds a question's figures within 3 Ledger cells, 120,000, its words beside them)


def words_of(page):
    """the page's words, a word's own spacing read as spacing (29 Dec: OCR's 2015 papers set an en space after each question's number, "2\u2002",
    so no number was read, no figure was given a question, and every figure of the paper was dropped): a word's ends trimmed of any Unicode
    space, and a space inside it ("Turn\u2002over") a plain one"""
    out = []
    for w in page.get_text('words'):
        t = re.sub(r'\s+', ' ', w[4]).strip()
        if t: out.append(tuple(w[:4]) + (t,) + tuple(w[5:]))
    return out
def ocr_words(page):
    """a scanned page's words (29 Dec: OCR's resource booklets set each figure as a page-sized scan, no text layer, so no caption was read and
    every booklet figure was dropped): the page read by tesseract, as PyMuPDF's words in the page's own points; [] where it can not run"""
    if page.get_text().strip() or not page.get_image_info(): return []
    try:
        dpi = 150; r = subprocess.run(['tesseract', 'stdin', 'stdout', '--psm', '3', 'tsv'], input=page.get_pixmap(dpi=dpi).tobytes('png'), capture_output=True)
    except OSError: return []
    k = 72 / dpi; out = []
    for row in r.stdout.decode('utf8', 'replace').split('\n')[1:]:
        c = row.split('\t')
        if len(c) < 12 or not c[11].strip(): continue
        x, y, w, h = (int(v) for v in c[6:10]); out.append((x * k, y * k, (x + w) * k, (y + h) * k, c[11].strip()))
    return out


GAP = 40  # (drawings of one question this near are one figure: a flow chart's boxes and arrows)


def grey(c):
    return c is not None and len(c) == 3 and abs(c[0] - c[1]) < 0.02 and abs(c[1] - c[2]) < 0.02 and 0.6 < c[0] < 0.95


def white(c):
    return c is not None and all(v > 0.97 for v in c)


def coloured(c):
    """a fill of a colour, never white, grey or black: a map's or a chart's cell, never an answer box (31 Dec: AQA 7037 Nov 2021's insert Figure 1,
    a grid of 242 coloured squares, every one taken for an empty answer box, so the figure was never cut and Q1 withheld)"""
    return c is not None and len(c) == 3 and max(c) - min(c) > 0.1


def boxy(d):
    """a drawing of a few square rules only (a rectangle, a box with a line in it): an answer box, not a figure"""
    it = d.get('items') or []
    if len(it) == 1 and it[0][0] == 'l': return False  # (one line alone is no box: a North line, 31 Dec, J560 Nov 2022 01 Q24)
    return 0 < len(it) <= 6 and all(i[0] == 're' or (i[0] == 'l' and (abs(i[1].x - i[2].x) < 0.5 or abs(i[1].y - i[2].y) < 0.5)) for i in it)


def corners(d):
    """a shape's corners: a quadrilateral's own four (ABCD drawn as a quad: 31 Dec, OCR J560 Nov 2020 01 Q23), else its box's"""
    it = d.get('items') or []; r = d['rect']
    if len(it) == 1 and it[0][0] == 'qu': q = it[0][1]; return [(p.x, p.y) for p in (q.ul, q.ur, q.ll, q.lr)]
    return [(r.x0, r.y0), (r.x1, r.y0), (r.x0, r.y1), (r.x1, r.y1)]


def parts(page, booklet=False):
    wide = []; thin = []; vert = []; level = []; words = words_of(page); W, H = page.rect.width, page.rect.height; top, foot = 0.06 * H, 0.9 * H; out = []
    for d in page.get_drawings():
        r = d['rect']
        if r.height < 1.5 and r.width > 0.12 * W and r.width < 0.5 * W and top <= r.y0 <= foot: thin.append(r)
        if r.width < 1.5 and 5 < r.height < 0.5 * H: vert.append(r)
        if r.height < 1.5: level.append(r)
        if r.width * r.height > 0.5 * W * H or (r.height < 1.5 and r.width > 0.12 * W) or (r.width < 1.5 and r.height > 0.5 * H): continue  # frame, answer line, margin rule
        if grey(d.get('color')) and d.get('fill') is None and r.width > 0.6 * W: continue  # the page's grey box
        if white(d.get('fill')) and d.get('color') is None: continue
        # (a shape whose corners carry the paper's letters is a figure, never a box around words: 31 Dec, OCR J560 Nov 2024 01 Q24's garden ABCD, a 340-point rectangle)
        if r.width > 0.5 * W and len(d.get('items') or []) <= 4 and r.height > 20 and sum(1 for c in corners(d) if any(re.fullmatch(r'[A-Z]', w[4]) and abs((w[0] + w[2]) / 2 - c[0]) < 18 and abs((w[1] + w[3]) / 2 - c[1]) < 18 for w in words)) >= 3:
            out.append([r.x0, r.y0, r.x1, r.y1, False, False, False]); continue
        if r.width > 0.5 * W and len(d.get('items') or []) <= 4: wide.append(r); continue  # (a box around words, a rule across the page; a table's grid is many lines)
        if r.y1 < top or r.y0 > foot: continue
        if r.width < 2 and r.height < 2: continue  # (a dot of a dotted line)
        if boxy(d) and not coloured(d.get('fill')) and r.width < 0.2 * W and all(re.fullmatch(r'\d{1,3}', w[4]) for w in words if w[0] >= r.x0 - 1 and w[2] <= r.x1 + 1 and w[1] >= r.y0 - 1 and w[3] <= r.y1 + 1): continue  # (an answer box, empty or "/ 5": where the answer goes, so never joined to a figure; a box holding words is a flow chart's)
        out.append([r.x0, r.y0, r.x1, r.y1, False, boxy(d), False])
    # A TABLE RULED ACROSS THE PAGE (owner, 22 Dec: a board's table came cut to its first column): three or more wide rules of one width,
    # stacked near each other, are a table's, kept as one part with what lies between
    wide.sort(key=lambda r: r.y0); run = []
    for r in wide + [None]:
        if r is not None and run and abs(r.x0 - run[-1].x0) < 3 and abs(r.x1 - run[-1].x1) < 3 and r.y0 - run[-1].y1 < 60: run.append(r); continue
        if len(run) >= 3 and run[0].y0 >= 0.06 * H and run[-1].y1 <= 0.9 * H: out.append([run[0].x0, run[0].y0, run[-1].x1, run[-1].y1, False, False, False])
        run = [r] if r is not None else []
    # A TABLE TO COMPLETE (22 Dec: OCR's "Complete this stem and leaf diagram", its rows short rules a column rule crosses, read as answer
    # lines): three or more short rules of one width stacked near each other, crossed by an upright rule, are a table's
    thin.sort(key=lambda r: r.y0); run = []
    for r in thin + [None]:
        if r is not None and run and abs(r.x0 - run[-1].x0) < 3 and abs(r.x1 - run[-1].x1) < 3 and r.y0 - run[-1].y1 < 40: run.append(r); continue
        if len(run) >= 3 and any(run[0].x0 - 2 <= v.x0 <= run[0].x1 + 2 and v.y0 < run[-1].y1 and v.y1 > run[0].y0 for v in vert): out.append([run[0].x0, run[0].y0, run[-1].x1, run[-1].y1, False, False, False])
        run = [r] if r is not None else []
    # A PAIR OF AXES (22 Dec: OCR's "Which energy level diagram shows...", four diagrams of an upright and a level rule, read as answer lines):
    # an upright rule whose foot meets a level rule's left end, with no rule across its top, is a diagram's axes, kept with what lies between
    for h in thin:
        for v in vert:
            if abs(v.x0 - h.x0) < 4 and abs(v.y1 - h.y0) < 4 and not any(abs(t.y0 - v.y0) < 4 and t.x0 < v.x0 + 4 and t.x1 > v.x0 + 10 for t in level): out.append([h.x0, v.y0, h.x1, h.y1, False, False, False])  # (a box closed at its top is a box, not axes)
    # WORDS NOT SET AS PROSE (owner, 25 Dec: AQA's choices side by side read as one run "11 7.5 9 4", its fractions flattened, its tables
    # merged): columns and stacked words are a region of their own, redrawn as the paper sets them (tools/pdf_redraw.py)
    for x0, y0, x1, y1, k in struct_lines(page, top, foot, 0.14 * W, 0.92 * W):
        L = [w for w in words if w[1] < y1 - 2 and w[3] > y0 + 2 and w[0] >= 0.14 * W and w[2] <= 0.92 * W and not re.match(r'^\[\d|^marks?\]$', w[4])]  # (its whole lines: a fraction among words takes its sentence)
        if L: x0, y0, x1, y1 = min([x0] + [w[0] for w in L]), min([y0] + [w[1] for w in L]), max([x1] + [w[2] for w in L]), max([y1] + [w[3] for w in L])
        out.append([x0, y0, x1, y1, False, False, True])
    for i in page.get_image_info():
        x0, y0, x1, y1 = i['bbox']
        if y1 < top or y0 > foot or x1 - x0 < 6: continue
        if not booklet and (x0 < 0.02 * W or y1 > 0.97 * H or x1 > 0.98 * W): continue  # (a badge or logo running off the page's edge)
        out.append([x0, y0, x1, y1, True, False, False])
    return out


def join(P):
    P = [p[:] for p in P]; changed = True
    while changed:
        changed = False
        for i in range(len(P)):
            for j in range(i + 1, len(P)):
                a, b = P[i], P[j]
                if a[0] - JOIN <= b[2] and b[0] - JOIN <= a[2] and a[1] - JOIN <= b[3] and b[1] - JOIN <= a[3]:
                    P[i] = [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]), a[4] and b[4], a[5] and b[5], a[6] or b[6]]; del P[j]; changed = True; break
            if changed: break
    return P


MARGIN = [None]  # (where this paper sets its question numbers: the first one's left edge)


def numbers(page, W, last=None):
    """the question numbers at the left margin, first on their line: [(y, n)], in the paper's own run (owner, 22 Dec: a past paper's page number, "20" at the foot,
    and a figure's "2 required" were read as questions): only the current number or one just after it, never one in the page's foot, as the
    importer reads them (tools/gen/paper-pdfs.js parts)"""
    out = []; H = page.rect.height
    ws = in_lines(words_of(page))  # (by line, then left to right: AQA's "0 1 . 1", its point set a little higher, sorted before its line's digits joined them as "011", no number read; 29 Dec, 7036)
    # (AQA boxes each digit of its number apart, "0 6 . 2": the digits at the margin, side by side on one line, are one number)
    j = []
    for w in ws:
        if j and re.fullmatch(r'\d', w[4]) and re.fullmatch(r'\d', j[-1][4]) and abs(w[1] - j[-1][1]) < 3 and 0 <= w[0] - j[-1][2] < 24 and j[-1][0] < 0.18 * W:  # (a digit to one digit only: Edexcel's "20" took the "2" of the sum beside it, "202"; 29 Dec)
            p = j[-1]; j[-1] = (p[0], p[1], w[2], max(p[3], w[3]), p[4] + w[4]); continue
        j.append(tuple(w[:5]))
    ws = j
    for x0, y0, x1, y1, t in ws:
        m = re.fullmatch(r'0?(\d{1,2})[.*]?', t)  # (OCR stars a question its writing is marked in, "16*", 22 Dec: missed, every later figure went to the question before)
        if not m or x0 >= 0.18 * W or y0 > 0.92 * H: continue
        if any(w[2] <= x0 + 1 and abs(w[1] - y0) < 3 and w[4].strip() for w in ws): continue  # (a word before it on its line: "Figure 3", not question 3)
        n = int(m.group(1))
        if last is None and n != 1: continue
        if last is not None and not last <= n <= last + 3: continue  # (the current number or one of the next three: a number the page sets apart, read by no word, skips no more)
        if MARGIN[0] is not None and abs(x0 - MARGIN[0]) > 15: continue  # (in the paper's own column of numbers: "10 minutes." set in at a question's words is no question 10; 22 Dec, OCR)
        if MARGIN[0] is None: MARGIN[0] = x0
        out.append((y0, n)); last = n
    return out


def in_lines(words):
    """words in reading order, line by line (a word a point higher than the next on its line is on the same line: a scan's "Fig." and "5"
    read by tesseract at tops a point apart came apart, its caption unread)"""
    L = []
    for w in sorted(words, key=lambda w: (w[1] + w[3]) / 2):
        if L and abs((w[1] + w[3]) / 2 - L[-1][0]) < 4: L[-1][1].append(w)
        else: L.append([(w[1] + w[3]) / 2, [w]])
    return [w for _, l in L for w in sorted(l, key=lambda w: w[0])]


def caption(words, clip, whole=None, others=(), booklet=False):
    """its caption's number: \"Fig. 3\" or \"Figure 3\" just above, below or inside it (a question names it so)"""
    ws = in_lines([w for w in words if w[0] < clip.x1 + 10 and w[2] > clip.x0 - 10 and w[1] < clip.y1 + 30 and w[3] > clip.y0 - 30])
    for i, w in enumerate(ws[:-1]):
        m = re.fullmatch(r'\d{1,2}(?:\.\d{1,2})?[a-zA-Z]?|[A-Z]', ws[i + 1][4].strip('():.,'))
        # (and "Table 2", "Item C", as AQA's business papers name what a later part refers to)
        if m and (re.fullmatch(r'(?i)fig\.?|figure', w[4].strip('(')) and not m.group(0).isalpha() or re.fullmatch(r'Table|Item|Extract|Source', w[4].strip('('))): return m.group(0)
    # A CAPTION ON ITS OWN LINE, SET WELL ABOVE (30 Dec: AQA 8465 June 2022 2F's "Figure 2" 70 points over its graph, the axis's top label
    # between them, so the graph came unnamed and 1.6 and 1.8, which "Use Figure 2", went without it): the nearest line above, within 90
    # points, that is nothing but "Figure N" over the figure's columns, with no line of words between it and the figure
    above = [w for w in words if w[0] < clip.x1 and w[2] > clip.x0 and clip.y0 - 90 < w[3] <= clip.y0 - 30 + 0.01]
    if above:
        lines = {}
        for w in above: lines.setdefault(round((w[1] + w[3]) / 2), []).append(w)
        mid = max(lines)
        # (the whole line across the page, never only its words over the figure: "Which part of the blood in Figure 8 starts…" is no
        # caption, nor "Study Fig. 2 in the separate Resource Booklet", though over a tick box or a map only "Figure 8" or "Fig. 2" lies)
        L = sorted([w for w in words if abs(round((w[1] + w[3]) / 2) - mid) <= 2], key=lambda w: w[0])
        cy = L[0][1] if L else 0
        # (not another figure's caption: no other region on the page ends within 40 points above it or lies between it and this one,
        # as OCR and Pearson caption below: "Fig. 37.1" under its micrograph, over the table that follows)
        clear = not any(o is not clip and o.x0 < clip.x1 and o.x1 > clip.x0 and cy - 40 < o.y1 <= clip.y0 for o in others)
        if clear and len(L) == 2 and re.fullmatch(r'(?i)figure|fig\.?', L[0][4]) and re.fullmatch(r'\d{1,2}(?:\.\d{1,2})?[a-zA-Z]?', L[1][4].strip('():.,')): return L[1][4].strip('():.,')
    if booklet:  # A BOOKLET'S TITLED FIGURE (31 Dec: AQA 7037's insert sets "Figure 1" over a line of its title, "The impact of…", then the
        # map, so no caption was read and every question naming it went without): the nearest line above it that opens "Figure N" or
        # "Figures N", with no other region between that line and this one
        heads = []
        for w in words:
            if w[3] > clip.y0 + 2 or not re.fullmatch(r'(?i)figures?', w[4]): continue
            if any(o[3] < w[1] - 2 or o[1] > w[3] + 2 or o[0] >= w[0] - 1 for o in words if abs(o[1] - w[1]) <= 2 and o[0] < w[0] - 1 and re.search(r'\w', o[4])): continue  # (it opens its line)
            nxt = sorted([o for o in words if abs(o[1] - w[1]) <= 2 and o[0] > w[2] - 1], key=lambda o: o[0])
            m = nxt and re.fullmatch(r'\d{1,2}(?:\.\d{1,2})?[a-zA-Z]?', nxt[0][4].strip('():.,'))
            if m and not any(o is not clip and o.y1 <= clip.y0 + 2 and o.y0 >= w[3] - 2 and o.x0 < clip.x1 and o.x1 > clip.x0 for o in others): heads.append((w[1], m.group(0)))
        if heads: return max(heads)[1]
    if whole is not None:  # (a booklet's page naming one figure: each figure on it is that one's, its key and its map, its caption set sideways
        # on a page turned to landscape: 31 Dec, AQA 7037 Nov 2021 insert Figure 11, and Figure 1's key; "Key for the map extract (Figure 4)")
        names = set()
        ws = in_lines(words)
        for i, w in enumerate(ws[:-1]):
            m = re.fullmatch(r'\d{1,2}(?:\.\d{1,2})?[a-zA-Z]?', ws[i + 1][4].strip('():.,'))
            if re.fullmatch(r'(?i)fig\.?|figure', w[4].strip('(')) and m: names.add(m.group(0))
        if not names:  # (its words in reading order, wherever its lines run: a caption set sideways reads "Figure" "11" one above the other)
            names = set(re.findall(r'(?i)\b(?:figures?|fig\.) ?(\d{1,2}(?:\.\d{1,2})?[a-z]?)\b', ' '.join(w[4] for w in words)))
        if len(names) == 1: return names.pop()
    return ''


def part_of(page, W, y, q):
    """the part a region belongs to: the last part label at the margin above it ("17 (b)"), '' for the question's own words"""
    got = ''; ws = words_of(page)
    for w in sorted(ws, key=lambda w: w[1]):
        if w[1] > y + 4: break
        # (first on its line, never a unit in a table's margin column: 31 Dec, OCR J560 June 2023 02 Q21's "Height (m)" read as part (m), so its
        # scatter diagram went to no part and Q21 was withheld)
        if re.fullmatch(r'\([a-z]\)', w[4]) and w[0] < 0.2 * W and not any(o[2] <= w[0] + 1 and abs(o[1] - w[1]) < 3 and o[4].strip() for o in ws) and not (w[4][1] in 'ivx' and got != chr(ord(w[4][1]) - 1)): got = w[4][1]  # (and "(i)" a part only after "(h)": else a part's own (i), 31 Dec, OCR J257 June 2018 02 Q4(a)(i)'s figure given to a part (i))
        elif re.fullmatch(r'0?\d{1,2}', w[4]) and w[0] < 0.1 * W and int(w[4]) != q: got = ''
    return got


def lines_of(words, clip):
    """its words line by line, left to right, as the PDF places them (the check compares the redrawing's words with these)"""
    ws = sorted([w for w in words if w[0] >= clip.x0 and w[2] <= clip.x1 and w[1] >= clip.y0 and w[3] <= clip.y1], key=lambda w: ((w[1] + w[3]) / 2, w[0])); L = []
    for w in ws:
        m = (w[1] + w[3]) / 2
        if L and abs(m - L[-1][0]) < 4: L[-1][1].append(w)
        else: L.append([m, [w]])
    return [[w[4] for w in sorted(l, key=lambda w: w[0])] for _, l in L]


def reading(words, clip):
    """its words as one reads them, a fraction stacked over a line read in it as (top)/(bottom) where it stands: "n = (60)/(t) for values of t" """
    ws = [w for w in words if w[0] >= clip.x0 and w[2] <= clip.x1 and w[1] >= clip.y0 and w[3] <= clip.y1]
    used = set(); ins = []
    for a in ws:
        for b in ws:
            if a is b or id(a) in used or id(b) in used: continue
            h = a[3] - a[1]; ca, cb = (a[0] + a[2]) / 2, (b[0] + b[2]) / 2; ma, mb = (a[1] + a[3]) / 2, (b[1] + b[3]) / 2
            if abs(ca - cb) < 4 and 0.5 * h < mb - ma < 1.7 * h and len(a[4]) <= 4 and len(b[4]) <= 4:
                mid = (ma + mb) / 2; line = [w for w in ws if w is not a and w is not b and abs((w[1] + w[3]) / 2 - mid) < 4]
                if line: used.add(id(a)); used.add(id(b)); ins.append((min(a[0], b[0]), mid, '(' + a[4] + ')/(' + b[4] + ')', a[1]))
    rest = [(w[0], (w[1] + w[3]) / 2, w[4], w[1]) for w in ws if id(w) not in used] + ins
    rest.sort(key=lambda t: (t[1], t[0])); L = []
    for t in rest:
        if L and abs(t[1] - L[-1][0]) < 4: L[-1][1].append(t)
        else: L.append([t[1], [t]])
    return ' '.join(' '.join(x[2] for x in sorted(l, key=lambda x: x[0])) for _, l in L)


def main(pdf, booklet=False):
    doc = fitz.open(pdf); figs = []; last = None; firsts = []
    sheet_prev = -9
    for pn, page in enumerate(doc):
        scan = ocr_words(page) if booklet else []
        txt = page.get_text() or ' '.join(w[4] for w in scan)
        # THE PAPER'S END ON A QUESTION'S PAGE (29 Dec: OCR J567 2015's Q21 shares its page with "END OF QUESTION PAPER" and the board's
        # copyright notes, so the whole page was skipped as the back page and Q21's triangle lost): only what stands above the end is read
        end = [w[1] for w in words_of(page) if re.fullmatch(r'(?i)end(?: of (?:question paper|questions|paper))?', w[4]) and re.search(r'(?i)end of (?:question paper|questions|paper)', ' '.join(o[4] for o in words_of(page) if abs(o[1] - w[1]) < 3))]
        # (and the board's copyright notes set under a figure on its last page: 31 Dec, OCR J383 Nov 2021 02's booklet Fig. 4 above "Copyright
        # Information", the page skipped whole and Q3 withheld): only what stands above the notes' heading, or the board's name over it, is read
        ws0 = words_of(page)
        end += [w[1] for w in ws0 if w[4] == 'Copyright' and any(o[4] == 'Information' and abs(o[1] - w[1]) < 3 for o in ws0)]
        if len(end) and any(w[4] == 'Copyright' for w in ws0): end += [w[1] for w in ws0 if w[4] == 'Oxford' and any(o[4] == 'Cambridge' and abs(o[1] - w[1]) < 3 for o in ws0) and w[1] < min(end)]
        end_y = min(end) if end else None
        if end_y is not None: txt = page.get_text(clip=fitz.Rect(0, 0, page.rect.width, end_y))
        if (re.search(r'(?i)\binstructions\b', txt) and re.search(r'(?i)\binformation\b', txt)) or re.search(r'(?i)copyright information|permission to reproduce|reproduce items where third-party', txt) or re.search(r'(?im)^\s*formula(?:e|s)(?: sheet| booklet)?\s*$|^\s*formulae\b.*\(\w{4}\)\s*$', txt): sheet_prev = pn; continue
        # (A FORMULAE SHEET'S NEXT PAGE, untitled: 31 Dec, OCR H640 Nov 2021 01's page 3, "Trigonometric identities", its "1" and "2" read as
        # questions, so the paper's column of numbers was set there and no later question was numbered, every figure given to Q2): the page
        # after the sheet holding two or more of a sheet's headings and none of a question's words is the sheet's too
        if sheet_prev == pn - 1 and len(set(m.group(0).lower() for m in re.finditer(r'(?i)\bidentities\b|\bseries\b|trapezium rule|newton-raphson|\bkinematics\b|binomial|probability|standard deviation|numerical (?:methods|integration)|\bdifferentiation\b|\bintegration\b|\bstatistics\b', txt))) >= 2 and not re.search(r'(?i)\banswer all\b|\[\d+\]|\bmarks?\b', txt): sheet_prev = pn; continue
        if not re.search(r'[A-Za-z\u0590-\u05ff]{3,}', re.sub(r'(?i)do not write|outside the|\bbox\b|turn over|[A-Z]/[A-Za-z]{3}\d{2}/\S+', '', txt)): continue  # (a page holding no words of its own, only its furniture: a spare ruled page, its heading drawn as outlines)  # (walk, 28 Dec: AQA 7677's spare lined page cut as Q6's figure; an answer space, never a figure)  # (a board paper's cover, its numbered instructions no questions, its boxes no figures; its back page, the board's copyright notes and logo; and its formulae sheet, whose numbered lines are no questions)
        W, H = page.rect.width, page.rect.height; words = words_of(page) or scan; nums = numbers(page, W, last)
        pend = []
        regs = list(join(parts(page, booklet)))
        # POINTS SET AS DOTS, EACH LETTERED (31 Dec: OCR J560 Nov 2017 01 Q20, "Four points A, B, C and D are shown on the scale diagram
        # below", four 5-point dots with their letters, each dot too small to be a figure, so none was cut and Q20 withheld): two or more
        # small filled dots, each with a capital letter beside it, are one figure, its letters with it
        dots = [d['rect'] for d in page.get_drawings() if d.get('fill') is not None and 2 <= d['rect'].width <= 8 and 2 <= d['rect'].height <= 8]
        lw = [w for w in words_of(page) if re.fullmatch(r'[A-Z]', w[4])]
        lettered = [(r, w) for r in dots for w in lw if abs((w[0] + w[2]) / 2 - (r.x0 + r.x1) / 2) < 16 and abs((w[1] + w[3]) / 2 - (r.y0 + r.y1) / 2) < 16]
        if len(set(id(r) for r, _ in lettered)) >= 2:
            xs = [v for r, w in lettered for v in (r.x0, r.x1, w[0], w[2])]; ys = [v for r, w in lettered for v in (r.y0, r.y1, w[1], w[3])]
            if max(xs) - min(xs) > 40 or max(ys) - min(ys) > 40: regs.append((min(xs) - 4, min(ys) - 4, max(xs) + 4, max(ys) + 4, False, False, False))
        for x0, y0, x1, y1, pic, box, txt in regs:
            if end_y is not None and y0 >= end_y - 2: continue  # (below the paper's end: its copyright notes, its logo)
            if not txt and ((x1 - x0) < 25 and (y1 - y0) < 40 or (x1 - x0) < 4) or (y1 - y0) < 12: continue  # (a bare upright line, a table's or a margin's, no figure)  # (a mark too small to be a figure: a bullet, a tick box; never a tall narrow one, a North line with its arrow: 31 Dec, OCR J560 Nov 2022 01 Q24)
            over0 = [w[4] for w in words if w[0] < x1 and w[2] > x0 and w[1] < y1 and w[3] > y0]
            if x0 > 0.9 * W and all(re.fullmatch(r'_*|\d{1,3}', t) for t in over0): continue  # (a section's marks box in the right margin, "____ / 50": walk, 28 Dec, AQA 7677 Q3, Q5, Q6)
            if txt and any(re.search('[\u0590-\u05ff]', t) for t in over0): continue  # (a line holding Hebrew is read as words, right to left by tools/rtl-text.py, never redrawn: 7677 Q02.6)
            over = [w for w in words if w[0] < x1 and w[2] > x0 and w[1] < y1 and w[3] > y0]
            eq = not txt and len(over) > 0 and (pic or (y1 - y0) < 40) and not scan  # (a scanned page's words are the scan's own: its picture is a figure, never a sum)
            if eq:  # a sum set as a picture or drawn (a root, a fraction's bar) among words: the words it stands among, on its own lines only
                ws = [w for w in words if w[1] < y1 + 2 and w[3] > y0 - 2 and w[0] < x1 + 8 and w[2] > x0 - 8 and not re.match(r'^\(?\d\)?$|^\(Total', w[4])]
                for w in ws: x0, y0, x1, y1 = min(x0, w[0]), min(y0, w[1]), max(x1, w[2]), max(y1, w[3])
            # its labels: short words beside it (and "Not drawn accurately"); a picture over words keeps to its own box
            at = (x0, y0, x1, y1)
            if not eq and not txt:
                for _ in range(3):  # (a label taken in may bring the next one near: an axis's name beside its last number)
                    for w in words:
                        # (a short word: a length, an angle, a letter, an axis's or a curve's name, "Costs /", "Quantity", "MR"; owner, 22 Dec: a board's graph lost its axis names)
                        if re.match(r'(?i)^(?:-?\d+(?:\.\d+)?(?:mm|cm|m|km|°)?|[a-z]°?|mm|cm|m|km|°|not|drawn|accurately|to|scale)$', w[4]) or (len(w[4]) <= 12 and not re.search(r'[.?!:;]$', w[4])):
                            if any(o is not w and abs(o[1] - w[1]) < 3 and (abs(o[0] - w[2]) < 8 or abs(w[0] - o[2]) < 8) and (re.search(r'[A-Za-z]{3}', o[4]) or (re.search(r'[A-Za-z]{3}', w[4]) and re.search(r'[A-Za-z]', o[4]))) for o in words): continue  # (a word of a sentence, not a label: "What is", "of labour")
                            if len([o for o in words if abs(o[1] - w[1]) < 3 and re.search(r'[A-Za-z]{3}', o[4])]) >= 4: continue  # (a word on a sentence's line: a crop never takes part of a sentence in)
                            if w[0] < x1 + LABEL and w[2] > x0 - LABEL and w[1] < y1 + LABEL and w[3] > y0 - LABEL and w[0] > 0.1 * W:
                                x0, y0, x1, y1 = min(x0, w[0]), min(y0, w[1]), max(x1, w[2]), max(y1, w[3])
            grew = (x0, y0, x1, y1) != at
            if box and not grew and (x1 - x0) < 0.2 * W and len(over) <= 2 and all(len(w[4]) <= 3 for w in over): continue  # (owner, 22 Dec: an answer box, empty or holding "/ 5", is where the answer goes, never a figure; a rectangle with its labels is one, and so is a large one: "Not drawn accurately" beside a rectangle)
            near = [w[4] for w in words if w[0] < x1 + 2 and w[2] > x0 - 2 and w[1] < y1 + 2 and w[3] > y0 - 2]
            if not scan and any(re.search(r'(?i)www\.|\.com|video|solutions|scan|^©', t) for t in near): continue  # (a publisher's box: its videos, answers, a QR code)
            if pic and x1 < 0.15 * W: continue  # (an icon by the question's number: a calculator allowed or not)
            above = [n for y, n in nums if y <= (at[1] + at[3]) / 2 - 2] if txt else [n for y, n in nums if y <= at[1] + 4]  # (words set apart go by their middle: a fraction's top stands above its question's number)  # (by where the drawing itself starts: a label taken in above it is no reason to give it to the question before)
            q = above[-1] if above else last
            # (a drawing across a question's number, most of it below, is that question's: 31 Dec, OCR J250 Nov 2021 10 Q11's apparatus joined to the
            # hatched band over "Answer all the questions" above its number, so it went to Q10 and Q11 was withheld)
            span = [(y, n) for y, n in nums if at[1] + 4 < y < at[3] - 4] if not txt else []
            if span and at[3] - span[0][0] > span[0][0] - at[1]: q = span[0][1]
            # A FIGURE SET FOR THE QUESTIONS AFTER IT (31 Dec: OCR H020 June 2025 01, "The diagram shows the structure of a cell surface
            # membrane. Use the diagram to answer questions 6 and 7." above Q6's number, went to Q5 and Q6 was withheld; H414 June 2025 01
            # Q18 and Q24 the same): words on its page before any number, naming the questions it serves: theirs
            serves = []
            if not [1 for y, n in nums if y - 4 <= at[1]]:
                nx = min([y for y, n in nums] or [H]); lead = ' '.join(w[4] for w in in_lines([w for w in words if w[3] <= nx + 2]))  # (its words above the page's first number, over or under it: H414's "Use the graptolite fossil diagram to answer questions 18 and 19" under its drawing)
                m = re.search(r'(?i)\banswer questions? (\d{1,2})(?:\s*(?:and|to|-|\u2013)\s*(\d{1,2}))?\b', lead)
                if m:
                    a = int(m.group(1)); b = int(m.group(2) or a)
                    if last is None or last < a <= last + 3: serves = list(range(a, b + 1)) if a <= b <= a + 5 else [a]
            if serves: q = serves[0]
            if q is None: q = 0  # (a resource booklet numbers no questions: its figures go by their captions)
            clip = fitz.Rect(x0 - 5, y0 - 5, x1 + 5, y1 + 5) & page.rect
            if clip.is_empty or clip.width < 10 or clip.height < 8: continue
            for w in words:  # (a word the clip cuts is taken in whole: "Not drawn" above a figure)
                if w[0] < clip.x1 - 2 and w[2] > clip.x0 + 2 and w[1] < clip.y1 - 2 and w[3] > clip.y0 + 2: clip |= fitz.Rect(w[:4])  # (a sliver of the margin is no cut: the line above or below, 1H 17b)
            if txt:  # (words set apart take in the rules they stand among: a table's rules, a fraction's bar)
                for _ in range(2):
                    for d in page.get_drawings():
                        r = d['rect']
                        if r.x0 < clip.x1 and r.x1 > clip.x0 and r.y0 <= clip.y1 and r.y1 >= clip.y0 and r.width < 0.9 * W and r.height < 0.3 * H: clip |= fitz.Rect(r.x0 - 2, r.y0 - 2, r.x1 + 2, r.y1 + 2)
            for im in page.get_image_info():  # (a drawing held as a picture is taken whole: a label at its edge, "Even", is not cut)
                ib = fitz.Rect(im['bbox'])
                if not txt and ib.intersects(clip) and ib.width < 0.9 * W and ib.height < 0.8 * H: clip |= ib + (-2, -2, 2, 2)
            pend.append([q, clip, eq, part_of(page, W, (at[1] + at[3]) / 2 if txt else at[1], q), txt])
            for n_ in serves[1:]: pend.append([n_, clip, eq, '', txt])
        # ONE FIGURE, ONE PICTURE (owner, 22 Dec: a flow chart's boxes, set apart by its arrows' gaps, came as four pictures): drawings of one question
        # on one page lying within GAP of each other are one figure
        # (never where together they would take in a sentence neither holds: live walk, 25 Dec, 8300 June 2019 1H 17b's fraction "x = 9/8x" and
        # the box of working below it made one figure holding "forms another equation", "wants to work out the values of x.", the words twice)
        def swallows(r1, r2):
            u = r1 | r2
            for w in words:
                c = fitz.Rect(w[:4])
                if not re.search(r'[A-Za-z]{3}', w[4]) or not u.intersects(c) or r1.intersects(c) or r2.intersects(c): continue
                if len([o for o in words if abs(o[1] - w[1]) < 3 and re.search(r'[A-Za-z]{3}', o[4])]) >= 3: return True
            return False
        merged = True
        while merged:
            merged = False
            for i in range(len(pend)):
                for k in range(i + 1, len(pend)):
                    a, b = pend[i], pend[k]
                    if a[0] == b[0] and not a[2] and not b[2] and a[4] == b[4] and a[1].x0 - GAP <= b[1].x1 and b[1].x0 - GAP <= a[1].x1 and a[1].y0 - GAP <= b[1].y1 and b[1].y0 - GAP <= a[1].y1 and not swallows(a[1], b[1]):
                        pend[i] = [a[0], a[1] | b[1], False, a[3], a[4] and b[4]]; del pend[k]; merged = True; break
                if merged: break
        for q, clip, eq, part, txt in pend:
            # REDRAWN BY THE SITE where the PDF draws it (tools/pdf_redraw.py: its lines, shapes and words, in the site's look, its grid's
            # coordinates kept); a picture only where the region holds one (a photograph, scanned art): `kind` says which
            svg = None if scan else redraw(page, clip, full=not txt) or trace(page, clip); png = None; mime = 'svg'  # (a scanned page kept as its picture: traced, a map came to 180 KB, more than one item holds)  # (the PDF's own paths and words, else its line-art picture traced)
            if svg is not None and len(svg) > SVG_MAX: svg = None  # (a redrawing larger than a question's figures may hold is drawn as its picture: 31 Dec, AQA 8464B Nov 2021 1F's Figure 5, a micrograph's 169,000-character tracing, dropped and 04.4 withheld)
            if svg is None:
                png = page.get_pixmap(matrix=fitz.Matrix(SCALE, SCALE), clip=clip, alpha=False).tobytes('png')
                if len(png) > 22000: png = page.get_pixmap(matrix=fitz.Matrix(1.3, 1.3), clip=clip, alpha=False).tobytes('png')  # (a big figure smaller: a question's words are one cell)
                mime = 'png'
                for sc in (1.0, 0.75):  # (a map or photograph smaller still before it is left out, 22 Dec: a resource booklet's figures are whole pages)
                    if len(png) > 30000: png = page.get_pixmap(matrix=fitz.Matrix(sc, sc), clip=clip, alpha=False).tobytes('png')
                for sc in (1.0, 0.75, 0.6, 0.45, 0.35):  # (and a photograph or map as a JPEG, as a photograph is kept; a whole page's satellite image smaller still, never dropped: 31 Dec, OCR H081 June 2023 01's booklet Fig. 5)
                    if len(png) > 30000: png = page.get_pixmap(matrix=fitz.Matrix(sc, sc), clip=clip, alpha=False).tobytes('jpeg', jpg_quality=60); mime = 'jpeg'
                if len(png) > 30000: continue
            inside = [w[4] for w in words if w[0] >= clip.x0 and w[2] <= clip.x1 and w[1] >= clip.y0 and w[3] <= clip.y1]  # (its words, so the importer drops the label lines the picture already shows)
            figs.append({'q': q, 'part': part, 'page': pn + 1, 'clip': [round(v, 1) for v in clip], 'eq': bool(eq), 'kind': 'redrawn' if svg else 'picture', 'svg': svg, 'png': base64.b64encode(png).decode() if png else '', 'words': inside, 'name': caption(words, clip, booklet or None, [c for _, c, _, _, _ in pend], booklet), 'mime': mime, 'lines': lines_of(words, clip), 'read': reading(words, clip)})
            # A SCANNED PAGE HOLDING MORE THAN ONE CAPTIONED FIGURE (31 Dec: OCR H406 June 2022 02's booklet scans Fig. 8 and Fig. 9 as one
            # page-sized picture, named the first only, so Q5, which "Use the information in Fig. 9", went without): the picture is each one's
            if scan and figs and figs[-1]['page'] == pn + 1 and figs[-1]['name']:
                ws_ = in_lines(words); got_ = []
                for i_, w_ in enumerate(ws_[:-1]):
                    m_ = re.fullmatch(r'\d{1,2}(?:\.\d{1,2})?[a-zA-Z]?', ws_[i_ + 1][4].strip('():.,'))
                    if m_ and re.fullmatch(r'(?i)fig\.?|figure', w_[4].strip('(')) and m_.group(0) not in got_: got_.append(m_.group(0))
                for n_ in got_:
                    if not any(f['page'] == pn + 1 and f['name'] == n_ for f in figs): figs.append(dict(figs[-1], name=n_))
        if nums: firsts.append((pn + 1, nums[0][1]))
        if nums: last = nums[-1][1]
    # SOURCES SET BEFORE THE PAPER'S FIRST QUESTION (31 Dec: OCR H408 Nov 2021 21 prints "Source A: Images of Greek Theatres", Image 1
    # and Image 2, over two pages before its Q1, "Identify the areas labelled Y and Z on Image 1 in Source A": no number above them, so they
    # went to no question and Q1 was withheld): a figure of a paper that numbers its questions, standing before the first, is that first one's
    if firsts:
        for f in figs:
            if not f['q'] and f['page'] <= firsts[0][0]: f['q'] = firsts[0][1]
    print(json.dumps({'v': 24, 'figs': figs}))


if __name__ == '__main__':
    main(sys.argv[1], '--booklet' in sys.argv[2:])
