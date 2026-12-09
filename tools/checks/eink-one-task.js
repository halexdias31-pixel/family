/* @family. — tools/checks/eink-one-task.js SHOW ON E-INK SENDS EXACTLY THE CHOSEN TASK (owner, 9 Dec: the e-ink screen is not an account; each
   task's Share menu has "Show on e-ink", which sends that one task to the screen, and the screen displays it). Run, not read: js/learn.js
   einkSyncOf_ given a task among others sends its title alone; no account path is left (settings.json eink.account, eink.gs einkShared_). because: owner */
'use strict';
const vm = require('vm');
function faults(read, plant) {
  const out = [];
  let ln = read('js/learn.js');
  if (plant === 'selection') ln = ln.replace("lines: [t] }; };", "lines: STUFF.sel.map(y => y.title) }; };");
  if (plant === 'account') ln += '\nconst einkShared_ = () => [];\n';
  const m = /const einkSyncOf_ = x => \{[\s\S]*?\n/.exec(ln), m2 = m && /^.*\n.*\n/.exec(ln.slice(m.index));
  if (!m2) return ['js/learn.js has no einkSyncOf_ (what Show on e-ink sends)'];
  const c = vm.createContext({ STUFF: { sel: [{ title: 'Other task' }, { title: 'Mend the gate' }] }, pathAddr_: () => '#Docket', cardFace_: x => ({ head: x.title }), cardHides_: () => [] });
  vm.runInContext(m2[0] + ';this.f = einkSyncOf_;', c);
  const o = JSON.parse(JSON.stringify(c.f({ title: 'Mend the gate\nwith the new hinge' })));
  if (JSON.stringify(o.lines) !== '["Mend the gate"]' || o.words !== 'Mend the gate' || o.kind !== '') out.push('Show on e-ink does not send exactly the chosen task: ' + JSON.stringify(o));
  if (!/einkSyncOf_\(stuffItemsBuild_\(\)\.find\(r => pickKey_\(r\) === el\.dataset\.k\)/.test(ln)) out.push('the Show on e-ink tap does not send the task it is on (js/learn.js einkTap_)');
  const all = ln + read('backend/eink.gs') + read('data/settings/settings.json');
  if (/einkShared_|"account":"eink"/.test(all)) out.push('the e-ink screen is treated as an account again (einkShared_ or settings.json eink.account)');
  return out;
}
module.exports = {
  fail: 'Show on e-ink does not send exactly the chosen task, or the screen is an account again',
  pass: 'Show on e-ink sends exactly the chosen task; the screen is not an account',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'the selection sent instead of the task', p: 'selection' }, { what: 'the screen made an account again', p: 'account' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('eink-one-task: ' + x)); console.log('eink-one-task: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
