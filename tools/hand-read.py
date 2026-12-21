#!/usr/bin/env python3
"""@family. -- tools/hand-read.py THE HANDWRITTEN ANSWER SHEET, READ TWICE (owner, 8 Dec; data/settings/sources.json `solutions.read: "handwritten"`).
A worksheet's answers that are the sheet itself with the answers written in by hand (1st Class Maths, Corbettmaths): each page drawn,
its answer lines found (a row of dots on the right of the page) and checked against the sheet's own (the same pages, the lines
where the sheet has them), each question's number taken from the sheet's text at its left margin, and the ink just above
each answer line read by tesseract twice, each time from a different preprocessing (A: the crop at a plain threshold, one line; B: the crop
enlarged, smoothed and thresholded again, one word), and, where it is installed, once more by a second, independent open-source reader
made for handwriting (TrOCR, microsoft/trocr-base-handwritten; owner: "a stronger open-source handwriting reader is approved, trusted only
if it is never wrong on a gold set"). What is read is only a candidate key: tools/lib/mark-import.js handKey takes it only where it agrees
with the question's own computed key, or (trust "engines") where the two different engines read the same number.
  python3 tools/hand-read.py <answers.pdf> <sheet.pdf>   ->  {"v": 2, "lines": [{"q": 3, "k": 0, "page": 2, "reads": ["-3", "-3", "-3"], "specks": 0}, ...]}
`specks` counts the small marks standing apart in the ink (a decimal point written as a dot): handKey takes no twice-alike read beside one.
k is the answer line's place within its question (part a, b, ...). Needs pdftoppm and tesseract."""
import json, os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter, ImageOps

DPI = 200
DARK = 150


ENV = dict(os.environ, OMP_THREAD_LIMIT='1')  # (tesseract's threads only slow a small crop down)


def tess(img, psm, d):
    f = os.path.join(d, 'c.png'); img.save(f)
    r = subprocess.run(['tesseract', f, '-', '--psm', str(psm)], capture_output=True, text=True, env=ENV)
    return re.sub(r'\s+', ' ', r.stdout).strip()


def numbers(sheet, first):
    """the question numbers the sheet itself prints at its left margin (its text layer, pdftotext -bbox), page by page: [[(y, n)]], y a share
    of the page's height, from the first page with answer lines (a cover's numbered guidance is no question); a number counts only where it follows the last one kept (1, 2, 3 ...): a stray digit in the margin is no question"""
    html = SHEET_BBOX  # the sheet's words with positions, read by the one PDF-to-text path (tools/lib/pdf-text.js) and given on stdin
    pages, last = [], None
    for i, pg in enumerate(re.findall(r'<page width="([\d.]+)" height="([\d.]+)">([\s\S]*?)</page>', html)):
        W, H = float(pg[0]), float(pg[1]); keep = []
        if i < first: pages.append(keep); continue
        for x, y, t in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)"[^>]*>([^<]*)</word>', pg[2]):
            m = re.fullmatch(r'(\d{1,2})\.?', t.strip())
            if not m or float(x) > 0.12 * W: continue
            n = int(m.group(1))
            if (last is None and n <= 3) or (last is not None and n in (last + 1, last + 2)): keep.append((float(y) / H, n)); last = n
        pages.append(keep)
    return pages


def page_images(pdf, d, tag):
    """each page drawn, as ink (what is dark, or strongly coloured: an answer in pink ink is light in grey) black on white"""
    subprocess.run(['pdftoppm', '-r', str(DPI), '-png', pdf, os.path.join(d, tag)], check=True)
    for f in sorted(f for f in os.listdir(d) if f.startswith(tag + '-')):
        c = np.array(Image.open(os.path.join(d, f)).convert('RGB')).astype(int)
        yield np.where((c.mean(2) < DARK) | (c.max(2) - c.min(2) > 90), 0, 255).astype('uint8')


def dot_lines(g):
    """the answer lines: thin bands on the right of the page made of many short dark runs (a dotted line), [(y0, y1, x0, x1)]; a line of
    print is as many short runs but tall, so a band more than 6 rows high is no answer line"""
    H, W = g.shape; L = int(0.4 * W); d = (g[:, L:] < DARK).astype(np.int8)
    starts = (np.diff(np.concatenate([np.zeros((H, 1), np.int8), d], 1), axis=1) == 1).sum(1); dark = d.sum(1)
    hit = (starts >= 25) & (dark <= 6 * np.maximum(starts, 1))
    out = []
    for y in np.flatnonzero(hit):
        xs = np.flatnonzero(d[y]); a, b = L + int(xs[0]), L + int(xs[-1])
        if out and y - out[-1][1] <= 2: out[-1] = (out[-1][0], int(y), min(out[-1][2], a), max(out[-1][3], b))
        else: out.append((int(y), int(y), a, b))
    # (and the rows just below it are clear: under a line of print, more print)
    return [o for o in out if o[1] - o[0] <= 6 and o[3] - o[2] > 0.12 * W and (g[o[1] + 3:o[1] + 7, o[2]:o[3]] < DARK).mean() < 0.1]


