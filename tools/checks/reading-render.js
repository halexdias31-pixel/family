/* @family. — tools/checks/reading-render.js EVERY READING QUESTION, AS THE SITE GETS IT, IS RIGHT (owner, 22 Dec: correctness before scope;
   the owner must never meet an error). Over both reading webs (English and Portuguese, tools/lib/english-derive.js on one engine), every
   question the one generator makes (tools/lib/qgen.js emit, the words data/gen holds and the card shows):
   - its words are whole: no slot left ({w}), no undefined or NaN, never empty;
   - its words are in its own language: a Portuguese question holds no fixed part of an English sentence of the word table, nor the reverse;
   - a question said aloud is marked spoken and carries its language (Read aloud and Speakable say and hear it);
   - a word to spell is heard, never in its words;
   - through the site's one marker its key scores full marks and its planted wrong answer scores nothing.
   Planted: a slot left in a question's words; an English sentence in a Portuguese question; the marker taking any answer. because: owner */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const WEBS = [{ file: 'data/settings/settings.json#englishPhonics', lang: 'en' }, { file: 'data/settings/settings.json#portuguesePhonics', lang: 'pt-BR' }];
const MARKED_ = new WeakMap();
function faults(read, plant) {
  const out = [], R = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'qgen.js')), QG = R('./qgen.js'), CU = R('./curriculum.js');
  const S = JSON.parse(read('data/settings/settings.json')), W = S.words.value;
  /* the fixed parts of each reading sentence, by language (the text between its {slots}, eight letters or more) */
  const parts = lang => [].concat(...Object.keys(W.words).filter(k => /^rd-/.test(k)).map(k => String(lang === 'en' ? W.words[k] : (W.translations[lang] || {})[k] || '').split(/\{\w+\}/))).map(x => x.trim()).filter(x => x.length >= 8);
  let mark; try { mark = R('../checks/key-self.js').marker(read, null); } catch (err) { return ['the marker does not load: ' + err.message]; }
  /* EACH ANSWER MARKED ONCE FOR THE RUN AND ITS BREAKS (CI's six minutes: the marker took ~8 s a call, the same answers for every plant; the
     marker is a function of its question and answer alone), kept for the same files read (the one `read` ci.js gives every call) */
  { const m1 = mark, got = MARKED_.get(read) || MARKED_.set(read, new Map()).get(read);
    mark = (x, g) => { const k = JSON.stringify([x, g]); if (!got.has(k)) got.set(k, m1(x, g)); return got.get(k); }; }
  if (plant === 'any') { const m0 = mark; mark = (x, g) => m0(x, g) || true; }
  const T = QG.table();
  let n = 0;
  WEBS.forEach(web => {
    const e = CU.entries().find(x => x.file === web.file); if (!e) { out.push(web.file + ' is not read as a curriculum file'); return; }
    const other = parts(web.lang === 'en' ? 'pt-BR' : 'en').filter(x => !parts(web.lang).includes(x));
    const made = QG.emit(T, [e]), qs = made.rows.filter(r => r.kind === 'question');
    qs.forEach((r, i) => { n++;
      const w = made.words[r.row_id]; let html = w && w.html || '';
      if (plant === 'slot' && i === 0) html += '{w}';
      if (plant === 'lang' && i === 0 && web.lang !== 'en') html += ' ' + other[0];
      const id = r.row_id, plain = html.replace(/<[^>]*>/g, ' ');
      if (!plain.trim() || /\{\w+\}|undefined|NaN/.test(plain + (w && w.accept))) { out.push(id + ': its words are not whole'); return; }
      other.forEach(x => { if (plain.includes(x)) out.push(id + ': its words hold "' + x + '", another language\'s'); });
      if (r.answer_type === 'spoken' && r.language !== web.lang.replace(/^en$/, 'en-GB')) out.push(id + ': said aloud but not in its language (' + r.language + ')');
      const key = String(w.accept).split('|')[0].trim(), X = { marks: +r.marks || 1, answer: w.answer, accept: w.accept };
      if (mark(X, key) !== true) out.push(id + ': its own key "' + key + '" does not score');
    });
    /* each question's planted wrong answer, and a spelling word never shown, through the same fixed set */
    QG.bindings(T, [e]).filter(b => b.b).forEach(b => QG.fixed(b.b, e.T).forEach(q => {
      const X = { marks: 1, answer: '<b>' + String(q.key).split('|')[0].trim() + '</b>', accept: q.key };
      if (q.wrong == null || mark(X, q.wrong) !== false) out.push(q.id + ': its wrong answer "' + q.wrong + '" is not marked wrong');
      if (b.t.say && b.t.derived && b.t.derived.word && new RegExp('(^|[^\\p{L}])' + b.t.derived.word + '($|[^\\p{L}])', 'iu').test(String(q.text).split(': ').slice(1).join(': '))) out.push(q.id + ': the word to spell is shown');
    }));
  });
  faults.count = { questions: n };
  if (!n) out.push('no reading question was made');
  return [...new Set(out)].slice(0, 40);
}
module.exports = {
  fail: 'a reading question is not right as the site gets it', pass: 'every English and Portuguese reading question: whole, in its own language, spoken ones in their language, its key scoring and its wrong answer not',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a slot left in a question\'s words', p: 'slot' }, { what: 'an English sentence in a Portuguese question', p: 'lang' }, { what: 'the marker taking any answer', p: 'any' }],
};
