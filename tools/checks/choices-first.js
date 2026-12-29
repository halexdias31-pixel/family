/* @family. — tools/checks/choices-first.js A ROW WITH CHOICES IS ANSWERED BY THEM (owner audit, 29 Dec: every DVSA question, `answer_type`
   short with its `choices` held, showed its options as one comma-joined line over a typing box). js/learn.js learnAnswerPart_, the one answer
   path, offers each choice of any row holding `choices` as a tag (DO_.pick puts it in the box and sends it, js/shell.js), whatever its answer
   type or source; js/shell.js cardParts_ then draws no comma list of them. Run on made-up rows (the site's own functions, their helpers
   stubbed). Planted: the tags left out of the answer; the offer gated on the answer type; the tap not sending; the list drawn as well. because: owner */
'use strict';
const vm = require('vm');
const fnSrc = (src, head) => { const i = src.indexOf(head); if (i === -1) return ''; const j = src.indexOf('\n}\n', i); return src.slice(i, j + 2); };
const lineSrc = (src, head) => { const i = src.indexOf(head); if (i === -1) return ''; return src.slice(i, src.indexOf('\n', i)); };
const arrowSrc = (src, head) => { const i = src.indexOf(head); if (i === -1) return ''; const j = src.indexOf('}; };', i); return src.slice(i, j + 5); };
function faults(read, plant) {
  let L = read('js/learn.js'), S = read('js/shell.js'); const out = [];
  if (plant === 'out') L = L.replace("learnPad_(x, t) : '', picks, box(true)", "learnPad_(x, t) : '', box(true)");
  if (plant === 'type') L = L.replace("const picks = !pad && typeof x.choices", "const picks = !pad && /choice/i.test(x.answer_type || '') && typeof x.choices");
  if (plant === 'send') S = S.replace("if (b) b.value = el.dataset.v; learnSend_(el.dataset.k);", "if (b) b.value = el.dataset.v;");
  if (plant === 'twice') S = S.replace(" && ans.indexOf('data-do=\"pick\"') === -1 ? ['choices']", " ? ['choices']");
  /* the stubs: pill_ writes its part as a tag holding its do and data, so what the functions make can be read */
  const stubs = `
    var LEARN = { tried: {} }, sent = [], BOX = { value: '' };
    var esc = s => String(s), pill_ = (is, o) => { o = o || {}; const d = o.data || {}; return '<' + is + (o.do ? ' data-do="' + o.do + '"' : '') + Object.keys(d).map(k => ' data-' + k + '="' + d[k] + '"').join('') + '>' + (o.html != null ? [].concat(o.html).join('') : o.text || '') + '</' + is + '>'; };
    var tickListed_ = () => false, taskAct_ = () => 'answer', learnAsk_ = () => true, learnHabit_ = () => null, learnWire_ = x => x.row_id, learnFill_ = () => {}, entryKeyOf_ = () => '',
      learnKeypad_ = () => ({ attrs: {} }), learnShown_ = () => [], learnPadIs_ = x => !!x.pad, learnPad_ = () => '<pad></pad>', learnHtml_ = s => s, learnScore_ = () => ({}),
      learnForm_ = () => ({ parts: { before: [] }, figure: 'diagram' }), cardHides_ = () => [], sees_ = () => true, cardWords_ = () => [], cardMarkup_ = () => false, partSeen_ = () => false, partMarks_ = () => ({ words: [] }), cardInline_ = h => h, numList_ = s => s, cellsOf_ = () => [], sayLines_ = v => String(v).split('|');
    var document = { querySelector: () => BOX }, CSS = { escape: s => s }, learnSend_ = k => sent.push([k, BOX.value]);`;
  const box = {};
  try { vm.runInNewContext(stubs + '\n' + fnSrc(L, 'function learnAnswerPart_(x) {') + '\n' + arrowSrc(S, 'const cardParts_ = ') + '\nvar pick = { ' + lineSrc(S, '  pick: el =>') + ' }.pick;\n' +
      'this.ans = learnAnswerPart_; this.parts = cardParts_; this.pick = pick; this.sent = sent; this.BOX = BOX;', box); }
  catch (e) { return ['the answer path would not run: ' + e.message]; }
  if (typeof box.ans !== 'function' || typeof box.parts !== 'function' || typeof box.pick !== 'function') return ['the answer path, the card\'s parts or the pick tap was not found'];
  const row = { row_id: 'Q-X-1', kind: 'question', answer_type: 'short', html: '<p>What should you do?</p>', choices: 'Slow down|Speed up|Stop' };
  let a = ''; try { a = box.ans(row); } catch (e) { return ['the answer path threw on a row with choices: ' + e.message]; }
  const tags = (a.match(/data-do="pick"[^>]*data-v="([^"]*)"/g) || []).map(m => m.replace(/.*data-v="([^"]*)"/, '$1'));
  if (tags.join('|') !== 'Slow down|Speed up|Stop') out.push('a row with choices (answer type short) is not offered them as tags: ' + JSON.stringify(tags));
  if (/data-do="pick"/.test(box.ans(Object.assign({}, row, { choices: '' })))) out.push('a row with no choices is offered tags');
  let p = { words: [] }; try { p = box.parts(row, []); } catch (e) { out.push('the card\'s parts threw: ' + e.message); }
  if ((p.words || []).some(h => /Slow down, Speed up/.test(h))) out.push('the choices drawn twice, as a comma list and as tags');
  try { box.pick({ dataset: { k: 'Q-X-1', v: 'Stop' } }); } catch (e) { out.push('the pick tap threw: ' + e.message); }
  if (JSON.stringify(box.sent) !== JSON.stringify([['Q-X-1', 'Stop']])) out.push('a tapped choice is not sent as the answer: ' + JSON.stringify(box.sent));
  return out;
}
module.exports = { fail: 'a row with choices is answered by typing', pass: 'every row holding choices offers them as tags to tap, in the one answer path',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the tags left out of the answer', p: 'out' }, { what: 'the offer gated on the answer type', p: 'type' }, { what: 'the tap not sending', p: 'send' }, { what: 'the list drawn as well', p: 'twice' }] };
