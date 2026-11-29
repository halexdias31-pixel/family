#!/usr/bin/env node
/* @family. — tools/kp-keys.js THE ONE KEYPAD'S KEYS (owner, 29 Nov: one keypad for every answer, from the fewest base facts).
   Every character any answer can hold -- each question's `accept` ways and `cells`, its options' letters, and every qgen template's
   generated answers (tools/lib/qgen.js emit) -- counted, folded to the key that types it, and written into js/keypad-keys.js between the
   KP_FREQ markers, most used first. The keypad lays them out by that count, the most used nearest the thumb, the same on every question.
   The answers are private (data-private/questions.json): only the per-key counts are written. Where this machine has no private file the
   block is kept as it is. Run by tools/build.js. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'js/keypad-keys.js');
const OPEN = '/* KP_FREQ:BEGIN', CLOSE = '/* KP_FREQ:END */';

/* WHICH KEY TYPES A CHARACTER: a letter its lower case (the marker reads letters case-blind), a minus its one key, a slash the
   fraction, a power or a square the power, the vector's brackets the vector; a space the space bar. */
const FOLD = { '−': '-', '–': '-', '/': '!frac', '⁄': '!frac', '^': '!pow', '²': '!pow', '³': '!pow', '√': '!sqrt', '⟮': '!vec', '⟯': '!vec', ' ': ' ', '*': '×', 'x': 'x' };
const keyOf = c => (/\s/.test(c) ? ' ' : FOLD[c] || (/[A-Z]/.test(c) ? c.toLowerCase() : c));

function answers() {
  const out = [];
  const priv = path.join(ROOT, 'data-private/questions.json');
  if (fs.existsSync(priv)) {
    const q = JSON.parse(fs.readFileSync(priv, 'utf8'));
    for (const r of Array.isArray(q) ? q : Object.values(q)) {
      if (!r) continue;
      String(r.accept || '').split('|').map(w => w.trim()).filter(w => w && !/^rule:/i.test(w)).forEach(w => out.push(w));
      (Array.isArray(r.cells) ? r.cells : []).forEach(c => String((c && (c.accept || c.ways)) || '').split('|').forEach(w => w.trim() && out.push(w.trim())));
      if (Array.isArray(r.choices)) r.choices.forEach((c, i) => out.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i] || ''));
    }
  }
  try {
    const e = require('./lib/qgen.js').emit();
    Object.values(e.words || {}).forEach(w => String((w && w.accept) || '').split('|').map(s => s.trim()).filter(s => s && !/^rule:/i.test(s)).forEach(s => out.push(s)));
  } catch (err) { /* no templates on this machine: the private answers alone */ }
  return out;
}

function run() {
  const src = fs.readFileSync(FILE, 'utf8'), a = src.indexOf(OPEN), z = src.indexOf(CLOSE);
  if (a < 0 || z < 0) throw new Error('js/keypad-keys.js has no KP_FREQ block');
  const all = answers();
  if (!all.length) { console.log('kp-keys: no answers on this machine; the keypad\'s counts kept'); return false; }
  const n = {};
  for (const w of all) for (const c of [...w]) { const k = keyOf(c); n[k] = (n[k] || 0) + 1; }
  const list = Object.entries(n).sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1));
  const body = OPEN + ' -- written by tools/kp-keys.js from every answer\'s characters; edit nothing here. */\nconst KP_FREQ = ' + JSON.stringify(list) + ';\n';
  const out = src.slice(0, a) + body + src.slice(z);
  if (out !== src) fs.writeFileSync(FILE, out);
  console.log('kp-keys: ' + list.length + ' keys from ' + all.length + ' answers' + (out !== src ? ', js/keypad-keys.js written' : ''));
  return out !== src;
}
module.exports = { run };
if (require.main === module) run();