def ink_above(g, line, prev_y):
    """the ink just above an answer line, cut tight; None when there is none"""
    y0, y1, x0, x1 = line; H, W = g.shape
    top = max(prev_y + 4, y0 - int(0.055 * H)); c = g[top:y0 - 2, x0 + 2:min(W, x1 + 10)]  # (from the dots' own start: the printed "x =" before them is left out)
    d = c < DARK
    if d.sum() < 40: return None
    ys, xs = np.flatnonzero(d.any(1)), np.flatnonzero(d.any(0))
    return c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def specks(ink):
    """how many small marks stand apart in the ink (a decimal point written as a dot, "6·5"): a read that drops one is not the number written"""
    d = ink < DARK; H, W = d.shape; seen = np.zeros_like(d); n = 0
    for y0, x0 in zip(*np.nonzero(d)):
        if seen[y0, x0]: continue
        st = [(y0, x0)]; seen[y0, x0] = True; size = 0; ys = []
        while st:
            y, x = st.pop(); size += 1; ys.append(y)
            for yy in range(max(0, y - 1), min(H, y + 2)):
                for xx in range(max(0, x - 1), min(W, x + 2)):
                    if d[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; st.append((yy, xx))
        if size < 0.02 * H * H and min(ys) > 0.15 * H: n += 1  # (small, and not a mark at the very top: a stray of the line above)
    return n


def reads(ink, d):
    a = ImageOps.expand(Image.fromarray(np.where(ink < DARK, 0, 255).astype('uint8')), 20, 255)
    b = Image.fromarray(ink).resize((ink.shape[1] * 3, ink.shape[0] * 3), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.5))
    b = ImageOps.expand(b.point(lambda p: 0 if p < 180 else 255), 40, 255)
    return [tess(a, 7, d), tess(b, 8, d)]


TROCR = 'microsoft/trocr-base-handwritten'


def trocr(inks):
    """each crop read by the handwriting engine, in batches; [] where it is not installed (the reads are then tesseract's two only)"""
    try:
        import warnings; warnings.filterwarnings('ignore')
        from transformers import TrOCRProcessor, VisionEncoderDecoderModel
        from transformers.utils import logging as tl; tl.set_verbosity_error()
        import torch; torch.set_num_threads(max(1, os.cpu_count() or 1))
    except Exception:
        return []
    p = TrOCRProcessor.from_pretrained(TROCR); m = VisionEncoderDecoderModel.from_pretrained(TROCR); m.eval(); out = []
    ims = [ImageOps.expand(Image.fromarray(np.where(i < DARK, 0, 255).astype('uint8')).convert('RGB'), 12, (255, 255, 255)) for i in inks]
    with torch.no_grad():
        for b in range(0, len(ims), 16):
            ids = m.generate(p(images=ims[b:b + 16], return_tensors='pt').pixel_values, max_new_tokens=24, num_beams=1)
            out += [re.sub(r'\s+', ' ', t).strip() for t in p.batch_decode(ids, skip_special_tokens=True)]
    return out


def main(pdf, sheet):
    """the answers are read only where their pages are the sheet's own (as many pages, each answer line where the sheet has it): the
    question numbers come from the sheet's text, so a scan of another printing of the sheet gives no reads where it differs"""
    lines, inks = [], []
    with tempfile.TemporaryDirectory() as d:
        mine = [dot_lines(g) + [g.shape[0]] for g in page_images(sheet, d, 'qp')]
        nums = numbers(sheet, next((i for i, m in enumerate(mine) if len(m) > 1), len(mine)))  # (from the first page with answer lines)
        theirs = list(page_images(pdf, d, 'hw'))
        if len(mine) != len(theirs) or len(nums) != len(theirs):
            print(json.dumps({'lines': [], 'why': 'the answers have %d pages, the sheet %d' % (len(theirs), len(mine))})); return
        first = next((i for i, m in enumerate(mine) if len(m) > 1), len(mine))
        q = None; k = 0
        for i, g in enumerate(theirs):
            if i < first: continue  # (a cover: its name line is no answer)
            ours, H, h = mine[i][:-1], mine[i][-1], g.shape[0]; got = dot_lines(g); prev = 0
            # the sheet's own answer lines give the structure; the scan's line at the same place (within 2% of the page) gives the ink, and
            # a line of the sheet the scan has not at its place is read as nothing (its question then takes no key from here)
            for line in ours:
                above = [n for y, n in nums[i] if y < line[0] / H]
                if above and above[-1] != q: q, k = above[-1], 0
                at = [o for o in got if abs(o[0] / h - line[0] / H) <= 0.02]
                if q is None: continue
                ink = ink_above(g, at[0], prev) if len(at) == 1 else None
                if len(at) == 1: prev = at[0][1]
                lines.append({'q': q, 'k': k, 'page': i + 1, 'reads': reads(ink, d) if ink is not None else ['', ''], 'specks': specks(ink) if ink is not None else 0}); k += 1
                inks.append((len(lines) - 1, ink))
        got = trocr([i for _, i in inks if i is not None]) if any(i is not None for _, i in inks) else []
        it = iter(got)
        for n, i in inks:
            if got: lines[n]['reads'].append(next(it) if i is not None else '')
            if CROPS and i is not None: Image.fromarray(i).save(os.path.join(CROPS, '%d-%d.png' % (lines[n]['q'], lines[n]['k'])))
    print(json.dumps({'v': 2, 'lines': lines}))


SHEET_BBOX = ''
CROPS = os.environ.get('HAND_CROPS')  # (a gold set's crops, kept apart, only where asked: tools/checks never need them)
if __name__ == '__main__':
    SHEET_BBOX = sys.stdin.read()  # pdftotext -bbox of the sheet (tools/lib/mark-import.js handLines)
    main(sys.argv[1], sys.argv[2])
