"""@family. -- tools/pdf_redraw.py A PAPER'S REGION REDRAWN BY THE SITE (owner, 25 Dec: a cropped picture has no coordinates to draw or mark on,
and does not look like the site): what the PDF itself draws in a region -- its vector paths (lines, rectangles, curves, fills) and its
positioned words -- written out as one SVG in the paper's own units (points, the region's top-left at 0,0), black and white
(currentColor, a grey fill a faded one), its words in the site's own font (no font named: the page's) at their size, italic and bold kept.
A straight rule is a <line> (one rule drawn in pieces joined), so a ruled grid reads as one (js/mark-draw.js padGrid_) and its numbers
are <text>, so the grid's scale is read from its labels as any figure's (drawFig_). A region holding a picture (a photograph, scanned art)
is not redrawn: the caller keeps the picture and says so. Also: where its words lie in columns or stacked (choices side by side, a
fraction, a table's cells), so the caller shows them as the paper sets them.
  redraw(page, clip) -> svg text, or None where the region holds a picture or nothing drawn."""
import re

# (Symbol's bracket pieces, a tall bracket built of three glyphs, as Unicode's own pieces)
GLYPH = {'\uf8eb': '\u239b', '\uf8ec': '\u239c', '\uf8ed': '\u239d', '\uf8f6': '\u239e', '\uf8f7': '\u239f', '\uf8f8': '\u23a0',
         '\uf0b4': '\u00d7', '\uf02d': '\u2212', '\uf03d': '=', '\uf0b0': '\u00b0', '\uf070': '\u03c0', '\uf0d6': '\u221a', '\uf0a3': '\u2264', '\uf0b3': '\u2265'}


def glyphs(t):
    # a font's own symbols as Unicode's (GLYPH); any other private-use code (Wingdings' pen and hand, U+F0C0) is no word, never drawn as a box
    return ''.join(GLYPH.get(ch, '' if '\ue000' <= ch <= '\uf8ff' else ch) for ch in t)


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def n(v):
    v = round(v, 1)
    return str(int(v)) if v == int(v) else str(v)


def dark(c):
    return c is not None and len(c) >= 3 and sum(c[:3]) / 3 < 0.97


def tone(c):
    """a fill's darkness, 0 white to 1 black"""
    return 1 - sum(c[:3]) / 3 if c is not None and len(c) >= 3 else 0


def has_picture(page, clip):
    for i in page.get_image_info():
        x0, y0, x1, y1 = i['bbox']
        if x1 > clip.x0 + 2 and x0 < clip.x1 - 2 and y1 > clip.y0 + 2 and y0 < clip.y1 - 2 and (x1 - x0) * (y1 - y0) > 64: return True
    return False


def segments(page, clip):
    """every straight rule in the region (x1, y1, x2, y2, width), level and upright pieces of one rule joined"""
    out = []
    for d in page.get_drawings():
        r = d['rect']
        if r.x1 < clip.x0 or r.x0 > clip.x1 or r.y1 < clip.y0 or r.y0 > clip.y1 or not dark(d.get('color')) or d.get('stroke_opacity', 1) == 0: continue
        w = d.get('width') or 1
        for it in d['items']:
            if it[0] == 'l': out.append([it[1].x, it[1].y, it[2].x, it[2].y, w])
    return out


def merge(segs):
    """level and upright pieces on one line, touching, joined into one rule"""
    lv = {}; up = {}; other = []
    for x1, y1, x2, y2, w in segs:
        if abs(y1 - y2) < 0.3: lv.setdefault((round((y1 + y2) / 2, 1), round(w, 2)), []).append([min(x1, x2), max(x1, x2)])
        elif abs(x1 - x2) < 0.3: up.setdefault((round((x1 + x2) / 2, 1), round(w, 2)), []).append([min(y1, y2), max(y1, y2)])
        else: other.append([x1, y1, x2, y2, w])
    def runs(sp):
        sp.sort(); r = [sp[0][:]]
        for a, b in sp[1:]:
            if a <= r[-1][1] + 0.6: r[-1][1] = max(r[-1][1], b)
            else: r.append([a, b])
        return r
    out = []
    for (y, w), sp in lv.items():
        for a, b in runs(sp): out.append([a, y, b, y, w])
    for (x, w), sp in up.items():
        for a, b in runs(sp): out.append([x, a, x, b, w])
    return out + other


