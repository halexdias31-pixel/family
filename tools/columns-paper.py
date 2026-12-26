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

Each question's region runs from its number to the next number (on to the next column and page). In it: the text layer's pieces, joined
into lines by height and read left to right (a small raised digit 2 or 3 is a power, cm²); the drawings and pictures, gathered into
figures (a figure's own labels are the figure's, not words) and cut as pictures with the page's tint made white; each figure's place in
the words is a line holding its token (⟦fig<n>⟧), so the one figure step (tools/gen/paper-pdfs.js withFigs) sets it there.
Out: the same figure list tools/sheet-figures.py gives (v 6: q, page, clip, png, words), so a paper read here goes the one way after.
"""
import sys, json, re, base64, io, subprocess, difflib, os
import pymupdf
from PIL import Image

V = 6
SUP = {'2': '²', '3': '³'}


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


def column_rects(page, n):
    w, h = page.rect.width, page.rect.height
    return [pymupdf.Rect(w * i / n, 0, w * (i + 1) / n, h) for i in range(n)]


def pieces_in(page, rect):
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
                if rect.x0 <= cx < rect.x1:
                    out.append((x0, y0, x1, y1, s['text'], s['size']))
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
            out.append(pymupdf.Rect(r))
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
    room = int(layout.get('room', 100000))  # (all one question's figures: tools/gen/paper-pdfs.js withFigs takes them while they fit 3 cells)
    doc = pymupdf.open(pdf)
    # every column of every page, in reading order, with its rows and its question starts
    cols = []
    for pn, page in enumerate(doc):
        for ci, rect in enumerate(column_rects(page, n)):
            rows = rows_of(pieces_in(page, rect))
            # (the column's left edge: where most of its rows start, never a heading run across the page)
            xs = [round(r[2]) for r in rows]
            left = max(set(xs), key=lambda x: sum(1 for y in xs if abs(y - x) <= 2)) if xs else rect.x0
            seen = ocr_lines(page, rect, lang) if ocr else []
            st = [(r[0], int(start.match(r[4]).group(1))) for r in rows if start.match(r[4]) and abs(r[2] - left) < 12]
            # (a number drawn as outlines, which the text layer lacks: read from the OCR, at the same edge)
            have = set(q for _, q in st)
            st += [(o[0], int(start.match(o[4]).group(1))) for o in seen if start.match(o[4]) and abs(o[2] - left) < 12 and int(start.match(o[4]).group(1)) not in have]
            cols.append({'pn': pn, 'rect': rect, 'rows': rows, 'ocr': seen, 'starts': st})
    # the run of numbers 1, 2, 3 ... in reading order (a stray number elsewhere is never a question)
    # (a cover's own numbered instructions are a run too: the longest run is the paper's)
    order = [(k, y, q) for k, c in enumerate(cols) for y, q in sorted(c['starts'])]
    marks = []
    for i, (k, y, q) in enumerate(order):
        if q != 1:
            continue
        run, want = [], 1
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
            boxes = [b for b in clusters([s & band for s in shapes_in(page, c['rect']) if s.intersects(band) and not glyph(s)]) if b.height >= 12]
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
            if ocr:
                for o in [o for o in c['ocr'] if y0 - 1 <= (o[0] + o[1]) / 2 <= y1 + 1]:
                    # (each OCR word inside a figure is the figure's: a line read across a drawing keeps only its words outside it)
                    ws = [w for w in o[6] if not any(b.x0 - 2 <= (w[0] + w[2]) / 2 <= b.x1 + 2 and b.y0 - 2 <= (w[1] + w[3]) / 2 <= b.y1 + 2 for b in boxes)]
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
            lines += [g[2] for g in got]
            recovered += sum(1 for g in got if g[3] == 'ocr')
        if lines:
            lines[0] = start.sub('', lines[0], count=1).strip()
        out.append({'q': Q['q'], 'lines': [l for l in lines if l], 'figs': len(figs), 'withheld': withheld,
                    'ocr': recovered})
    print(json.dumps({'v': V, 'questions': out, 'figs': figs_all}, ensure_ascii=False))


if __name__ == '__main__':
    main()
