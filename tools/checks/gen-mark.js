/* @family. — tools/checks/gen-mark.js EVERY GENERATED QUESTION IS WHOLE AND MARKS ITS OWN ANSWER (owner, 21 Dec: "I want to sit down and do any
   @family learning-web question without testing anything myself"). Every template of the learning web (tools/lib/qgen.js, each country's
   sub-topics, each fixed set of ten) made into its questions, as tools/gen-questions.js writes them, and for each one:
     WHOLE: its words, typeset by the site's own typesetter (js/shared-typeset.js typeset_, as the card draws them), show no raw notation
       ({x}, NaN, undefined, a ^ or \ left showing, [object …]); a figure the row names is drawn.
     MARKED: through the one marker's entry (js/mark-levels.js markAnswer_, as the site and the emailed sheet mark): its key is right; each
       `typed` form a child would write is right; the same key written the other ways a child types it is right (a coordinate without its
       spaces, a unit on its number, a minus as − or -, spaces round it); the template's planted near miss (`wrong`) is wrong; a one-term
       algebra key's number alone (7 for 7m, where the question writes m as a letter) is wrong. A `rule:` key and a drawn or scheme answer are proved elsewhere (tools/checks/
       answer-path.js, one-draw). Shared rules only: a fault is fixed in the marker (js/shared-marking.js) or the template, never here.
   Planted: the marker's comma rule gone ((3,7) against (3, 7)); a unit on its number not read (51V); a letter on a number not required (7
   for 7m); a power in markup read as its base; a template whose near miss is its key. because: owner (never a wrong score; every fault a permanent check) */
'use strict';
const vm = require('vm');
const PLANTS = {
  sup: s => s.replace(".replace(/<sup>\\s*([^<]*?)\\s*<\\/sup>(?!\\s*(?:&frasl;|\\/|\\u2044))/gi, '^$1')", ''),
  comma: s => s.replace(".replace(/\\s*,\\s*/g, ', ')", ''),
  glue: s => s.replace('if (glue(a) === glue(given)) return true;', ''),
  letter: s => s.replace("if (L && !/[a-z]/.test(markNorm_(given))", 'if (false').replace('return tight(given) === tight(a); }', '}'), /* both letter rules: on its own, and a variable is no unit */
};
const A = { key: 'answer', accept: 'accept', or: '|' };
/* A RAW MARK LEFT SHOWING after typesetting, in the words a student reads */
const RAW = /\{[^}]*\}|\bNaN\b|\bundefined\b|\[object |\\[a-z]+|\^|\$|\ban? [pmgslh] (?:coin|note|weight|bag|piece|stamp)\b/; /* … or a measure that lost its 1 (a p coin) */
function load(read, plant) {
  const sm = (PLANTS[plant] || (s => s))(read('js/shared-marking.js'));
  const box = { WORDS_FILE: {}, module: undefined };
  vm.runInNewContext(sm + '\n' + read('js/mark-levels.js') + '\nthis.M = markAnswer_;', box);
  const ts = { text_: k => k }; vm.createContext(ts); vm.runInContext(read('js/cards-render.js') + '\n' + read('js/shared-typeset.js') + '\nthis.T = typeset_;', ts);
  return { M: box.M, T: ts.T, D: { rows: require('../lib/marking-rows.js')(read) } };
}
/* THE OTHER WAYS A CHILD TYPES THE SAME KEY (each must be right wherever the key is) */
const forms = k => [...new Set([k.replace(/(\d) (?=[A-Za-zΩ°%])/g, '$1'), k.replace(/\(\s*/g, '(').replace(/,\s*/g, ','), k.replace(/,\s*/g, ' , '),
  k.replace(/-/g, '\u2212'), k.replace(/\u2212/g, '-'), ' ' + k + ' '])].filter(v => v !== k);
function run(read, tracked, plant) {
  const QG = require('../lib/qgen.js'), CU = require('../lib/curriculum.js'), { JSDOM } = require('jsdom');
  const L = load(read, plant && plant.marker), doc = new JSDOM('').window.document, div = doc.createElement('div');
  const bad = {}, say = (t, s) => { (bad[t] = bad[t] || []).push(s); };
  let n = 0;
  QG.bindings(QG.table(), CU.entries()).filter(x => x.b).forEach(x => { const t = x.b; let qs;
    if (plant && Object.keys(bad).length) return; /* a planted break needs only its first catch */
    try { qs = QG.fixed(t, x.e.T); } catch (e) { say(t.id, 'is not made: ' + e.message); return; }
    qs.forEach(q => { n++;
      div.innerHTML = L.T('<p>' + QG.html(q.text) + '</p>');
      if (RAW.test(div.textContent)) say(t.id, 'shows raw notation: ' + div.textContent.slice(0, 90));
      if (t.diagram && !(q.diagram && /<svg[\s\S]*<\/svg>/.test(q.diagram.svg || ''))) say(t.id, 'names a figure it does not draw');
      if (t.draw || t.scheme) return;
      const wrong = plant && plant.wrongIsKey ? q.key.split('|')[0].trim() : q.wrong;
      const w = { html: '<p>' + QG.html(q.text) + '</p>', answer: '<b>' + QG.html(q.key.split('|')[0].trim()) + '</b>', accept: q.key, answer_type: t.answer_type, marks: String(t.marks) };
      const mark = g => { try { return L.M(w, g, '', A, L.D); } catch (e) { return 'throws ' + e.message; } };
      const right = g => { const r = mark(g); return r === true || (r && typeof r === 'object' && r.marks === +t.marks); };
      const gave = g => { const r = mark(g); return r === true || (r && typeof r === 'object' && r.marks > 0); };
      const k = q.key.split('|')[0].trim();
      const want = /^rule:/i.test(k) ? [] : [k].concat(forms(k));
      want.concat(...q.typed.map(s => s.split(' | '))).forEach(g => { if (!right(g)) say(t.id, '"' + g + '" marked wrong against ' + q.key.slice(0, 60) + ' (' + q.text.slice(0, 60) + ')'); });
      if (wrong != null && gave(wrong)) say(t.id, 'its near miss "' + wrong + '" marked right (' + q.text.slice(0, 60) + ')');
      const one = /^(\d+)([a-z])$/.exec(k); if (one && new RegExp('(^|[^a-z0-9])' + one[2] + '(?![a-z])').test(q.text.toLowerCase()) && gave(one[1])) say(t.id, '"' + one[1] + '" marked right against ' + k);
    }); });
  if (!n) return ['no generated question was made'];
  return Object.keys(bad).map(id => id + ' (' + bad[id].length + '): ' + bad[id][0]);
}
module.exports = { run,
  fail: 'a generated question shows raw notation, or does not mark its own answer right and its near miss wrong',
  pass: 'every generated question whole, its key, typed forms and other spellings right, its near miss wrong (markAnswer_)',
  breaks: [
    { what: 'the marker\'s comma rule gone', marker: 'comma', files: {} },
    { what: 'a unit on its number not read', marker: 'glue', files: {} },
    { what: 'a letter on a number not required', marker: 'letter', files: {} },
    { what: 'a power written as markup read as its base (1.3 × 10^0 against 1.3 × 10<sup>-1</sup>)', marker: 'sup', files: {} },
    { what: 'a template whose near miss is its key', wrongIsKey: true, files: {} },
  ] };
