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
ONCE = lambda t: re.sub('([\u0591-\u05c7])\\1+', '\\1', t)  # (a point twice on its letter once, after the marks' canonical order sets them side by side)
FORM = lambda t: ONCE(DASH2.sub('', DASH.sub('', LONE.sub('', HOP.sub('\\1\\2-', NOGAP.sub('', FORM0(t)))))))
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
        out.append((x0, max(r[0][2] for r in rs), text))
    return out



# A SPAN'S CHARACTERS (28 Dec, 7677 booklets; owner: about one fault in 10,000). Where the page's own fonts can be read (fontTools), a span set
# in a Hebrew face is read from the glyphs the page draws (pymupdf texttrace: each glyph's id, origin and size), not from the text layer's guess:
# its letters by position right to left, each point on the letter its drawn ink stands over (the glyph's outline bounds in its font, set at its
# origin and size), so a point at the edge between two letters goes where it is drawn; a glyph the font gives no character (its ToUnicode
# U+FFFD) is named by its outline, by GLYPHS below; a point drawn twice once. June 2024 Paper 1's line 1 was read "תִמְנָ֔תָהוָּּּיָבֹ֙אִַּּ", June
# 2022 Paper 3's divine name "א- ֱ֝ āה". Without fontTools, the text layer as before.
SOLO = '\u05be\u05c0\u05c3\u05c6'
ISPT = lambda c: '\u0591' <= c <= '\u05c7' and c not in SOLO
# (glyphs the TaameyDavid and David faces draw with no character, by their outline (its contours, from their least corner, hashed): each one's
# contours matched to the same font's own lamed, vav and points, the rest drawn and read, 28 Dec, every 7677 booklet's fonts)
GLYPHS = {'fe103261e122eeb7': '\u05dc\u05b9', 'da70752000f7d291': '\u05da\u05b8', 'c88f84dfa26ff929': '\u05da\u05b0',
          '0b5055c2359f9180': '\u05d5\u05b9', 'f8b05be3984847cb': '\u05d5\u05bc', 'e225440701a9d5b3': '\u05b1\u05bd'}
try:
    import io, hashlib, bisect, unicodedata
    from fontTools.ttLib import TTFont
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    from fontTools.pens.boundsPen import BoundsPen
except Exception:
    TTFont = None
def toUnicode(doc, xref):
    tu = doc.xref_get_key(xref, 'ToUnicode'); m = {}
    if tu[0] != 'xref': return m
    st = doc.xref_stream(int(tu[1].split()[0])).decode('latin1')
    for blk in re.findall(r'beginbfchar(.*?)endbfchar', st, re.S):
        for a, b in re.findall(r'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>', blk): m[int(a, 16)] = bytes.fromhex(b).decode('utf-16-be', 'replace')
    for blk in re.findall(r'beginbfrange(.*?)endbfrange', st, re.S):
        for a, b, c in re.findall(r'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>', blk):
            for k in range(int(a, 16), int(b, 16) + 1): m[k] = chr(int(c, 16) + k - int(a, 16))
    return m
FACES = {}
def face(doc, xref):
    if xref in FACES: return FACES[xref]
    f = None
    try:
        t = TTFont(io.BytesIO(doc.extract_font(xref)[3])); gs = t.getGlyphSet(); order = t.getGlyphOrder()
        f = {'upm': t['head'].unitsPerEm, 'gs': gs, 'order': order, 'tu': toUnicode(doc, xref), 'cmap': ('cmap' in t and t.getBestCmap()) or {}, 'ink': {}, 'name': {}}
    except Exception:
        f = None
    FACES[xref] = f; return f
def ink(f, g):
    if g not in f['ink']:
        b = BoundsPen(f['gs']); f['gs'][f['order'][g]].draw(b); f['ink'][g] = b.bounds
    return f['ink'][g]
def cont(f, g):
    """glyph g's contours, each from its own least corner"""
    if g not in f.setdefault('cont', {}):
        p = DecomposingRecordingPen(f['gs']); f['gs'][f['order'][g]].draw(p); cs = []; cur = []
        for op, pts in p.value:
            if op == 'moveTo': cur = [pts[0]]
            elif op in ('closePath', 'endPath'): cs.append(cur); cur = []
            else: cur += list(pts)
        f['cont'][g] = [tuple((round(x) - min(round(q[0]) for q in c), round(y) - min(round(q[1]) for q in c)) for x, y in c) for c in cs]
    return f['cont'][g]