def inside(p, clip, pad=0.5):
    return clip.x0 - pad <= p.x <= clip.x1 + pad and clip.y0 - pad <= p.y <= clip.y1 + pad


def redraw(page, clip, strict=True, full=True):
    if strict and has_picture(page, clip): return None
    X, Y = clip.x0, clip.y0
    px = lambda v: n(v - X); py = lambda v: n(v - Y)
    body = []; drew = 0
    # PATHS: a straight rule a <line>; anything else (a curve, a filled shape, a closed outline) a <path>
    for d in page.get_drawings():
        r = d['rect']
        if not (r.x0 >= clip.x0 - 1 and r.x1 <= clip.x1 + 1 and r.y0 >= clip.y0 - 1 and r.y1 <= clip.y1 + 1): continue
        fill = d.get('fill'); col = d.get('color'); w = d.get('width') or 1
        filled = fill is not None and tone(fill) > 0.03 and d.get('fill_opacity', 1) > 0
        stroked = dark(col) and d.get('type') != 'f'
        if not filled and not stroked: continue
        items = d['items']
        if stroked and not filled and all(i[0] == 'l' for i in items) and not d.get('closePath'): continue  # (straight rules: below, joined)
        parts = []; at = None
        for it in items:
            k = it[0]
            if k == 'l':
                a, b = it[1], it[2]
                if at is None or abs(at.x - a.x) > 0.05 or abs(at.y - a.y) > 0.05: parts.append('M' + px(a.x) + ' ' + py(a.y))
                parts.append('L' + px(b.x) + ' ' + py(b.y)); at = b
            elif k == 'c':
                a, c1, c2, b = it[1], it[2], it[3], it[4]
                if at is None or abs(at.x - a.x) > 0.05 or abs(at.y - a.y) > 0.05: parts.append('M' + px(a.x) + ' ' + py(a.y))
                parts.append('C' + ' '.join(px(p.x) + ' ' + py(p.y) for p in (c1, c2, b))); at = b
            elif k == 're':
                q = it[1]; parts.append('M' + px(q.x0) + ' ' + py(q.y0) + 'H' + px(q.x1) + 'V' + py(q.y1) + 'H' + px(q.x0) + 'Z'); at = None
            elif k == 'qu':
                q = it[1]; parts.append('M' + ' L'.join(px(p.x) + ' ' + py(p.y) for p in (q.ul, q.ur, q.lr, q.ll)) + 'Z'); at = None
        if not parts: continue
        if d.get('closePath'): parts.append('Z')
        a = ' fill="currentColor"' + ('' if tone(fill) > 0.85 else ' fill-opacity="' + n(round(tone(fill), 2)) + '"') if filled else ' fill="none"'
        if stroked: a += ' stroke="currentColor" stroke-width="' + n(max(0.5, w)) + '"'
        body.append('<path d="' + ''.join(parts) + '"' + a + '/>'); drew += 1
    for x1, y1, x2, y2, w in merge(segments(page, clip)):
        if not (clip.x0 - 1 <= min(x1, x2) and max(x1, x2) <= clip.x1 + 1 and clip.y0 - 1 <= min(y1, y2) and max(y1, y2) <= clip.y1 + 1): continue
        body.append('<line x1="' + px(x1) + '" y1="' + py(y1) + '" x2="' + px(x2) + '" y2="' + py(y2) + '" stroke="currentColor" stroke-width="' + n(max(0.5, w)) + '"/>'); drew += 1
    # WORDS: each span where the paper sets it, at its baseline
    words = 0
    for b in page.get_text('dict', clip=clip)['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                t = glyphs(s['text']).rstrip()
                lead = len(t) - len(t.lstrip()); t = t.strip()
                bb = s['bbox']
                if not t or bb[0] < clip.x0 - 1 or bb[2] > clip.x1 + 2: continue
                f = s.get('font', ''); o = s['origin']
                x = o[0] + lead * s['size'] * 0.28
                a = ' font-size="' + n(s['size']) + '"'
                if re.search(r'(?i)italic|oblique', f): a += ' font-style="italic"'
                if re.search(r'(?i)bold', f) or s.get('flags', 0) & 16: a += ' font-weight="700"'
                if re.search(r'(?i)times|georgia|cambria|symbol', f): a += ' font-family="serif"'
                # (its width the paper's: the site's font is not the paper's, so each run is fitted to the room the paper gives it)
                tl = bb[2] - x - (len(s['text']) - len(s['text'].rstrip())) * s['size'] * 0.28
                if tl > 0 and len(t) > 1: a += ' textLength="' + n(tl) + '" lengthAdjust="spacingAndGlyphs"'
                body.append('<text x="' + px(x) + '" y="' + py(o[1]) + '"' + a + '>' + esc(t) + '</text>'); words += 1
    if not drew and not words: return None
    W, H = clip.width, clip.height
    return ('<svg xmlns="http://www.w3.org/2000/svg" class="paper-fig" viewBox="0 0 ' + n(W) + ' ' + n(H) + '" width="' + n(W * 4 / 3) + '" height="' + n(H * 4 / 3) +
            '" fill="currentColor" stroke-linecap="round" style="' + ('width:100%' if full else 'max-width:100%') + ';height:auto">' + ''.join(body) + '</svg>')


def struct_lines(page, top, foot, margin_x, right_x):
    """the regions where the paper's words are not running prose: lines whose words stand in columns (choices side by side, a table's
    cells) and words stacked over each other (a fraction); [x0, y0, x1, y1]"""
    spans = []
    for b in page.get_text('dict')['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                if s['text'].strip(): spans.append((s['bbox'], s['text'], s['size']))
    spans = [s for s in spans if top <= s[0][1] and s[0][3] <= foot and s[0][0] >= margin_x and s[0][2] <= right_x]
    out = []
    # STACKED: two short spans one over the other, sharing their middle, a little apart (a fraction's top and bottom)
    for i, (a, ta, sa) in enumerate(spans):
        for b, tb, sb in spans[i + 1:]:
            if len(ta.strip()) > 4 or len(tb.strip()) > 4 or a[3] - a[1] > 30 or b[3] - b[1] > 30: continue
            ca, cb = (a[0] + a[2]) / 2, (b[0] + b[2]) / 2
            if abs(ca - cb) < 4 and 0.4 * sa < abs((a[1] + a[3]) / 2 - (b[1] + b[3]) / 2) < 1.6 * sa:
                out.append([min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]), 'stack'])
    # COLUMNS: a line of words broken by two or more wide gaps
    ws = [w for w in page.get_text('words') if top <= w[1] and w[3] <= foot and w[0] >= margin_x and w[2] <= right_x]
    ws.sort(key=lambda w: ((w[1] + w[3]) / 2, w[0])); lines = []
    for w in ws:
        m = (w[1] + w[3]) / 2
        if lines and abs(m - lines[-1][0]) < 4: lines[-1][1].append(w)
        else: lines.append([m, [w]])
    # MATHS SET ON ITS OWN LINE (owner, 25 Dec: AQA's "a : b = 5 : 3" / "x : y = 1 : 3" / "Show that b = x" ran together): a short line
    # holding an italic letter (a variable, as the paper sets it) and a relation
    italic = [s for s in spans if re.fullmatch(r'\s*[a-z]\s*', s[1]) and (s[0][3] - s[0][1]) < 30]
    for _, L in lines:
        if len(L) <= 14 and any(re.fullmatch(r'[=:<>≤≥⩽⩾]', w[4]) for w in L) and any(abs((s[0][1] + s[0][3]) / 2 - (L[0][1] + L[0][3]) / 2) < 5 and L[0][0] - 2 <= s[0][0] <= max(w[2] for w in L) for s in italic):
            out.append([min(w[0] for w in L), min(w[1] for w in L), max(w[2] for w in L), max(w[3] for w in L), 'math'])
    for _, L in lines:
        L.sort(key=lambda w: w[0])
        L = [w for w in L if not re.fullmatch(r'\[\d+|marks?\]|\(\d+\)|\(Total', w[4])]
        if len(L) < 3: continue
        gaps = [L[k + 1][0] - L[k][2] for k in range(len(L) - 1)]
        numeric = all(re.fullmatch(r'[-–−+]?[\d.,/π]+', w[4]) for w in L)  # (a line of numbers only: two choices each a run of numbers, "–9 2 –7 –5 –12      –3 5 –2 3 1")
        if (sum(1 for g in gaps if g > 18) >= 2 or (numeric and max(gaps) > 30)) and not any(re.search(r'[.…_]{4}', w[4]) for w in L):
            out.append([L[0][0], min(w[1] for w in L), L[-1][2], max(w[3] for w in L), 'cols'])
    return out


