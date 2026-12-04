#!/usr/bin/env python3
# @family. — tools/english-underlines.py THE GLOSSARY'S UNDERLINES (30 Nov). The English glossary marks the word an example is about by
# UNDERLINING it, which a PDF's text does not carry: the underline is a drawn line. This reads the drawn lines of the glossary pages of the
# KS3 English programme of study (the PDF the manifest names for english-nc-ks3; Crown copyright, Open Government Licence v3.0) with PyMuPDF
# and writes, per example sentence of the Example column, its glossary term, the sentence and the words drawn over:
#   data/settings/curriculum/uk/sources/english-glossary-examples.tsv   term <TAB> sentence <TAB> underlined words (space-separated, in order)
# An example under a "Not …:" or "Contrast:" line is a counter-example and left out; a bracketed comment is not part of a sentence.
# Like the pdf-text card (node tools/gen.js), it runs only when the source is fetched again (`python3 tools/english-underlines.py <pdf>`); the build
# reads the stored file (tools/english-words.js).
import sys, re
import pymupdf

OUT = 'data/settings/curriculum/uk/sources/english-glossary-examples.tsv'

def main(pdf):
    d = pymupdf.open(pdf)
    rows, term = [], None
    on = False
    for p in d:
        text = p.get_text()
        if 'Glossary for the programmes of study' in text: on = True
        if not on: continue
        lines = []
        for dr in p.get_drawings():
            for it in dr['items']:
                if it[0] == 'l' and abs(it[1].y - it[2].y) < 1 and abs(it[2].x - it[1].x) > 3: lines.append((min(it[1].x, it[2].x), max(it[1].x, it[2].x), it[1].y))
                elif it[0] == 're' and it[1].height < 2 and it[1].width > 3: lines.append((it[1].x0, it[1].x1, it[1].y1))
        words = p.get_text('words')  # x0 y0 x1 y1 word block line n
        under = lambda w: any(w[0] < x1 - 1 and w[2] > x0 + 1 and abs(y - w[3]) < 4 for x0, x1, y in lines)
        # the Term column (bold, left) names the term; the Example column (x >= 350) holds its examples
        spans = []
        for b in p.get_text('dict')['blocks']:
            for l in b.get('lines', []):
                for s in l['spans']:
                    if s['text'].strip(): spans.append(s)
        terms = sorted([(s['bbox'][1], s['text'].strip()) for s in spans if s['bbox'][0] < 100 and s['bbox'][1] > 60 and s['flags'] & 16 and s['text'].strip() not in ('Term',)])
        ex = sorted([w for w in words if w[0] >= 350], key=lambda w: (round(w[3]), w[0]))
        cur, neg = None, False
        for w in ex:
            t = [x for x in terms if x[0] <= w[1] + 3]
            tm = t[-1][1] if t else term
            if cur is None or cur['term'] != tm:
                if cur: rows.append(cur)
                cur = {'term': tm, 'words': [], 'under': []}
                neg = False
            if w[4] == 'Not' or w[4] == 'Contrast:': neg = True
            cur['neg'] = neg
            if w[4].endswith(']'): cur['words'], cur['under'] = [], []; continue
            cur['words'].append(w[4])
            if under(w): cur['under'].append(w[4])
            if re.search(r'[.!?][\]’”]?$', w[4]) or w[4].startswith('['):
                rows.append(cur); cur = {'term': tm, 'words': [], 'under': [], 'neg': neg}
        if cur and cur['words']: rows.append(cur)
        if terms: term = terms[-1][1]
    out = []
    for r in rows:
        s = ' '.join(r['words']).strip()
        s = re.sub(r'^.*?(Not [a-z -]+|Contrast):\s*', '', s).strip()
        if r['under'] and s and not s.startswith('[') and not r.get('neg') and re.match(r'^[A-Z]', s):
            out.append('\t'.join([r['term'], s, ' '.join(r['under'])]))
    open(OUT, 'w').write('\n'.join(out) + '\n')
    print('english-underlines: %d underlined examples -> %s' % (len(out), OUT))

if __name__ == '__main__':
    main(sys.argv[1])
