/* @family. — tools/checks/backend-dead.js NO DEAD BACKEND NAME (thin backend, 6 Dec): every private top-level name a backend/*.gs file
   declares (ending `_`, or an UPPER_CASE const; comments aside) is said again somewhere: another backend file (the build's generated ones included), the site's js/,
   tools/ (comments aside; js/kinds.js, kinds.json's copy, is not code) or kinds.json as a whole string (a handler's name; prose there
   is not a use). A name said only where it is declared is dead code and goes. A one-off job's own file (access-job-*.gs) is
   exempt: it leaves by itself once proven (tools/jobs-proven.js). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
const DECL = /^(?:async\s+)?function\s+([\w$]+_)\s*\(|^(?:const|let|var)\s+([\w$]+_|[A-Z][A-Z0-9_]*)\s*=/gm;
const walk = d => { try { return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]); } catch (e) { return []; } };
/* HANDLERS WITH NO DOOR, KEPT FOR A DECISION (6 Dec): kinds.json names the action (lessons' Paid button; the intro video upload) but posts.actions
   has no entry, so postActions_ never reaches them. Either the door is added or the handler goes; until then they are not called dead. */
const WAITING = ['postLessonPaid_', 'postVideoPart_'];
function run(text, tracked, plant) {
  const files = plant ? plant.files : null;
  const gsList = files ? Object.keys(files).filter(f => f.endsWith('.gs'))
    : fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs')).map(f => 'backend/' + f);
  const read = f => files ? files[f] : fs.readFileSync(path.join(ROOT, f), 'utf8');
  const gs = {}; gsList.forEach(f => { gs[f] = strip(read(f)); });
  const rest = files ? Object.keys(files).filter(f => !f.endsWith('.gs')).map(read)
    : ['js', 'tools'].flatMap(d => walk(path.join(ROOT, d))).filter(f => /\.js$/.test(f) && !/js\/kinds\.js$/.test(f)).map(f => strip(fs.readFileSync(f, 'utf8')))
      .concat((read('data/settings/kinds.json').match(/"[\w$]+_"/g) || []).join(' '));
  const all = Object.values(gs).concat(rest).join('\n'), bad = [];
  gsList.filter(f => !/access-job-/.test(f)).forEach(f => {
    let m; DECL.lastIndex = 0;
    while ((m = DECL.exec(gs[f]))) {
      const n = m[1] || m[2]; if (!files && WAITING.includes(n)) continue; const re = new RegExp('(?<![\\w$])' + n.replace(/\$/g, '\\$') + '(?![\\w$])', 'g');
      if ((all.match(re) || []).length < 2) bad.push(n + ' in ' + f + ' is never used');
    }
  });
  return bad;
}
module.exports = { run, breaks: [{ what: 'an unused function', files: { 'backend/x.gs': 'function used_() { return 1; }\nfunction unusedOne_() { return used_(); }\n' } },
  { what: 'an unused constant', files: { 'backend/y.gs': 'const USED_MAX = 3;\nconst UNUSED_MAX = USED_MAX;\n' } }],
  fail: 'delete the backend names nothing uses', pass: 'every private backend name is used' };
