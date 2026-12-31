#!/usr/bin/env python3
"""@family. tools/circled.py THE ANSWERS A MARK SCHEME CIRCLES (STA KS2 2008 Reading: "hot  cold  wet  mild", the right one ringed in the
drawing, its text no different from the others). Prints JSON [{"q": "1", "text": "hot", "page": 9}] for each ring: a stroked, unfilled
path made only of curves (an ellipse) around words, read with the question number set at the left nearest above it on its page.
Read from the PDF's own drawing, never guessed. tools/gen/paper-pdfs.js circledOf; tools/checks/ms-circled.js"""
import json, re, sys
import pymupdf

NUM = re.compile(r'^(\d{1,2})\.?$')


def rings(page):
    out = []
    for d in page.get_drawings():
        kinds = [i[0] for i in d['items']]
        if d.get('fill') is None and d.get('color') is not None and len(kinds) >= 4 and all(k == 'c' for k in kinds):
            out.append(d['rect'])
    return out


def read(path):
    doc, found = pymupdf.open(path), []
    for pno, page in enumerate(doc):
        R = rings(page)
        if not R:
            continue
        words = page.get_text('words')
        nums = [w for w in words if NUM.match(w[4])]
        for r in R:
            inside = [w for w in words if r.x0 <= (w[0] + w[2]) / 2 <= r.x1 and r.y0 <= (w[1] + w[3]) / 2 <= r.y1]
            if not inside:
                continue
            inside.sort(key=lambda w: (round(w[1]), w[0]))
            above = [w for w in nums if w[3] <= r.y0 + 2 and w[2] <= r.x0 + 4]
            if not above:
                continue
            q = max(above, key=lambda w: (w[1], -w[0]))
            found.append({'q': NUM.match(q[4]).group(1), 'text': ' '.join(w[4] for w in inside), 'page': pno + 1})
    return found


if __name__ == '__main__':
    print(json.dumps(read(sys.argv[1])))
