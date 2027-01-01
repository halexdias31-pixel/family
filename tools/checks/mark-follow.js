/* @family. — tools/checks/mark-follow.js FOLLOW-THROUGH (owner, 25 Dec, data/settings/owner.json: "a part that uses an earlier part's answer
   is marked using the student's own earlier answer wherever the scheme allows follow-through (ft)"). Fails when:
   - the one mark (js/mark-levels.js markFollow_, js/shared-mark-one.js markOne_) does not score a part worked right from the student's own
     wrong earlier answer under a scheme line `rule: ft their (a) × 3`, scores it with no earlier answer or a different one, gives more than
     the line's own marks (`, 1`), or follows an earlier answer that is not a number;
   - the phone (js/learn.js learnEarlier_, learnMark_) does not send the same question's earlier parts' latest answers with the answer;
   - the server (backend/post-marks.gs marksOf_) does not pass them to the one mark, or keys the mark without them.
   - the one mark does not key the value before a scheme line's own marks ("–3 1FT …" → –3), or keys it where the figure is not the marks.
   Planted: no scheme-line key, keyed on any figure, no follow-through in the one mark, ft above the line's marks, the phone not sending the earlier answers, the server dropping them.
   because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const VM = require('../lib/backend-vm.js');
const quiet = { log() {}, warn() {}, error() {} };
const X = { marks: 2, html: '<p>(b) Use your answer to (a) to work out the total.</p>', answer: '<b>42</b> &mdash; M1 for 14 × 3, A1 ft their (a) × 3', accept: '42 | rule: ft their (a) × 3' };
const A = { key: 'answer', accept: 'accept', or: '|', form: {} };
function faults(read, tracked, plant) {
  const out = [], p = plant && plant.p, R = f => { let t = read(f); (plant && plant.edit || []).forEach(([g, a, b]) => { if (g === f) t = t.replace(a, b); }); return t; };
  /* THE ONE MARK, apart */
  const box = { module: undefined, WORDS_FILE: {} };
  try { vm.runInNewContext(['js/shared-lost.js', 'js/shared-marking.js', 'js/mark-levels.js', 'js/mark-words.js', 'js/mark-draw.js', 'js/shared-mark-one.js'].map(R).join('\n') + '\nthis.one = markOne_;', box); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const D = { rows: require('../lib/marking-rows.js')(read) }, one = (x, g, E) => box.one(x, g, 'sent', A, D, E) || {};
  [[X, '45', { a: '15' }, true, 2, 'worked right from their own (a) = 15'], [X, '42', null, true, 2, 'the key itself'], [X, '45', null, false, 0, 'with no earlier answer'],
    [X, '45', { a: '14' }, false, 0, 'from a different (a)'], [X, '45', { a: 'fifteen' }, false, 0, 'from an (a) that is no number'], [X, '45', { b: '15' }, false, 0, 'from another part'],
    [Object.assign({}, X, { accept: '42 | rule: ft their (a) × 3, 1' }), '45', { a: '15' }, false, 1, 'with the line giving 1 mark'],
    [Object.assign({}, X, { accept: '99 | rule: ft (a) ÷ 3' }), '7.33', { a: '22' }, true, 2, 'rounded to the places typed'],
    [Object.assign({}, X, { accept: '99 | rule: ft (a) ÷ 3' }), '7', { a: '22' }, false, 0, 'rounded to a whole number'],
    [Object.assign({}, X, { accept: '20 | rule: ft their (a)(ii) + 5' }), '17', { aii: '12' }, true, 2, 'from a sub-part']].forEach(([x, g, E, ok, got, say]) => {
    const m = one(x, g, E); if ((m.ok === true) !== ok || (m.got || 0) !== got) out.push('follow-through ' + say + ': "' + g + '" got ' + JSON.stringify(m) + ', not ' + got + ' of 2'); });
  /* A KEY'S FOLLOW-THROUGH OVER AN EARLIER BOX (STA KS2 2018 P2 21b: "(147 – 2 × answer for box 1) ÷ 3", read by tools/gen/paper-pdfs.js ftRules):
     worked right from the student's own wrong 21a scores; a wrong value from it does not */
  const S = { marks: 1, html: '<p>=</p>', answer: '25', accept: '25 | rule: ft (147 - 2 × their (a)) ÷ 3 | rule: ft (111 - their (a)) ÷ 3' };
  [[S, '25', null, 1], [S, '29', { a: '30' }, 1], [S, '27', { a: '30' }, 1], [S, '28', { a: '30' }, 0], [S, '29', null, 0]].forEach(([x, g, E, got]) => {
    const m = one(x, g, E); if ((m.got || 0) !== got) out.push('follow-through over box 1: "' + g + '" from ' + JSON.stringify(E) + ' got ' + JSON.stringify(m) + ', not ' + got); });
  /* and the reader writes those rules from the scheme's words */
  { const PP = R('tools/gen/paper-pdfs.js'), fr = /function ftRules\([\s\S]*?\n}\nconst BOX_REF[^\n]*/.exec(PP), ft = /const FT_LINE[^\n]*\nconst FT_SUM[^\n]*/.exec(PP);
    let rules = []; try { rules = new Function((ft || [''])[0] + '\n' + (fr || [''])[0] + '\nreturn ftRules;')()('1m Award ONE mark for an answer of\n• (147 – 2 × answer for box 1) ÷ 3\n=   25   OR\n• (111 – answer for box 1) ÷ 3\nAny follow-through fraction or decimal', 'b'); } catch (e) { rules = ['does not run: ' + e.message]; }
    if (rules.join(' | ') !== 'rule: ft (147 - 2 × their (a)) ÷ 3 | rule: ft (111 - their (a)) ÷ 3') out.push('the reader\'s follow-through over an earlier box reads ' + JSON.stringify(rules)); }
  /* THE SCHEME LINE'S OWN VALUE: OCR keys hold the whole line; the value before the line's own marks is a key */
  const O = { marks: 1, html: '<p>(c)</p>', answer: '–3 1FT FT (–their (b) ÷ 10)', accept: '' }, O5 = { marks: 5, html: '<p>(d)</p>', answer: '30 5 B1 for 1350 M3', accept: '' };
  [[O, '-3', 1], [O, '4', 0], [O5, '30', 5], [O5, '31', 0], [Object.assign({}, O5, { answer: '1350 2 marks' }), '1350', 0]].forEach(([x, g, got]) => {
    const m = one(x, g, null); if ((m.got || 0) !== got) out.push('scheme line "' + x.answer + '": "' + g + '" got ' + JSON.stringify(m) + ', not ' + got); });
  /* THE PHONE SENDS THE EARLIER PARTS */
  const L = R('js/learn.js'), fn = /function learnEarlier_\([\s\S]*?\n}\n/.exec(L);
  if (!fn) out.push('js/learn.js has no learnEarlier_');
  else { const b = { LEARN: { tried: { 'q:Q-X-1H-2a': { typed: '15', given: '15' }, 'q:Q-X-1H-2b': { given: '45' }, 'q:Q-X-1H-3a': { given: '9' }, 'q:Q-X-1H-2c': { given: '1' } } } };
    vm.runInNewContext((/const MARK_PART_LABEL_ = [^\n]*/.exec(R('js/shared-marking.js')) || [''])[0] + '\n' + fn[0] + '\nthis.E = learnEarlier_({ part: "b" }, "q:Q-X-1H-2b");', b);
    if (JSON.stringify(b.E) !== '{"a":"15"}') out.push('the phone\'s earlier answers for 2b are ' + JSON.stringify(b.E) + ', not {"a":"15"}'); }
  const lm = /function learnMark_\([\s\S]*?\n}\n/.exec(L);
  if (!lm || !/learnEarlier_\(x, t\)/.test(lm[0]) || !/earlier: ea/.test(lm[0])) out.push('js/learn.js learnMark_ does not send the earlier parts\' answers with the answer');
  /* THE SERVER PASSES THEM ON */
  let c; try { c = VM.load({ console: quiet, src: Object.assign({ 'post-marks.gs': R('backend/post-marks.gs') }, { '../js/shared-mark-one.js': R('js/shared-mark-one.js'), '../js/mark-levels.js': R('js/mark-levels.js') }) }); } catch (e) { return out.concat('the backend does not load: ' + e.message); }
  c.FT_ = { 'q:MADE-FT': { html: X.html, answer: X.answer, accept: X.accept } };
  c.SITE_FILE_ = f => { try { return fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8'); } catch (e) { return null; } };
  c.$('libContent_ = ids => ({ tasks: ids.reduce((t, id) => (FT_[id] && (t[id] = FT_[id]), t), {}), missing: [] }); libReady_ = () => true; jsonOut = o => ({ getContent: () => JSON.stringify(o) });'
    + 'fetchSiteThenRaw_ = (f, take) => { const t = SITE_FILE_(f); return { got: t == null ? null : take(t), url: f, said: [] }; }; genKeysOf_ = p => { const t = SITE_FILE_("data/gen/keys/" + p + ".json"); return t == null ? {} : JSON.parse(t); };');
  let mk; try { mk = JSON.parse(c.$("postTask_({ door: 'mark', what: 'question', tasks: [{ id: 'q:MADE-FT', answer: '45', verdict: 'sent', row: { marks: '2' }, earlier: { a: '15' } }, { id: 'q:MADE-FT', answer: '45', verdict: 'sent', row: { marks: '2' } }], device: 'check' }).getContent()")); } catch (e) { mk = { error: e.message }; }
  const M = (mk && mk.marks && mk.marks['q:MADE-FT']) || {}, y = M['sent\u000145\u0001{"a":"15"}'], n = M['sent\u000145'];
  if (!y || y.ok !== true || y.got !== 2) out.push('the `mark` door does not follow the earlier answer it is sent: ' + JSON.stringify(mk).slice(0, 220));
  if (!n || n.ok === true) out.push('the `mark` door scores a follow-through with no earlier answer: ' + JSON.stringify(n));
  return out;
}
module.exports = { fail: 'a follow-through part is not marked on the student\'s own earlier answer', pass: 'follow-through: a part is marked on the student\'s own earlier answer where the scheme says ft, never above its marks',
  run: faults,
  breaks: [{ what: 'no follow-through over an earlier box', edit: [['tools/gen/paper-pdfs.js', "if (FT_LINE.test(String(text || ''))) String(text || '')", "if (false) String(text || '')"]] }, { what: 'a wrong box value scored', edit: [['js/mark-levels.js', 'if (v == null || Math.abs(gv - v) > tol) return;', 'if (v == null) return;']] },
    { what: 'no scheme-line key', edit: [['js/shared-mark-one.js', 'markLeadKey_(x[A.key], of) : null', 'null : null']] },
    { what: 'a scheme line keyed on any figure', edit: [['js/shared-mark-one.js', '+m[2] === of &&', '']] },
    { what: 'no follow-through in the one mark', edit: [['js/shared-mark-one.js', "typeof markFollow_ === 'function' ? markFollow_(x, g, A, earlier) : null", 'null']] },
    { what: 'ft above the line\'s marks', edit: [['js/mark-levels.js', 'const n = Math.min(of, c ? +c[1] : of);', 'const n = of;']] },
    { what: 'the phone not sending the earlier answers', edit: [['js/learn.js', 'Object.assign({ id, answer, verdict: vd, row }, ea ? { earlier: ea } : {})', '({ id, answer, verdict: vd, row })']] },
    { what: 'the server dropping them', edit: [['backend/post-marks.gs', 'markOne_(x, given, v, A, D, E)', 'markOne_(x, given, v, A, D)']] }] };
if (require.main === module) { const f = faults(p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8'), [], null); console.log(f.length ? f.join('\n') : module.exports.pass); process.exit(f.length ? 1 : 0); }