DOTS = '\u05bc\u05c1\u05c2\u05bf'  # (a dagesh, shin or sin dot, rafe: inside a letter's own form)
def lig(f, g):
    """a glyph its ToUnicode names as a letter and points: the letter, and only the points it draws (28 Dec, 2024 Paper 1: its bet-dagesh named
    "בָּ", its shin "שֶׁ", a vowel the glyph does not hold): a dot of the letter's own form as named, any other point only if its contours are there"""
    t = f['tu'][g]
    if 'known' not in f:
        f['known'] = {}
        for k, u in f['tu'].items():
            if len(u) == 1 and ISPT(u) and 0 <= k < len(f['order']): f['known'].setdefault(u, cont(f, k))
    have = set(cont(f, g))
    return t[0] + ''.join(m for m in t[1:] if m in DOTS or (m in f['known'] and f['known'][m] and set(f['known'][m]) <= have))
def named(f, g):
    if g not in f['name']:
        p = DecomposingRecordingPen(f['gs']); f['gs'][f['order'][g]].draw(p); cs = []; cur = []
        for op, pts in p.value:
            if op == 'moveTo': cur = [pts[0]]
            elif op in ('closePath', 'endPath'): cs.append(cur); cur = []
            else: cur += list(pts)
        pts = [q for c in cs for q in c]
        x0 = min((round(x) for x, y in pts), default=0); y0 = min((round(y) for x, y in pts), default=0)
        k = hashlib.sha1(repr(sorted(tuple((round(x) - x0, round(y) - y0) for x, y in c) for c in cs)).encode()).hexdigest()[:16]
        f['name'][g] = GLYPHS.get(k)
    return f['name'][g]
