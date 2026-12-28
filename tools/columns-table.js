#!/usr/bin/env node
/* @family. — tools/columns-table.js A TABLE IN A COLUMNS PAPER IS READ AS A TABLE OR ITS QUESTION WITHHELD (owner, 26 Dec: ENEM 2024 136 and
   173, 2023 144 and OBMEP came as a cut of the table's shaded column and loose rows "30 / 50 / 100"). A made-up paper in two columns, drawn
   here with pymupdf, read by tools/columns-paper.py: question 1's ruled table comes as its rows, cells three spaces apart (the site's own table
   form, tools/gen/paper-pdfs.js wordsHtml), with no picture of it and no loose number; question 2's table, its heading across two columns, is
   not read sure and is cut whole as a picture (27 Dec: never its question withheld for it); question 3, a picture, stays a picture; question 4, a scheme drawn in strokes alone (walk, 28 Dec: ENEM 2023 Q159's arrows and dashed
   depths, strokes with no area, dropped and its labels loose), is one figure. `--plants`: each rule taken out of the reader is caught. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'tools/columns-paper.py');
const PLANTS = {
  found: ["            tabs = tables_in(page, c['rect'], band)", '            tabs = []'],
  sure: ['out.append((b, lines if sure else None))', 'out.append((b, lines))'],
  picture: ["mb = [t for t, tl in tabs if not tl]", 'mb = []'],
  loose: ["rows = [r for r in rows if not inT((r[2] + r[3]) / 2, (r[0] + r[1]) / 2)]", 'rows = rows'],
  stroke: ["out.append(pymupdf.Rect(r.x0 - w, r.y0 - w, r.x1 + w, r.y1 + w) if r.width < 1 or r.height < 1 else pymupdf.Rect(r))", 'out.append(pymupdf.Rect(r))']
};
const MAKE = `
import sys, pymupdf
doc = pymupdf.open(); p = doc.new_page(width=595, height=842)
def t(x, y, s): p.insert_text((x, y), s, fontsize=10)
def h(x0, x1, y): p.draw_line((x0, y), (x1, y), width=0.5)
def v(x, y0, y1): p.draw_line((x, y0), (x, y1), width=0.5)
t(40, 80, '1. A tabela mostra o custo.')
for y in (100, 125, 150, 175): h(40, 260, y)
for x in (40, 150, 260): v(x, 100, 175)
for i, (a, b) in enumerate([('Quantidade', 'Custo'), ('30', '1 050,00'), ('50', '1 650,00')]): t(50, 117 + 25 * i, a); t(160, 117 + 25 * i, b)
t(40, 195, 'Qual o custo de 80?'); t(40, 215, '(A) 2 400'); t(40, 230, '(B) 2 520')
t(40, 270, '2. O quadro mostra os precos.')
for y in (290, 315, 340, 365): h(40, 260, y)
for x in (40, 110): v(x, 290, 365)
for x in (185, 260): v(x, 315, 365)
v(260, 290, 315); t(130, 307, 'Precos dos componentes')
for i, (a, b, c) in enumerate([('Loja', 'X', 'Y'), ('I', '3,00', '1,00')]): t(50, 332 + 25 * i, a); t(130, 332 + 25 * i, b); t(200, 332 + 25 * i, c)
t(40, 385, '(A) I'); t(40, 400, '(B) II')
t(40, 440, '3. Veja a figura.')
p.draw_circle((120, 500), 30, width=1); p.draw_line((90, 500), (150, 500), width=1)
t(40, 560, '(A) 1'); t(40, 575, '(B) 2')
t(40, 620, '4. O esquema mostra a luz.')
for y, lab in ((650, '0 m'), (690, '1 m'), (730, '2 m')):
    t(64, y + 3, lab); p.draw_line((82, y), (200, y), width=1, dashes='[4 2] 0' if y > 650 else None)
    for x in (100, 140, 180): p.draw_line((x, y + 3), (x, y + 36), width=1)
t(40, 790, '(A) 1'); t(40, 805, '(B) 2')
t(310, 80, 'fim')
doc.save(sys.argv[1])
`;
function check(plant) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'coltab-')), pdf = path.join(tmp, 'p.pdf'), lay = path.join(tmp, 'l.json'), py = path.join(tmp, 'columns-paper.py');
  let src = fs.readFileSync(SRC, 'utf8');
  if (plant) { const [a, b] = PLANTS[plant]; if (!src.includes(a)) return ['plant ' + plant + ' did not apply']; src = src.replace(a, b); }
  fs.writeFileSync(py, src); fs.writeFileSync(path.join(tmp, 'make.py'), MAKE);
  fs.writeFileSync(lay, JSON.stringify({ layout: 'columns', columns: 2, start: '^(\\d{1,2})\\.(?:\\s|$)' }));
  const m = spawnSync('python3', [path.join(tmp, 'make.py'), pdf], { encoding: 'utf8' });
  if (m.status) return ['the made-up paper was not drawn: ' + m.stderr];
  const r = spawnSync('python3', [py, pdf, lay], { encoding: 'utf8', maxBuffer: Infinity });
  fs.rmSync(tmp, { recursive: true, force: true });
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the made-up paper was not read: ' + String(r.stderr)]; }
  const Q = n => o.questions.find(q => q.q === n) || { lines: [], withheld: [], figs: 0 }, out = [];
  const want = ['Quantidade   Custo', '30   1 050,00', '50   1 650,00'], q1 = Q(1);
  if (want.some(w => !q1.lines.includes(w))) out.push('question 1\'s ruled table not read as its rows: ' + JSON.stringify(q1.lines));
  if (q1.figs || q1.lines.some(l => /^(30|50|1 050,00)$/.test(l))) out.push('question 1\'s table cut as a picture or its numbers loose: ' + JSON.stringify(q1.lines));
  if (q1.withheld.length) out.push('question 1 withheld: ' + q1.withheld.join('; '));
  if (Q(2).figs !== 1 || Q(2).withheld.length || Q(2).lines.some(l => /Precos dos|^I$|3,00/.test(l))) out.push('question 2\'s table, its heading across two columns, not cut whole as a picture (never withheld, never loose words): ' + JSON.stringify(Q(2)));
  if (Q(3).figs !== 1 || Q(3).lines.some(l => /   /.test(l))) out.push('question 3\'s picture not kept a picture: ' + JSON.stringify(Q(3)));
  if (Q(4).figs !== 1 || Q(4).lines.some(l => /^\d m$/.test(l))) out.push('question 4\'s scheme drawn in strokes (its arrows, its dashed depths) not cut as one figure with its labels: ' + JSON.stringify(Q(4)));
  return out;
}
const bad = check(null); bad.forEach(b => console.log('columns-table: ' + b));
let missed = 0;
if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) { const g = check(p); if (!g.length) { missed++; console.log('columns-table: planted break "' + p + '" was NOT caught'); } else console.log('columns-table: planted "' + p + '" caught: ' + g[0]); }
console.log('columns-table: ' + (bad.length || missed ? 'FAIL' : 'a ruled table read as its rows, one not read sure cut as a picture'));
process.exit(bad.length || missed ? 1 : 0);
