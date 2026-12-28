#!/usr/bin/env node
/* @family. — tools/figs-furniture.js A PAPER'S FURNITURE IS NEVER A QUESTION'S FIGURE (walk, 28 Dec: AQA 7677 showed its section's marks box
   "____ / 50" as Q3's, Q5's and Q6's figures, its spare ruled page as Q6's, and a Hebrew line redrawn as Q02.6's). A made-up paper drawn here
   with pymupdf, read by tools/sheet-figures.py: a question beside a marks box in the right margin, a line set apart holding Hebrew, and a ruled
   page holding nothing but its furniture give no figure; a real drawing (a circle) still does. `--plants`: each rule taken out is caught. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'tools/sheet-figures.py');
const PLANTS = {
  box: ["if x0 > 0.9 * W and all(", 'if False and all('],
  hebrew: ["if txt and any(re.search('[\\u0590-\\u05ff]', t) for t in over0): continue", 'pass'],
  spare: ["re.sub(r'(?i)do not write|outside the|\\bbox\\b|turn over|[A-Z]/[A-Za-z]{3}\\d{2}/\\S+', '', txt)): continue", "re.sub(r'(?i)do not write|outside the|\\bbox\\b|turn over|[A-Z]/[A-Za-z]{3}\\d{2}/\\S+', '', txt)) and False: continue"],
};
const FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const MAKE = `
import sys, pymupdf
doc = pymupdf.open(); f = pymupdf.Font(fontfile=sys.argv[2])
def t(p, x, y, s, font=None, size=10):
    tw = pymupdf.TextWriter(p.rect); tw.append((x, y), s, font=font or pymupdf.Font('helv'), fontsize=size); tw.write_text(p)
p = doc.new_page(width=595, height=842)
t(p, 40, 100, '0 1'); t(p, 70, 100, 'Translate Passage 1 from the Source Booklet into English.')
p.draw_rect(pymupdf.Rect(545, 300, 583, 350), width=3); t(p, 550, 322, '____'); t(p, 556, 340, '50', size=14)
t(p, 40, 400, '0 2'); t(p, 70, 400, 'Explain this word:')
x = 300
for ch in '\\u05d5\\u05b7\\u05ea\\u05b0\\u05bc\\u05d4\\u05b4\\u05d9':
    if not (0x0591 <= ord(ch) <= 0x05C7): x -= f.text_length(ch, fontsize=10)
    t(p, x, 420, ch, f)
t(p, 306, 414, '2', size=8); t(p, 306, 426, '3', size=8); t(p, 318, 420, '(line 22)')
t(p, 40, 520, '0 3'); t(p, 70, 520, 'Look at the circle.'); p.draw_circle((200, 600), 40, width=1)
q = doc.new_page(width=595, height=842)
t(q, 520, 60, 'Do not write'); t(q, 520, 72, 'outside the'); t(q, 530, 84, 'box'); t(q, 250, 820, 'G/Jun23/7677/1')
for y in range(100, 760, 22): q.draw_line((60, y), (530, y), width=0.5)
q.draw_rect(pymupdf.Rect(40, 64, 530, 757), width=1)
for i in range(30): q.draw_rect(pymupdf.Rect(200 + 6 * i, 70, 204 + 6 * i, 78), color=None, fill=(0, 0, 0))  # (its heading drawn as outlines)
q.draw_rect(pymupdf.Rect(40, 64, 170, 757), width=1)  # (its question-number column)
doc.save(sys.argv[1])
`;
function check(plant) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'figfurn-')), pdf = path.join(tmp, 'p.pdf'), py = path.join(tmp, 'sf.py');
  try {
    let src = fs.readFileSync(SRC, 'utf8');
    if (plant) { const [a, b] = PLANTS[plant]; if (!src.includes(a)) return ['plant ' + plant + ' did not apply']; src = src.replace(a, b); }
    fs.writeFileSync(py, src); fs.writeFileSync(path.join(tmp, 'make.py'), MAKE);
    const m = spawnSync('python3', [path.join(tmp, 'make.py'), pdf, FONT], { encoding: 'utf8' });
    if (m.status) return ['the made-up paper was not drawn: ' + m.stderr];
    const r = spawnSync('python3', [py, pdf], { encoding: 'utf8', maxBuffer: Infinity, cwd: ROOT, env: Object.assign({}, process.env, { PYTHONPATH: path.join(ROOT, 'tools') }) });
    let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the made-up paper was not read: ' + String(r.stderr).split('\n').filter(Boolean).pop()]; }
    const out = [], figs = o.figs.map(x => ({ q: x.q, page: x.page, clip: x.clip.map(Math.round), words: (x.words || []).join(' ') }));
    if (!figs.some(x => x.q === 3 && x.page === 1)) out.push('the circle of question 3 is no longer a figure: ' + JSON.stringify(figs));
    figs.filter(x => !(x.q === 3 && x.page === 1)).forEach(x => out.push('furniture read as a figure: ' + JSON.stringify(x)));
    return out;
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
const bad = check(null); bad.forEach(b => console.log('figs-furniture: ' + b));
let missed = 0;
if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) { const g = check(p); if (!g.length) { missed++; console.log('figs-furniture: planted break "' + p + '" was NOT caught'); } else console.log('figs-furniture: planted "' + p + '" caught: ' + g[0]); }
console.log('figs-furniture: ' + (bad.length || missed ? 'FAIL' : 'a marks box, a Hebrew line and a spare ruled page are no figures; a drawing is'));
process.exit(bad.length || missed ? 1 : 0);
