/* @family. — tools/lib/gs-src.js A BACKEND FILE CUT INTO PIECES (owner, 30 Nov: one reason to change per file): backend/<base>.gs and every
   backend/<base>-*.gs, found by the glob, read as one text in Apps Script's own load order (A–Z: `access-x.gs` before `access.gs`). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
function gsFiles(base) {
  const names = fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f === base + '.gs' || (f.startsWith(base + '-') && f.endsWith('.gs'))).sort();
  if (!names.length) throw new Error('tools/lib/gs-src.js: no backend/' + base + '.gs');
  return names.map(f => 'backend/' + f);
}
const gsSrc = base => gsFiles(base).map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('');
module.exports = { gsFiles, gsSrc };
