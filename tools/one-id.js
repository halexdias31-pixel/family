#!/usr/bin/env node
/* @family. — tools/one-id.js ONE ID FORMAT (owner, 3 Dec): every new record's id is made by newId_ (js/shared-text.js, run by both sides);
   fails when code in js/ or backend/ makes an id of its own from the clock or a random number. Stored ids keep their old forms (never
   renamed); this looks only at the code that makes new ones. `--prove` puts each kind of stray maker in and fails unless caught. because: should */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
/* AN ID MADE BY HAND: a name ending in id given a value built from Date.now() or Math.random(), outside newId_ itself. because: should */
const MAKER = /\b\w*(?:id|Id|ID)\b['"]?\s*[:=]\s*[^,;{}]*(?:Date\.now\(\)|Math\.random\(\))/;
const scan = (f, text) => text.split('\n').map((l, i) => (!/function newId_\(/.test(l) && MAKER.test(l)) ? f + ':' + (i + 1) : null).filter(Boolean);
const files = execSync('git ls-files js backend', { cwd: ROOT }).toString().split('\n').filter(f => /\.(js|gs)$/.test(f));
if (process.argv.indexOf('--prove') !== -1) {
  const BREAKS = ["const id = 'WF-' + Date.now();", "  link_id: 'F' + Date.now(),", "item.note_id = 'N-' + Math.random();", "{ id: Date.now() + '-x' }"];
  const missed = BREAKS.filter(b => !scan('x', b).length);
  if (missed.length || scan('x', "const id = newId_('N-');").length) { console.log('one-id --prove: missed ' + missed.join(' | ')); process.exit(1); }
  console.log('one-id --prove: every break caught (' + BREAKS.length + ')');
}
const bad = [].concat(...files.map(f => scan(f, fs.readFileSync(path.join(ROOT, f), 'utf8'))));
if (bad.length) { console.log('one-id: make each new id with newId_ (one format):\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('one-id: ' + files.length + ' files, every new id from newId_');
// @check --prove (tools/check.js runs it in CI)