def drawn(doc, pg):
    """the page's spans in a Hebrew face, from the glyphs it draws: [{'bbox', 'size', 'chars': [{'c', 'bbox', 'ink'}]}], or None"""
    if TTFont is None: return None
    fonts = {}
    for fx in pg.get_fonts():
        if 'David' in fx[3]: fonts.setdefault(fx[3].split('+')[-1], []).append(fx[0])
    if not fonts: return []
    allc = []; drew = set()
    BASE = lambda ch: unicodedata.normalize('NFD', ch)[:1]
    seenAt = lambda fl: sorted((c['origin'][0], c['origin'][1], BASE(c['c'])) for b in pg.get_text('rawdict', flags=fl)['blocks'] for l in b.get('lines', []) for t in l['spans'] for c in t['chars'] if not ISPT(c['c']))
    shown = seenAt(pymupdf.TEXTFLAGS_RAWDICT | pymupdf.TEXT_CLIP)  # (the letters the page shows, where it sets them, its clipping kept)
    clipped = sum(not ISPT(chr(c[0])) for t in pg.get_texttrace() if t['font'] in fonts for c in t['chars']) > 2 * len(shown)  # (a page that draws much more than it shows, by clipping: 2024 Paper 1's glossary, each word cut from the passage drawn again)
    near = lambda at, org, u, d=0.4: any(abs(y - org[1]) <= 0.4 and ((u is None and c in ' \ufffd') or u is not None and c == BASE(chr(u)) or u is not None and (u == 0xfffd or c == '\ufffd')) for x, y, c in at[bisect.bisect_left(at, (org[0] - d,)):bisect.bisect_right(at, (org[0] + d, float('inf')))])
    other = [((bb[0] + bb[2]) / 2, o[1]) for t in pg.get_texttrace() if t['font'] not in fonts for u, g, o, bb in t['chars']]  # (where the page's other faces set their glyphs)
    for sq, sp in enumerate(pg.get_texttrace()):
        if sp['font'] not in fonts: continue
        cands = [f for f in (face(doc, x) for x in fonts[sp['font']]) if f]
        sz = sp['size']; chars = []; owed = []; seen = True  # (a point is shown with the letter drawn before it)
        for u, g, org, bb in sp['chars']:
            if not ISPT(chr(u)):
                at = (round(org[0] * 2), round(org[1] * 2), u)
                seen = at not in drew and (near(shown, org, u, 0.4 if clipped else 0.5 * sp['size']) or not clipped and near(shown, org, None))  # (a letter is read where the page shows it, or shows a space or an unknown character on its very spot (2024 Paper 1's "לּ" given as a space): on a clipped page exactly; elsewhere within half a letter, the text layer placing a few loosely, "נוֹשְׁקֵי", and leaving out the copies 2024 Paper 1's question paper draws unseen; nor one drawn again on the same spot, whose points would come twice)
                drew.add(at)
            if not seen: continue  # (a letter its page clips away is not shown: 2024 Paper 1's page 6 sets each glossary word by clipping the passage, drawn again many times; its points go with it, below)
            u = chr(u)
            if g < 0 and owed and u == owed[0]: owed.pop(0); continue  # (a ligature's own point, given with its letter)
            owed = []
            holds = lambda f: 0 <= g < len(f['order']) and ((f['tu'].get(g) or '').startswith(u) or f['tu'].get(g) == '\ufffd' if f['tu'] else f['cmap'].get(ord(u)) == f['order'][g])
            f = next((f for f in cands if holds(f)), None)  # (the page's font of that name whose glyph g is this character)
            if f is None:  # (else one whose glyph g is, by its outline, this character and its points)
                f = next((f for f in cands if 0 <= g < len(f['order']) and (named(f, g) or '').startswith(u)), None)
                if f is not None: u = named(f, g); owed = list(u[1:]); bd = ink(f, g); k = sz / f['upm']; chars.append({'c': u, 'bbox': bb, 'ink': (org[0] + bd[0] * k, org[0] + bd[2] * k) if bd else (bb[0], bb[2]), 'y': round(org[1], 1)}); continue
            if f is None: f = next((f for f in cands if 0 <= g < len(f['order']) and f['tu'].get(g) != '\ufffd' and (ink(f, g) or not u.strip())), None)  # (else the character the page gives it, drawn by that glyph)
            if f is None or (ink(f, g) is None and u.strip() and len(cands) < len(fonts[sp['font']])):  # (or by a font of that name not read here)
                if u == '\ufffd': return None  # (an unknown glyph: never guessed; the text layer instead)
                chars.append({'c': u, 'bbox': bb, 'ink': (org[0], org[0]) if ISPT(u) else (bb[0], bb[2]), 'y': round(org[1], 1)}); continue  # (a glyph of a font not read: its box, a point at its origin)
            if len(f['tu'].get(g) or '') > 1 and f['tu'][g].startswith(u): owed = list(f['tu'][g][1:]); u = lig(f, g)  # (a ligature its ToUnicode names: its letter and the points it draws)
            elif u == '\ufffd' or f['tu'].get(g) == '\ufffd':
                u = named(f, g)
                if u is None: return None  # (an unknown glyph: never guessed)
            bd = ink(f, g); k = sz / f['upm']
            if bd is None and u.strip(): continue  # (a glyph that draws nothing is no letter: 2024 Paper 1's empty "וּ" beside the one drawn)
            lo, hi = (org[0] + bd[0] * k, org[0] + bd[2] * k) if bd else (bb[0], bb[2])
            chars.append({'c': u, 'bbox': bb, 'ink': (lo, hi), 'y': round(org[1], 1)})
        allc += [dict(c, size=sz, sq=sq, top=c['y'] - sp['ascender'] * sz, foot=c['y'] - sp['descender'] * sz) for c in chars]  # (its line's height as the text layer gives it, by the face's ascender and descender)
    kept = []
    for c in allc:  # (a point drawn twice on one spot, over itself, is one point: 2024 Paper 1's glossary tsere)
        mid = (c['ink'][0] + c['ink'][1]) / 2
        if ISPT(c['c'][0]) and any(o['c'] == c['c'] and abs((o['ink'][0] + o['ink'][1]) / 2 - mid) < 0.1 * c['size'] and abs(o['y'] - c['y']) < 0.5 for o in kept): continue
        kept.append(c)
    allc = kept
    bases = [c for c in allc if not ISPT(c['c'][0])]
    allc = [c for c in allc if not ISPT(c['c'][0]) or any(b['bbox'][0] - 1 <= (c['ink'][0] + c['ink'][1]) / 2 <= b['bbox'][2] + 1 and abs(b['y'] - c['y']) <= 0.25 * c['size'] for b in bases)]  # (a point shown only on a letter shown)
    out = []
    while allc:  # (one span a baseline, whatever runs drew it: a point drawn in one run may sit on a letter of the next)
        y = allc[0]['y']; tol = 0.25 * allc[0]['size']  # (a point may be set a little off its line's baseline: 2024 Paper 3's tipcha)
        run = [c for c in allc if abs(c['y'] - y) < tol]; allc = [c for c in allc if abs(c['y'] - y) >= tol]
        cuts = sorted(x for x, oy in other if abs(oy - y) < tol)  # (a glyph of another face between two Hebrew words parts them: a question paper's "from X (line 2) to: Y")
        bs = sorted((c for c in run if not ISPT(c['c'][0])), key=lambda c: -c['bbox'][2]); segs = [[]]
        for c in bs:
            if segs[-1] and any(c['bbox'][2] - 0.5 <= x <= segs[-1][-1]['bbox'][0] + 0.5 for x in cuts): segs.append([])
            segs[-1].append(c)
        if cuts:  # (and a stop at a Hebrew word's edge, on a line of another face, is that line's: "to: וְלִשְׁתּוֹת")
            for g in list(segs):
                for e in (0, -1):
                    edge = g[e]['bbox'][0] if e else g[e]['bbox'][2]  # (only with that face's glyph just beyond it)
                    if len(g) > 1 and g[e]['c'] in ':;,.()' and any(HEB(c['c']) for c in g) and any(abs(x - edge) < g[e]['size'] for x in cuts):
                        segs.insert(segs.index(g) + (e == -1), [g.pop(e)])
        if len(segs) > 1:
            span = [(min(c['bbox'][0] for c in g), max(c['bbox'][2] for c in g)) for g in segs]  # (each part's reach, its letters alone)
            for c in run:
                if ISPT(c['c'][0]):
                    mid = (c['ink'][0] + c['ink'][1]) / 2
                    segs[min(range(len(segs)), key=lambda i: 0 if span[i][0] - 1 <= mid <= span[i][1] + 1 else min(abs(mid - span[i][0]), abs(mid - span[i][1])))].append(c)
            parts = segs
        else: parts = [run]
        for run in parts:  # (laid out, a line's height as its text layer's; read whole, as drawn)
            out.append({'bbox': (min(c['bbox'][0] for c in run), min(c['top'] if LAYOUT else c['bbox'][1] for c in run), max(c['bbox'][2] for c in run), max(c['foot'] if LAYOUT else c['bbox'][3] for c in run)), 'size': max(c['size'] for c in run), 'chars': run, 'drawn': True})
    return out
