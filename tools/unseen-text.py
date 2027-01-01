"""Words the page never shows: text pdftotext reads that PyMuPDF's default reading leaves out (clipped away, as a draft's
furniture under a clip path: AQA 7367 June 2025 2's "7367.2 G4007 QP draft" on its pages' foot, read into question 8a) (its clip path,
MuPDF's TEXT_CLIP: a character outside the clip is never drawn). A copy of the PDF without them is written to OUT; nothing is written when there are none.
Usage: python3 unseen-text.py IN OUT   (prints the count of characters taken out, and each page's as page<TAB>count)"""
import sys
import pymupdf as fitz

ALL = fitz.TEXTFLAGS_WORDS & ~fitz.TEXT_MEDIABOX_CLIP


def chars(page, flags):
    return [(c['c'], fitz.Rect(c['bbox'])) for b in page.get_text('rawdict', flags=flags)['blocks'] for l in b.get('lines', ())
            for s in l['spans'] for c in s['chars'] if c['c'].strip()]


def unseen(page):
    """the characters drawn outside their clip, each by the centre of its box"""
    key = lambda c: (c[0], round(c[1].x0, 1), round(c[1].y0, 1))
    shown = {key(c) for c in chars(page, ALL | fitz.TEXT_CLIP)}
    return [c for c in chars(page, ALL) if key(c) not in shown]


def blocks(stream):
    """each BT ... ET text object of a content stream, as (start, end) byte offsets; a string's bytes are never read as operators"""
    out, i, n, at, depth = [], 0, len(stream), None, 0
    while i < n:
        ch = stream[i:i + 1]
        if ch == b'(':
            depth, i = 1, i + 1
            while i < n and depth:
                c = stream[i:i + 1]
                if c == b'\\': i += 1
                elif c == b'(': depth += 1
                elif c == b')': depth -= 1
                i += 1
            continue
        if ch == b'<' and stream[i + 1:i + 2] != b'<':
            j = stream.find(b'>', i)
            i = n if j < 0 else j + 1
            continue
        if ch == b'%':
            j = stream.find(b'\n', i)
            i = n if j < 0 else j
            continue
        word = stream[i:i + 2]
        edge = lambda k: k < 0 or k >= n or stream[k:k + 1] in b' \t\r\n\f\x00/[]()<>{}%'
        if word in (b'BT', b'ET') and edge(i - 1) and edge(i + 2):
            if word == b'BT': at = i
            elif at is not None: out.append((at, i + 2)); at = None
            i += 2
            continue
        i += 1
    return out


def sees(page):
    key = lambda c: (c[0], round(c[1].x0, 1), round(c[1].y0, 1))
    return sorted(key(c) for c in chars(page, ALL | fitz.TEXT_CLIP)), len(chars(page, ALL))


def main(src, out):
    """each text object whose going leaves every shown character where it was and takes an unseen one away goes; an object
    that also draws a shown character stays, so a word the page shows is never lost (a redaction by box takes the shown word
    printed over it: AQA 7367 June 2025 2 8a's "The graph of")"""
    d = fitz.open(src)
    gone = []
    for p in d:
        if not unseen(p):
            continue
        if len(p.get_contents()) != 1:
            p.clean_contents()
        xref = p.get_contents()[0]
        base = d.xref_stream(xref)
        shown, every = sees(p)
        drop = []
        for a, b in blocks(base):
            d.update_stream(xref, base[:a] + base[b:])
            s, e = sees(p)
            if s == shown and e < every:
                drop.append((a, b))
        kept = bytearray(base)
        for a, b in reversed(drop):
            kept[a:b] = b''
        d.update_stream(xref, bytes(kept))
        s, e = sees(p)
        if s != shown:
            d.update_stream(xref, base)
            continue
        if e < every:
            gone.append((p.number + 1, every - e))
    print(sum(g for _, g in gone))
    for n, g in gone:
        print('%d\t%d' % (n, g))
    if gone:
        d.save(out, garbage=0)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
