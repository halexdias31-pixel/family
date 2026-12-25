/* @family. — tools/checks/subject-once.js SUBJECTS BELONG TO THEIR MAKER (owner, 25 Dec; one choice per subject, live 25 Dec: "Maths" beside
   "Mathematics"): every stored subject name (the question library, the subject list) said through js/view.js subjectSplit_ with its maker:
   within one maker no subject is said under two names (the subject list's `says`/`short` pairs); under @family no arbitrary split (no
   register subject that falls under a national-curriculum subject, English Language beside English); under an exam board its own split kept
   (each register subject it names said as itself, English Language and English Literature apart). Mappings from js/shared-subjects.js
   (generated `makers`), never a hand list. Planted: the maker ignored; a board said as @family; a hand-typed subject pair. because: should.once */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let view = read('js/view.js'); const subs = read('js/shared-subjects.js');
  if (p === 'skip') view = view.replace("if (k[s]) return k[s]; if (m && (S.makers || {})[m]) return s;", '');
  if (p === 'flat') view = view.replace("k = (S.makers || {})[m || ''] || {};", "k = (S.makers || {})[''] || {};");
  if (p === 'hand') view = view.replace('const subjectOne_ = (s, m) => {', "const subjectOne_ = (s, m) => { if (s === 'Maths') return 'Mathematics';");
  const g = re => (re.exec(view) || [''])[0];
  const src = [/^const subjectCase_ = [^\n]*/m, /^const subjectMakerOn_ = [\s\S]*?\n  [^\n]*\n/m, /^const subjectMaker_ = [^\n]*/m, /^const subjectOne_ = [\s\S]*?\n  [^\n]*\n/m, /^function subjectSplit_[\s\S]*?\n  return [^\n]*\n/m].map(g);
  if (src.some(s => !s)) return ['js/view.js: subjectSplit_, subjectMaker_, subjectOne_ or subjectCase_ not found'];
  if (/'(Maths|Mathematics|English[^']*)'/.test(src[3])) out.push('js/view.js subjectOne_: a subject name typed by hand (the mapping comes from js/shared-subjects.js)');
  const W = {}; try { vm.runInNewContext(subs + '\n' + src.join('\n') + '\nthis.say = (s, b) => subjectSplit_({ subject: s, exam_board: b }).subject; this.S = SUBJECTS;', W); } catch (e) { return ['subjectSplit_ does not run: ' + e.message]; }
  const reg = JSON.parse(read('data/settings/settings.json')).subjectsRegister.value, low = s => s.toLowerCase(), dfe = reg.dfe || [];
  const by = { '': new Set(W.S.list) };
  let q = ''; try { q = read('data/questions.json'); } catch (e) { /* none */ }
  q.split('\n').forEach(l => { const m = /"subject":"([^"]+)"/.exec(l); if (!m) return; const b = (/"exam_board":"([^"]*)"/.exec(l) || [, ''])[1].trim(); (by[b] = by[b] || new Set()).add(m[1]); });
  const map = Object.assign({}, W.S.says, W.S.short);
  Object.keys(by).forEach(mk => { const who = mk || '@family', said = new Map();
    [...by[mk]].filter(Boolean).forEach(n => { const v = W.say(n, mk); said.set(v, (said.get(v) || new Set()).add(n)); });
    Object.keys(map).forEach(a => { const b = map[a]; if (a !== b && said.has(a) && said.has(b)) out.push(who + ': the subject step offers both "' + a + '" and "' + b + '", one subject'); });
    if (!mk) [...said.keys()].forEach(v => { const d = dfe.find(d => low(v) !== low(d) && low(v).startsWith(low(d) + ' ')); if (d) out.push('@family: "' + v + '" is split from "' + d + '" (no arbitrary split under @family)'); });
    else [...by[mk]].forEach(n => { if (reg.subjects[n] && W.say(n, mk) !== n) out.push(who + ': "' + n + '", as the board names it, is said "' + W.say(n, mk) + '"'); });
  });
  /* WITH NO MAKER ON THE PATH (the subject step before any board): one name per subject, @family's, whatever board made the row */
  W.STUFF = { filters: [] }; if (W.say('English Language', 'AQA') !== W.say('English', '')) out.push('with no maker chosen, AQA "English Language" is offered apart from "English"');
  W.STUFF = { filters: [{ detail: 'examBoard', value: 'AQA' }] }; if (W.say('English Language', 'AQA') !== 'English Language') out.push('with AQA chosen, its "English Language" is not said as AQA names it');
  delete W.STUFF;
  return out;
}
module.exports = { run, fail: 'a subject is not said as its maker names it', pass: 'each maker\'s subjects as it names them, once each',
  breaks: [{ what: 'the maker ignored', p: 'skip' }, { what: 'a board said as @family', p: 'flat' }, { what: 'a hand-typed subject pair', p: 'hand' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('subject-once: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('subject-once: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
