#!/usr/bin/env node
/* @family. — tools/fig-room.js A PHOTOGRAPH TOO LARGE FOR ITS LEDGER ITEM IS DRAWN SMALLER, NEVER DROPPED (walk, 28 Dec: ENEM 2023 Q146's
   cistern photo left "[MISSING: a figure too large to hold]" in its words, which withheld the question and so the whole paper). A made-up
   photograph (noise, pillow) larger than an item's figure room, given to a question by tools/gen/paper-pdfs.js withFigs: its words hold it,
   as a JPEG within the room. `--plants`: the picture not shrunk (shrinkPic a no-op); withFigs not asking for it; a table's end not a block's (a figure after a table set first, its token left). */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'tools/gen/paper-pdfs.js');
const PLANTS = {
  shrink: ["if (!(room > 0)) return f;", 'return f;'],
  table: ["split(/(?<=<\\/p>|<\\/table>|<\\/[ou]l>)/)", "split(/(?<=<\\/p>)/)"],
  call: ["mine.forEach(f => { if (!f.svg && f.png && used + figLen(f) > room) shrinkPic(f, room - used);", 'mine.forEach(f => { if (false) shrinkPic(f, room - used);'],
};
const ROOM = 3 * require('./lib/one-settings.js').values().storeLimits.libCell;
const MAKE = `
import sys, io, base64, random
from PIL import Image
random.seed(7); w, h = 900, 700
im = Image.frombytes('RGB', (w, h), bytes(random.getrandbits(8) for _ in range(w * h * 3)))
b = io.BytesIO(); im.save(b, 'PNG'); print(base64.b64encode(b.getvalue()).decode())
`;
function check(plant) {
  const m = spawnSync('python3', ['-c', MAKE], { encoding: 'utf8', maxBuffer: Infinity });
  if (m.status) return ['the made-up photograph was not drawn: ' + m.stderr];
  const png = m.stdout.trim(); if (png.length <= ROOM) return ['the made-up photograph is not larger than an item\u2019s room'];
  let file = SRC;
  if (plant) { const P0 = PLANTS[plant], s = fs.readFileSync(SRC, 'utf8'); if (s.indexOf(P0[0]) === -1) return ['a planted break did not apply: ' + plant];
    file = path.join(path.dirname(SRC), '.fig-room-' + plant + '.js'); fs.writeFileSync(file, s.replace(P0[0], P0[1])); }
  try {
    delete require.cache[file]; const P = require(file);
    const w = { id: 'Q-X-1', html: '<p>A foto mostra a cisterna.</p><p>⟦fig1⟧</p><p>Qual foi a vazão?</p>' };
    P.withFigs(w, { place: '1', id: 'Q-X-1', words: 'A foto mostra a cisterna.' }, [{ q: 1, page: 1, clip: [0, 0], png, mime: 'png', words: [] }], new Set());
    const img = /<img src="data:image\/(\w+);base64,([^"]+)"/.exec(w.html);
    if (!img) return ['the photograph too large for its item was dropped from its question\u2019s words'];
    if (img[2].length > ROOM) return ['the photograph is held larger than an item\u2019s room (' + img[2].length + ' > ' + ROOM + ')'];
    /* a figure's place on the line after a table (ENEM 2023 Q146: "…</table><p>⟦fig10⟧</p>" read as one block, the figure set first and its token left) */
    const t = { id: 'Q-X-2', html: '<p>Conforme o quadro.</p><table><tr><td>6:00</td><td>0,5</td></tr></table><p>⟦fig1⟧</p><p>Qual foi a vazão?</p>' };
    P.withFigs(t, { place: '2', id: 'Q-X-2', words: 'Conforme o quadro.' }, [{ q: 2, page: 1, clip: [0, 0], png: 'iVBORw0KGgo=', mime: 'png', words: ['⟦fig1⟧'] }], new Set());
    if (/⟦fig/.test(t.html) || t.html.indexOf('<img') < t.html.indexOf('</table>')) return ['a figure whose place is the line after a table is not set there: ' + t.html.replace(/base64,[^"]*/, 'base64,…')];
    return [];
  } finally { if (file !== SRC) fs.rmSync(file, { force: true }); }
}
const bad = check(null); bad.forEach(b => console.log('fig-room: ' + b));
let missed = 0;
if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) { const g = check(p); if (!g.length) { missed++; console.log('fig-room: planted break "' + p + '" was NOT caught'); } else console.log('fig-room: planted "' + p + '" caught: ' + g[0]); }
console.log('fig-room: ' + (bad.length || missed ? 'FAIL' : 'a photograph too large for its item drawn smaller, held in its words'));
process.exit(bad.length || missed ? 1 : 0);
