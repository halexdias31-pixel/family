/* @family. — tools/checks/schema-lines.js THE SCHEMA ACROSS LINES (29 Dec: oneSchema was one ~150 KB line of settings.json, so any two PRs
   touching it conflicted): settings.json's oneSchema value is written one key a line (indented), never back on one line. Planted: put back
   on one line. A rule of tools/ci.js. */
'use strict';
function run(read, tracked, plant) {
  let t = read('data/settings/settings.json');
  if (plant && plant.p === 'one-line') { const j = JSON.parse(t); t = t.replace(/\n "oneSchema": [\s\S]*$/, '\n "oneSchema": ' + JSON.stringify(j.oneSchema) + '\n}\n'); }
  const L = t.split('\n'), i = L.findIndex(l => /^ "oneSchema": /.test(l));
  if (i < 0) return ['settings.json has no top-level oneSchema'];
  const end = L.findIndex((l, k) => k > i && /^( "|\})/.test(l)), long = L.slice(i, end < 0 ? L.length : end).filter(l => l.length > 2000 && !/^\s*"[^"]*": "(?:[^"\\]|\\.)*",?$/.test(l)).length; /* a long sentence (an _about) is one value, never many keys */
  return long ? ['settings.json oneSchema has ' + long + ' line(s) over 2000 characters: write it one key a line (json, indent 1; a long single sentence may stay), so parallel changes merge'] : [];
}
module.exports = { run, breaks: [{ what: 'oneSchema back on one line', p: 'one-line' }],
  fail: 'settings.json oneSchema is written on long lines, so parallel changes to it conflict', pass: 'oneSchema is one key a line' };
