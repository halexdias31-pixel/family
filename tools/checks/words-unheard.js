/* @family. — tools/checks/words-unheard.js A FETCH THAT FAILED SAYS NOTHING ABOUT THE WORDS (sweep run 51494072052, 24 Dec: the backend
   unreached twice, Info cards › GCSE English Language › Sentence Structure was taken as empty and hidden, so the Finder's chosen topic drew
   nothing, the path stepped back and the address kept the topic: path-lost, the topic row offered again, choice-again, no-op-choice).
   Run: what learnWords_ makes of the backend's reply (a dropped line is apiSend_'s {}: no answer, never empty words), then its `got` and learnShort_, taken from js/learn.js, are run on a card that asks nothing whose words failed twice: it must stay
   a card (not short); the same card answered with no words is short; a later answer forgets the failure.
   Planted: a failure not remembered as unheard; no reply read as empty words. because: site.form (only choices it can keep) */
'use strict';
function run(read, tracked, b) {
  let s = read('js/learn.js');
  if (b && b.p === 'empty') s = s.replace(' && Object.keys(d).length ? d.tasks', ' ? d.tasks');
  if (b && b.p === 'never') s = s.replace(' if (!tasks) learnHearAgain_(t);', '');
  if (b && b.p === 'forgot') s = s.replace("LEARN.unheard[tasks ? 'delete' : 'add'](t);", '');
  const got = /^ {2}const got = \(ids, tasks\) => \{[^\n]*$/m.exec(s), short = /^const learnShort_ = x => \{[\s\S]*?\};$/m.exec(s);
  if (!got || !short) return ['js/learn.js: learnWords_\'s got or learnShort_ was not found'];
  const heard = {}, make = () => new Function('LEARN', 'askDone_', 'keep', 'paint', 'learnWire_', 'learnAsk_', 'asking_', 'learnShown_', 'learnHearAgain_', 'learnWordsPaint_', got[0] + '\n' + short[0] + '\nreturn { got, learnShort_ };')(
    { again: new Set(), unheard: new Set(), words: {} }, () => {}, () => {}, () => {}, x => x.id, () => null, () => false, x => String(x.lib_has || '').split(/\s+/).filter(Boolean), t => (heard.again = heard.again || []).push(t), () => {});
  const reply = /\.then\(d => got\(ids, ([^\n]*?)\)\)/.exec(s) || /\.then\(d => \(([^\n]*?)\)\) \/\* no reply at all/.exec(s), out0 = []; /* (a reply read in one place, its call made gently for mark schemes, 30 Dec) */
  if (!reply) return ['js/learn.js: what learnWords_ makes of the backend\'s reply was not found'];
  const read1 = new Function('d', 'return ' + reply[1] + ';');
  if (read1({}) !== null) out0.push('no reply at all ({}) is read as words that came back empty');
  if (read1({ error: 'At most 50 tasks at a time.' }) !== null) out0.push('a refused ask ({error}) is read as words that came back empty (live, 24 Dec: a 100-question paper drew nothing)');
  if (read1({ success: false }) !== null) out0.push('a refused reply is read as words');
  if (!read1({ success: true, tasks: { 'ct:X#1': { body: 'b' } } })) out0.push('a reply with words is not read');
  const card = { id: 'ct:X#1', lib_has: 'body' }, out = out0;
  { const f = make(); f.got(['ct:X#1'], null); f.got(['ct:X#1'], null); if (f.learnShort_(card)) out.push('a card whose words failed twice to come is hidden as empty'); }
  { const f = make(); f.got(['ct:X#1'], {}); if (!f.learnShort_(card)) out.push('a card the backend answered with no words is not taken as empty'); }
  { const f = make(); f.got(['ct:X#1'], null); f.got(['ct:X#1'], null); f.got(['ct:X#1'], {}); if (!f.learnShort_(card)) out.push('an answer after a failure did not forget the failure'); }
  { heard.again = []; const f = make(); f.got(['ct:X#1'], null); f.got(['ct:X#1'], null); if (!heard.again.includes('ct:X#1')) out.push('words that never came are never asked again (live, 24 Dec: every question path stuck with no card)'); }
  return out;
}
module.exports = { run, fail: 'a card whose words never came is hidden, so a Finder choice empties', pass: 'a failed fetch never hides a card that asks nothing',
  breaks: [{ what: 'unheard words never asked again', p: 'never' }, { what: 'a failure not remembered as unheard', p: 'forgot' }, { what: 'no reply read as empty words', p: 'empty' }] };
