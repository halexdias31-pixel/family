#!/usr/bin/env node
/* @step — the science and English webs, drafted (owner 30 Nov): statements -> concepts, needs by level order and the documents' words -> data/concepts.json `subjects.<subject>.json, docs/concept-web-premises.md */
/* @family. — tools/concept-web-subjects.js THE SCIENCE AND ENGLISH WEBS, DRAFTED (owner 30 Nov: the same way as maths, docs/concept-web.md).
   For each subject with a UK country file and no web of its own yet:
   - CONCEPTS: one per statement (country-file leaf), id `st.<node id>`, named by tools/lib/concept-name.js (its head noun phrase);
   - NEEDS, rule (a) level order: under one government heading, a concept met at a later stage needs the ones at the stage just before that
     share a term of its name phrase (a heading such as "Writing – transcription" holds many topics, so not all of them);
   - NEEDS, rule (c) the document's words: a statement "using X" / "including X" / "based on X" needs the concept, in the same subject, whose
     name phrase is X's head (the earliest stage first);
   - PREMISE AND DEFINITIONS (owner, 1 Dec): data/settings/definitions.json `subjects.<subject>`, the one hand input; a statement needs the core
     concepts its words name (rule `names`). No Wikidata. The concepts that still need nothing are listed, by heading.
   Its webs go into data/concepts.json `subjects` (tools/concept-web.js writes it); this step writes docs/concept-web-premises.md. Nothing the site loads reads them yet. because: word:derive (least work: code does it, not a person) */
'use strict';
const path = require('path');
const { ROOT, main, writeIfChanged } = require('./lib/gen.js');
const SD = require('./lib/site-data.js');
const CU = require('./lib/curriculum.js');

/* EVERY SUBJECT WEB BUT MATHS (Mark 2, 40: found by key in data/settings/definitions.json, no hand list); maths is tools/concept-web.js's own. */
const SUBJECTS = () => require('./lib/defs.js').subjects().filter(s => s !== 'maths');
const COUNTRY = 'uk';

