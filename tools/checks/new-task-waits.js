/* @family. — tools/checks/new-task-waits.js WHAT WAS TYPED STAYS IN VIEW WHILE IT IS SENT (live walk, iPhone 13, 26 Dec: "New task", words
   typed and Enter: the box emptied and the card went back to saying how to type a task for the ~9 s the backend took, so the tap looked lost;
   owner.json `instant`: every tap answers in the same frame). js/sign.js newTaskAnswer_ and newTaskEdit_ are run on a made-up person with a
   send that never answers: at the paint that follows Enter the card must say the typed words (the `new-task-adding` words, in every language
   settings.json holds), and a send that fails must say so. Planted: the said line blanked while sending; the words dropped from a language.
   because: should.once */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let s = read('js/sign.js'), st = read('data/settings/settings.json');
  if (p === 'blank') s = s.replace("const has = {}; NEW_.busy = true; NEW_.said = { w: 'new-task-adding', vars: { t: v } }; paint();", "const has = {}; NEW_.busy = true; NEW_.said = ''; paint();");
  if (p === 'edit') s = s.replace("if (!NEW_.last) return; NEW_.busy = true; NEW_.said = { w: 'new-task-adding', vars: { t: v } }; paint();", "if (!NEW_.last) return; NEW_.busy = true; NEW_.said = ''; paint();");
  if (p === 'lang') st = st.replace('"new-task-adding": "Adicionando {t}…",', '');
  const fn = name => (new RegExp('^function ' + name + '\\([\\s\\S]*?\\n\\}\\n', 'm').exec(s) || [''])[0];
  const add = fn('newTaskAnswer_'), edit = fn('newTaskEdit_');
  if (!add || !edit) return ['js/sign.js newTaskAnswer_ or newTaskEdit_ not found'];
  const says = d => (d && typeof d === 'object' && d.w === 'new-task-adding' && d.vars && /Walk the dog|Friday/.test(d.vars.t)) ? '' : JSON.stringify(d);
  const once = (call, fail) => { const C = { USER: { personId: 'P1' }, NEW_: { has: {}, last: 'Walk the dog', said: '' }, painted: [], NEW_DETAILS_: () => [], newIso_: d => String(d),
      api: () => null, saved_: (pr, o) => { C.o = o; return fail ? (o.undo(), Promise.resolve(null)) : new Promise(() => {}); } };
    C.paint = () => C.painted.push(C.NEW_.said);
    vm.runInNewContext(add + edit + '\nthis.add = newTaskAnswer_; this.edit = newTaskEdit_;', C); call(C); return C; };
  const a = once(C => C.add('Walk the dog', { value: 'Walk the dog' }));
  if (!a.painted.length || says(a.painted[0])) out.push('New task: at the paint after Enter the card says ' + (a.painted.length ? says(a.painted[0]) : 'nothing') + ', not the typed words being added');
  const e = once(C => C.edit('people', 'Friday'));
  if (!e.painted.length || says(e.painted[0])) out.push('a new task\'s detail: at the paint after Enter the card says ' + (e.painted.length ? says(e.painted[0]) : 'nothing') + ', not the typed words being added');
  const f = once(C => C.add('Walk the dog', null), true);
  if (!f.NEW_.said || f.NEW_.said.w !== 'no-connection-retry') out.push('a new task whose send fails still says ' + JSON.stringify(f.NEW_.said) + ' on its card');
  let S; try { S = JSON.parse(st); } catch (x) { return out.concat('data/settings/settings.json does not parse'); }
  const langs = []; (function walk(o, at) { if (!o || typeof o !== 'object') return; if ('new-task-how' in o) langs.push([at, o]); Object.keys(o).forEach(k => walk(o[k], at + '.' + k)); })(S, '');
  if (!langs.length) out.push('settings.json: no words table holds new-task-how');
  langs.forEach(([at, o]) => { if (!/\{t\}/.test(o['new-task-adding'] || '')) out.push('settings.json' + at + ': no `new-task-adding` words holding {t}'); });
  return out;
}
module.exports = { run, fail: 'a new task\'s typed words vanish while it is sent', pass: 'a new task says "Adding …" while it is sent, and says a failed send',
  breaks: [{ what: 'the said line blanked while adding', p: 'blank' }, { what: 'the said line blanked while adding a detail', p: 'edit' }, { what: 'the words dropped from pt-BR', p: 'lang' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('new-task-waits: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('new-task-waits: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
