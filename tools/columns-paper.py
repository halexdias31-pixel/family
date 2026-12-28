#!/usr/bin/env python3
"""@family. -- tools/columns-paper.py A PAPER SET IN COLUMNS, READ BY POSITION (owner, 26 Dec: any board with the same traits reuses it; chosen
by its source's `read.layout`, never by its name). Used by tools/lib/columns-paper.js.

  python3 tools/columns-paper.py <paper.pdf> <layout.json>   ->  JSON on stdout: {v, questions: [{q, lines, figs, withheld}], figs}
  python3 tools/columns-paper.py --text <scheme.pdf>          ->  its text, block by block (the answer key is read from it)

layout.json (the source's `read` block, data/settings/settings.json contentSources):
  columns   how many columns a page is set in (each read top to bottom, left to right)
  start     a pattern for a question's own number at its column's left edge, group 1 the number ("^(\\d{1,2})\\.\\s")
  ocr       "merge": every column is read again by OCR (tesseract, `lang`), and a line the text layer lacks (text drawn as outlines)
            is taken from the OCR where it reads sure (its words' mean confidence at least `sure`); a line it can not read sure leaves its
            question withheld, never published short. Without it, no line is recovered and none is looked for.
  lang      the OCR's language (tesseract's code: por, eng)
  sure      the least mean confidence (0-100) an OCR line needs to stand in a question's words
  wide      a page with at least this many lines across its middle is read as one column (a paper whose pages differ; absent, every page has `columns`)
  icons     a font pattern: a choice's letter printed as an icon in it is said "(A)"
  symbols   {font, say}: a piece in a symbol font is read sure only where it says one of `say`'s characters (its other glyphs map to wrong letters)
  maths     true: stacked fractions kept on their line (top/bottom), root signs read as √, low digits as subscripts; a private glyph withholds
  first     the paper's first question number (default 1; ENEM's day 2 Matemática runs 136 to 180)

Each question's region runs from its number to the next number (on to the next column and page). In it: the text layer's pieces, joined
into lines by height and read left to right (a small raised digit 2 or 3 is a power, cm²); the drawings and pictures, gathered into
figures (a figure's own labels are the figure's, not words) and cut as pictures with the page's tint made white; each figure's place in
the words is a line holding its token (⟦fig<n>⟧), so the one figure step (tools/gen/paper-pdfs.js withFigs) sets it there.
Out: the same figure list tools/sheet-figures.py gives (v 6: q, page, clip, png, words), so a paper read here goes the one way after.
"""
import sys, json, re, base64, io, subprocess, difflib, os
import pymupdf
from PIL import Image

V = 9
SUP = {'2': '²', '3': '³'}


SUB = {'-': '₋', '−': '₋', '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉'}
POW = dict(zip('0123456789-−', '⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁻'))
# (a glyph of a private font: a brace, a bracket, a symbol the text layer holds as no character a reader can say)
PRIVATE = re.compile('[\x00-\x08\x0b-\x1f\ue000-\uf8ff\ufffd]')