# A DRAWING THE PAPER HOLDS AS A PICTURE (AQA sets its diagrams as scanned line art, 25 Dec: every figure of 8300/1H June 2019 a bitmap):
# line art is traced back into lines and words, mechanically -- its long level and upright rules (a grid's, an axis's) found as rules and
# written as <line>s, its words read by tesseract and written as <text>, and what is left traced by potrace as outlines. A photograph (its
# greys spread over many shades, not a drawing's black, white and a flat fill) is kept as the picture.
TRACE = 4  # (pixels a point: the picture read at 288 dpi)


def _gray(page, clip):
    import numpy as np
    import fitz
    pm = page.get_pixmap(matrix=fitz.Matrix(TRACE, TRACE), clip=clip, colorspace=fitz.csGRAY, alpha=False)
    return np.frombuffer(pm.samples, dtype=np.uint8).reshape(pm.height, pm.stride)[:, :pm.width].copy()


def photo(g):
    """a photograph, not line art: its inked pixels spread over many shades of grey"""
    import numpy as np
    ink = g[g < 235]
    if ink.size < 50: return False
    h = np.histogram(ink, bins=16, range=(0, 235))[0] / ink.size
    return int((h > 0.03).sum()) >= 7 and float((g >= 235).mean()) < 0.4  # (line art is mostly paper: its rules thin, its fills flat)


