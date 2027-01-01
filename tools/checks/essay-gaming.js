/* @family. — tools/checks/essay-gaming.js AN ESSAY MARK CAN NOT BE GAMED (owner, 1 Jan: essays marked by the site, no AI, and well). The
   exemplar model (settings.json essayModel) places a level by an answer's rates, which alone a trick could reach; js/mark-words.js bounds it
   by the content: the points met and the scheme's terms said, never by words the question itself gave (copied back they count for
   nothing), and never above the level that content reaches (mwReach_). Over a made-up scheme in AQA's form and its question: an answer on
   another text, long-word padding, the question copied back, a quotation not from the source, each at most Level 1; long words around a few true terms no higher than those reach; a real answer on the
   scheme's points reaches Level 3 or more. Planted: the question's words counted, the content bound removed, relevance by every word. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
const SCHEME = 'Indicative Standard\nLevel 4 (7-8 marks) Perceptive, detailed analysis of the writer\'s methods. Level 3 (5-6 marks) Clear explanation of effects.\n'
  + 'Level 2 (3-4 marks) Some comment on language. Level 1 (1-2 marks) Simple comment.\nIndicative content: • the adjective "ugly" presents the hyena as grotesque '
  + '• the writer\'s choice of words and phrases to describe the hyena • language features and techniques • sentence forms • the blunt short sentence • the hyena as a threat or predator • the simile comparing its cries to laughter • the contrast between its appearance and its cunning';
const TASK = 'How does the writer use language here to describe the hyena? You could include the writer\'s choice of words and phrases, language features and techniques, sentence forms.';
const BAD = { 'another text': 'Dickens presents Scrooge as a miserly, misanthropic protagonist whose transformation emphasises redemption; the juxtaposition of "solitary as an oyster" suggests isolation, therefore reinforcing Victorian philanthropic responsibilities.',
  padding: 'Notwithstanding extraordinarily sophisticated considerations, indubitably multifaceted interpretations, conspicuously unprecedented circumstances, fundamentally characteristic representations, unquestionably magnificent.',
  'the question copied': 'How does the writer use language here to describe the hyena? The writer uses language here to describe the hyena, with the writer\'s choice of words and phrases, language features and techniques and sentence forms.',
  'a wrong quotation': 'The writer emphasises "the moon shone silver over the quiet harbour", which suggests tranquillity and highlights a peaceful, contemplative atmosphere.' };
/* (and long words around a few true terms: no higher than those terms reach, here Level 2, where its rates alone would place it at 4) */
const FEW = 'It is ugly, grotesque, a predator. Its characterisation emphasises extraordinarily sophisticated, multifaceted significance, conspicuously suggesting fundamentally characteristic representations, therefore highlighting unquestionably magnificent, indubitably unprecedented interpretations throughout.';
const GOOD = 'The adjective "ugly" presents the hyena as grotesque from the start, and the blunt short sentence makes this feel final. The writer shows the hyena as a threat, '
  + 'a predator, yet the simile comparing its cries to laughter creates a contrast between its appearance and its cunning, which suggests it is more dangerous than it looks.';
const PLANTS = { question: ["AC = Q ? mwSays_(A.words.filter(w => !Q.has(mwStem_(w))).join(' '), lex) : A", 'AC = A'], bound: ['if (n > cap) n = cap;', ''],
  relevance: ['a.terms)))), AC), thin', 'a.terms))))), thin'] };
function faults(read, plant) {
  const P = PLANTS[plant] || ['\u0000', ''], M = JSON.parse(read('data/settings/settings.json')).essayModel.value, box = { module: undefined }, out = [];
  vm.runInNewContext(read('js/mark-words.js').replace(P[0], P[1]) + '\nthis.W = markWordsMark_;', box);
  const W = a => box.W(SCHEME, a, 8, null, null, TASK, null, M) || { level: 0 };
  Object.keys(BAD).forEach(k => { const r = W(BAD[k]); if (r.level > 1) out.push(k + ' reaches Level ' + r.level + ' (' + r.marks + ' marks), not at most Level 1'); });
  const f = W(FEW); if (f.level > 2) out.push('long words around a few true terms reach Level ' + f.level + ', past the Level 2 their content reaches');
  const g = W(GOOD); if (g.level < 3) out.push('a real answer on the scheme\'s points reaches only Level ' + g.level);
  return out;
}
module.exports = { fail: 'an essay mark can be gamed', pass: 'no trick answer reaches past Level 1; a real answer is levelled by its content',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [['question', 'the question\'s words counted'], ['bound', 'the content bound removed'], ['relevance', 'relevance by every word said']].map(([p, what]) => ({ p, what })) };
if (require.main === module) { const r = p => fs.readFileSync(path.join(ROOT, p), 'utf8'), f = faults(r, null); f.forEach(x => console.error('essay-gaming: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(r, b.p).length) console.error('essay-gaming: break "' + b.what + '" not caught'); });
  console.log('essay-gaming: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
