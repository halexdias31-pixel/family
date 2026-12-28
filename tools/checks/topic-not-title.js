/* @family. — tools/checks/topic-not-title.js A DOCUMENT'S OWN TITLE IS NEVER A TOPIC (owner, 11 Dec): built from data/questions.json as the
   library is (tools/split-library.js through tools/lib/topic-of.js), no question's topic is its own document's name or a paper's name, and a
   question with an idea in the taxonomy has that idea's name as its topic. Planted: the build keeps the stored topics. because: should.word */
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '../..');
function run(read, tracked, plant) {
  const T = require('../lib/topic-of.js'), names = T.ideaNames(JSON.parse(read('data/settings/settings.json')).taxonomy.value), said = n => n && String(n), rows = require('../lib/clean.js').rows(JSON.parse(read('data/questions.json'))).rows; /* as the build reads them: topics a list */
  const L = require('../split-library.js'), out = [], bad = {};
  const docs = new Map(rows.filter(r => r.kind === 'document').map(r => [r.paper_id, r]));
  const built = plant && plant.p === 'keep' ? rows : [].concat(...Object.values(L.split(rows, {}).slices).map(s => s.rows));
  built.forEach(r => { if (r.kind !== 'question') return; const d = docs.get(r.paper_id), own = T.key(T.docName(d));
    [].concat(r.topics || []).filter(t => t && t !== said(names[r.idea_id])).forEach(t => { if (T.key(t) === own || /^paper \d/.test(T.key(t))) { const c = (d && d.company) || '?'; bad[c] = (bad[c] || 0) + 1; } });
    if (names[r.idea_id] && JSON.stringify(r.topics || []) !== JSON.stringify([said(names[r.idea_id])])) bad['(idea not the topic)'] = (bad['(idea not the topic)'] || 0) + 1; });
  Object.keys(bad).forEach(c => out.push(c + ': ' + bad[c] + ' question(s) carry their document\'s own name, a paper\'s name, or not their idea, as a topic'));
  return out;
}
module.exports = { guards: 'rows', run, fail: 'a document\'s own title is offered as a topic', pass: 'every topic is a topic: never its document\'s own name or a paper\'s',
  breaks: [{ what: 'the stored topics kept', p: 'keep' }] };