def _rules(b, axis, frac):
    """long level (axis 1) or upright (axis 0) rules in a black-and-white bitmap: [(at, from, to, thickness)] in pixels"""
    import numpy as np
    B = b if axis == 1 else b.T; L = B.shape[1]; out = []; need = max(int(frac * L), 12 * TRACE)
    rows = []
    for i in range(B.shape[0]):
        idx = np.flatnonzero(B[i])
        if idx.size < need: continue
        cut = np.flatnonzero(np.diff(idx) > TRACE + 1)  # (a break wider than a point ends a rule: a dotted line is no rule)
        st = np.concatenate(([0], cut + 1)); en = np.concatenate((cut, [idx.size - 1]))
        for a, z in zip(st, en):
            if idx[z] - idx[a] >= need and (z - a + 1) >= 0.9 * (idx[z] - idx[a] + 1): rows.append((i, int(idx[a]), int(idx[z])))
    k = 0
    while k < len(rows):  # adjacent rows of one rule: one rule, its thickness
        m = k
        while m + 1 < len(rows) and rows[m + 1][0] == rows[m][0] + 1 and abs(rows[m + 1][1] - rows[m][1]) < 3 * TRACE: m += 1
        grp = rows[k:m + 1]
        if len(grp) <= 3 * TRACE: out.append(((grp[0][0] + grp[-1][0]) / 2, min(r[1] for r in grp), max(r[2] for r in grp), len(grp)))
        k = m + 1
    return out