function draft(sub) {
  const CN = require('./lib/concept-name.js');
  const e = CU.entries().find(x => x.country === COUNTRY && x.subject === sub); if (!e) return null;
  const T = e.T, X = CU.index(T), isced = require('./lib/one-settings.js').values().iscedLevels;
  const R = {}; (isced.stages[COUNTRY] || []).forEach((s, i) => { R[s.stage] = { i, isced: s.isced }; });
  const leaves = T.nodes.filter(n => !X.kids[n.id]);
  const K = CN.commands(leaves.map(n => n.name));
  const concepts = [], by = {};
  leaves.forEach(n => {
    const id = 'st.' + n.id.replace(/^dfe\./, '');
    const ls = CU.levelsOf(n.id, X, T).filter(l => R[l]).sort((a, b) => R[a].i - R[b].i);
    const c = { id, name: n.name, label: CN.nameOf({ from: 'statement', name: n.name }, K) || n.name, from: 'statement', statements: [COUNTRY + ':' + n.id], heading: (X.by[n.parent] || {}).name || '', strand: (() => { let r = X.by[n.parent]; while (r && X.by[r.parent]) r = X.by[r.parent]; return r ? String(r.name).replace(/^Subject content – /, '').split(' – ')[0] : ''; })(), needs: [] };
    if (ls.length) c.stage = { stage: ls[0], isced: R[ls[0]].isced, i: R[ls[0]].i };
    by[id] = c; concepts.push(c); c._parent = n.parent;
  });
  /* rule (a): level order under one heading, between statements that share a term */
  const STOP = new Set('a an the of and or in to for with on by as at from into its their this that these those'.split(' '));
  const lem = require('./lib/patterns.js').singular;
  const termsOf = c => new Set(String(c.label).toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2 && !STOP.has(w)).map(lem));
  const TM = new Map(); const shares = (a, b) => { if (!TM.has(a)) TM.set(a, termsOf(a)); if (!TM.has(b)) TM.set(b, termsOf(b)); const A = TM.get(a); return [...TM.get(b)].some(w => A.has(w)); };
  const under = {}; concepts.forEach(c => { (under[c._parent] = under[c._parent] || []).push(c); });
  Object.keys(under).forEach(p => {
    const list = under[p].filter(c => c.stage);
    list.forEach(a => {
      const below = list.filter(b => b.stage.i < a.stage.i); if (!below.length) return;
      const top = Math.max(...below.map(b => b.stage.i));
      /* only the earlier statements about the same thing: they share a term of their name phrases (a heading holds many topics) */
      const near = below.filter(b => b.stage.i === top && shares(a, b));
      near.forEach(b => a.needs.push({ concept: b.id, rule: 'level-order', reason: 'the government heading "' + a.heading + '" has it at ' + b.stage.stage + ' before this at ' + a.stage.stage }));
    });
  });
  /* rule (c): "using X", "including X", "based on X" */
  const low = x => String(x).toLowerCase();
  concepts.forEach(a => {
    const m = low(a.name).match(/\b(?:using|including|based on|in terms of)\s+([a-z' -]{3,60})/g) || [];
    m.forEach(hit => {
      const phrase = hit.replace(/^(using|including|based on|in terms of)\s+/, '').split(/[,;.]| and /)[0].trim();
      if (!phrase) return;
      const cand = concepts.filter(b => b !== a && b.label && low(b.label).length > 3 && phrase.includes(low(b.label)) && (!a.stage || !b.stage || b.stage.i <= a.stage.i))
        .sort((x, y) => low(y.label).length - low(x.label).length || (x.stage ? x.stage.i : 9) - (y.stage ? y.stage.i : 9) || (x.id < y.id ? -1 : 1));
      const b = cand[0]; if (!b || a.needs.some(n => n.concept === b.id)) return;
      a.needs.push({ concept: b.id, rule: 'document-words', reason: 'its statement says "' + hit.trim() + '"' });
    });
  });
  /* NEEDS, rule `list`, the document's layout: a statement ending ':' is a stem ("learn how to use:"); it needs the statements printed
     after it that complete it (same heading and stage, up to the next stem). */
  const stg = c => c.stage ? c.stage.stage : '', stem = c => /:\s*$/.test(c.name);
  const St = concepts.filter(c => c.from === 'statement');
  St.forEach((a, i) => {
    if (!stem(a)) return;
    for (let j = i + 1; j < St.length; j++) {
      const b = St[j]; if (b._parent !== a._parent || stg(b) !== stg(a) || stem(b)) break;
      if (!a.needs.some(n => n.concept === b.id)) a.needs.push({ concept: b.id, rule: 'list', reason: 'its statement is completed by "' + String(b.name).slice(0, 60) + '"' });
    }
  });
  /* THE PREMISE AND ITS DEFINITIONS (owner, 1 Dec; data/settings/definitions.json `subjects.<subject>`): each core concept needs its parts (rule
     `defined`); a statement needs every core concept its own words name (rule `names`, whole words, a plural too). No Wikidata. */
  const DF = require('./lib/defs.js'), W = DF.derive(null, null, sub), esc = x => x.replace(require('./lib/gen.js').RE_SPECIAL, '\\$&'),
    /* a name ending -ing is also met as its verb (reading: read, reads; writing: write, writes); -ssion too (discussion: discuss); -y its plural -ies (antibody: antibodies) */
    wordRe = n => { const w = low(n), v = /ing$/.test(w) ? [w, w.slice(0, -3), w.slice(0, -3) + 'e'] : /ssion$/.test(w) ? [w, w.slice(0, -3)] : /[^aeiou]y$/.test(w) ? [w, w.slice(0, -1) + 'ies'] : [w]; return new RegExp('\\b(' + v.map(esc).join('|') + ')(s|es)?\\b'); };
  W.order.forEach(id => { const c = { id, name: W.names[id], label: W.names[id].replace(/^./, x => x.toUpperCase()), from: id === W.premise ? 'premise' : 'defined', statements: [], needs: W.defs[id].map(x => ({ concept: x, rule: 'defined', reason: 'it is defined in terms of ' + W.names[x] })) }; if (id === W.premise) c.statement = sub === 'science' ? require('./lib/science-derive.js').premiseOf(JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data/settings/settings.json'), 'utf8'))).statement /* said by the one tree (tools/checks/maths-start.js) */ : sub === 'english' ? require('./lib/english-derive.js').premiseOf(JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data/settings/settings.json'), 'utf8'))).statement : DF.load(sub).premise.statement; by[id] = c; concepts.push(c); });
  const named = W.order.filter(id => id !== W.premise).map(id => [id, wordRe(W.names[id])]);
  concepts.filter(c => c.from === 'statement').forEach(c => named.forEach(([id, re]) => { if (re.test(low(c.name))) c.needs.push({ concept: id, rule: 'names', reason: 'its statement names ' + W.names[id] }); }));
  const reach = {}, ok = id => reach[id] != null ? reach[id] : (reach[id] = false, reach[id] = id === W.premise || by[id].needs.some(n => by[n.concept] && ok(n.concept)));
  concepts.forEach(c => { delete c._parent; if (c.stage) c.stage = c.stage.stage; c.needs.sort((x, y) => (x.concept < y.concept ? -1 : 1)); });
  const lowest = concepts.filter(c => !c.needs.length);
  const counters = { concepts: concepts.length, needs: concepts.reduce((a, c) => a + c.needs.length, 0), concepts_needing_nothing: lowest.length, concepts_reaching_no_premise: concepts.filter(c => !ok(c.id)).length, premises: 1 };
  return { concepts, lowest, counters };
}