def drawnText(sp):
    """a span drawn in a Hebrew face: its letters right to left by where each is set, each point on the letter its ink stands over"""
    cs = []
    for c in sp['chars']:  # (a named glyph's letter and its points one cluster)
        if len(c['c']) > 1 and not ISPT(c['c'][0]): cs.append(dict(c, c=c['c'][0], own=c['c'][1:]))
        else:
            for ch in c['c']: cs.append(dict(c, c=ch))
    base = [c for c in cs if not ISPT(c['c'])]
    lets = [b for b in base if HEB(b['c'])]
    ov = lambda a, b: min(a['bbox'][2], b['bbox'][2]) - max(a['bbox'][0], b['bbox'][0])
    keep = [b for b in base if b['c'].strip() or not any(ov(b, l) > 0.5 * (b['bbox'][2] - b['bbox'][0]) for l in lets)]  # (every drawn space a space, but one drawn over a letter: 2023 Paper 1's scheme, "וְכִ י")
    keep.sort(key=lambda b: (-b['bbox'][2], -b['bbox'][0]))
    on = {id(b): [{'c': m, 'ink': b['ink']} for m in b.get('own', '')] for b in keep}
    for c in cs:
        if not ISPT(c['c']) or not lets: continue
        lo, hi = c['ink']; mid = (lo + hi) / 2
        over = lambda l: min(hi, l['ink'][1]) - max(lo, l['ink'][0])
        if c['c'] in '\u05b9\u05c2':  # (a holam or sin dot is set at its letter's upper left, over the next letter's edge: the letter whose left edge it is at)
            l = min([l for l in lets if l['ink'][1] >= mid] or lets, key=lambda l: abs(mid - l['ink'][0]))
        elif c['c'] == '\u05c1':  # (a shin dot at its letter's upper right)
            l = min([l for l in lets if l['ink'][0] <= mid] or lets, key=lambda l: abs(mid - l['ink'][1]))
        else:
            l = max(lets, key=lambda l: (over(l), -abs(mid - (l['ink'][0] + l['ink'][1]) / 2)))  # (the letter its ink most overlaps; a vowel between two letters is settled below)
        on[id(l)].append(c)
    VOW = lambda m: '\u05b0' <= m['c'] <= '\u05bb' and m['c'] not in '\u05bd'  # (a vowel: sheva to qubuts)
    for i, b in enumerate(keep):  # (a letter given two vowels, one of them at its edge beside a letter with none: that one the neighbour's, 2023 Paper 3 "יַחְדָּו")
        vs = [m for m in on[id(b)] if VOW(m)]
        if len(vs) < 2 or not HEB(b['c']): continue
        for j in (i - 1, i + 1):
            if 0 <= j < len(keep) and HEB(keep[j]['c']) and not any(VOW(m) for m in on[id(keep[j])]) and not ('\u05bc' in keep[j]['c'] or len(keep[j]['c']) > 1 and any('\u05b0' <= ch <= '\u05bb' for ch in keep[j]['c'][1:])):
                edge = b['bbox'][2] if j < i else b['bbox'][0]
                m = min(vs, key=lambda m: abs((m['ink'][0] + m['ink'][1]) / 2 - edge)); on[id(b)].remove(m); on[id(keep[j])].append(m); break
    for i, b in enumerate(keep):  # (Jerusalem's hiriq, drawn under its final mem, on the lamed before it, one way for every booklet: "יְרוּשָׁלִַם", "יְרוּשָׁלִָם")
        hq = [m for m in on[id(b)] if m['c'] == '\u05b4']
        if b['c'] == '\u05dd' and hq and i and HEB(keep[i - 1]['c']): on[id(b)].remove(hq[0]); on[id(keep[i - 1])].append(hq[0])
    out, prev = '', None
    for b in keep:  # (a gap the page leaves undrawn between two glyphs a space, as the text layer gives it)
        if prev is not None and prev['bbox'][0] - b['bbox'][2] > 0.2 * b.get('size', sp['size']) and b['c'].strip() and prev['c'].strip(): out += ' '
        out += b['c'] + ''.join(dict.fromkeys(m['c'] for m in sorted(on[id(b)], key=lambda m: -(m['ink'][0] + m['ink'][1])))); prev = b  # (its points right to left, as read)
    return out