def _words(g):
    """the picture's words by tesseract: [(text, x0, y0, x1, y1)] in pixels, only clear reads"""
    import subprocess, tempfile, os
    from PIL import Image
    f = tempfile.NamedTemporaryFile(suffix='.png', delete=False); f.close()
    try:
        Image.fromarray(g).save(f.name)
        r = subprocess.run(['tesseract', f.name, '-', '--psm', '11', 'tsv'], capture_output=True, text=True, timeout=120)
    except Exception: return []
    finally: os.unlink(f.name)
    out = []
    for line in r.stdout.splitlines()[1:]:
        c = line.split('\t')
        if len(c) < 12 or not c[11].strip(): continue
        t = c[11].strip(); conf = float(c[10]); x, y, w, h = map(int, c[6:10])
        if conf < 85 or not re.fullmatch(r"[A-Za-z0-9°.,\-−–+=()/:%'²³√π×÷<>]+", t) or h < 3 * TRACE or h > 30 * TRACE: continue
        if re.fullmatch(r'[|Il1()\-–_=]', t) and w < h / 3: continue  # (a rule read as a letter)
        # (only what tesseract reads beyond doubt becomes words: a number, a unit, a letter, a short sign; a longer word only read surely and
        # all letters -- anything else stays traced as drawn, never a misread shown as the paper's words)
        if not (re.fullmatch(r"[-−–+]?\d+(?:[.,]\d+)?(?:°|%|cm|mm|m|km|kg|g)?|[A-Za-z]|[A-Z]{2,3}|cm|mm|km|kg", t) or (re.fullmatch(r"[A-Za-z]{3,}[,.]?", t) and conf >= 93)): continue
        out.append((t.replace('-', '−') if re.fullmatch(r'-\d.*', t) else t, x, y, x + w, y + h))
    return out


