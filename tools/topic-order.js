#!/usr/bin/env node
/* @step fast — question topics -> concepts (owner, 1 Dec): each data/topics.json label linked by the words it names to a concept of a built data/web-<subject>.json -> js/topic-order.js (the topic facet in concept order); unlinked topics counted */
/* @family. — tools/topic-order.js TOPIC ORDER FROM THE WEBS (docs/root-plan.md, `learn`). A topic is linked to the concept, in any web, whose
   name and id share the most of the topic's own words (label and aliases; whole words, a plural as its singular, no small words); a tie goes
   to the concept met first. A topic sharing no word is unlinked: it keeps its share order and is counted. Writes js/topic-order.js (built,
   not committed: js/.gitignore). because: learn */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, main, writeIfChanged } = require('./lib/gen.js');

const STOP = new Set('a an the of and or in to for with on by as at from into its their this that these those using how what is are'.split(' '));
const lem = w => w.replace(/ies$/, 'y').replace(/(ch|sh|x|ss|s)es$/, '$1').replace(/([^su])s$/, '$1');
const terms = s => [...new Set(String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOP.has(w)).map(lem))];

function link() {
  const webs = fs.readdirSync(path.join(ROOT, 'data')).filter(f => /^web-[a-z]+\.json$/.test(f)).sort()
    .map(f => ({ sub: f.slice(4, -5), W: JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')) }));
  const concepts = [];
  webs.forEach((w, wi) => (w.W.concepts || []).forEach((c, i) => concepts.push({ id: c.id, sub: w.sub, at: [wi, i], t: new Set(terms(c.name + ' ' + String(c.id).split('.').slice(1).join(' '))) })));
  const topics = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/topics.json'), 'utf8'));
  /* A TOPIC'S WEB: its root's subject (only_subject) is the web's own name (its first word: English Language is english) or one of the
     subjects taxonomy.json files under it (Science: Biology, Chemistry, Physics); a subject with no web links nothing. because: derived */
  const tax = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/taxonomy.json'), 'utf8'));
  const webOf = subj => { const s = String(subj || '').toLowerCase(), first = s.split(/\s+/)[0];
    const w = webs.find(x => x.sub === s || x.sub === first || [].concat((Object.entries(tax).find(([k]) => k.toLowerCase() === x.sub) || [, {}])[1].subjects || []).some(y => String(y).toLowerCase() === s));
    return w ? w.sub : null; };
  const byId = Object.fromEntries(topics.map(t => [t.topic_id, t]));
  const rootOf = t => { const seen = new Set(); while (t.parent_id && byId[t.parent_id] && !seen.has(t.topic_id)) { seen.add(t.topic_id); t = byId[t.parent_id]; } return t; };
  const order = {}, unlinked = [];
  topics.forEach(tp => {
    const T = terms(tp.label + ' ' + (tp.aliases || '')), sub = webOf(rootOf(tp).only_subject);
    let best = null, score = 0;
    concepts.filter(c => c.sub === sub).forEach(c => { const n = T.filter(w => c.t.has(w)).length; if (!n) return;
      const s = n / T.length + n / c.t.size; if (s > score) { score = s; best = c; } });
    if (best) order[tp.label] = { concept: best.id, at: best.at }; else unlinked.push(tp.label);
  });
  return { order, unlinked, webs: webs.length, topics: topics.length };
}
function run() {
  const L = link();
  /* the facet's sort key: [web, place in its web]; a label absent sorts after, in share order (shell.js). */
  const keys = Object.fromEntries(Object.keys(L.order).sort().map(k => [k, L.order[k].at]));
  const out = '/* @family. — js/topic-order.js: WRITTEN BY tools/topic-order.js FROM data/topics.json AND data/web-*.json; never edit. */\n'
    + 'const TOPIC_ORDER = ' + JSON.stringify(keys) + ';\n';
  const wrote = writeIfChanged(path.join(ROOT, 'js/topic-order.js'), out);
  console.log('topic-order: ' + (wrote ? 'wrote' : 'unchanged') + ' js/topic-order.js: ' + Object.keys(L.order).length + ' of ' + L.topics + ' topics linked to a concept of ' + L.webs + ' webs; ' + L.unlinked.length + ' unlinked (share order)');
  return L;
}
module.exports = { run, link };
module.exports.io = { reads: ['data/topics.json', 'data/web-*.json'], writes: ['js/topic-order.js'] };
main(module, run);