def maths(pieces, drawings, layout):
    """a column's typeset maths read onto its lines (`read.maths`): a stacked fraction (a short bar with its top and bottom over and under it)
    becomes one piece, top/bottom, set on its line; a root sign (a small filled shape) over what follows it becomes √; a small digit set low is
    a subscript (M₁). -> (pieces, the drawings used, the lines left unsure: a private glyph, a bar or sign whose parts are not found)"""
    sym = layout.get('symbols') or {}
    # (a glyph read as no character, or a symbol font's glyph that is not one of the characters it is known to say: `read.symbols`)
    unsure = [p for p in pieces if PRIVATE.search(p[4]) or (sym and re.search(sym['font'], p[6] if len(p) > 6 else '') and re.search('[^' + sym['say'] + '\\s]', p[4]))]
    used = []
    body = sorted(p[5] for p in pieces)[len(pieces) // 2] if pieces else 10
    tall = lambda p: p[3] - p[1] > 1.6 * (body * 1.35) and not p[4].strip()
    pieces = [p for p in pieces if not tall(p)]  # (a root's long stroke, held as a tall blank)
    roots = [d for d in drawings if getattr(d, 'filled', False) and 6 <= d.width <= 30 and 6 <= d.height <= 22]
    # a root's index: a small figure over the sign's left part (∛)
    index = {}
    for r in roots:
        k = next((p for p in pieces if p[5] < 0.75 * body and p[4].strip() and r.x0 - 2 <= (p[0] + p[2]) / 2 <= r.x0 + 0.5 * r.width and (p[1] + p[3]) / 2 < (r.y0 + r.y1) / 2), None)
        if k:
            index[id(r)] = k[4].strip(); pieces.remove(k)
    # a small piece beside a piece, so a fraction's top or bottom holds it: its baseline above its host's, a power (k², bᵗ); below, a subscript (M₁)
    base = lambda p: p[7] if len(p) > 7 else p[3]
    for p in sorted([p for p in pieces if p[5] < 0.75 * body and re.fullmatch(r'\s*(?:[-−]|[-−]?\w+)\s*', p[4])], key=lambda p: p[0]):
        hosts = [q for q in pieces if q is not p and q[5] >= 0.75 * body and q[4].strip() and q[2] - 1.5 <= p[0] <= q[2] + 4 and min(q[3], p[3]) - max(q[1], p[1]) > 0]
        if not hosts:
            continue
        q = max(hosts, key=lambda q: min(q[3], p[3]) - max(q[1], p[1]))
        low, t = base(p) > base(q) + 0.5, p[4].strip()
        say = ''.join((SUB if low else POW)[d] for d in t) if re.fullmatch(r'[-−]?\d*', t) else ('_' if low else '^') + (t if len(t) == 1 else '(' + t + ')')
        i = pieces.index(q)
        pieces[i] = q[:2] + (p[2], q[3], q[4].rstrip() + say) + q[5:]
        pieces.remove(p)
    word = lambda ps: ' '.join(t for t in (re.sub(r'\s+', ' ', p[4]).strip() for p in sorted(ps, key=lambda p: p[0])) if t)
    vert = [d for d in drawings if d.width < 1.5 and d.height > 4]
    # root signs first: their radicand may sit over a bar
    for r in roots:
        under = [p for p in pieces if r.x0 + 0.35 * r.width <= (p[0] + p[2]) / 2 <= r.x1 + 1 and min(p[3], r.y1) - max(p[1], r.y0) > 0.4 * (p[3] - p[1]) and p[4].strip()]
        if not under:
            continue
        t = word(under)
        pieces = [p for p in pieces if p not in under] + [(r.x0, min(p[1] for p in under), max(p[2] for p in under), max(p[3] for p in under), {'3': '∛', '4': '∜'}.get(index.get(id(r)), (index.get(id(r)) or '') and '(' + index[id(r)] + ')') + '√' * (index.get(id(r)) not in ('3', '4')) + (t if re.fullmatch(r'[\w²³,.]+', t) else '(' + t + ')'), body)]
        used.append(r)
    for b in sorted([d for d in drawings if d.height < 1.2 and 4 <= d.width <= 90], key=lambda d: d.width):
        if any(v.x0 - 2 <= b.x0 <= v.x1 + 2 or v.x0 - 2 <= b.x1 <= v.x1 + 2 for v in vert if v.y0 - 2 <= b.y0 <= v.y1 + 2):
            continue  # (a table's rule meets its uprights)
        inside = lambda p: b.x0 - 3 <= p[0] and p[2] <= b.x1 + 3
        top = [p for p in pieces if inside(p) and b.y0 - 15 <= p[1] and p[3] <= b.y0 + 2 and (p[1] + p[3]) / 2 < b.y0 and p[4].strip()]
        bot = [p for p in pieces if inside(p) and b.y0 - 2 <= p[1] and p[3] <= b.y0 + 15 and (p[1] + p[3]) / 2 > b.y0 and p[4].strip()]
        if not top or not bot:
            continue
        wrap = lambda t: t if re.fullmatch(r'[\w²³√.,]+', t) else '(' + t + ')'
        pieces = [p for p in pieces if p not in top and p not in bot] + [(b.x0, b.y0 - 3 - body * 0.65, b.x1, b.y0 - 3 + body * 0.65, wrap(word(top)) + '/' + wrap(word(bot)), body)]
        used.append(b)
    out = pieces
    # (a small piece left over is maths not read: a power over a power, a fraction in an exponent)
    unsure += [p for p in out if 0.4 * body <= p[5] < 0.75 * body and re.search(r'\w', p[4]) and len(p[4].strip()) <= 3]
    return out, used, unsure


def rows_of(pieces, tol=3.0):
    """pieces [(x0, y0, x1, y1, text, size)] -> rows, each [y0, y1, x0, x1, text], read top to bottom then left to right"""
    body0 = sorted(p[5] for p in pieces)[len(pieces) // 2] if pieces else 10
    # (a small raised 2 or 3 right after a piece is its power, joined to that piece's row whatever its height)
    sup = [p for p in pieces if p[5] < 0.75 * body0 and re.fullmatch(r'\s*[23]\s*', p[4])]
    pieces = [p for p in pieces if p not in sup]
    for p in sup:
        host = min((q for q in pieces if q[5] >= 0.75 * body0 and abs(q[2] - p[0]) < 2.5 and q[1] - 4 <= p[3] and p[1] <= q[3]), key=lambda q: abs(q[2] - p[0]), default=None)
        if host is None:
            pieces.append(p)
        else:
            i = pieces.index(host)
            pieces[i] = (host[0], host[1], p[2], host[3], host[4].rstrip() + SUP[p[4].strip()], host[5])
    pieces = sorted(pieces, key=lambda p: ((p[1] + p[3]) / 2, p[0]))
    rows = []
    for p in pieces:
        cy = (p[1] + p[3]) / 2
        r = next((r for r in rows if abs(r['cy'] - cy) <= tol), None)
        if r is None:
            r = {'cy': cy, 'ps': []}
            rows.append(r)
        r['ps'].append(p)
    # (pieces far apart on one height are two rows: a choice and a figure's label beside it, "(C) 4" and "B")
    split = []
    for r in rows:
        ps = sorted(r['ps'], key=lambda p: p[0])
        cur = [ps[0]]
        for p in ps[1:]:
            if p[0] - max(q[2] for q in cur) > 30:
                split.append({'ps': cur}); cur = [p]
            else:
                cur.append(p)
        split.append({'ps': cur})
    rows = split
    out = []
    for r in rows:
        ps = sorted(r['ps'], key=lambda p: p[0])
        body = max((p[5] for p in ps), default=10)
        txt = ''
        for i, p in enumerate(ps):
            t = p[4]
            small = p[5] < 0.75 * body
            if small and re.fullmatch(r'\s*[23]\s*', t):
                txt = txt.rstrip() + SUP[t.strip()]
                continue
            if txt and not txt.endswith(' ') and not t.startswith(' ') and p[0] - ps[i - 1][2] > 1.0:
                txt += ' '
            txt += t
        out.append([min(p[1] for p in ps), max(p[3] for p in ps), min(p[0] for p in ps), max(p[2] for p in ps), re.sub(r'\s+', ' ', txt).strip()])
    return sorted([o for o in out if o[4]], key=lambda o: (o[0], o[2]))


def across(page):
    """how many of the page's body lines (its running head and foot aside) run across its middle: a page set in one column has many"""
    w, h = page.rect.width, page.rect.height
    return sum(1 for b in page.get_text('dict')['blocks'] if b.get('type') == 0 for l in b['lines'] for s in l['spans']
               if s['text'].strip() and 0.08 * h < s['bbox'][1] < 0.92 * h and s['bbox'][0] < w / 2 - 3 and s['bbox'][2] > w / 2 + 3)


def column_rects(page, n):
    w, h = page.rect.width, page.rect.height
    return [pymupdf.Rect(w * i / n, 0, w * (i + 1) / n, h) for i in range(n)]


def pieces_in(page, rect, icons=None):
    """the text layer's pieces in a column; with `icons` (a font pattern), a choice's letter printed as an icon in that font is said "(A)" """
    out = []
    for b in page.get_text('dict')['blocks']:
        if b.get('type') != 0:
            continue
        for l in b['lines']:
            for s in l['spans']:
                x0, y0, x1, y1 = s['bbox']
                if not s['text'].strip() and not s['text']:
                    continue
                cx = (x0 + x1) / 2
                t = s['text']
                if icons and re.search(icons, s['font']) and re.fullmatch(r'\s*[A-Z]\s*', t):
                    t = '(' + t.strip() + ') '
                # (a piece printed twice over itself, as ENEM 2023 prints its choice icons, is one piece)
                if rect.x0 <= cx < rect.x1 and not any(abs(o[0] - x0) < 0.5 and abs(o[1] - y0) < 0.5 and o[4] == t for o in out):
                    out.append((x0, y0, x1, y1, t, s['size'], s['font'], s['origin'][1]))
    return out


def shapes_in(page, rect):
    """the drawings and pictures inside a column, less the page's own furniture: a fill as big as half the column (the page's tint), a rule as
    long as most of the column (its divider)"""
    out = []
    area = rect.width * rect.height
    for d in page.get_drawings():
        r = d['rect']
        if r.is_empty and r.width < 0.5 and r.height < 0.5:
            continue
        if r.width * r.height > 0.4 * area or (r.width < 3 and r.height > 0.5 * rect.height) or (r.height < 3 and r.width > 0.9 * rect.width):
            continue
        c = (r.x0 + r.x1) / 2
        # (a printer's mark at the page's edge is no figure)
        if r.x0 < 14 or r.x1 > page.rect.width - 14:
            continue
        # (nor the rule between the columns, in however many pieces)
        if r.width < 3 and r.height > 20 and min(abs(r.x0 - rect.x0), abs(r.x1 - rect.x1)) < 18:
            continue
        # (only a shape wholly in its column: one across the gutter is neither column's)
        if rect.x0 - 2 <= r.x0 and r.x1 <= rect.x1 + 2:
            # (a straight stroke has no area, and an empty rectangle meets nothing: it is as wide as its pen; walk, 28 Dec: ENEM 2023 Q159's
            # arrows' shafts and dashed depths dropped, the scheme lost)
            w = max(0.5, (d.get('width') or 1) / 2)
            out.append(pymupdf.Rect(r.x0 - w, r.y0 - w, r.x1 + w, r.y1 + w) if r.width < 1 or r.height < 1 else pymupdf.Rect(r))
    for im in page.get_image_info():
        r = pymupdf.Rect(im['bbox'])
        c = (r.x0 + r.x1) / 2
        if rect.x0 - 2 <= r.x0 and r.x1 <= rect.x1 + 2 and r.width * r.height < 0.4 * area:
            out.append(r)
    return out


def clusters(rects, gap=8):
    boxes = [pymupdf.Rect(r) for r in rects]
    merged = True
    while merged:
        merged = False
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                a, b = boxes[i], boxes[j]
                if pymupdf.Rect(a.x0 - gap, a.y0 - gap, a.x1 + gap, a.y1 + gap).intersects(b):
                    boxes[i] = a | b
                    del boxes[j]
                    merged = True
                    break
            if merged:
                break
    return [b for b in boxes if b.width >= 12 and b.height >= 12]


def merged(vs, tol=3.0):
    out = []
    for v in sorted(vs):
        if out and v - out[-1][-1] <= tol:
            out[-1].append(v)
        else:
            out.append([v])
    return [sum(g) / len(g) for g in out]


def tables_in(page, rect, band):
    """A TABLE RULED IN LINES (owner, 26 Dec: ENEM 2024 136's "Custo total" table came as a cut of its shaded column and loose rows "30 / 50 /
    100"): rules across (three or more heights) and an upright, touching, in a question's band of a column, are a table. Its cells are where
    its rules (an upright, a rule's end, a shaded cell's edge) part it; each word of the page inside it falls in one cell. Read sure, it is its
    rows, cells apart by three spaces (the site's own table form, tools/gen/paper-pdfs.js wordsHtml; two rows of three or more cells are set
    as columns, so it has three rows); a word across a cell's edge, a cell left empty (but the corner over the headings) or a cell no rule
    bounds is not sure, and its question is withheld. -> [(Rect, lines or None)], lines None for a table not read sure."""
    area = rect.width * rect.height
    H, V, Fl = [], [], []
    for d in page.get_drawings():
        r = d['rect']
        if not (rect.x0 - 2 <= r.x0 and r.x1 <= rect.x1 + 2) or not (r.y1 >= band.y0 - 1 and r.y0 <= band.y1 + 1):
            continue
        if r.height < 1.5 and r.width >= 6 and r.width < 0.95 * rect.width:
            H.append(pymupdf.Rect(r.x0, r.y0 - 0.5, r.x1, r.y1 + 0.5))  # (a rule drawn as a line has no height: an empty box joins nothing)
        elif r.width < 1.5 and r.height >= 6 and r.height < 0.5 * rect.height:
            V.append(pymupdf.Rect(r.x0 - 0.5, r.y0, r.x1 + 0.5, r.y1))
        elif d.get('fill') is not None and r.width >= 6 and r.height >= 6 and r.width * r.height < 0.4 * area:
            Fl.append(pymupdf.Rect(r))
    out = []
    for b in clusters(H + V + Fl, gap=2):
        h = [r for r in H if b.contains(r)]
        v = [r for r in V if b.contains(r)]
        fl = [r for r in Fl if b.contains(r)]
        ys = merged([(r.y0 + r.y1) / 2 for r in h] + [y for r in fl for y in (r.y0, r.y1)])
        if len(merged([(r.y0 + r.y1) / 2 for r in h])) < 3 or not v:
            continue
        xs = merged([(r.x0 + r.x1) / 2 for r in v] + [x for r in h for x in (r.x0, r.x1)] + [x for r in fl for x in (r.x0, r.x1)])
        ws = [w for w in page.get_text('words') if b.x0 <= (w[0] + w[2]) / 2 <= b.x1 and b.y0 <= (w[1] + w[3]) / 2 <= b.y1 and w[4].strip()]
        nr, nc = len(ys) - 1, len(xs) - 1
        if nr < 2 or nc < 2 or len(ws) < 2:
            continue
        cells, sure = [[[] for _ in range(nc)] for _ in range(nr)], True
        for w in ws:
            cx, cy = (w[0] + w[2]) / 2, (w[1] + w[3]) / 2
            i = next(k for k in range(nr) if cy <= ys[k + 1] or k == nr - 1)
            j = next(k for k in range(nc) if cx <= xs[k + 1] or k == nc - 1)
            if w[0] < xs[j] - 2 or w[2] > xs[j + 1] + 2:
                sure = False  # (a word across a cell's edge: cells joined, a heading over two columns)
            cells[i][j].append(w)
        # (each edge between two cells a rule makes, in that row: an upright, a rule's end, a shaded cell's edge)
        for i in range(nr):
            y0, y1 = ys[i], ys[i + 1]
            for x in xs[1:-1]:
                if not (any(abs((r.x0 + r.x1) / 2 - x) <= 3 and r.y0 <= y0 + 3 and r.y1 >= y1 - 3 for r in v)
                        or any((abs(r.x0 - x) <= 3 or abs(r.x1 - x) <= 3) and (abs((r.y0 + r.y1) / 2 - y0) <= 3 or abs((r.y0 + r.y1) / 2 - y1) <= 3) for r in h)
                        or any((abs(r.x0 - x) <= 3 or abs(r.x1 - x) <= 3) and r.y0 <= y0 + 3 and r.y1 >= y1 - 3 for r in fl)):
                    sure = False
        said = [[' '.join(w[4] for w in sorted(c, key=lambda w: (round((w[1] + w[3]) / 2 / 4), w[0]))) for c in row] for row in cells]
        filled = sum(1 for row in said for c in row if c)
        if filled < 0.5 * nr * nc:
            continue  # (rules with few words among them: a chart's grid, a figure, never a table)
        if any(not c for i, row in enumerate(said) for j, c in enumerate(row) if (i, j) != (0, 0)):
            sure = False
        if nr < 3 and nc >= 3:
            said = [list(col) for col in zip(*said)]
        if len(said) < 3:
            sure = False
        lines = ['   '.join(c for c in row if c) for row in said]
        out.append((b, lines if sure else None))
    return out


def ocr_lines(page, clip, lang, dpi=300):
    """[(y0, y1, x0, x1, text, conf)] in the page's own units"""
    pix = page.get_pixmap(clip=clip, dpi=dpi)
    r = subprocess.run(['tesseract', 'stdin', 'stdout', '-l', lang, '--psm', '4', 'tsv'], input=pix.tobytes('png'), capture_output=True)
    if r.returncode:
        raise RuntimeError('tesseract: ' + r.stderr.decode(errors='replace')[-200:])
    k = 72.0 / dpi
    lines = {}
    for row in r.stdout.decode('utf8', errors='replace').splitlines()[1:]:
        f = row.split('\t')
        if len(f) < 12 or f[0] != '5' or not f[11].strip():
            continue
        key = (f[2], f[3], f[4])
        x, y, w, h, conf = int(f[6]), int(f[7]), int(f[8]), int(f[9]), float(f[10])
        lines.setdefault(key, []).append((x, y, w, h, conf, f[11]))
    out = []
    for ws in lines.values():
        out.append(line_of([(clip.x0 + w[0] * k, clip.y0 + w[1] * k, clip.x0 + (w[0] + w[2]) * k, clip.y0 + (w[1] + w[3]) * k, w[4], w[5]) for w in ws]))
    return out


def line_of(ws):
    """OCR words [(x0, y0, x1, y1, conf, text)] -> a line (y0, y1, x0, x1, text, mean conf, words)"""
    return (min(w[1] for w in ws), max(w[3] for w in ws), min(w[0] for w in ws), max(w[2] for w in ws), ' '.join(w[5] for w in ws), sum(w[4] for w in ws) / len(ws), ws)


def tinted_white(png, page, few=False):
    """the paper's tint (the commonest colour round the figure's edge, where it is light and not white) made white, so a figure stands on
    the card as on white paper"""
    im = Image.open(io.BytesIO(png)).convert('RGB')
    px = im.load()
    edge = [px[x, y] for x in range(im.width) for y in (0, im.height - 1)] + [px[x, y] for y in range(im.height) for x in (0, im.width - 1)]
    tint = max(set(edge), key=edge.count)
    def done(im):
        out = io.BytesIO(); (im.quantize(64) if few else im).save(out, 'PNG', optimize=True); return out.getvalue()
    if sum(tint) > 740 or sum(tint) < 560:
        return done(im)
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if abs(p[0] - tint[0]) + abs(p[1] - tint[1]) + abs(p[2] - tint[2]) < 40:
                px[x, y] = (255, 255, 255)
    return done(im)


def letters(t):
    return [w for w in re.findall(r'[A-Za-zÀ-ÿ]{3,}', t)]


def main():
    if sys.argv[1] == '--text':
        # (a scheme's text in its own reading order, each block whole: a figure's label beside an answer never runs into it)
        print(''.join(p.get_text() for p in pymupdf.open(sys.argv[2])))
        return
    pdf, layout = sys.argv[1], json.load(open(sys.argv[2]))
    n = int(layout.get('columns', 2))
    start = re.compile(layout.get('start', r'^(\d{1,2})\.(?:\s|$)'))
    ocr = layout.get('ocr') == 'merge'
    lang, sure = layout.get('lang', 'eng'), float(layout.get('sure', 80))
    pic_unsure = not layout.get('withholdUnsure')  # (a check's planted break: the old way, a question withheld for one such line)
    room = int(layout.get('room', 100000))  # (all one question's figures: tools/gen/paper-pdfs.js withFigs takes them while they fit 3 cells)
    doc = pymupdf.open(pdf)
    # every column of every page, in reading order, with its rows and its question starts
    cols = []
    for pn, page in enumerate(doc):
        # (a paper set in columns on some pages and across the page on others, ENEM's: a page with `wide` lines or more across its middle is one column)
        for ci, rect in enumerate(column_rects(page, 1 if layout.get('wide') and across(page) >= int(layout['wide']) else n)):
            ps, used, unsure = pieces_in(page, rect, layout.get('icons')), [], []
            if layout.get('maths'):
                ds = []
                for d in page.get_drawings():
                    r = pymupdf.Rect(d['rect'])
                    if rect.x0 - 2 <= r.x0 and r.x1 <= rect.x1 + 2:
                        r.filled = d.get('fill') is not None
                        ds.append(r)
                ps, used, unsure = maths(ps, ds, layout)
            rows = rows_of(ps)
            # (the column's left edge: where most of its rows start, never a heading run across the page)
            xs = [round(r[2]) for r in rows]
            left = max(set(xs), key=lambda x: sum(1 for y in xs if abs(y - x) <= 2)) if xs else rect.x0
            seen = ocr_lines(page, rect, lang) if ocr else []
            st = [(r[0], int(start.match(r[4]).group(1))) for r in rows if start.match(r[4]) and abs(r[2] - left) < 12]
            # (a number drawn as outlines, which the text layer lacks: read from the OCR, at the same edge)
            have = set(q for _, q in st)
            st += [(o[0], int(start.match(o[4]).group(1))) for o in seen if start.match(o[4]) and abs(o[2] - left) < 12 and int(start.match(o[4]).group(1)) not in have]
            cols.append({'pn': pn, 'rect': rect, 'rows': rows, 'ocr': seen, 'starts': st, 'used': used, 'unsure': unsure})
    # the run of numbers 1, 2, 3 ... in reading order (a stray number elsewhere is never a question)
    # (a cover's own numbered instructions are a run too: the longest run is the paper's)
    order = [(k, y, q) for k, c in enumerate(cols) for y, q in sorted(c['starts'])]
    marks = []
    first = int(layout.get('first', 1))  # (a paper whose numbering runs on from an earlier one: ENEM's day 2 opens at 136)
    for i, (k, y, q) in enumerate(order):
        if q != first:
            continue
        run, want = [], first
        for e in order[i:]:
            if e[2] == want:
                run.append(e); want += 1
        if len(run) >= len(marks):
            marks = run
    # each question's segments: (column, y from, y to)
    qs = []
    for i, (k, y, q) in enumerate(marks):
        nk, ny = (marks[i + 1][0], marks[i + 1][1]) if i + 1 < len(marks) else (len(cols) - 1, None)
        seg = []
        for kk in range(k, nk + 1):
            c = cols[kk]
            # (the page's running head and foot: the band above its first row of a question and below its last, read once per page)
            # (a question carried on to the next column starts where that page's questions start: never a cover's words above them)
            top = min([yy for kk2, yy, _ in marks if cols[kk2]['pn'] == c['pn']] + [c['rect'].y1])
            y0 = y if kk == k else max(c['rect'].y0 + 0.06 * c['rect'].height, top - 1 if top < c['rect'].y1 else 0)
            y1 = ny - 0.5 if (kk == nk and ny is not None) else c['rect'].y1 - 0.04 * c['rect'].height
            if y1 > y0:
                seg.append((kk, y0, y1))
        qs.append({'q': q, 'seg': seg})
    figs_all, out = [], []
    for Q in qs:
        lines, figs, withheld, recovered = [], [], [], 0
        for kk, y0, y1 in Q['seg']:
            c, page = cols[kk], doc[cols[kk]['pn']]
            band = pymupdf.Rect(c['rect'].x0, y0, c['rect'].x1, y1)
            rows = [r for r in c['rows'] if y0 - 1 <= r[0] and r[1] <= y1 + 1]
            # (a word drawn as outlines is paths, not a figure: a small shape inside a word the OCR reads sure is that word's glyph)
            # (or a whole line of them as one path: within the run of sure words the OCR reads at that height)
            sureL = []
            for o in c['ocr']:
                ws = [w for w in o[6] if w[4] >= sure and w[3] - w[1] <= 16 and re.search(r'[0-9A-Za-zÀ-ÿ]', w[5])]
                if ws:
                    sureL.append((min(w[0] for w in ws), min(w[1] for w in ws), max(w[2] for w in ws), max(w[3] for w in ws)))
            glyph = lambda r: r.height < 14 and any(w[0] - 3 <= r.x0 and r.x1 <= w[2] + 3 and w[1] - 3 <= r.y0 and r.y1 <= w[3] + 3 for w in sureL)
            # (a fraction's bar and a root's sign are the words' own (maths), never a figure)
            mine = lambda s: any(abs(s.x0 - u.x0) < 0.5 and abs(s.y0 - u.y0) < 0.5 and abs(s.x1 - u.x1) < 0.5 and abs(s.y1 - u.y1) < 0.5 for u in c['used'])
            # (a table ruled in lines is read as its rows, never cut as a picture with its numbers loose: tables_in)
            tabs = tables_in(page, c['rect'], band)
            sureT = [t for t, tl in tabs if tl]
            # (A LINE OF MATHS OR A TABLE NOT READ SURE IS CUT AS A PICTURE, never the question withheld for it (ENEM 2024 Q139, 141, 150, 158:
            # stacked factorials and a Symbol font's brackets; Q166's table): the lines it sits on, whole, as one figure; a choice's letter
            # on such a line stays a word before it, so the five choices are still answered by letter. tools/checks/columns-enem.js)
            mb = [t for t, tl in tabs if not tl]
            for p in c['unsure']:
                if y0 - 1 <= p[1] and p[3] <= y1 + 1:
                    rr = pymupdf.Rect(p[0], p[1] - 2, p[2], p[3] + 2)
                    for r in rows:
                        if min(r[1], p[3]) - max(r[0], p[1]) > 0:
                            rr |= pymupdf.Rect(r[2], r[0] - 2, r[3], r[1] + 2)
                    mb.append(rr)
            mboxes = clusters(mb, gap=1) if pic_unsure else []
            # (and once one choice is a picture, every choice of the question is: ENEM 2024 Q139's (A) and (B) read "sure" as (7 ! 6 !)/(4 ! 4 !)×,
            # their stacked factorials flattened wrong, beside (C) to (E) cut whole)
            choice = lambda r: re.match(r'^\s*\(?[A-E]\)', r[4])
            inside = lambda r, bs: any(b.x0 - 2 <= (r[2] + r[3]) / 2 <= b.x1 + 2 and b.y0 - 2 <= (r[0] + r[1]) / 2 <= b.y1 + 2 for b in bs)
            chosen = []
            if any(choice(r) and inside(r, mboxes) for r in rows):
                top = min(r[0] for r in rows if choice(r))
                low = max([r[1] for r in rows if r[0] >= top - 1] + [b.y1 - 2 for b in mboxes if b.y1 > top])
                low_rows = [r for r in rows if r[0] >= top - 1]
                whole = pymupdf.Rect(min([r[2] for r in low_rows] + [b.x0 for b in mboxes if b.y1 > top]) - 4, top - 2,
                                     max([r[3] for r in low_rows] + [b.x1 for b in mboxes if b.y1 > top]) + 4, low + 2) & band  # (the choices' own width: never the page's margin)
                chosen = [choice(r).group(0).strip().strip('()') for r in sorted((r for r in rows if choice(r)), key=lambda r: r[0])]
                mboxes = [b for b in mboxes if b.y1 <= top] + [whole]
            if not pic_unsure:
                withheld += ['a table not read sure' for t, tl in tabs if not tl]
            inT = lambda x, y: any(t.x0 - 2 <= x <= t.x1 + 2 and t.y0 - 2 <= y <= t.y1 + 2 for t in sureT)
            rows = [r for r in rows if not inT((r[2] + r[3]) / 2, (r[0] + r[1]) / 2)]
            # (a table's own rules are the table's: read as its rows, or cut whole as one picture above, never a figure of their own)
            inTab = lambda r: any(t.x0 - 2 <= r.x0 and r.x1 <= t.x1 + 2 and t.y0 - 2 <= r.y0 and r.y1 <= t.y1 + 2 for t, tl in tabs)
            boxes = [b for b in clusters([s & band for s in shapes_in(page, c['rect']) if s.intersects(band) and not glyph(s) and not mine(s) and not inT((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2) and not inTab(s)]) if b.height >= 12]
            boxes = clusters(boxes + mboxes, gap=1) if mboxes else boxes
            labels = [[mboxes[-1].y1 + 0.1, mboxes[-1].y1 + 1, '(' + l.strip('(') + ')', 'text', band.x0 + i * 0.01, 0] for i, l in enumerate(chosen)]
            withheld += ['maths not read sure: ' + p[4][:20] for p in c['unsure'] if y0 - 1 <= p[1] and p[3] <= y1 + 1
                         and not any(b.x0 - 2 <= (p[0] + p[2]) / 2 <= b.x1 + 2 and b.y0 - 2 <= (p[1] + p[3]) / 2 <= b.y1 + 2 for b in boxes)]
            # (a figure's label: a short row, a letter or a number or two, set within a few points of the drawing)
            near = lambda r, b, g: b.x0 - g <= (r[2] + r[3]) / 2 <= b.x1 + g and b.y0 - g <= (r[0] + r[1]) / 2 <= b.y1 + g
            label = lambda r: len(r[4]) <= 4 and not re.match(r'^\([A-E]\)', r[4])
            inbox = lambda r: next((b for b in boxes if near(r, b, 2) or (label(r) and near(r, b, 14))), None)
            words = [r for r in rows if not inbox(r)]
            # a figure's own labels are the figure's: its box grows to hold them
            for r in rows:
                b = inbox(r)
                if b is not None:
                    i = boxes.index(b)
                    boxes[i] = b | pymupdf.Rect(r[2], r[0], r[3], r[1])
            got = [[r[0], r[1], r[4], 'text', r[2], id(r)] for r in words]
            got += [[t.y0, t.y1, '\n'.join(tl), 'table', t.x0, 0] for t, tl in tabs if tl]
            got += labels
            if ocr:
                for o in [o for o in c['ocr'] if y0 - 1 <= (o[0] + o[1]) / 2 <= y1 + 1]:
                    # (each OCR word inside a figure is the figure's: a line read across a drawing keeps only its words outside it)
                    ws = [w for w in o[6] if not inT((w[0] + w[2]) / 2, (w[1] + w[3]) / 2) and not any(b.x0 - 2 <= (w[0] + w[2]) / 2 <= b.x1 + 2 and b.y0 - 2 <= (w[1] + w[3]) / 2 <= b.y1 + 2 for b in boxes)]
                    if not ws:
                        continue
                    oy0, oy1, ox0, ox1, t, conf, _ = line_of(ws)
                    over = [r for r in words if min(r[1], oy1) - max(r[0], oy0) >= 0.4 * (oy1 - oy0) and min(r[3], ox1) - max(r[2], ox0) > 0]
                    if over:
                        # (a line the text layer holds only in part: more words read than it holds, a line can not be joined by guess)
                        held = set(w.lower() for r in over for w in re.findall(r'[0-9A-Za-zÀ-ÿ]{2,}', r[4]))
                        if len([w for w in re.findall(r'[A-Za-zÀ-ÿ]{3,}', t) if w.lower() not in held]) >= 3:
                            # (the OCR's whole line stands for it where it reads sure and holds every word the text layer has: the text
                            # layer confirms the part it holds, "7." of "7. Emiliano fez uma lista ...")
                            ow = set(w.lower() for w in re.findall(r'[0-9A-Za-zÀ-ÿ]{2,}', t))
                            if conf >= sure and held <= ow and all(re.sub(r'\s', '', r[4]) in re.sub(r'\s', '', t) for r in over):
                                ids = set(id(r) for r in over)
                                got[:] = [g for g in got if g[5] not in ids] + [[oy0, oy1, t.strip(), 'ocr', ox0, 0]]
                            else:
                                withheld.append('a line read only in part: ' + t[:60])
                        continue
                    if not re.search(r'[0-9A-Za-zÀ-ÿ]', t):
                        continue
                    if conf >= sure:
                        got.append([oy0, oy1, t.strip(), 'ocr', ox0, 0])
                    else:
                        withheld.append('a line drawn as outlines the OCR reads unsure (%d): %s' % (conf, t[:60]))
            # (a figure never holds the words beside it: a picture whose frame runs over them, a photograph with a clear margin, is cut short
            # of each, on whichever side keeps the most of it)
            for i, b in enumerate(boxes):
                for r in words:
                    rr = pymupdf.Rect(r[2], r[0], r[3], r[1])
                    if not (b & rr).is_empty and (b & rr).get_area() > 0:
                        cuts = [pymupdf.Rect(b.x0, rr.y1, b.x1, b.y1), pymupdf.Rect(b.x0, b.y0, b.x1, rr.y0), pymupdf.Rect(rr.x1, b.y0, b.x1, b.y1), pymupdf.Rect(b.x0, b.y0, rr.x0, b.y1)]
                        b = max((c2 for c2 in cuts if c2.width > 0 and c2.height > 0), key=lambda c2: c2.get_area(), default=b)
                boxes[i] = b
            for b in boxes:
                # (each picture within the room one question's figures have, `room` characters: drawn smaller, then with fewer colours, until it fits)
                for dpi in (200, 150, 110, 80):
                    pix = page.get_pixmap(clip=pymupdf.Rect(b.x0 - 3, b.y0 - 3, b.x1 + 3, b.y1 + 3) & page.rect, dpi=dpi)
                    png = base64.b64encode(tinted_white(pix.tobytes('png'), page, dpi < 150)).decode()
                    if len(png) <= room // max(1, len(boxes)):
                        break
                tok = '⟦fig%d⟧' % (len(figs_all) + 1)
                f = {'q': Q['q'], 'page': c['pn'], 'clip': [round(b.x0, 1), round(b.y0, 1), round(b.x1, 1), round(b.y1, 1)],
                     'png': png, 'mime': 'png', 'words': [tok]}
                figs_all.append(f); figs.append(f)
                got.append([b.y0, b.y1, tok, 'fig', b.x0, 0])
            # (read as the page is: down it, and along a row of things set side by side, a figure's choices (A) (B) (C))
            got.sort(key=lambda g: g[0])
            rows2, cur = [], []
            for g in got:
                # (only things of a like height share a row: a tall figure beside the choices comes before them, where its top is)
                like = lambda h: max(h[1] - h[0], g[1] - g[0]) <= 2 * min(h[1] - h[0], g[1] - g[0]) + 1
                if cur and not any(like(h) and min(h[1], g[1]) - max(h[0], g[0]) >= 0.6 * min(h[1] - h[0], g[1] - g[0]) for h in cur):
                    rows2.append(cur); cur = []
                cur.append(g)
            if cur:
                rows2.append(cur)
            got = [g for r2 in rows2 for g in sorted(r2, key=lambda g: g[4])]
            lines += [l for g in got for l in g[2].split('\n')]
            recovered += sum(1 for g in got if g[3] == 'ocr')
        if lines:
            lines[0] = start.sub('', lines[0], count=1).strip()
        out.append({'q': Q['q'], 'lines': [l for l in lines if l], 'figs': len(figs), 'withheld': withheld,
                    'ocr': recovered})
    print(json.dumps({'v': V, 'questions': out, 'figs': figs_all}, ensure_ascii=False))


if __name__ == '__main__':
    main()