def trace(page, clip):
    """a bitmap region traced to SVG in the site's look, or None where it is a photograph or holds nothing"""
    import numpy as np, subprocess, tempfile, os
    g = _gray(page, clip)
    if photo(g): return None
    b = g < 225  # (a grid's grey rules too)
    if b.sum() < 20: return None
    S = 1.0 / TRACE; body = []
    # WORDS first, then erased so their strokes are not traced
    for bl in page.get_text('dict', clip=clip)['blocks']:
        for l in bl.get('lines', []):
            for sp in l['spans']:
                t = glyphs(sp['text']).strip(); bb = sp['bbox']
                if not t: continue
                o = sp['origin']; a = ' font-size="' + n(sp['size']) + '"' + (' font-style="italic"' if re.search(r'(?i)italic', sp.get('font', '')) else '') + (' font-weight="700"' if re.search(r'(?i)bold', sp.get('font', '')) else '')
                body.append('<text x="' + n(o[0] - clip.x0) + '" y="' + n(o[1] - clip.y0) + '"' + a + '>' + esc(t) + '</text>')
                b[max(0, int((bb[1] - clip.y0) * TRACE) - 2):int((bb[3] - clip.y0) * TRACE) + 2, max(0, int((bb[0] - clip.x0) * TRACE) - 2):int((bb[2] - clip.x0) * TRACE) + 2] = False
                g[max(0, int((bb[1] - clip.y0) * TRACE) - 2):int((bb[3] - clip.y0) * TRACE) + 2, max(0, int((bb[0] - clip.x0) * TRACE) - 2):int((bb[2] - clip.x0) * TRACE) + 2] = 255
    # RULES: long level and upright runs (a grid's lines, an axis) as <line>s, then erased
    lv, up = _rules(b, 1, 0.3), _rules(b, 0, 0.3)  # (both read before either is erased: a grid's level rules cross its upright ones)
    def shade(v):
        o = round(min(1.0, (255 - float(v)) / 200), 2)
        return '' if o >= 0.85 else ' stroke-opacity="' + str(o) + '"'
    for at, a, z, th in lv:
        r0, r1 = max(0, int(at - th / 2 - 1)), int(at + th / 2 + 2)
        body.append('<line x1="' + n(a * S) + '" y1="' + n(at * S) + '" x2="' + n(z * S) + '" y2="' + n(at * S) + '" stroke="currentColor" stroke-width="' + n(max(0.3, th * S)) + '"' + shade(g[int(at), a:z + 1].mean()) + '/>')
    for at, a, z, th in up:
        body.append('<line x1="' + n(at * S) + '" y1="' + n(a * S) + '" x2="' + n(at * S) + '" y2="' + n(z * S) + '" stroke="currentColor" stroke-width="' + n(max(0.3, th * S)) + '"' + shade(g[a:z + 1, int(at)].mean()) + '/>')
    for at, a, z, th in lv: b[max(0, int(at - th / 2 - 1)):int(at + th / 2 + 2), a:z + 1] = False
    for at, a, z, th in up: b[a:z + 1, max(0, int(at - th / 2 - 1)):int(at + th / 2 + 2)] = False
    gw = g.copy()  # (its words read with its rules taken away: a grid's lines are no letters)
    for at, a, z, th in lv: gw[max(0, int(at - th / 2 - 2)):int(at + th / 2 + 3), a:z + 1] = 255
    for at, a, z, th in up: gw[a:z + 1, max(0, int(at - th / 2 - 2)):int(at + th / 2 + 3)] = 255
    W_ = _words(gw); hs = sorted(w[4] - w[2] for w in W_ if re.fullmatch(r'[0-9]+', w[0])) or sorted(w[4] - w[2] for w in W_)
    for t, x0, y0, x1, y1 in W_:
        sz = (hs[len(hs) // 2] if hs else y1 - y0) * S * 1.4  # (one size for the figure's words, from a digit's height: a word's box is as tall as its letters)
        body.append('<text x="' + n(x0 * S) + '" y="' + n(y1 * S) + '" font-size="' + n(sz) + '"' + (' font-style="italic" font-family="serif"' if re.fullmatch(r'[a-z]', t) else '') + '>' + esc(t) + '</text>')
        b[max(0, y0 - 2):y1 + 2, max(0, x0 - 2):x1 + 2] = False
    # THE REST: potrace's outlines, the dark ink solid and a flat grey fill (a shaded shape) faded; a dark stroke's soft edge is no fill
    def shrink(m, k):
        o = m.copy()
        for _ in range(k): o[1:, :] &= o[:-1, :]; o[:-1, :] &= o[1:, :]; o[:, 1:] &= o[:, :-1]; o[:, :-1] &= o[:, 1:]
        return o
    def grow(m, k):
        o = m.copy()
        for _ in range(k): o[1:, :] |= o[:-1, :]; o[:-1, :] |= o[1:, :]; o[:, 1:] |= o[:, :-1]; o[:, :-1] |= o[:, 1:]
        return o
    dark = b & (g < 150); grey = grow(shrink(b & (g >= 150), 3), 3) & ~grow(dark, 1)
    for m, a in ((grey, ' fill-opacity="0.25"'), (dark, '')):
        if m.sum() <= 10: continue
        h, w = m.shape
        f = tempfile.NamedTemporaryFile(suffix='.pbm', delete=False)
        f.write(b'P4\n%d %d\n' % (w, h) + np.packbits(m, axis=1).tobytes()); f.close()
        try:
            r = subprocess.run(['potrace', '-b', 'svg', '--flat', '-t', '4', '-o', '-', f.name], capture_output=True, text=True, timeout=120)
            ds = re.findall(r'<path d="([^"]+)"', r.stdout); tr = re.search(r'<g transform="([^"]+)"', r.stdout)
            if ds and tr:
                # potrace draws in its own units (a tenth of a pixel, y up): its transform, scaled to points
                body.append('<g transform="scale(' + str(S) + ') ' + tr.group(1) + '" stroke="none"' + a + '><path d="' + ' '.join(ds) + '"/></g>')
        except Exception: pass
        finally: os.unlink(f.name)
    if not body: return None
    W, H = clip.width, clip.height
    return ('<svg xmlns="http://www.w3.org/2000/svg" class="paper-fig" data-traced="1" viewBox="0 0 ' + n(W) + ' ' + n(H) + '" width="' + n(W * 4 / 3) + '" height="' + n(H * 4 / 3) +
            '" fill="currentColor" stroke-linecap="round" style="width:100%;height:auto">' + ''.join(body) + '</svg>')
