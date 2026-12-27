/* @family. — tools/checks/entries-lazy.js ONLY THE MARK AT SIGN-IN, WHAT WAS TYPED PER ITEM (owner, 12 Dec): the sign-in wire
   (backend/doget.gs entrysWire_) carries each key's [verdict, at] and no typed word; a task's own answer and entries come by
   entriesOne_ (items.gs mode `entries`), only the asker's (it reads entrysFor_, the one per-person build, tools/checks/answers-own.js),
   fetched by the shown card (js/learn.js learnFill_). Run, not read. because: should.now+should.private */
const vm = require('vm');
const fn = (src, name) => (new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n}\\n').exec(src) || [''])[0];
function run(read, tracked, p) {
  const out = []; let dg = read('backend/doget.gs');
  if (p === 'long') dg = dg.replace("return { for: S(sub && sub.for), by, wire: 3 };", "return { for: S(sub && sub.for), by, said: Object.keys(m).map(k => m[k].answer), wire: 3 };");
  if (p === 'others') dg = dg.replace('const s = entrysFor_(me), out = {};', 'const s = ALL_, out = {};');
  const w = fn(dg, 'entrysWire_'), e = fn(dg, 'entriesOne_');
  if (!w || !e) return ['backend/doget.gs has no entrysWire_ or entriesOne_'];
  const mine = { PA: { mine: { 'Q-1': { verdict: 'right', at: 5, answer: 'forty-two', feedback: 'fine' } }, entries: { 'habit:t@once': [{ at: 1, words: 'ran late' }] } },
    PB: { mine: { 'Q-1': { verdict: 'wrong', at: 6, answer: 'other-b' } }, entries: { 'habit:t@once': [{ at: 2, words: 'b-note' }] } } };
  const c = vm.createContext({ S: v => (v == null ? '' : String(v)), pidOf_: r => r && r.id, answerEntryKey_: k => k, errOf_: () => ({ error: 'x' }),
    entrysFor_: me => Object.assign({ for: me.id }, mine[me.id]), ALL_: mine.PB,
    TEXT_: vm.runInNewContext('(' + /^const TEXT_ = (\{[^\n]*\});$/m.exec(require('fs').readFileSync(require('path').join(__dirname, '../../js/shared-text.js'), 'utf8'))[1] + ')') /* js/shared-text.js, as the backend has it */ });
  try { vm.runInContext(w + e + 'this.w = entrysWire_; this.e = entriesOne_;', c);
    const wire = JSON.stringify(c.w(Object.assign({ for: 'PA' }, mine.PA)));
    if (/forty-two|fine|ran late/.test(wire)) out.push('the sign-in wire carries typed words: ' + wire);
    if (!/"right":\{"Q-1":"5"\}/.test(wire)) out.push('the sign-in wire lost the mark: ' + wire);
    const a = JSON.stringify(c.e({ id: 'PA' }, ['Q-1', 'habit:t@once']));
    if (!/forty-two/.test(a) || !/ran late/.test(a)) out.push('entriesOne_ does not give a person their own answer and entries: ' + a);
    if (/other-b|b-note/.test(a)) out.push('entriesOne_ gives another person\'s entries: ' + a);
    if (!c.e(null, ['Q-1']).error) out.push('entriesOne_ answers someone not signed in');
  } catch (err) { out.push('entrysWire_/entriesOne_ do not run: ' + err.message); }
  /* THE ENTRIES MODE (backend/items.gs taskAnswer_), run: the token's own person and the keys asked go to entriesOne_, never the request's say */
  let it = read('backend/items.gs'); if (p === 'mode') it = it.replace('return entriesOne_(row, body.keys);', 'return entriesOne_({ id: body.person }, body.keys);');
  const noop = () => ({}), T = vm.createContext({ S: v => (v == null ? '' : String(v)), authWhoIs_: t => (t === 'tok-a' ? { id: 'PA' } : null), errOf_: (m, w) => ({ error: m, why: w }),
    taskViewer_: r => r, text_: k => k, entriesOne_: (who, keys) => ({ who: who && who.id, keys }) });
  ['taskReadOf_', 'taskWrite_', 'taskEvent_', 'taskSet_', 'taskTimeline_', 'taskDocket_', 'printAnswer_', 'sheetAnswer_', 'pushAnswer_', 'einkAnswer_', 'payAnswer_', 'textAnswer_', 'print3dAnswer_', 'supplierAnswer_', 'epsonAnswer_', 'callAnswer_', 'roomAnswer_' /* backend/adapters.gs, backend/room-vision.gs */].forEach(n => { T[n] = noop; });
  try { vm.runInContext(fn(it, 'taskAnswer_') + 'this.ta = taskAnswer_;', T);
    const g = T.ta({ token: 'tok-a', mode: 'entries', keys: ['Q-1'], person: 'PB' });
    if (!g || g.who !== 'PA' || String(g.keys) !== 'Q-1') out.push('backend/items.gs mode entries does not answer the token\'s own person for the keys asked: ' + JSON.stringify(g));
  } catch (err) { out.push('backend/items.gs taskAnswer_ does not run: ' + err.message); }
  /* THE SHOWN CARD FETCHES ITS OWN (js/learn.js learnFill_), run on a made-up card: one ask for its key, its entries kept, its typed answer filled */
  let ln = read('js/learn.js'); if (p === 'fill') ln = ln.replace("api({ action: 'task', mode: 'entries', keys })", "api({ action: 'task', keys })");
  const lf = fn(ln, 'learnFill_'), asks = [], now = v => ({ then: (ok) => ok(v) });
  const L = vm.createContext({ DATA: { entries: { for: 'PA' } }, LEARN: { tried: { 'Q-1': { lazy: true } } }, ENTRY_FILL: {}, paint: () => {},
    asking_: () => false, askOnce_: () => {}, askDone_: () => {}, askBatch_: (m, k, f) => f([k]), asked_: f => f(),
    api: q => { asks.push(q); return now(q.mode === 'entries' ? { tasks: { 'Q-1': { answer: 'forty-two', entries: [{ at: 1, words: 'ran late' }] } } } : {}); } });
  vm.runInContext(fn(read('js/shared-marking.js'), 'givenInks_'), L); /* the answer read into typed words and strokes (js/shared-marking.js givenInks_) */
  try { vm.runInContext(lf + 'learnFill_("Q-1");', L);
    if (asks.length !== 1 || asks[0].mode !== 'entries' || String(asks[0].keys) !== 'Q-1') out.push('learnFill_ does not ask once, in mode entries, for its own key: ' + JSON.stringify(asks));
    if (!(L.ENTRY_FILL['Q-1'] || []).length || L.LEARN.tried['Q-1'].typed !== 'forty-two' || L.LEARN.tried['Q-1'].lazy) out.push('learnFill_ does not keep the card\'s entries and fill its typed answer');
  } catch (err) { out.push('js/learn.js learnFill_ does not run: ' + err.message); }
  return out;
}
module.exports = {
  fail: 'sign-in carries typed words, or a task\'s entries are not fetched per task, or reach someone other than their typer',
  pass: 'sign-in brings only each key\'s mark; a task\'s typed answer and entries come per shown task, the asker\'s own alone',
  run: (read, tracked, b) => run(read, tracked, b && b.p),
  breaks: [{ what: 'typed answers in the sign-in wire', p: 'long' }, { what: 'another person\'s entries per task', p: 'others' }, { what: 'a shown card asks without the entries mode', p: 'fill' }, { what: 'the entries mode answers whoever the request names', p: 'mode' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const f = module.exports.run(R, [], null); f.forEach(x => console.error('entries-lazy: ' + x)); console.log('entries-lazy: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
