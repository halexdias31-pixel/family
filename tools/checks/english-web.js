/* @family. — tools/checks/english-web.js THE ENGLISH WEB, WHOLE (owner, 21 Dec, and 26 Dec: one root, its headings on the one English tree; one node
   format, one generator, one card, one marker). Over settings.json englishWeb (its nodes and its templates, `questions`):
   every heading rests on a step of the one English tree (never a premise of its own) and needs only headings before it, every topic needs only nodes before it (the web runs
   smallest first), every topic has a template and every template a topic, every view names a UK statement that exists; and every question
   the one generator makes (tools/lib/qgen.js emit, as data/questions.json gets it) is drawn whole (no slot left, its words as the card shows
   them) and, through the site's own marker (tools/checks/key-self.js marker: js/shared-marking.js, js/mark-levels.js, js/learn.js), its key
   scores full marks and its planted wrong answer (the template's `wrong`: a misspelling, a near letter, the other homophone) scores nothing.
   A word to spell is heard (`say`, spoken by Read aloud), never shown. Planted: the marker taking any answer; a topic needing a later one; a
   word to spell shown in the card's words. because: owner */
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..');
const FILE = 'data/settings/settings.json#englishWeb';
/* NO PREMISE OF ITS OWN (owner, 26 Dec: one root, the sounds): a heading rests (`on`) on a step of the derived reading web (tools/lib/english-derive.js)
   or on a heading before it, so the one English tree has one root; tools/checks/english-steps.js checks the route reaches the sounds */
function faults(read, plant) {
  const out = [], R = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'qgen.js'));
  const QG = R('./qgen.js'), CU = R('./curriculum.js');
  const e = CU.entries().find(x => x.file === FILE);
  if (!e) return [FILE + ' is not read as a curriculum file'];
  const T = JSON.parse(JSON.stringify(e.T));
  if (plant === 'later') { const a = T.nodes.find(n => n.id === 'web.en.reading.vocabulary'); a.needs = ['web.en.purpose.longer']; }
  const at = new Map(T.nodes.map((n, i) => [n.id, i])), DER = new Set(R('./english-derive.js').web().nodes.map(n => n.id));
  if (plant === 'own') { const h = T.nodes.find(n => !n.parent); h.premise = 'en.planted'; delete h.on; }
  T.nodes.forEach((n, i) => {
    if (!n.parent && n.premise) out.push(n.id + ': a heading on a premise of its own (' + n.premise + '): it rests on the one tree (`on`)');
    if (!n.parent && !(DER.has(n.on) || (at.has(n.on) && at.get(n.on) < i))) out.push(n.id + ': a heading resting on no step of the one English tree (' + n.on + ')');
    if (n.parent && !at.has(n.parent)) out.push(n.id + ': its heading ' + n.parent + ' is no node');
    (n.needs || []).forEach(x => { if (!at.has(x)) out.push(n.id + ' needs ' + x + ', no node'); else if (at.get(x) >= i) out.push(n.id + ' needs ' + x + ', which comes after it (the web runs smallest first)'); });
    if (n.parent && !(T.templates[n.id] || []).length) out.push(n.id + ': a topic with no template');
    if (n.parent && !(n.levels || []).length) out.push(n.id + ': a topic with no level');
  });
  const uk = (CU.entries().find(x => x.country === 'uk' && x.subject === 'english') || { T: { nodes: [] } }).T, ukIds = new Set(uk.nodes.map(n => n.id).concat(Object.keys(uk.alias || {})));
  T.nodes.forEach(n => (n.views || []).forEach(v => { const m = /^uk:(.+)$/.exec(v); if (!m || !ukIds.has(m[1])) out.push(n.id + ': view ' + v + ' is no UK English statement'); }));
  const TB = QG.table(), own = (JSON.parse(read('data/settings/settings.json')).englishWeb.value.questions || []).map(t => t.id), bound = new Set([].concat(...Object.values(T.templates)));
  own.forEach(id => { if (!bound.has(id)) out.push(id + ': a template on no topic'); });
  bound.forEach(id => { if (!TB.templates.some(t => t.id === id)) out.push(id + ': a topic names no template'); });
  if (out.length) return out;
  let mark; try { mark = R('../checks/key-self.js').marker(read, null); } catch (err) { return ['the marker does not load: ' + err.message]; }
  if (plant === 'any') { const m0 = mark; mark = (x, g) => m0(x, g) || true; }
  const E = [Object.assign({}, e, { T })], made = QG.emit(TB, E), qs = made.rows.filter(r => r.kind === 'question');
  const per = {};
  qs.forEach(r => { const w = made.words[r.row_id], t = r.row_id; per[r.dfe] = (per[r.dfe] || 0) + 1;
    if (!w || !w.html || /\{[^}]*\}|undefined|NaN/.test(w.html + w.accept)) { out.push(t + ': words not drawn whole'); return; }
    const x = { marks: +r.marks || 1, answer: w.answer, accept: w.accept }, key = String(w.accept).split('|')[0].trim();
    if (mark(x, key) !== true) out.push(t + ': its own key "' + key + '" does not score');
  });
  /* each bound template's planted wrong answer, through the same fixed set */
  QG.bindings(TB, E).filter(b => b.b).forEach(b => QG.fixed(b.b, T).forEach(q => {
    if (q.wrong == null) { out.push(b.t.id + ': no planted wrong answer'); return; }
    const x = { marks: 1, answer: '<b>' + q.key.split('|')[0].trim() + '</b>', accept: q.key };
    if (mark(x, q.wrong) !== false) out.push(q.id + ': the wrong answer "' + q.wrong + '" is not marked wrong');
    q.typed.forEach(g => { if (mark(x, g) !== true) out.push(q.id + ': its typed form "' + g + '" does not score'); });
    if (b.t.say) { const shown = String(q.text).toLowerCase(), k = q.key.split('|')[0].trim().toLowerCase(); const showsIt = plant === 'shown' ? true : new RegExp('\\b' + k + '\\b').test(shown);
      if (showsIt) out.push(q.id + ': the word to spell is shown in its words'); if (!q.say || q.say.toLowerCase().indexOf(k) < 0) out.push(q.id + ': Read aloud does not say the word'); }
  }));
  T.nodes.filter(n => n.parent).forEach(n => { if ((per[n.id] || 0) < 7) out.push(n.id + ': ' + (per[n.id] || 0) + ' questions, fewer than 7'); });
  faults.count = { nodes: T.nodes.length, sets: made.rows.length - qs.length, questions: qs.length };
  return out;
}
module.exports = {
  fail: 'the English web is not whole', pass: 'the English web: every heading on the one English tree, every topic on earlier topics, every question drawn whole, its key right and its planted wrong answer wrong',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the marker taking any answer', p: 'any' }, { what: 'a topic needing a later one', p: 'later' }, { what: 'a heading on a premise of its own, a second root', p: 'own' }]   /* a word to spell shown: tools/checks/english-read.js, where the spelling questions now are */,
};
if (require.main === module) {
  const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(read, null);
  f.slice(0, 40).forEach(x => console.error('english-web: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0);
  console.log('english-web: ' + JSON.stringify(faults.count || {}) + ' ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