# (without fontTools: the text layer, its order mended where it is not the page's, and the faces' ligatures by their stored stand-ins)
GLYPH0 = {'\u0101': '\u05dc\u05b9', '\u0100': '\u05da\u05b8', '\u00ff': '\u05da\u05b0', '\u00fe': '\u05d5\u05b9', '\u00e5': '\u05d5\u05bc', '\u016c': '\u05b1\u05bd'}
# (the face's other ligatures, seen drawn: Ā final kaf with qamats, ÿ with sheva, þ vav with holam, å vav with dagesh, Ŭ a hataf segol; only in that face)
def storedText(sp):
    GLYPH = GLYPH0 if 'Taamey' in sp.get('font', '') or sp.get('font', '').split('-')[0] == 'David' else {}
    cs = [c for c in sp['chars'] if c['c'] != '\ufffd']
    if HEB(''.join(c['c'] for c in cs)): cs = [c for c in cs if c['c'] != ' ' or c['bbox'][2] - c['bbox'][0] > 0.3]  # (a space of no width inside a word is no gap: 2022 Paper 3's scheme, "לְב לְת ִּ֣י", "לְ קַ דֵּ ש")
    t = ''.join(c['c'] for c in cs)
    if HEB(t) or any(c['c'] in GLYPH for c in cs):
        base = [c for c in cs if not ISPT(c['c'])]
        if not re.search('[A-Za-z]', t) and any(b['bbox'][2] > a['bbox'][2] + 0.5 for a, b in zip(base, base[1:])):  # (a span holding English too is stored in reading order: 2024 Paper 3's scheme, "A fusion of מר וזח 'bitter and upset'")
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

