#!/usr/bin/env python3
"""@family. -- tools/paper-redraw-fixture.py A MADE-UP PAPER FOR tools/paper-redraw.js (no board's paper in the repository): one page laid out
as an exam page is -- question numbers at the margin, a ruled grid with numbered axes drawn as vector lines, four choices side by side as
stacked fractions with their bars, a ruled table of two rows, a line-art grid held as a picture (as AQA holds its diagrams), and a
photograph (noise) -- and the facts the check holds the redrawing to, as JSON on stdout.
  python3 tools/paper-redraw-fixture.py <out.pdf>"""
import json, random, sys
import fitz

out = sys.argv[1]
doc = fitz.open(); pg = doc.new_page(width=595, height=842); F = {}
T = lambda x, y, t, s=11: pg.insert_text((x, y), t, fontsize=s, fontname='helv')
# 1: a grid, 10 by 8 squares of 20 pt, its axes numbered
T(46, 90, '1'); T(99, 90, 'Plot the point (3, 4) on the grid.')
x0, y0, sq = 140, 110, 20
for i in range(11): pg.draw_line((x0 + i * sq, y0), (x0 + i * sq, y0 + 8 * sq), color=(0, 0, 0), width=0.5)
for j in range(9): pg.draw_line((x0, y0 + j * sq), (x0 + 10 * sq, y0 + j * sq), color=(0, 0, 0), width=0.5)
for i in range(11): T(x0 + i * sq - 3, y0 + 8 * sq + 12, str(i), 8)
for j in range(1, 9): T(x0 - 12, y0 + (8 - j) * sq + 3, str(j), 8)
F['grid'] = {'q': 1, 'x0': x0, 'y0': y0, 'sq': sq, 'nx': 10, 'ny': 8}
# 2: four choices side by side, each a stacked fraction with its bar
T(46, 320, '2'); T(99, 320, 'Circle the fraction equal to one third.')
ch = [('1', '9'), ('4', '3'), ('2', '6'), ('7', '9')]; F['choices'] = {'q': 2, 'opts': []}
for k, (a, b) in enumerate(ch):
    cx = 170 + 95 * k; T(cx - 3, 352, a); T(cx - 3, 368, b); pg.draw_line((cx - 5, 356), (cx + 5, 356), color=(0, 0, 0), width=0.5)
    F['choices']['opts'].append({'top': a, 'bottom': b, 'x': cx - 3, 'bar': 356})
# 3: a ruled table of two rows
T(46, 420, '3'); T(99, 420, 'Here are the marks of some students.')
rows = [['Mark', '10', '20', '30', '40'], ['Frequency', '4', '9', '12', '5']]
for r in range(3): pg.draw_line((100, 435 + r * 22), (480, 435 + r * 22), color=(0, 0, 0), width=0.5)
for c, xx in enumerate([100, 190, 260, 330, 400, 480]): pg.draw_line((xx, 435), (xx, 479), color=(0, 0, 0), width=0.5)
for r, row in enumerate(rows):
    for c, t in enumerate(row): T([105, 200, 270, 340, 410][c], 450 + r * 22, t)
F['table'] = {'q': 3, 'rows': rows}
# 4: a grid held as a picture (line art, as AQA holds its figures): drawn on a page of its own, rendered, and placed as an image
T(46, 520, '4'); T(99, 520, 'Reflect the shape in the y-axis.')
tmp = fitz.open(); tp = tmp.new_page(width=220, height=180)
for i in range(9): tp.draw_line((20 + i * 20, 10), (20 + i * 20, 150), color=(0, 0, 0), width=0.8)
for j in range(8): tp.draw_line((20, 10 + j * 20), (180, 10 + j * 20), color=(0, 0, 0), width=0.8)
for i in range(0, 9, 2): tp.insert_text((17 + i * 20, 168), str(i), fontsize=12, fontname='helv')
pix = tp.get_pixmap(matrix=fitz.Matrix(3, 3), colorspace=fitz.csGRAY)
pg.insert_image(fitz.Rect(150, 540, 370, 720), stream=pix.tobytes('png'))
F['traced'] = {'q': 4, 'vertical': 9, 'level': 8, 'labels': ['0', '2', '4', '6', '8']}
# 5: a photograph (noise: its greys spread over every shade): kept as the picture
T(46, 745, '5'); T(99, 745, 'Here is a photograph of a river.')
random.seed(5); W, H = 120, 50
noise = fitz.Pixmap(fitz.csGRAY, fitz.IRect(0, 0, W, H), False)
for yy in range(H):
    for xx in range(W): noise.set_pixel(xx, yy, (random.randint(20, 220),))
pg.insert_image(fitz.Rect(150, 755, 390, 805), stream=noise.tobytes('png'))
F['photo'] = {'q': 5}
doc.save(out)
print(json.dumps(F))
