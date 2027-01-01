# @family. — tools/pdf-glyph-fonts.py EACH PRIVATE-USE CHARACTER OF A PDF AND THE FONTS IT IS SET IN (tools/lib/pdf-glyphs.js): one JSON line,
# {"f0e0": ["Wingdings-Regular"], ...}, read by PyMuPDF, every page. A character set in two fonts lists both.
import json, sys
import pymupdf
out = {}
doc = pymupdf.open(sys.argv[1])
for page in doc:
    for b in page.get_text('rawdict').get('blocks', []):
        for l in b.get('lines', []):
            for s in l.get('spans', []):
                f = s.get('font', '')
                for ch in s.get('chars', []):
                    c = ord(ch.get('c', ' ') or ' ')
                    if 0xE000 <= c <= 0xF8FF:
                        out.setdefault('%04x' % c, set()).add(f)
print(json.dumps({k: sorted(v) for k, v in out.items()}))
