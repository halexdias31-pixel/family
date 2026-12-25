/* @family. — tools/checks/subject-once.js ONE CHOICE PER SUBJECT (owner, model m1: no duplicated source, nothing hand-written; live 25 Dec:
   the subject step offered both "Maths" and "Mathematics"): every subject name the data holds (the question and book libraries, the subject
   list itself) said through js/view.js subjectSplit_ lands on one name per subject, by the one subject list's generated mappings
   (js/shared-subjects.js `says` and `short`), never a hand list. Planted: the mapping skipped; a hand-typed subject pair. because: should.once */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let view = read('js/view.js'); const subs = read('js/shared-subjects.js');
  if (p === 'skip') view = view.replace("return (S.short || {})[a] || a; };", 'return s; };');
  if (p === 'hand') view = view.replace('const subjectOne_ = s => {', "const subjectOne_ = s => { if (s === 'Maths') return 'Mathematics';");
  const g = re => (re.exec(view) || [''])[0];
  const src = [/^const subjectCase_ = [^\n]*/m, /^const subjectOne_ = [^\n]*/m, /^function subjectSplit_[\s\S]*?\n  return [^\n]*\n/m].map(g);
  if (src.some(s => !s)) return ['js/view.js: subjectSplit_, subjectOne_ or subjectCase_ not found'];
  if (/'(Maths|Mathematics)'/.test(src[1])) out.push('js/view.js subjectOne_: a subject name typed by hand (the mapping comes from js/shared-subjects.js)');
  const W = {}; try { vm.runInNewContext(subs + '\n' + src.join('\n') + '\nthis.say = s => subjectSplit_({ subject: s }).subject; this.S = SUBJECTS;', W); } catch (e) { return ['subjectSplit_ does not run: ' + e.message]; }
  const names = new Set(W.S.list);
  ['data/questions.json', 'data/textbooks.json', 'data/practicals.json', 'data/inserts.json'].forEach(f => { let r; try { r = JSON.parse(read(f)); } catch (e) { return; }
    (Array.isArray(r) ? r : []).forEach(x => [].concat(x && x.subject || []).forEach(s => names.add(String(s)))); });
  const said = new Map(); [...names].filter(Boolean).forEach(n => { const v = W.say(n); said.set(v, (said.get(v) || new Set()).add(n)); });
  const map = Object.assign({}, W.S.says, W.S.short);
  Object.keys(map).forEach(a => { const b = map[a]; if (said.has(a) && said.has(b) && a !== b) out.push('the subject step offers both "' + a + '" and "' + b + '", one subject (js/shared-subjects.js)'); });
  return out;
}
module.exports = { run, fail: 'one subject is offered under two names', pass: 'one choice per subject, by the generated subject list',
  breaks: [{ what: 'the mapping skipped', p: 'skip' }, { what: 'a hand-typed subject pair', p: 'hand' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('subject-once: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('subject-once: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
