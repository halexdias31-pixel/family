/* @family. — tools/checks/card-blank-listed.js A CARD THIS BROWSER CANNOT DRAW IS NO CHOICE (live walk, iPhone 13 WebKit, 31 Dec: a Spanish
   reading set offered questions 1 and 2, both said aloud; where the browser cannot listen card_ drew nothing, so tapping 1 stepped straight
   back). js/shell.js card_ may draw nothing ('') only by a named test of the record, `if (name(x)) return '';`, and the one list
   (screenAll_) leaves out every record that test names, `!name(x)`, so no step offers a value with no card behind it. Planted: the spoken test
   written inline in card_ again; the list forgetting it. A rule of tools/ci.js. */
'use strict';
function run(read, tracked, plant) {
  let t = read('js/shell.js');
  if (plant && plant.p === 'inline') t = t.replace("if (unheard_(x)) return '';", "if (x.answer_type === 'spoken' && !window.SpeechRecognition) return '';");
  if (plant && plant.p === 'list') t = t.replace(' && !unheard_(x))', ')');
  const a = t.indexOf('const card_ = ('), s = t.indexOf('const screenAll_ = ');
  if (a < 0 || s < 0) return ['js/shell.js has no card_ or screenAll_: follow them here'];
  const head = t.slice(a, t.indexOf('\n', a)), list = t.slice(s, t.indexOf('return out; };', s)), out = [];
  /* every empty return in card_'s first line (its guards) */
  const re = /if \(([^;{}]*?)\) return '';/g; let m;
  while ((m = re.exec(head))) { const n = /^!?\s*(\w+)\(x\)$/.exec(m[1].trim());
    if (!n) { out.push('card_ draws nothing on an unnamed test (' + m[1].slice(0, 60) + '): name it (x => ...) and leave it out of screenAll_ too'); continue; }
    if (list.indexOf('!' + n[1] + '(x)') < 0) out.push('card_ draws nothing when ' + n[1] + '(x), and screenAll_ still lists such records: add && !' + n[1] + '(x) to its filter'); }
  return out;
}
module.exports = { run, breaks: [{ what: 'an inline test card_ draws nothing on', p: 'inline' }, { what: 'the list forgetting a test card_ draws nothing on', p: 'list' }],
  fail: 'a record card_ draws nothing for is still offered as a choice', pass: 'every record card_ cannot draw is left out of the one list' };
