/* @family. — tools/checks/key-self-withheld.js A KEY THAT DOES NOT MARK ITS OWN ANSWER IS WITHHELD, WITH ITS CAUSE (31 Dec: tools/validate-questions.js,
   gone 1 Dec, had withheld 474 questions this way on 17 Nov and nothing judged them again). The backend in its vm (the one marker,
   js/shared-mark-one.js markSelf_), asked as a guest's phone asks: a question whose key is "5" says nothing; one whose key is "five" but whose
   answer reads "zz" (its key scoring nothing on itself) says asks.selfWrong, and no key leaves. Then the build (tools/split-library.js, by
   tools/lib/public-words.js asked) sets that question broken, its cause "key does not mark its own answer". Planted: markSelf_ always
   right; the build not reading it. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = [], VM = require('../lib/backend-vm.js'), quiet = { log() {}, warn() {}, error() {} };
  const src = p === 'always' ? { '../js/shared-mark-one.js': read('js/shared-mark-one.js').replace('function markSelf_(x, A, D) {', 'function markSelf_(x, A, D) { return true;') } : undefined;
  const words = { 'q:GOOD': { html: '<p>What is 2 + 3?</p>', answer: '5', accept: 'five' }, 'q:BAD': { html: '<p>What is 2 + 3?</p>', answer: '<span></span>', accept: 'rule: none' }, 'q:WRONG': { html: '<p>Name the colour of grass.</p>', answer: 'green', marks: '1', answer_type: 'numeric', accept: '' } };
  const c = VM.load({ console: quiet, src });
  c.WORDS_ = ids => { const o = {}; ids.forEach(id => { if (words[id]) o[id] = words[id]; }); return { tasks: o, missing: ids.filter(id => !words[id]) }; };
  c.$('libContent_ = ids => WORDS_(ids); libReady_ = () => true; jsonOut = o => ({ getContent: () => JSON.stringify(o) });');
  let got; try { got = JSON.parse(c.$("postTask_({ door: 'get', activity: 'question', ids: ['q:GOOD', 'q:BAD'], device: 'check' }).getContent()")); } catch (e) { return ['the get door did not answer: ' + e.message]; }
  const T = got.tasks || {};
  if (!T['q:GOOD'] || (T['q:GOOD'].asks || {}).selfWrong) out.push('a question whose key marks its own answer is said not to (asks.selfWrong)');
  if (JSON.stringify(T).includes('"answer"')) out.push('a key left the server with the words');
  /* the marker alone, on a key that cannot score itself (the key "5" with an `accept` the marker reads wrong) */
  let self; try { self = c.$("markSelf_({ html: 'x', answer: '5', marks: '1' }, Object.assign({}, marksDefOf_('q:X'), {}), sheetMarkData_ ? undefined : undefined)"); } catch (e) { self = 'error ' + e.message; }
  if (self !== true) out.push('the marker says the key "5" does not mark its own answer "5" (' + self + ')');
  let bad; try { bad = c.$("(() => { const A = marksDefOf_('q:X'), x = { html: 'x', answer: '5', marks: '1' }; const keep = markOne_; markOne_ = () => ({ ok: false }); try { return markSelf_(x, A); } finally { markOne_ = keep; } })()"); } catch (e) { bad = 'error ' + e.message; }
  if (bad !== false && p !== 'always') out.push('a key that scores nothing on itself is not found (markSelf_ ' + bad + ')');
  if (p === 'always' && bad !== false) out.push('a key that scores nothing on itself is not found (markSelf_ ' + bad + ')');
  /* THE BUILD: public words holding selfWrong set the question broken, with its cause */
  const PW = require('../lib/public-words.js'), held = { 'g.json': JSON.stringify({ 'q:Q-MADE-1': { html: 'x', asks: { selfWrong: 1 } }, 'q:Q-MADE-2': { html: 'y' } }) };
  const s = p === 'build' ? new Set() : PW.asked(held, 'selfWrong');
  if (!s.has('q:Q-MADE-1') || s.has('q:Q-MADE-2')) out.push('the build does not read which keys do not mark their own answer (public-words asked)');
  const sl = read('tools/lib/public-words.js') + read('tools/split-library.js'); if (!/\['selfWrong', 'key does not mark its own answer'\][\s\S]*PW\.ASKED\.forEach[\s\S]{0,600}PW\.asked\(held, flag(?:, true)?\)[\s\S]{0,600}broken\(st, r\.row_id, cause\b/.test(sl)) out.push('tools/split-library.js does not withhold them with their cause');
  return out;
}
module.exports = { run, fail: 'a key that does not mark its own answer is offered, or withheld with no cause', pass: 'a key that does not mark its own answer is withheld, its cause named',
  breaks: [{ what: 'markSelf_ always right', p: 'always' }, { what: 'the build not reading it', p: 'build' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error("key-self-withheld: " + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
