/* @family. — tools/checks/papers-pearson-parts.js A PAPER READ WHOLE IS MADE (1 Jan: of 190 crawled papers left in one local read, 112 fell short
   of their printed total and 73 had a part with no key; Pearson 1HI0, 1EN0, 1BI0, 1SC0 most). tools/gen/paper-pdfs.js: a question's total
   printed "(Total for Question 1 = 8 marks)" is read as "is 8 marks" is; a number starred for spelling and grammar ("*5 Write about…") is a
   question; a whole question after one ending "OR", worth the same, is its alternative, counted once (partsTotal skips `alt`). (A part its
   scheme gives no key still leaves its paper: a paper is offered whole or not at all.) Planted: "=" totals not read; the star kept;
   alternatives summed; the stated choices not applied; (c)(i) taken to hold (c)(ii). Also: a choice the paper states, "Answer EITHER
   Question 4 OR Question 5", "EITHER Question 4(c)(i) OR Question 4(c)(ii)" (Pearson 1HI0), its second option counted once (choiceAlts); the sections it lets the candidate choose ("select two sections from B to F", Pearson 1PS0) counted as many as chosen
   (sectionAlts); "* 12" starred with a space; "(Total for Question 2 = 8 marks" unclosed; "(2)   DO NOT WRITE IN THIS AREA" read as the mark; a part's lettered options A–D kept with it (optionEnd), even the one beside the margin note; "For
   Questions 1(c) and 1(d) use Figure 1" moved to the part it names. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const R = path.join(__dirname, '..', '..'), out = [];
  let js = fs.readFileSync(path.join(R, 'tools/gen/paper-pdfs.js'), 'utf8');
  if (plant === 'equals') js = js.split('(?:is|=)').join('is');
  if (plant === 'star') js = js.replace("text = text.replace(/^(\\s*)\\* ?(\\d{1,2} +[A-Z])/gm, '$1 $2')", 'text = text');
  if (plant === 'choice') js = js.replace('  choiceAlts(qpText, got); sectionAlts(qpText, got);\n', '  sectionAlts(qpText, got);\n');
  if (plant === 'sections') js = js.replace(' sectionAlts(qpText, got);\n', '\n');
  if (plant === 'starspace') js = js.replace('\\* ?(\\d{1,2} +[A-Z])', '\\*(\\d{1,2} +[A-Z])');
  if (plant === 'unclosed') js = js.replace('(\\d+) marks?\\)?/i.exec(x.text)', '(\\d+) marks?\\)/i.exec(x.text)');
  if (plant === 'optstrip') js = js.replace("[A-Za-z].*?)[ \\t]{3,}DO NOT WRITE IN THIS AREA[ \\t]*$/gm, '$1')", "[A-Za-z].*?)[ \\t]{3,}DO NOT WRITE IN THIS AREA[ \\t]*$/gm, x => x)");
  if (plant === 'indent') js = js.replace("if (g && +g[1] === last + 1 && last > 0) m = [g[0], g[1], '']; }\n    /* the next number alone", "if (false) m = [g[0], g[1], '']; }\n    /* the next number alone");
  if (plant === 'lone') js = js.replace("k[1].trim().length <= 4) { cur.text += '\\n' + line; return; }", "false) { cur.text += '\\n' + line; return; }");
  if (plant === 'inner') js = js.replace("last > 0 && !innerList(cur, line)) m =", "last > 0) m =");
  if (plant === 'swallow') js = js.replace(" && !innerList({ text: L.slice(0, i).join('\\n') }, l); });", '; });');
  if (plant === 'squares') js = js.replace("[\\uf020-\\uf0ff\\u25a0])\\1{2,}", "[\\uf020-\\uf0ff])\\1{2,}");
  if (plant === 'dytop') js = js.replace(" || /^d[a-z]$/.test(t))", " || false)");
  if (plant === 'boxsmall') js = js.replace("\\u27e6s:(\\d)\\u27e7([ \\t]{0,4}\\.", "\\u27e6z:(\\d)\\u27e7([ \\t]{0,4}\\.");
  if (plant === 'options') js = js.replace('    if (e >= 0) e += optionEnd(L.slice(e + 1));\n', '\n');
  if (plant === 'optnote') js = js.replace("if (!m && (!l.trim() || NOT_WRITE_RE.test(l))) continue;", "if (!l.trim() || NOT_WRITE_RE.test(l)) continue;");
  if (plant === 'optnote') js = js.replace("[A-Za-z].*?)[ \\t]{3,}DO NOT WRITE IN THIS AREA[ \\t]*$/gm, '$1')", "[A-Za-z].*?)[ \\t]{3,}DO NOT WRITE IN THIS AREA[ \\t]*$/gm, x => x)");
  if (plant === 'forq') js = js.replace(" || /^\\s*For Questions? \\d{1,2}\\s?\\([a-z]\\)/.test(l)", '');
  if (plant === 'margin') js = js.split("IN THIS AREA[ \\t]*$/gm, '$1')").join("IN THIS AREA[ \\t]*$/gm, x => x)");
  if (plant === 'under') js = js.replace("(/\\d[a-z]$/.test(p) && /^[ivx]/.test(r))", '/^[ivx]/.test(r)');
  if (plant === 'alt') js = js.replace('(g.alt ? 0 : +g.marks || 0)', '(+g.marks || 0)');
  if ((js.match(/\(Total for Question \\d\+ \(\?:is\|=\) \\d\+ marks\?\\\)|\(Total for Question \(\\d\+\) \(\?:is\|=\) \(\\d\+\) marks\?\\\)/g) || []).length < 2) out.push('a question total printed "= 8 marks" is not read: the question has no marks');
  /* the live functions, from the (maybe planted) source */
  const m = {}; const tmp = path.join(R, 'tools/gen/.papers-pearson-parts.tmp.js'); fs.writeFileSync(tmp, js);
  try { delete require.cache[tmp]; Object.assign(m, require(tmp)); } finally { fs.rmSync(tmp, { force: true }); }
  const q = m.parts('1 Identify a word.\n   (Total for Question 1 = 1 mark)\nEITHER\n*2 Write about a time.\n   (Total for Question 2 = 40 marks)\nOR\n*3 Write about a secret.\n   (Total for Question 3 = 40 marks)\n', 'P-1EN0-1806-01');
  if (q.map(x => x.q).join() !== '1,2,3') out.push('the starred questions are not read as questions: read ' + JSON.stringify(q.map(x => x.q)));
  { const got = '1:8 2:8 3:16 4a:4 4b:12 4ci:16 4cii:16 5a:4 5b:12 5ci:16 5cii:16'.split(' ').map(x => ({ place: x.split(':')[0], marks: +x.split(':')[1] }));
    m.choiceAlts('Answer EITHER Question 4 OR Question 5.\nAnswer Question 4(a), Question 4(b) and EITHER Question 4(c)(i) OR Question 4(c)(ii).\nEITHER Question 5(c)(i) OR Question 5 (c)(ii)', got);
    if (m.partsTotal(got) !== 64) out.push('a choice the paper states ("Answer EITHER Question 4 OR Question 5", "EITHER Question 4(c)(i) OR Question 4(c)(ii)") is counted twice: 1HI0 reads ' + m.partsTotal(got) + ' of 64'); }
    if (!/\n  choiceAlts\(qpText, got\);/.test(js)) out.push('the reader does not apply the choices its paper states');
  if (m.parts('1 Identify a word.\n   (Total for Question 1 = 1 mark)\n* 2 Jeff is 27 years old.\n   (Total for Question 2 = 9 marks)\n', 'P-1PS0-2206-02').map(x => x.q).join() !== '1,2') out.push('a number starred with a space ("* 2 Jeff is…") is not read as a question');
  if (!/\(\\d\+\) marks\?\\\)\?\/i\.exec\(x\.text\)/.test(js)) out.push('a question total printed without its closing bracket ("(Total for Question 2 = 8 marks") is not read');
  if (!js.includes("IN THIS AREA[ \\t]*$/gm, '$1')")) out.push('a mark printed beside the margin note ("(2)   DO NOT WRITE IN THIS AREA") is not read');
  { const got = ['1a:1', '1b:36', '6:1', '7:20', '13:1', '14:20', '20:21', '27:21', '34:21'].map(x => ({ place: x.split(':')[0], marks: +x.split(':')[1] }));
    const T = 'Sections B to F – select two sections from Sections B to F.\nTOTAL FOR SECTION A = 37 MARKS\n' + 'BCDEF'.split('').map(c => 'TOTAL FOR SECTION ' + c + ' = 21 MARKS').join('\n');
    m.sectionAlts(T, got); if (m.partsTotal(got) !== 79) out.push('the sections a paper lets the candidate choose ("select two sections from B to F") are all counted: 1PS0 reads ' + m.partsTotal(got) + ' of 79');
    if (!/ sectionAlts\(qpText, got\);\n/.test(js)) out.push('the reader does not apply the sections its paper lets the candidate choose'); }
  { const t = '1 (a) Name one gland.\n(1)\n(b) How is adrenalin transported?\n(1)\nA by transpiration\nB by osmosis\nC dissolved in blood plasma\nD carried by red blood cells   DO NOT WRITE IN THIS AREA\nFor Questions 1(c) and 1(d) use Figure 1 to decide whether A, B, C or D is correct.\n(c) What name is given to it?\n(1)\n(d) Name the gland.\n(1)\n   (Total for Question 1 = 4 marks)\n';
    const q = m.parts(t, 'P-1BI0-1906-2F'), of = p => (q.find(x => x.part === p) || {}).text || '';
    if (!/D carried/.test(of('b')) || /dissolved|carried/.test(of('c'))) out.push('a part\'s lettered options ("A by transpiration … D carried by red blood cells") are split into the next part');
    if (/DO NOT WRITE/.test(of('b'))) out.push('the margin note beside an option ("D carried by red blood cells   DO NOT WRITE IN THIS AREA") is read as its words');
    if (/For Questions 1\(c\)/.test(of('b'))) out.push('the words "For Questions 1(c) and 1(d) use Figure 1" stay with the part before them'); }
  if (m.parts('1 Name a cell.      [1]\n2 Two students investigated bacteria.\n   (a) Name one.                [1]\n\n                                                       22\n    3 The cheetah, Acinonyx jubatus, is a cat.\n   (a) State one.               [2]\n', 'P-OCR-H420-1806-02').map(x => x.q).filter((q, i, a) => a.indexOf(q) === i).join() !== '1,2,3')
    out.push('the next question\'s number set four in, one space, then its words ("    20 The cheetah", OCR H420 June 2018 2) is read into the question before');
  { const ids = t => m.parts(t, 'P-OCR-J248-2011-02').map(x => x.id.split('-').pop()).join();
    const a = ids('1 Name it.   [1]\n2 Students investigate.\n   (a) Another student.     [4]\n   (b) The students now investigate.\n             (i)   Plot a graph of the results on the grid.\n          (s)      80\n                   60\n                                [3]\n         (ii)      What is the reaction time at 25 °C?   [1]\n   (c) Next.   [1]\n');
    if (a !== '1,2,2a,2b,2bi,2bii,2c') out.push('a graph\'s unit "(s)" under (b)(i) is read as a part: ' + a);
    const L = '1      Look at some of the stages in mitosis.\n\n       1     The nuclear membrane forms.\n\n       2     The nuclear membrane breaks down.\n\n       3     Chromosomes separate.\n\n       Your answer            [1]\n2      The diagram shows apparatus.\n       Your answer            [1]\n';
    const b = ids(L); if (b !== '1,2') out.push('a list numbered inside a question ("       2     The nuclear membrane breaks down.") is read as the next question: ' + b);
    const sw = m.parts(L, 'P-OCR-J247-1806-03')[0]; if (sw && m.swallowed && m.swallowed(sw.text, sw.q)) out.push('a question\'s own numbered list is taken as a later question it swallowed');
    const c = m.parts('0   1       This question is about silver iodide.\n\n0   \u27e6s:1\u27e7 . \u27e6s:1\u27e7 Define the term enthalpy of lattice formation.\n                                   [2 marks]\n0   1 . 2   Some data are shown.\n                                   [2 marks]\n', 'P-AQA-7405-1706-1').map(x => x.id.split('-').pop()).join();
    if (!/011/.test(c)) out.push('a boxed number read as small type ("0   ⟦s:1⟧ . ⟦s:1⟧") is no label: ' + c); }
  { const q = m.parts('1.     Use the Newton–Raphson method once to obtain a second approximation.\n                                                                           (3)\n*P75693A0644*                                                     ■■■■\n■■■■                    *P75693A0744*                                          Turn over\n\n                                                                                dy\n2. Given that y = x 2, use differentiation from first principles to show that      = 2x\n                                                                                dx\n                                                                           (4)\n', 'P-9MA0-2406-P1', false, true);
    const of = n => (q.find(x => x.q === n) || {}).text || '';
    if (/■|P75693A|Turn over/.test(m.words(of('1')))) out.push('a Pearson page edge of black squares ("*P75693A0644*   ■■■■") is read as the question\'s words');
    if (/dy/.test(of('1')) || !/dy/.test(of('2'))) out.push('a derivative\'s top ("dy" over "= 2x") is left with the question before'); }
  if (m.partsTotal([{ marks: 1 }, { marks: 40 }, { marks: 40, alt: true }]) !== 41) out.push('an alternative question is counted twice in the paper\'s total');
  return out;
}
const PLANTS = ['equals', 'star', 'alt', 'choice', 'under', 'sections', 'starspace', 'unclosed', 'margin', 'options', 'optnote', 'forq', 'optstrip', 'indent', 'lone', 'inner', 'swallow', 'boxsmall', 'squares', 'dytop'];
module.exports = { fail: 'a crawled paper read whole is left unmade', pass: 'a paper read whole is made: "=" totals, starred numbers, alternatives once',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('papers-pearson-parts: ' + x)); console.log('papers-pearson-parts: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
