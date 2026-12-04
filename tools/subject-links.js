#!/usr/bin/env node
/* @family. — tools/subject-links.js A TUTOR'S SUBJECTS ARE LINKS (owner, 4 Dec; fact site: every subject a teacher teaches is a link to the
   thing of that subject; docs/owner-queue.md "Patches to unify"): a qualification's subject is written as the key of the one subject list
   (core.gs qualsIn through subjectLinkPure_), what a tutor teaches is sent as those keys (teachesOf_ links, get-people `subjects`), and no
   tutor column holds a typed list of subjects. `--prove` breaks each rule on a copy and fails unless caught. because: site.holds+should.once */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function sources() {
  const sh = rd('js/shared.js'), blk = sh.slice(sh.indexOf('/* SUBJECTS:start */'), sh.indexOf('/* SUBJECTS:end */'));
  return { core: rd('backend/core.gs'), people: rd('backend/get-people.gs'), subjects: blk, tutor: JSON.parse(rd('data/settings/kinds/tutor.json')).sheet };
}
const fn = (src, name) => (new RegExp('function ' + name + '\\([\\s\\S]*?\\n\\}').exec(src) || [''])[0];
function linkOf(s) {
  try { return new Function('S', s.subjects + '\n' + fn(s.core, 'subjectLinkPure_') + '; return subjectLinkPure_;')(v => (v == null ? '' : String(v))); } catch (e) { return null; }
}
const RULES = [
  { id: 'link', say: 'a subject name resolves to its one key, any case, through mapped and short names; a certificate to none',
    bad: s => { const L = linkOf(s); if (!L) return ['core.gs: no subjectLinkPure_ that runs'];
      return [['maths', 'Mathematics'], ['PHYSICS', 'Physics'], ['Citizenship', 'Citizenship Studies'], ['DBS', '']].filter(([a, b]) => L(a) !== b).map(([a, b]) => a + ' -> ' + JSON.stringify(L(a)) + ', not ' + JSON.stringify(b)); } },
  { id: 'write', say: "a qualification's subject is written as its link",
    bad: s => (/subject: subjectLinkPure_\(g\('subject'\)\) \|\| g\('subject'\)/.test(fn(s.core, 'qualsIn')) ? [] : ['core.gs qualsIn writes the subject as typed']) },
  { id: 'read', say: 'what a tutor teaches is sent as links',
    bad: s => (/links\.push\(id\)/.test(fn(s.core, 'teachesOf_')) && /links: links/.test(fn(s.core, 'teachesOf_')) ? [] : ['teachesOf_ makes no links'])
      .concat(/subjects: teachesOf_\(r\)\.links/.test(s.people) ? [] : ['get-people.gs sends no subject links']) },
  { id: 'copy', say: 'no tutor column holds a typed list of subjects',
    bad: s => [].concat(s.tutor.columns || [], s.tutor.show || []).filter(c => /^(subjects?|teaches)$/i.test(c)).map(c => 'tutor column ' + c) },
];
function faults(s) { const out = []; RULES.forEach(r => r.bad(s).forEach(b => out.push(r.id + ' (' + r.say + '): ' + b))); return out; }
const BREAKS = {
  link: s => { s.core = s.core.replace('const short = ', 'const short = 0 && '); s.core = s.core.replace(', short = Object.keys', ', short = 0 && Object.keys'); },
  write: s => { s.core = s.core.replace("subject: subjectLinkPure_(g('subject')) || g('subject')", "subject: g('subject')"); },
  read: s => { s.people = s.people.replace('subjects: teachesOf_(r).links', ''); },
  copy: s => { s.tutor.columns.push('subjects'); },
};
function prove(base) {
  const missed = [];
  Object.keys(BREAKS).forEach(id => { const s = JSON.parse(JSON.stringify(base)); BREAKS[id](s); if (!faults(s).some(f => f.indexOf(id + ' ') === 0)) missed.push(id); });
  if (missed.length) throw new Error('subject-links --prove: not caught: ' + missed.join(', '));
  console.log('subject-links --prove: every break caught (' + Object.keys(BREAKS).length + ')');
}
if (require.main === module) {
  const s = sources();
  if (process.argv.includes('--prove')) prove(s);
  const f = faults(s);
  if (f.length) { console.error('subject-links: ' + f.length + ' fault(s):\n  ' + f.join('\n  ')); process.exit(1); }
  console.log("subject-links: a tutor's subjects are written and sent as links to the one subject list, never a typed copy");
}
module.exports = { faults, RULES };
// @check --prove (tools/check.js runs it in CI)
