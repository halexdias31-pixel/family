/* @family. — tools/checks/entries-lazy.js ONLY THE MARK AT SIGN-IN, WHAT WAS TYPED PER ITEM (owner, 12 Dec): the sign-in wire
   (backend/doget.gs submissionsWire_) carries each key's [verdict, at] and no typed word; a task's own answer and entries come by
   entriesOne_ (items.gs mode `entries`), only the asker's (it reads submissionsFor_, the one per-person build, tools/checks/answers-own.js),
   fetched by the shown card (js/learn.js learnFill_). Run, not read. because: should.now+should.private */
const vm = require('vm');
const fn = (src, name) => (new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n}\\n').exec(src) || [''])[0];
function run(read, tracked, p) {
  const out = []; let dg = read('backend/doget.gs');
  if (p === 'long') dg = dg.replace("return { for: S(sub && sub.for), by, wire: 3 };", "return { for: S(sub && sub.for), by, said: Object.keys(m).map(k => m[k].answer), wire: 3 };");
  if (p === 'others') dg = dg.replace('const s = submissionsFor_(me), out = {};', 'const s = ALL_, out = {};');
  const w = fn(dg, 'submissionsWire_'), e = fn(dg, 'entriesOne_');
  if (!w || !e) return ['backend/doget.gs has no submissionsWire_ or entriesOne_'];
  const mine = { PA: { mine: { 'Q-1': { verdict: 'right', at: 5, answer: 'forty-two', feedback: 'fine' } }, entries: { 'habit:t@once': [{ at: 1, words: 'ran late' }] } },
    PB: { mine: { 'Q-1': { verdict: 'wrong', at: 6, answer: 'other-b' } }, entries: { 'habit:t@once': [{ at: 2, words: 'b-note' }] } } };
  const c = vm.createContext({ S: v => (v == null ? '' : String(v)), pidOf_: r => r && r.id, submissionKey_: k => k, errOf_: () => ({ error: 'x' }),
    submissionsFor_: me => Object.assign({ for: me.id }, mine[me.id]), ALL_: mine.PB });
  try { vm.runInContext(w + e + 'this.w = submissionsWire_; this.e = entriesOne_;', c);
    const wire = JSON.stringify(c.w(Object.assign({ for: 'PA' }, mine.PA)));
    if (/forty-two|fine|ran late/.test(wire)) out.push('the sign-in wire carries typed words: ' + wire);
    if (!/"right":\{"Q-1":"5"\}/.test(wire)) out.push('the sign-in wire lost the mark: ' + wire);
    const a = JSON.stringify(c.e({ id: 'PA' }, ['Q-1', 'habit:t@once']));
    if (!/forty-two/.test(a) || !/ran late/.test(a)) out.push('entriesOne_ does not give a person their own answer and entries: ' + a);
    if (/other-b|b-note/.test(a)) out.push('entriesOne_ gives another person\'s entries: ' + a);
    if (!c.e(null, ['Q-1']).error) out.push('entriesOne_ answers someone not signed in');
  } catch (err) { out.push('submissionsWire_/entriesOne_ do not run: ' + err.message); }
  const it = read('backend/items.gs');
  if (!/mode === 'entries'\) return entriesOne_\(row,/.test(it)) out.push('backend/items.gs has no `entries` mode for the token\'s own person');
  if (!/function learnFill_\(/.test(read('js/learn.js'))) out.push('js/learn.js has no learnFill_ (a shown card fetching its own entries)');
  return out;
}
module.exports = {
  fail: 'sign-in carries typed words, or a task\'s entries are not fetched per task, or reach someone other than their typer',
  pass: 'sign-in brings only each key\'s mark; a task\'s typed answer and entries come per shown task, the asker\'s own alone',
  run: (read, tracked, b) => run(read, tracked, b && b.p),
  breaks: [{ what: 'typed answers in the sign-in wire', p: 'long' }, { what: 'another person\'s entries per task', p: 'others' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const f = module.exports.run(R, [], null); f.forEach(x => console.error('entries-lazy: ' + x)); console.log('entries-lazy: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
