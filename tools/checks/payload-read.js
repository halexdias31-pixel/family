/* @family. — tools/checks/payload-read.js NO PAYLOAD KEY THAT NO PAGE READS (coordinator, 30 Dec: `payload.clients`, `everyone`, `highlights`,
   `reportedItems` and `myFlags` were built on every open, two of them reading the notes, and read by nothing): every key backend/*.gs sets on
   the payload (`payload.k =`, `payload.k.push`, comments aside) is read by the page: `.k`, or 'k' as a key, in js/ (the generated settings
   module aside), data/settings or index.src.html. Planted: an unread key set in a backend file. because: should.now */
'use strict';
const KEY = /\bpayload\.([A-Za-z_]\w*)\s*(?:=(?!=)|\.push\b)/g;
const bare = t => require('../lib/gen.js').bare(t, { comments: 'js' }); /* (the one stripper: block and line comments) */
function faults(read, tracked, plant) {
  const files = tracked.filter(f => /^backend\/.*\.gs$/.test(f) && !/00-gen-/.test(f));
  let be = files.map(f => bare(read(f))).join('\n');
  if ((plant && plant.p) === 'unread' || plant === 'unread') be += '\npayload.zzNobodyReads = [];';
  const page = tracked.filter(f => (/^js\/.*\.js$/.test(f) && f !== 'js/settings.js') || /^data\/settings\/.*\.json$/.test(f) || f === 'index.src.html').map(f => read(f)).join('\n');
  const keys = [...new Set([...be.matchAll(KEY)].map(m => m[1]))];
  return keys.filter(k => !new RegExp('\\.' + k + '\\b|[\'"`]' + k + '[\'"`]').test(page)).map(k => 'payload.' + k + ' is set by the backend and read by no page: stop building it');
}
module.exports = { fail: 'the backend builds a payload key no page reads', pass: 'every payload key the backend sets is read by the page',
  run: (read, tracked, plant) => faults(read, tracked, plant), breaks: [{ what: 'an unread key', p: 'unread' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const T = require('child_process').execSync('git ls-files', { cwd: path.join(__dirname, '..', '..') }).toString().trim().split('\n');
  const f = faults(R, T); f.forEach(x => console.error('payload-read: ' + x));
  for (const b of module.exports.breaks) if (!faults(R, T, b.p).length) { console.error('payload-read: plant not caught: ' + b.what); process.exitCode = 1; }
  console.log('payload-read: ' + (f.length ? 'FAIL' : module.exports.pass)); if (f.length) process.exitCode = 1; }
