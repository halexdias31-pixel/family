#!/usr/bin/env node
/* @family. — tools/columns-choices.js A LINE OF MATHS NOT READ SURE IS A PICTURE, AND ITS CHOICES STILL ANSWERED BY LETTER (owner, 27 Dec: ENEM
   2024 Q139, 141, 150 and 158 withheld, so the whole paper was never offered). A made-up paper drawn here with pymupdf, its five choices each a
   line holding a Symbol-font glyph ENEM's Symbol font says wrong ("=" read as "O"), read by tools/columns-paper.py with ENEM's own layout
   (data/settings/settings.json): the question is not withheld, its choices come as one picture and the five letters (A) to (E) after it; those
   letters are the question's choices (js/mark-levels.js markChoices_, the five taps js/learn.js learnAnswerPart_ draws), and through the one
   marker (tools/checks/key-self.js) the key's letter, tapped, is right and another wrong. `--plants`: the old withholding, the letters dropped,
   a letter alone not a choice: each caught. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'tools/columns-paper.py');
const PLANTS = {
  withhold: ['py', "pic_unsure = not layout.get('withholdUnsure')", 'pic_unsure = False'],
  letters: ['py', '            got += labels\n', ''],
  alone: ['js', '(?:\\s+(\\S.*))?\\s*$/.exec(l); if (m && (m[3] || m[1]))', '\\s+(\\S.*)$/.exec(l); if (m)'],
};
const MAKE = `
import sys, pymupdf
d = pymupdf.open(); p = d.new_page(width=595, height=842)
y = [60]
def t(x, s, font='helv'):
    p.insert_text((x, y[0]), s, fontname=font, fontsize=10)
t(40, 'QUESTÃO 136'); y[0] += 16
for s in ['Uma empresa tem um custo fixo.', 'O valor da expressão é']: t(40, s); y[0] += 14
for L in 'ABCDE':
    t(40, '(' + L + ')'); t(62, 'd'); t(70, 'O', 'symb'); t(80, str(ord(L) - 60)); y[0] += 18
t(320, 'QUESTÃO 137')
d.save(sys.argv[1])
`;
function check(plant) {
  const P = plant ? PLANTS[plant] : null, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'colch-')), pdf = path.join(tmp, 'p.pdf'), lay = path.join(tmp, 'l.json'), py = path.join(tmp, 'columns-paper.py');
  let src = fs.readFileSync(SRC, 'utf8');
  if (P && P[0] === 'py') { if (!src.includes(P[1])) return ['plant ' + plant + ' did not apply']; src = src.replace(P[1], P[2]); }
  fs.writeFileSync(py, src); fs.writeFileSync(path.join(tmp, 'make.py'), MAKE);
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')), enem = S.contentSources.value.sources.find(s => s.id === 'ENEM');
  fs.writeFileSync(lay, JSON.stringify(Object.assign({}, enem.read, { count: 2, ocr: undefined })));
  const m = spawnSync('python3', [path.join(tmp, 'make.py'), pdf], { encoding: 'utf8' });
  if (m.status) return ['the made-up paper was not drawn: ' + m.stderr];
  const r = spawnSync('python3', [py, pdf, lay], { encoding: 'utf8', maxBuffer: Infinity });
  fs.rmSync(tmp, { recursive: true, force: true });
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the made-up paper was not read: ' + String(r.stderr).split('\n').filter(Boolean).pop()]; }
  const q = o.questions[0] || { lines: [], withheld: ['not read'], figs: 0 }, out = [];
  if (q.withheld.length) out.push('the question is withheld for its maths: ' + q.withheld.slice(0, 2).join('; '));
  if (q.figs < 1) out.push('its choices\' maths is not cut as a picture: ' + JSON.stringify(q.lines));
  const html = '<p>' + q.lines.join('</p><p>') + '</p>';
  const read = f => { const t = fs.readFileSync(path.join(ROOT, f), 'utf8'); return P && P[0] === 'js' && f === 'js/mark-levels.js' ? t.replace(P[1], P[2]) : t; };
  let mark; try { mark = require('./checks/key-self.js').marker(read, null); } catch (e) { return out.concat(['the marker does not load: ' + e.message]); }
  const M = {}; new Function('M', read('js/mark-levels.js').replace(/if \(typeof module[^\n]*/, '') + '\nM.f = markChoices_;')(M);
  const letters = Object.keys(M.f(html)).sort().join('');
  if (letters !== 'ABCDE') out.push('the five choices are not answerable by letter (' + (letters || 'none') + ') in ' + JSON.stringify(q.lines));
  const x = { marks: '1', html, answer: 'C' };
  if (mark.of(x, 'C') !== true || mark.of(x, 'B') !== false) out.push('the key\'s letter tapped is not right, or another not wrong (C: ' + mark.of(x, 'C') + ', B: ' + mark.of(x, 'B') + ')');
  return out;
}
const bad = check(null); bad.forEach(b => console.log('columns-choices: ' + b));
let missed = 0;
if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) { const g = check(p); if (!g.length) { missed++; console.log('columns-choices: planted break "' + p + '" was NOT caught'); } else console.log('columns-choices: planted "' + p + '" caught: ' + g[0]); }
console.log('columns-choices: ' + (bad.length || missed ? 'FAIL' : 'a maths line not read sure is a picture; its five choices answered by letter and marked'));
process.exit(bad.length || missed ? 1 : 0);
