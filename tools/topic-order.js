#!/usr/bin/env node
/* @step fast — question topics -> concepts (owner, 1 Dec): each data/topics.json label linked by the words it names to a concept of a built data/web-<subject>.json -> js/topic-order.js (the topic facet in concept order); unlinked topics counted */
/* @family. — tools/topic-order.js TOPIC ORDER FROM THE WEBS (docs/root-plan.md, `learn`). A topic is linked through what its questions
   cite, never by guessing from words: each question carrying the topic (its own or a sub-topic's) votes for the concept of its idea
   (idea_id), else for the concepts of the statements it cites (dfe: a maths statement is itself a concept of the maths web; a science or
   English statement votes for the core concepts its words name, data/settings/concepts.json `subjects.<subject>` rule `names`, split among them;
   a cited heading, for those of the statements under it).
   The concept with most votes in the topic's own web wins (a tie: the one met first). A topic with no vote links to the concept whose
   definition names it (its name is the topic's label or an alias, a plural as its singular). Otherwise unlinked: it keeps its share order
   and is counted. Writes js/topic-order.js (built, not committed: js/.gitignore). because: should.grow (topics in the order a person learns them) */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, main, writeIfChanged } = require('./lib/gen.js');

const lem = w => w.replace(/ies$/, 'y').replace(require('./lib/patterns.js').ES_PLURAL, '$1').replace(/([^su])s$/, '$1');
const key = s => String(s || '').toLowerCase().trim().split(/[^a-z0-9]+/).filter(Boolean).map(lem).join(' ');

function link() {
  const webs = fs.readdirSync(path.join(ROOT, 'data')).filter(f => /^web-[a-z]+\.json$/.test(f)).sort()
    .map(f => ({ sub: f.slice(4, -5), W: JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')) }));
  const at = {}, nameOf = {};
  webs.forEach((w, wi) => (w.W.concepts || []).forEach((c, i) => { at[c.id] = { sub: w.sub, at: [wi, i, c.name] }; (nameOf[w.sub] = nameOf[w.sub] || {})[key(c.name)] = nameOf[w.sub][key(c.name)] || c.id; }));
  /* a statement's concepts: itself when a web holds it, else the core concepts its words name */
  const ofSt = {};
  const subs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/concepts.json'), 'utf8')).subjects || {}; // every subject web, by key (Mark 2, 40)
  Object.keys(subs).forEach(k => subs[k].concepts
    .forEach(c => { ofSt[c.id] = c.needs.filter(n => n.rule === 'names' && at[n.concept]).map(n => n.concept); }));
  /* a cited heading (st.sc.c.change) stands for the statements under it: their named concepts, each once. because: word:derive (least work: code does it, not a person) */
  const stIds = Object.keys(ofSt), heading = id => [...new Set([].concat(...stIds.filter(k => k.startsWith(id + '.')).map(k => ofSt[k])))];
  const stOf = d => { const id = 'st.' + d.replace(/^dfe\./, ''); return at[id] ? [id] : (ofSt[id] || heading(id)); };
  const votes = {};
  JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')).forEach(q => {
    if (!q.topics) return;
    const cs = at[q.idea_id] ? [q.idea_id] : [].concat(...String(q.dfe || '').split(/\s+/).filter(Boolean).map(stOf));
    const v = votes[q.topics] = votes[q.topics] || {};
    cs.forEach(c => { v[c] = (v[c] || 0) + 1 / cs.length; });
  });
  const topics = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/topics.json'), 'utf8'));
  /* A TOPIC'S WEB: its root's subject (only_subject) is the web's own name (its first word: English Language is english) or one of the
     subjects taxonomy.json files under it (Science: Biology, Chemistry, Physics); a subject with no web links nothing. because: word:derive (least work: code does it, not a person) */
  const tax = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/taxonomy.json'), 'utf8'));
  const webOf = subj => { const s = String(subj || '').toLowerCase(), first = s.split(/\s+/)[0];
    const w = webs.find(x => x.sub === s || x.sub === first || [].concat((Object.entries(tax).find(([k]) => k.toLowerCase() === x.sub) || [, {}])[1].subjects || []).some(y => String(y).toLowerCase() === s));
    return w ? w.sub : null; };
  const byId = Object.fromEntries(topics.map(t => [t.topic_id, t]));
  const rootOf = t => { const seen = new Set(); while (t.parent_id && byId[t.parent_id] && !seen.has(t.topic_id)) { seen.add(t.topic_id); t = byId[t.parent_id]; } return t; };
  const kids = {}; topics.forEach(t => { if (t.parent_id) (kids[t.parent_id] = kids[t.parent_id] || []).push(t); });
  const under = (t, seen = new Set()) => seen.has(t.topic_id) ? [] : (seen.add(t.topic_id), [t].concat(...(kids[t.topic_id] || []).map(k => under(k, seen))));
  const order = {}, unlinked = [], by = { cites: 0, name: 0 };
  topics.forEach(tp => {
    const sub = webOf(rootOf(tp).only_subject); if (!sub) { unlinked.push(tp.label); return; }
    const v = {}; under(tp).forEach(t => Object.entries(votes[t.label] || {}).forEach(([c, n]) => { if (at[c].sub === sub) v[c] = (v[c] || 0) + n; }));
    let best = Object.keys(v).sort((a, b) => v[b] - v[a] || at[a].at[1] - at[b].at[1])[0], how = 'cites';
    if (!best) { how = 'name'; best = [tp.label].concat(String(tp.aliases || '').split(',')).map(x => (nameOf[sub] || {})[key(x)]).find(Boolean); }
    if (best) { order[tp.label] = { concept: best, at: at[best].at }; by[how]++; } else unlinked.push(tp.label);
  });
  return { order, unlinked, by, webs: webs.length, topics: topics.length };
}
function run() {
  const L = link();
  /* the facet's sort key: [web, place in its web, the concept's name (shell.js groups a long row by it)]; a label absent sorts after, in share order (shell.js). */
  const keys = Object.fromEntries(Object.keys(L.order).sort().map(k => [k, L.order[k].at]));
  const out = '/* @family. — js/topic-order.js: WRITTEN BY tools/topic-order.js FROM data/topics.json AND data/web-*.json; never edit. */\n'
    + 'const TOPIC_ORDER = ' + JSON.stringify(keys) + ';\n';
  const wrote = writeIfChanged(path.join(ROOT, 'js/topic-order.js'), out);
  console.log('topic-order: ' + (wrote ? 'wrote' : 'unchanged') + ' js/topic-order.js: ' + Object.keys(L.order).length + ' of ' + L.topics + ' topics linked to a concept of ' + L.webs + ' webs (' + L.by.cites + ' by their questions\' citations, ' + L.by.name + ' by a definition\'s name); ' + L.unlinked.length + ' unlinked (share order)');
  return L;
}
module.exports = { run, link };
module.exports.io = { reads: ['data/topics.json', 'data/web-*.json', 'data/questions.json', 'data/settings/concepts.json', 'data/settings/taxonomy.json'], writes: ['js/topic-order.js'] };
main(module, run);