function run() {
  const md = ['# Premises the science and English webs need', '', 'GENERATED by tools/concept-web-subjects.js — never edit by hand. The drafted webs (data/concepts.json `subjects`) have no premises: premises are the one hand-written layer (data/settings/premises.json holds the maths ones). Each concept below needs nothing in its draft, so it is where the web currently bottoms out; grouped by its government strand (the topmost heading), each group is a place a premise must go under. **Owner\'s question:** what is the first principle beneath each group (for maths: counting, the successor, equality …)?', ''];
  const lines = [];
  SUBJECTS().forEach(sub => {
    const D = draft(sub); if (!D) return;
    const g = {}; D.lowest.forEach(c => { (g[c.strand] = g[c.strand] || []).push(c); });
    md.push('## ' + sub + ' (' + D.lowest.length + ' of ' + D.concepts.length + ' concepts need nothing; ' + Object.keys(g).length + ' strands)', '');
    Object.keys(g).sort().forEach(h => md.push('- **' + (h || '(no heading)') + '** (' + g[h].length + '): ' + g[h].slice(0, 6).map(c => c.label).join('; ') + (g[h].length > 6 ? '; …' : '')));
    md.push('');
    lines.push(sub + ' ' + JSON.stringify(D.counters) + ', ' + Object.keys(g).length + ' strands needing premises');
  });
  writeIfChanged(path.join(ROOT, 'docs/concept-web-premises.md'), md.join('\n') + '\n');
  console.log('concept-web-subjects: ' + lines.join(' | '));
}

/* THE SUBJECT WEBS, for the one concepts file (Mark 2, 40): tools/concept-web.js writes them under data/concepts.json `subjects.<subject>`. */
function webs() { const out = {}; SUBJECTS().forEach(sub => { const D = draft(sub); if (D) out[sub] = { counters: D.counters, concepts: D.concepts }; }); return out; }

module.exports = { run, draft, webs };
main(module, run);
module.exports.io = { reads: ['data/curriculum/**', 'data/settings/settings.json'], writes: ['docs/concept-web-premises.md'] };
