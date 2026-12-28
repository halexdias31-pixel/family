#!/usr/bin/env node
/* @family. — tools/write-data.js THE ONE WRITER OF THE HAND-KEPT DATA FILES (One schema, 12 Dec): `node tools/write-data.js <icons|pdtexts> <new.json>`
   reads the new content, refuses it if tools/lib/files-schema.js finds a problem the file did not already have (nothing written), and else writes
   it in the file's own layout. Edit a copy, then write it through here, never the file by hand. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), FS = require('./lib/files-schema.js');
if (require.main === module) {
  const [f, src] = process.argv.slice(2);
  if (!FS.FILES[f] || !src) { console.error('usage: node tools/write-data.js <' + Object.keys(FS.FILES).join('|') + '> <new.json>'); process.exit(2); }
  const at = path.join(ROOT, FS.FILES[f].path), data = JSON.parse(fs.readFileSync(src, 'utf8')), before = fs.existsSync(at) ? JSON.parse(fs.readFileSync(at, 'utf8')) : null;
  try { FS.refuse(f, data, before, 'tools/write-data.js ' + f); } catch (e) { console.error(e.message); process.exit(1); }
  fs.writeFileSync(at, FS.dump(f, data)); console.log('write-data: wrote ' + FS.FILES[f].path);
}
