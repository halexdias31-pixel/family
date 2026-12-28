/* @family. — tools/checks/ms-number-below.js A SCHEME'S NUMBERS AS AQA PRINTS THEM (27 Dec: four AQA 7677 Biblical Hebrew papers held, "some part
   lacks marks or answer"; AQA 7191 June 2024 Paper 2's 06 ending with 07's first line, its 02 holding the "Section B / Topic B1" heading): the
   one reader (tools/gen/paper-pdfs.js parts, words) reads, in a mark scheme, a part's letter set right after its number ("02.4a"), a
   two-digit part alone on its line or before Hebrew, a bullet or "a)" ("02.11", "02.10   ‫…", "02.12   a) kamatz"), and a number printed
   below its question's first line ("07   20" under "Applying material ..."); and drops a paper's section and topic headings from a
   question's words. Planted: each of those undone in the reader's source. */
'use strict';
const path = require('path'), Module = require('module'), FILE = 'tools/gen/paper-pdfs.js';
const PLANTS = {
  glued: t => t.replace('|(?<=\\.\\s{0,4}\\d{1,2})[a-h](?=\\s{2,})', ''),
  twodigit: t => t.replace("|[a-h]\\s{2,}|\\s*$|\\s{2,}(?:[a-h]\\)|[\\u2022\\u200e\\u200f\\u202a-\\u202e\\u0590-\\u05ff]))", ')'),
  below: t => t.replace("if (cur && loose && !above && /^\\s*\\d{0,2}\\s*$/.test(line.slice(m[0].length)))", 'if (false)'),
  heading: t => t.replace('|section [a-z]|section [a-z]\\s+[–—-]\\s+\\S.*|topic [a-z]\\d{1,2}\\b.*|choose one topic from this section\\b.*', ''),
};
const MS = ['01      The passage for translation.                     20', '', '02.1    A lion met him.                                  1', '', '02.4a   To answer a riddle.                              1', '02.4b   Within the seven days of the feast           2', '',
  '02.10   \u202b\u05d4\u202c Interrogative                                 1', '', '02.11', '        Piel, causative                          2', '', '02.12   a) kamatz, first person imperfect prefix,  1',
  '        b) patach, interrogative                    1', '', '03      Outline and explain two ways in which         10', '        the family changes.', '',
  '              Applying material from Item A and your knowledge, evaluate the Marxist', '04                                                                                                 20',
  '              approach to the role of culture in society.'].join('\n');
const QP = ['0     1       Outline two characteristics of field experiments in sociological research.', '                                                                [4 marks]', '', '0     2       Evaluate the advantages of using positivist methods in sociological research.', '                                                                [16 marks]', '',
  '                                                    Section B', '', '                Choose one topic from this section and answer all the questions on that topic.', '',
  '                                        Topic B1 Culture and Identity', ''].join('\n');
function load(read, plant) {
  const src = read(FILE), t = plant ? PLANTS[plant](src) : src; if (plant && t === src) return null;
  const m = new Module(path.join(__dirname, '..', '..', FILE)); m.filename = m.id; m.paths = Module._nodeModulePaths(path.dirname(m.id)); m._compile(t, m.id); return m.exports;
}
function run(read, tracked, plant) {
  const P = load(read, plant && plant.p); if (!P) return ['the plant did not apply: ' + plant.p];
  const bad = [], got = P.parts(MS, 'P-AQA-7677-2406-1', true), by = new Map(got.map(x => [P.placeOf(x.q, x.part), x.text]));
  ['2.4a', '2.4b', '2.10', '2.11', '2.12'].forEach(p => { if (!by.has(p)) bad.push('a scheme\'s part ' + p + ' as AQA prints it is not read: ' + [...by.keys()].join(' ')); });
  if (!/Applying material/.test(by.get('4') || '') || /Applying material/.test(by.get('3') || '')) bad.push('a number printed below its question\'s first line leaves that line on the part before');
  const w = P.words(P.parts(QP, 'P-AQA-7191-2406-2').map(x => x.text).join('\n'));
  if (/Section B|Topic B1|Choose one topic/.test(w)) bad.push('a paper\'s section and topic headings are read into a question\'s words: ' + JSON.stringify(w.slice(-120)));
  return bad;
}
module.exports = { run, fail: 'a mark scheme\'s numbers as AQA prints them are not read', pass: 'scheme parts "02.4a", "02.11", "02.12 a)", a number below its first line, and section headings dropped, all read',
  breaks: Object.keys(PLANTS).map(p => ({ what: p, p })) };
