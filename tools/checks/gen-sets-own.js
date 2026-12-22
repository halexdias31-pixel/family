/* @family. — tools/checks/gen-sets-own.js EVERY GENERATED SET IS ITS OWN NODE'S, AT ITS OWN LEVEL (owner, 22 Dec: "Similar shapes" held
   Pythagoras from question 21; @family levels are derived from the web, UK tiers and grades are only a curriculum view). Over the generated
   rows as the build wrote them (data/questions.json, tools/gen-questions.js, tools/lib/qgen.js emit):
     OWN: a template's questions (its words, numbers aside) sit in one set of a key stage only, its home (the most particular node binding it);
     LEVEL: every generated set says its derived level ("Level N", its depth above the premises) and none carries a tier.
   Planted: a set given a tier; a set with no level; one template's questions in two sets of one key stage. because: owner, word:derive */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const tplOf = id => { const t = String(id).replace(/^Q-GEN-/, '').split('-'); while (t.length > 1 && /^m?\d+$/.test(t[t.length - 1])) t.pop(); return t.join('-'); };
function run(read, tracked, b) { const plant = b && b.plant;
  const all = JSON.parse(read('data/questions.json')), R = (all.questions || all).filter(r => /^P-FAM-GEN-/.test(r.paper_id || '') && r.active !== 'False');
  const docs = R.filter(r => r.kind === 'document'), out = [];
  if (!docs.length) return ['no generated set was made'];
  if (plant === 'tier') docs[0] = Object.assign({}, docs[0], { tier: 'Higher' });
  if (plant === 'level') docs[0] = Object.assign({}, docs[0], { web_level: undefined });
  const qs = R.filter(r => r.kind === 'question');
  if (plant === 'twice') { const q = qs.find(x => x.paper_id !== docs[1].paper_id && docs.find(d => d.paper_id === x.paper_id).key_stage === docs[1].key_stage); qs.push(Object.assign({}, q, { paper_id: docs[1].paper_id, _w: q.paper_id })); }
  docs.forEach(d => { if (d.tier) out.push(d.paper_id + ' (' + d.name + ') carries a tier, ' + d.tier + ': a UK view, never @family content');
    if (!/^(Reading level|Nível de leitura|Level) \d+$/.test(String(d.web_level || ''))) out.push(d.paper_id + ' (' + d.name + ') has no derived level'); });
  const ks = new Map(docs.map(d => [d.paper_id, d.key_stage])), words = {}, said = q => { const w = q._w || q.paper_id, f = path.join(ROOT, 'data', 'gen', w + '.json');
    if (!(w in words)) words[w] = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
    return require('../lib/qgen.js').sansNumbers(String(((words[w] || {})[q.row_id] || {}).html || '').replace(/<[^>]*>/g, '')); };
  const home = new Map(), seen = new Set();
  qs.forEach(q => { const k = ks.get(q.paper_id) + '|' + tplOf(q.row_id), s = q.paper_id + '|' + k; if (seen.has(s)) return; seen.add(s);
    const w = said(q); (home.get(k + '|' + w) || home.set(k + '|' + w, new Set()).get(k + '|' + w)).add(q.paper_id); });
  home.forEach((sets, k) => { if (sets.size > 1) out.push('template ' + k.split('|')[1] + ' (' + k.split('|')[0] + ') in ' + sets.size + ' sets: ' + [...sets].slice(0, 3).join(', ')); });
  return out.slice(0, 20);
}
module.exports = { run,
  fail: 'a generated set holds another node\'s template, carries a tier, or has no derived level',
  pass: 'every generated set holds only its own node\'s templates, says its derived level and carries no tier',
  breaks: [
    { what: 'a generated set given a tier', plant: 'tier' },
    { what: 'a generated set with no level', plant: 'level' },
    { what: 'one template in two sets of one key stage', plant: 'twice' },
  ] };
