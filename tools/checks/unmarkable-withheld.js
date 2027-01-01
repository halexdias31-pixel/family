/* @family. — tools/checks/unmarkable-withheld.js A QUESTION THE SERVER CAN NOT MARK IS WITHHELD, WITH ITS CAUSE (owner: nothing half-made
   shows; live, 31 Dec: Greek 1906-1F and 2011-1H were offered and answered "Can not be marked yet" to anything typed). The backend in its vm
   (js/shared-mark-one.js markNone_), asked as a guest's phone asks: a question with a key says nothing; one whose marker gives null to any
   answer says asks.unmarked; a drawing (its pad marks it) and a mark scheme (the child marks it) say nothing, by design. Then the build
   (tools/split-library.js, by tools/lib/public-words.js asked) sets it broken, its cause "server can not mark it". Planted: markNone_ never
   true; the build not reading it; a drawing said unmarkable. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = [], VM = require('../lib/backend-vm.js'), quiet = { log() {}, warn() {}, error() {} };
  let mo = read('js/shared-mark-one.js');
  if (p === 'never') mo = mo.replace('function markNone_(x, A, drawn, D) {', 'function markNone_(x, A, drawn, D) { return false;');
  if (p === 'student') mo = mo.replace('function markAsks_(x, A, judge) {', 'function markAsks_(x, A, judge) { judge = true;');
  if (p === 'drawing') mo = mo.replace('if (drawn && x[drawn]) return false;', '');
  const pm = read('backend/post-marks.gs'), src = { '../js/shared-mark-one.js': mo };
  if (p === 'each') src['post-marks.gs'] = pm.replace('D = judge ? sheetMarkData_() : null;', 'D = judge;');
  if (p === 'each') src['email-sheet.gs'] = read('backend/email-sheet.gs').replace('SHEET_MARK_DATA_ || (SHEET_MARK_DATA_ = {', '({');   /* (and the execution's memo gone: made each question) */
  const c = VM.load({ console: quiet, src });
  let r; try { r = c.$(`(() => { const A = marksDefOf_('q:X'), F = A.form || {}, keep = markOne_, o = {};
    o.keyed = markAsks_({ html: 'x', answer: '5', marks: '1' }, A, true);
    markOne_ = () => ({ ok: null }); try { o.none = markAsks_({ html: 'x', answer: '', marks: '1' }, A, true);
      o.drawn = F.drawn ? markAsks_(Object.assign({ html: 'x', marks: '1' }, { [F.drawn]: 'line 0 0 1 1' }), A, true) : 'no drawing form'; } finally { markOne_ = keep; }
    markOne_ = () => { throw new Error('boom'); }; try { o.threw = markAsks_({ html: 'x', answer: '5', marks: '1' }, A, true); } finally { markOne_ = keep; }
    return JSON.stringify(o); })()`); } catch (e) { return ['the backend did not answer: ' + e.message]; }
  /* A STUDENT'S GET RUNS NO MARKER (31 Dec: judging every key on every get made 50 ids take up to 134 s); the public-words fetch (`flags`) does */
  c.WORDS_ = { 'q:K': { html: '<p>What is 2 + 3?</p>', answer: '5', marks: '1' }, 'q:L': { html: '<p>What is 2 + 4?</p>', answer: '6', marks: '1' }, 'q:M': { html: '<p>What is 2 + 5?</p>', answer: '7', marks: '1' } };
  c.$("libContent_ = ids => ({ tasks: Object.fromEntries(ids.filter(i => WORDS_[i]).map(i => [i, WORDS_[i]])), missing: [] }); libReady_ = () => true; jsonOut = o => ({ getContent: () => JSON.stringify(o) }); MARKS_RUN_ = 0; { const k = markOne_; markOne_ = (...a) => { MARKS_RUN_++; return k(...a); }; }");
  let runs; try { c.$("postTask_({ door: 'get', activity: 'question', ids: ['q:K'], device: 'phone' })"); runs = c.$('MARKS_RUN_');
    c.$("SHEET_MARK_DATA_ = null; DATA_RUN_ = 0; { const w = MARK_DATA.words; Object.defineProperty(MARK_DATA, 'words', { get: () => { DATA_RUN_++; return w; } }); }"); /* sheetMarkData_ reads it once a making */
    c.$("postTask_({ door: 'get', activity: 'question', ids: ['q:K', 'q:L', 'q:M'], device: 'deploy', flags: 1 })"); runs = [runs, c.$('MARKS_RUN_') - runs, c.$('DATA_RUN_')]; } catch (e) { runs = ['error ' + e.message, 0]; }
  if (runs[0] !== 0) out.push("a student's get ran the marker " + runs[0] + ' time(s)');
  if (!(runs[1] > 0)) out.push("the public-words fetch's get (flags) did not judge the key");
  if (runs[2] !== 1) out.push('the marking data was made ' + runs[2] + ' times for one request of three questions (once an execution; a fresh one here)');
  const o = JSON.parse(r), un = v => !!(v && v.unmarked);
  if (un(o.keyed)) out.push('a question whose key marks is said unmarkable');
  if (!un(o.none)) out.push('a question the server can not mark is not said so (asks.unmarked)');
  if (o.drawn === 'no drawing form' || un(o.drawn)) out.push('a drawing, marked by its pad, is said unmarkable (' + JSON.stringify(o.drawn) + ')');
  if (un(o.threw)) out.push('a marker that threw is taken to say unmarkable');
  const PW = require('../lib/public-words.js'), held = { 'g.json': JSON.stringify({ 'q:Q-MADE-1': { html: 'x', asks: { unmarked: 1 } }, 'q:Q-MADE-2': { html: 'y', asks: { keypad: 'decimal' } } }) };
  const s = p === 'build' ? new Set() : PW.asked(held, 'unmarked');
  if (!s.has('q:Q-MADE-1') || s.has('q:Q-MADE-2')) out.push('the build does not read which questions the server can not mark (public-words asked)');
  if (!/\['unmarked', 'server can not mark it'\][\s\S]*PW\.ASKED\.forEach[\s\S]{0,600}PW\.asked\(held, flag(?:, true)?\)[\s\S]{0,600}broken\(st, r\.row_id, cause\b/.test(read('tools/lib/public-words.js') + read('tools/split-library.js'))) out.push('tools/split-library.js does not withhold them with their cause');
  return out;
}
module.exports = { run, fail: 'a question the server can not mark is offered, or withheld with no cause', pass: 'a question the server can not mark is withheld, its cause named',
  breaks: [{ what: 'markNone_ never true', p: 'never' }, { what: 'the build not reading it', p: 'build' }, { what: 'a drawing said unmarkable', p: 'drawing' }, { what: "a student's get judging keys", p: 'student' }, { what: 'the marking data made each question', p: 'each' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('unmarkable-withheld: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