def spanText(sp):
    return drawnText(sp) if sp.get('drawn') else storedText(sp)

DOC = pymupdf.open(sys.argv[1])
for pg in DOC:
    spans = [s for b in pg.get_text('rawdict')['blocks'] for l in b.get('lines', []) for s in l['spans'] if s['chars']]
    hand = drawn(DOC, pg)  # (a Hebrew face's spans from its drawn glyphs, the text layer's own copies of them out)
    if hand: spans = [s for s in spans if 'David' not in s.get('font', '')] + hand
    if LAYOUT:  # (a span of English holding a gap wider than a letter and a half is two spans, at their columns: 2025 Paper 3's scheme, "02.2   a profession" stored as one span)
        cut = []
        for sp in spans:
            cs = sp['chars']; w = sorted(c['bbox'][2] - c['bbox'][0] for c in cs if c['c'].strip())
            at = [i for i, c in enumerate(cs) if 0 < i < len(cs) - 1 and not c['c'].strip() and w and cs[i + 1]['bbox'][0] - cs[i - 1]['bbox'][2] > 1.5 * w[len(w) // 2]] if not sp.get('drawn') and not HEB(''.join(c['c'] for c in cs)) else []
            for a, b in zip([0] + [i + 1 for i in at], at + [len(cs)]):
                part = cs[a:b]
                if part: cut.append(dict(sp, chars=part, bbox=(part[0]['bbox'][0], sp['bbox'][1], part[-1]['bbox'][2], sp['bbox'][3])))
        spans = cut
    base = lambda s: s['origin'][1] if 'origin' in s else max(c['y'] for c in s['chars']) if s.get('drawn') else (s['bbox'][1] + s['bbox'][3]) / 2
    spans = [(s['bbox'], spanText(s), s['size'], base(s)) for s in spans]  # (laid out, a span's line is its baseline: 2206 Paper 3's "0 1 . 3", its "3" set taller, read a line below)
    spans = [s for s in spans if s[1].strip()]
    spans.sort(key=lambda s: (s[0][1] + s[0][3]) / 2)
    ws = sorted((s[0][2] - s[0][0]) / len(s[1]) for s in spans if len(s[1]) > 2 and not HEB(s[1]))
    CW = [ws[len(ws) // 2] if ws else 5.0]  # (a column: the page's median Latin character's width)
    X0 = min((s[0][0] for s in spans), default=0)  # (the page's leftmost text its first column, as pdftotext sets it)
    lines = []
    if LAYOUT: spans = sorted((s for s in spans if s[1].strip() != '_'), key=lambda s: s[3])  # (a lone underscore, an answer line's stub, is no text: 2024 Paper 1's "0 2 . 1 _ 0" on one baseline)
    for s in spans:
        cy = s[3] if LAYOUT else (s[0][1] + s[0][3]) / 2
        if lines and abs(lines[-1][0] - cy) <= (max(1.5, s[2] * 0.4) if LAYOUT else max(3, s[2] * 0.45)):  # (by position, a line is one baseline: a margin's word beside it is its own)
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
            for x0, x1, t in laid(ss):
                col = int(round((x0 - X0) / cw))
                pad = col - len(line)
                tight = line and pad <= 2 and (t[:1] in '.,;:?!)]' or line[-1:] in '([') and pad < 1.5  # (a stop or bracket against its word)
                line += ('' if tight else ' ' * (pad if not line or pad >= 2 else 1)) + t  # (a word's own gap one space, as the text has it; a column's gap kept, two columns or more: a scheme's "02.4a   To answer")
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
