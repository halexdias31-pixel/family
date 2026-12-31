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
  if (p === 'never') mo = mo.replace('function markNone_(x, A, drawn) {', 'function markNone_(x, A, drawn) { return false;');
  if (p === 'drawing') mo = mo.replace('if (drawn && x[drawn]) return false;', '');
  const c = VM.load({ console: quiet, src: { '../js/shared-mark-one.js': mo } });
  let r; try { r = c.$(`(() => { const A = marksDefOf_('q:X'), F = A.form || {}, keep = markOne_, o = {};
    o.keyed = markAsks_({ html: 'x', answer: '5', marks: '1' }, A);
    markOne_ = () => ({ ok: null }); try { o.none = markAsks_({ html: 'x', answer: '', marks: '1' }, A);
      o.drawn = F.drawn ? markAsks_(Object.assign({ html: 'x', marks: '1' }, { [F.drawn]: 'line 0 0 1 1' }), A) : 'no drawing form'; } finally { markOne_ = keep; }
    markOne_ = () => { throw new Error('boom'); }; try { o.threw = markAsks_({ html: 'x', answer: '5', marks: '1' }, A); } finally { markOne_ = keep; }
    return JSON.stringify(o); })()`); } catch (e) { return ['the backend did not answer: ' + e.message]; }
  const o = JSON.parse(r), un = v => !!(v && v.unmarked);
  if (un(o.keyed)) out.push('a question whose key marks is said unmarkable');
  if (!un(o.none)) out.push('a question the server can not mark is not said so (asks.unmarked)');
  if (o.drawn === 'no drawing form' || un(o.drawn)) out.push('a drawing, marked by its pad, is said unmarkable (' + JSON.stringify(o.drawn) + ')');
  if (un(o.threw)) out.push('a marker that threw is taken to say unmarkable');
  const PW = require('../lib/public-words.js'), held = { 'g.json': JSON.stringify({ 'q:Q-MADE-1': { html: 'x', asks: { unmarked: 1 } }, 'q:Q-MADE-2': { html: 'y', asks: { keypad: 'decimal' } } }) };
  const s = p === 'build' ? new Set() : PW.asked(held, 'unmarked');
  if (!s.has('q:Q-MADE-1') || s.has('q:Q-MADE-2')) out.push('the build does not read which questions the server can not mark (public-words asked)');
  if (!/\['unmarked', 'server can not mark it'\][\s\S]{0,600}PW\.asked\(held, flag\)[\s\S]{0,600}broken\(st, r\.row_id, cause\)/.test(read('tools/split-library.js'))) out.push('tools/split-library.js does not withhold them with their cause');
  return out;
}
module.exports = { run, fail: 'a question the server can not mark is offered, or withheld with no cause', pass: 'a question the server can not mark is withheld, its cause named',
  breaks: [{ what: 'markNone_ never true', p: 'never' }, { what: 'the build not reading it', p: 'build' }, { what: 'a drawing said unmarkable', p: 'drawing' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('unmarkable-withheld: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
