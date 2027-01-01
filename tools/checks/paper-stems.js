/* @family. — tools/checks/paper-stems.js A QUESTION'S SHARED START IS ITS OWN CARD, AND THE WORDS UNDER ONE QUESTION'S MARKS ARE THE NEXT
   QUESTION'S (owner, 25 Dec, owner.json "Questions, answers and marking": the text, diagram or table above 7a and 7b is a card of its own, no
   answer box, no marks; live walk: AQA 7182 Nov 2020 Paper 1 printed "A researcher investigated retrieval failure … Table 1", the start of 06
   to 08, under 05.3's [1 mark], and the importer read it as 05.3's words, its table on 05.1, and dropped 05's own start). Fails when
   tools/gen/paper-pdfs.js parts does not keep a numbered question's start apart (S-), or leaves words set below a question's last marks on
   it rather than the next question's start, or moves the answer space's own words ("You may use this space to plan your answer"). A source booklet bound after
   the last question is not its words. Made-up paper; planted: the booklet read on, nothing moved, everything after the marks moved. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const FILE = path.join(__dirname, '..', 'gen', 'paper-pdfs.js');
const TEXT = ['0 1   Discuss the role of memory in everyday life, with examples.', '                                                [16 marks]', '', '      You may use this space to plan your answer.', '',
  '0 2       Which type of long-term memory would be most associated with the following?', '', '0 2 . 1   Stored with reference to time and place', '                                                [1 mark]', '',
  '0 2 . 2   Difficult to describe in words', '                                                [1 mark]', '', '      A researcher investigated retrieval failure using two groups.', '', '                Table 1', '',
  '0 3   State one advantage of an independent groups design.', '                                                [1 mark]', ''].join('\n');
function load(edit) {
  if (!edit) return require(FILE);
  let src = fs.readFileSync(FILE, 'utf8'); edit.forEach(([a, b]) => { src = src.replace(a, b); });
  const m = new Module(FILE, module); m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE)); m._compile(src, FILE); return m.exports;
}
function faults(edit) {
  const out = [], q = load(edit).parts(TEXT, 'P-AQA-9999-2011-1'), by = id => q.find(x => x.id === id) || { text: '' };
  if (!/Which type of long-term memory/.test(by('S-Q-AQA-9999-2011-1-02').text)) out.push('question 02\'s own start is not kept apart as its stem');
  if (/researcher/.test(by('Q-AQA-9999-2011-1-022').text)) out.push('words below 02.2\'s marks are left on 02.2');
  const own = by('Q-AQA-9999-2011-1-03').text; /* (a question of one part takes them as its own words: no start card over a single card) */
  if (!/researcher investigated/.test(own) || !/Table 1/.test(own) || q.some(x => /^S-Q-AQA-9999-2011-1-03/.test(x.id))) out.push('words below 02.2\'s marks are not question 03\'s own opening words');
  if (q.some(x => /^S-.*-02/.test(x.id) && /plan your answer/.test(x.text))) out.push('the answer space\'s own words became the next question\'s start');
  if (!/State one advantage/.test(own) || own.indexOf('researcher') > own.indexOf('State one advantage')) out.push('question 03\'s own words lost, or set before the words above them');
  /* the next part's letter laid out far in (9BS0 June 2023 Paper 1's "(c) Using the data in Extract F" at column 68: 2c read into 2b) */
  { const t = ['1 (a) Explain one reason for the change.', '                                  (4)', '', '                                                                    (b) Using the data in Extract F, assess the decision.', '             in Japan.', '                                  (10)'].join('\n');
    if (load(edit).parts(t, 'P-9BS0-2306-P9').map(x => x.id.split('-').pop()).join() !== '1a,1b') out.push('a part\'s letter set far in is read into the part before'); }
  /* within a question: the next part's context set under this part's "(n)" (9BS0 June 2023 Paper 1's 1d held 1e's "Deliveroo could adopt …") */
  { const t = ['1 (a) Assess the value of research data to the business.', '                                  (12)', '             In order to improve motivation, the business could adopt two theories.', '  (b) Evaluate these two options and recommend one.', '                                  (20)'].join('\n');
    const q = load(edit).parts(t, 'P-9BS0-2306-P9'), a = (q.find(x => /1a$/.test(x.id)) || {}).text || '', b = (q.find(x => /1b$/.test(x.id)) || {}).text || '';
    if (/could adopt/.test(a) || !/could adopt/.test(b)) out.push('the next part\'s context under a part\'s marks stays on that part'); }
  /* AQA sets a part's answer after its marks: "[1 mark]" then "Tick (✓) one box in each row" and its choices stay on that part (8461 June 2025 1F) */
  { const t = ['0 1   This question is about cells.', '0 1 . 1   Which cell has a nucleus?', '                                  [1 mark]', '            Tick (✓) one box in each row.', '            All of the bacteria would have been killed by the drug.', '',
      '0 2   A student investigated the rate of photosynthesis in pondweed.', '0 2 . 1   What is the independent variable?', '                                  [1 mark]'].join('\n');
    const q = load(edit).parts(t, 'P-AQA-9999-2506-1F');
    if (!/Tick/.test((q.find(x => /-011$/.test(x.id)) || {}).text || '') || q.some(x => /^S-.*-02/.test(x.id) && /bacteria/.test(x.text))) out.push('a part\'s own answer set after its marks became the next question\'s start'); }
  /* a held shared start (S-Q-…) takes its words by the Ledger's door, alone (backend/library-machine.gs libMachineRowOk_) */
  { const B = require('../lib/backend-vm.js').load({ at: true, src: edit ? { 'library-machine.gs': edit.reduce((x, [a, b]) => x.replace(a, b), fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'library-machine.gs'), 'utf8')) } : undefined });
    if (B.$('libMachineRowOk_({ id: "S-Q-AQA-9999-2506-1F-02", html: "<p>A student investigated.</p>" })') !== true || B.$('libMachineRowOk_({ id: "S-Q-AQA-9999-2506-1F-02", html: "<p>x</p>", answer: "y" })') !== false)
      out.push('the Ledger\'s door refuses a held shared start\'s words, or takes an answer with them'); }
  /* a source booklet bound after the last question (9BS0 June 2023 Paper 1: 2e held its cover and every extract) is not its words */
  if (/Extract A|Source Booklet|Level 3 GCE/.test(load(edit).words('Evaluate these two options.\nBoard Level 3 GCE\nTuesday 23 May 2023\nPAPER 1: Marketing\nSource Booklet\nExtract A'))) out.push('a source booklet bound after the paper is read as its last question\'s words');
  return out;
}
module.exports = { fail: 'a shared start is lost, or words under a question\'s marks stay on it', pass: 'each shared start is kept apart; words under a question\'s marks start the next question',
  run: (t, tr, p) => faults(p && p.edit), breaks: [{ what: 'nothing moved after the marks', edit: [['if (!said.length || tail.some(l => STEM_ASK.test(l))) return;', 'return;']] },
    { what: 'within a question nothing moved', edit: [['if (same || !out.some(w => w.q === y.q && w.part)) { y.text', 'if (same) return; if (!out.some(w => w.q === y.q && w.part)) { y.text']] },
    { what: 'a far-set letter not read', edit: [["!loose && !dotted && (m => m &&", "false && (m => m &&"]] },
    { what: 'a part\'s answer moved on', edit: [['|| tail.some(l => STEM_ASK.test(l))', '']] },
    { what: 'the door refusing a held start', edit: [['if (/^S-Q-/.test(id)) return !!words &&', 'if (/^S-Q-/.test(id)) return false &&']] },
    { what: 'the booklet read on', edit: [['|^(?:source|resource) booklet$/i', '/i']] },
    { what: 'the answer space moved too', edit: [['!STEM_NOT.test(l) && (/^', '(/^'], ['&& !STEM_NOT.test(l) && /[A-Za-z]{2,}', '&& /[A-Za-z]{2,}']] }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('paper-stems: ' + x)); console.log('paper-stems: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
