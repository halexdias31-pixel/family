/* @family. — tools/checks/lang-words.js EVERY GENERATED QUESTION IN EVERY LANGUAGE IT HAS (owner, 22 Dec: "any country, any language": content
   stored once, each language a view). Each template carrying `words.<lang>` (tools/lib/qgen.js), its fixed set made as tools/gen-questions.js
   makes it, and for each question and language:
     SHOWN: the device picks that language's sentence (js/learn.js learnInLang_, with lang_ that language) and the English one otherwise;
       typeset by the site's own typesetter it shows no raw notation, and a decimal is written with the language's own mark (Intl).
     MARKED: its key, written with that language's decimal mark (3,5 in pt-BR) and with a point, is right through the one marker
       (js/mark-levels.js markAnswer_).
   Planted: the marker's comma reading gone; the device ignoring the language. because: persons */
'use strict';
const vm = require('vm');
const A = { key: 'answer', accept: 'accept', or: '|' };
const RAW = require('./gen-render.js').RAW; /* the raw notation the card must never show, said once */
const mark = lang => new Intl.NumberFormat(lang).formatToParts(1.5).find(p => p.type === 'decimal').value;
function run(read, tracked, plant) {
  const QG = require('../lib/qgen.js'), CU = require('../lib/curriculum.js'), { JSDOM } = require('jsdom');
  let ml = read('js/mark-levels.js'), lj = read('js/learn.js');
  if (plant && plant.p === 'comma') ml = ml.replace("const rs = [...new Set(markReadings_(given == null ? '' : given)", "const rs = [...new Set([given == null ? '' : given]");
  const box = { WORDS_FILE: {}, module: undefined };
  vm.runInNewContext(read('js/shared-marking.js') + '\n' + ml + '\nthis.M = markAnswer_;', box);
  const ts = {}; vm.createContext(ts); vm.runInContext(read('js/cards-render.js') + '\n' + read('js/shared-typeset.js') + '\nthis.T = typeset_;', ts);
  const i = lj.indexOf('function learnInLang_('), src = i < 0 ? '' : lj.slice(i, lj.indexOf('\n}\n', i) + 3);
  const dev = { LANG: 'en' }; vm.runInNewContext('function lang_() { return ' + (plant && plant.p === 'lang' ? "'en'" : 'LANG') + '; }\n' + src + '\nthis.pick = learnInLang_;', dev);
  const D = { rows: require('../lib/marking-rows.js')(read) }, div = new JSDOM('').window.document.createElement('div'), bad = {}, say = (t, s) => { (bad[t] = bad[t] || []).push(s); };
  let n = 0, langs = new Set();
  QG.bindings(QG.table(), CU.entries()).filter(x => x.b && x.b.words).forEach(x => { const t = x.b; let qs;
    try { qs = QG.fixed(t, x.e.T); } catch (e) { say(t.id, 'is not made: ' + e.message); return; }
    qs.forEach(q => Object.keys(t.words).forEach(l => { n++; langs.add(l);
      const w = q.words && q.words[l]; if (!w || !w.text) { say(t.id, l + ': no sentence'); return; }
      const words = { html: '<p>' + QG.html(q.text) + '</p>', words_lang: JSON.stringify({ [l]: { html: '<p>' + QG.html(w.text) + '</p>' } }) };
      dev.LANG = l; const shown = typeof dev.pick === 'function' ? dev.pick(words) : null;
      if (!shown || shown.html !== '<p>' + QG.html(w.text) + '</p>') { say(t.id, l + ': the device does not show its sentence'); return; }
      div.innerHTML = ts.T(shown.html);
      if (RAW.test(div.textContent)) say(t.id, l + ' shows raw notation: ' + div.textContent.slice(0, 90));
      if (mark(l) !== '.' && /\d\.\d/.test(w.text)) say(t.id, l + ' writes a decimal with a point: ' + w.text.slice(0, 80));
      if (t.draw || t.scheme) return;
      const k = q.key.split('|')[0].trim(); if (/^rule:/i.test(k)) return;
      const rec = { html: shown.html, answer: '<b>' + QG.html(k) + '</b>', accept: q.key, answer_type: t.answer_type, marks: String(t.marks) };
      const right = g => { let r; try { r = box.M(rec, g, '', A, D); } catch (e) { r = false; } return r === true || (r && typeof r === 'object' && r.marks === +t.marks); };
      [k, k.replace(/(\d)\.(\d)/g, '$1' + mark(l) + '$2')].forEach(g => { if (!right(g)) say(t.id, l + ': "' + g + '" marked wrong against ' + q.key.slice(0, 60)); });
    })); });
  if (!n) return ['no template has words in another language'];
  return Object.keys(bad).map(id => id + ' (' + bad[id].length + '): ' + bad[id][0]);
}
module.exports = { run,
  fail: 'a generated question in another language is not shown, shows raw notation or a point decimal, or its key in that language is marked wrong',
  pass: 'every template with another language shown in it on the device, its decimals in its mark, its key right with a comma or a point',
  breaks: [{ what: 'the marker\'s comma reading gone', p: 'comma', files: {} }, { what: 'the device ignoring the language', p: 'lang', files: {} }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const o = run(read); o.forEach(x => console.error('lang-words: ' + x)); const caught = module.exports.breaks.map(b => [b.what, run(read, null, b).length > 0]);
  caught.filter(c => !c[1]).forEach(c => console.error('lang-words: planted not caught: ' + c[0]));
  console.log('lang-words: ' + (o.length || caught.some(c => !c[1]) ? 'FAIL' : module.exports.pass)); process.exit(o.length || caught.some(c => !c[1]) ? 1 : 0); }
