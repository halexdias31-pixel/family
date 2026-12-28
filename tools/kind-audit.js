#!/usr/bin/env node
/* @family. — tools/kind-audit.js ONE CORE, NO KIND BY NAME (owner: a new feature is mostly lines in data/settings/kinds.json, not code; buttons
   and tags work the same everywhere). Counts the places js/*.js and backend/*.gs name a kinds.json kind id to treat that kind specially:
     compare — x.kind === 'question', 'docket' !== kind ...;
     case    — a `case 'question':` in a switch over a kind;
     list    — ['question', 'answer'].indexOf(x.kind) / .includes(kind).
   Comments, generated regions and one-off migrations (backend/access-job-*.gs) are skipped. The difference belongs in a kinds.json property the
   one core reads. tools/checks/kind-ratchet.js fails when the count is above tools/kind-ratchet.json `max`; only ever lower it.
   `node tools/kind-audit.js` prints the count; `--list` each place. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SOURCE = f => /^js\/[^/]+\.js$/.test(f) && f !== 'js/kinds.js' || /^backend\/[^/]+\.gs$/.test(f) && !/^backend\/access-job-/.test(f);
const { stripGen, stripComments } = require('./ssot-audit.js'), strip = t => stripComments(stripGen(t));
const lineOf = (t, i) => t.slice(0, i).split('\n').length;
function audit(files) {
  const KJ = JSON.parse(require('./lib/kinds-text.js').text(f => files[f])), A = KJ.activities || {}, ids = Object.keys(KJ.kinds).concat(Object.keys(A).filter(a => A[a] && A[a].is && A[a].library && !KJ.kinds[a])), /* and each learning activity that defines its items (question: a kind by its name; icon and video are also words of the card's blocks) */ Q = "['\"`](" + ids.join('|') + ")['\"`]", out = [];
  const K = '[\\w.$]*[kK]ind\\b(?:\\(\\))?\\)?';
  const res = [['compare', new RegExp(K + '\\s*[!=]==?\\s*' + Q, 'g')], ['compare', new RegExp(Q + '\\s*[!=]==?\\s*(?:S\\()?' + K, 'g')],
    ['list', new RegExp('\\[\\s*' + Q + '[^\\]]*\\]\\s*\\.\\s*(?:indexOf|includes)\\s*\\(\\s*(?:S\\()?' + K, 'g')]];
  Object.keys(files).filter(SOURCE).sort().forEach(f => { const t = strip(files[f]);
    res.forEach(([what, re]) => { re.lastIndex = 0; let m; while ((m = re.exec(t))) out.push({ what, id: m[1], at: f + ':' + lineOf(t, m.index), text: m[0] }); });
    const sw = /switch\s*\(([^)]*[kK]ind[^)]*)\)\s*\{/g; let s;
    while ((s = sw.exec(t))) { let d = 1, i = sw.lastIndex; for (; i < t.length && d; i++) d += t[i] === '{' ? 1 : t[i] === '}' ? -1 : 0;
      const body = t.slice(sw.lastIndex, i), cr = new RegExp('case\\s+' + Q + '\\s*:', 'g'); let c;
      while ((c = cr.exec(body))) out.push({ what: 'case', id: c[1], at: f + ':' + lineOf(t, sw.lastIndex + c.index), text: c[0] }); } });
  return out;
}
/* the tracked files `pick` takes (here: the core's sources and kinds.json; tools/source-audit.js gives its own), each path → its text */
function trackedFiles(pick) { pick = pick || (f => SOURCE(f) || f === 'data/settings/schema.json'); const o = {}; require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n')
  .filter(f => f && pick(f) && fs.existsSync(path.join(ROOT, f))).forEach(f => { o[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); }); const SP = require('./lib/schema-text.js').PATH; if (pick(SP)) o[SP] = require('./lib/schema-text.js').text(); /* the schema's old path, served from settings.json */ return o; }
module.exports = { audit, trackedFiles, SOURCE };
if (require.main === module) { const r = audit(trackedFiles()); if (process.argv.includes('--list')) r.forEach(x => console.log(x.at, x.what, x.id, '  ' + x.text)); console.log(r.length + ' kind-name special cases'); }
