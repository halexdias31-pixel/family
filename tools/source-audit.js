#!/usr/bin/env node
/* @family. — tools/source-audit.js EVERY SOURCE IS DATA (owner, 9 Dec: every import source makes ordinary tasks with details; a new source is one
   entry in data/settings/sources.json). Counts the places the importer's code names a source to treat it specially: a string or regex literal
   (comments skipped) holding a source's id, its publisher's or company's name, or its site's name (the host in its first link), as a whole
   word, any case ('P-STA-', /^P-AQA-/, 'Corbett Maths', "satspapers"). The importer is tools/import.js and every tool it runs, with the
   readers they share (IMPORTER). The difference belongs in a sources.json property read generically. tools/checks/source-ratchet.js fails on
   a place beyond tools/source-ratchet.json `allow`, which only ever shrinks. `node tools/source-audit.js` prints the count; `--list` each place. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const IMPORTER = ['tools/import.js', 'tools/lib/sources.js', 'tools/lib/fetch.js', 'tools/lib/ms-flow.js', 'tools/lib/board-papers.js', 'tools/gen/paper-pdfs.js',
  'tools/gen/regulator-chain.js', 'tools/worksheets.js', 'tools/drive-papers.js', 'tools/content.js'];
const SOURCE = f => IMPORTER.includes(f);
const { stripComments } = require('./ssot-audit.js');
const lineOf = (t, i) => t.slice(0, i).split('\n').length;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* each source's names: its id, its publisher's and company's names, its site's name (www.<name>.tld of its first link) */
function names(json) {
  const set = new Set();
  JSON.parse(json).sources.forEach(s => {
    [s.id, s.publisher && s.publisher.name, s.company].filter(Boolean).forEach(n => set.add(n.toLowerCase()));
    const h = /https?:\/\/(?:www\\?\.)?([a-z0-9-]+)\\?\.[a-z]/i.exec(JSON.stringify(s)); if (h && h[1] !== 'gov') set.add(h[1].toLowerCase());

  });
  return [...set];
}
function audit(files) {
  const ns = names(files['data/settings/sources.json']), word = new RegExp('(?<![\\w@])(' + ns.map(esc).join('|') + ')(?!\\w)', 'i'), out = [];
  /* a literal: '…', "…", `…`, or a regex /…/ after an operator or bracket */
  const LIT = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|(?<=(?:[(,=:!&|?;{}[>]|\breturn)\s*)\/(?![*/])(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[gimsuy]*/g;
  Object.keys(files).filter(SOURCE).sort().forEach(f => { const t = stripComments(files[f]); let m; LIT.lastIndex = 0;
    while ((m = LIT.exec(t))) { const w = word.exec(m[0]); if (w) out.push({ id: w[1].toUpperCase(), at: f + ':' + lineOf(t, m.index), text: m[0].slice(0, 80) }); } });
  return out;
}
function trackedFiles() { const o = {}; require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n')
  .filter(f => f && (SOURCE(f) || f === 'data/settings/sources.json') && fs.existsSync(path.join(ROOT, f))).forEach(f => { o[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); }); return o; }
module.exports = { audit, trackedFiles, SOURCE, IMPORTER, names };
if (require.main === module) { const r = audit(trackedFiles()); if (process.argv.includes('--list')) r.forEach(x => console.log(x.at, x.id, '  ' + x.text)); console.log(r.length + ' source-name special cases'); }
