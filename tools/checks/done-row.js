/* @family. — tools/checks/done-row.js A ROW SAID DONE IS DONE (owner, 13 Dec: ended and cancelled past lessons showed undone): js/learn.js
   rowDone_, run on made-up rows: `done: true` (or "TRUE"), or a status that ended it, is done; anything else is not; learnDone_ and the
   mark (shell.js cardScore_) read it, so such a row says "1 · of 1" as a tick does. Planted: the rule unread; a status ignored. because: should.true */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p; let ln = read('js/learn.js'), sh = read('js/shell.js');
  if (p === 'unread') ln = ln.replace('const learnDone_ = (x, t) => { if (rowDone_(x)) return 1;', 'const learnDone_ = (x, t) => {');
  if (p === 'nostatus') ln = ln.replace(' || ROW_ENDED_.test(String(x.status == null ? \'\' : x.status).trim())', '');
  const src = (/^const ROW_ENDED_ = [^\n]*\nconst rowDone_ = [^\n]*/m.exec(ln) || [''])[0], C = {}, out = [];
  try { vm.runInNewContext(src + '; this.r = [rowDone_({ done: true }), rowDone_({ done: "TRUE" }), rowDone_({ status: "ended" }), rowDone_({ status: "Cancelled" }), rowDone_({ status: "booked" }), rowDone_({})].join();', C); } catch (e) { C.r = 'throws ' + e.message; }
  if (C.r !== 'true,true,true,true,false,false') out.push('js/learn.js rowDone_ does not read done: true or an ended status as done: ' + C.r);
  { const ld = (/^const learnDone_ = [^\n]*\n[^\n]*/m.exec(ln) || [''])[0], cs = (require('./card-spec.js').CARD_SCORE_RE.exec(sh) || [''])[0];
    const D = { LEARN: { tried: {} }, learnAsk_: () => null, learnKeyOf_: () => 'k1', learnWire_: () => '', cardDoable_: () => true, sayRaw_: o => (o.vars ? 'of ' + o.vars.n : o.w), learnMarkOf_: () => null, doneShare_: () => 0, learnGot_: () => null, learnDoneOf_: () => 0, learnWait_: () => false };
    try { vm.runInNewContext(src + '\n' + ld + '\n' + cs + '; this.r = [learnDone_({ done: true }, "k1"), cardScore_({ done: true }).got, learnDone_({ status: "booked" }, "k1")].join();', D); } catch (e) { D.r = 'throws ' + e.message; }
    if (D.r !== '1,1,0') out.push('learnDone_ or the mark does not read a row said done: ' + D.r); }
  return out;
}
module.exports = { run, fail: 'a row said done (done: true, ended, cancelled) does not read as done', pass: 'a row said done reads as done everywhere a tick does', breaks: [{ what: 'the rule unread', p: 'unread' }, { what: 'a status ignored', p: 'nostatus' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('done-row: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('done-row: planted break not caught: ' + missed.join(', '));
  console.log('done-row: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
