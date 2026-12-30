#!/usr/bin/env node
/* @family. — tools/english-web-steps.js THE ENGLISH STEPS INTO THE ONE WEB (owner, 26 Dec: one root, one route, deepens without breaking).
   The derived reading web's chain (tools/lib/english-derive.js: each link, a sound and the letters that spell it, and each concept born
   between them) written as core steps (tools/lib/web-core.js): each step's claim is its node's `def`, its `on` the claim of the one step
   before it, word for word; the first rests on "Spoken English is made of its sounds.", itself on the meaning layer's "Sounds stand for meaning, and marks stand for sounds." (the engine's premise, said once in data/web/meanings.json; Portuguese rests on it the same way). Run: node tools/english-web-steps.js
   (write) or --check (fail if data/web/english.json is not what the derivation gives; tools/checks/english-steps.js runs it). */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = 'data/web/english.json';
const START = 'Spoken English is made of its sounds.';
/* THE HAND-WRITTEN HEADINGS AND TOPICS (settings.json englishWeb), folded into the one tree (owner, 26 Dec: one root): each heading rests (`on`)
   on a derived step or a heading before it, each topic on its heading; a hand node's claim is its name */
const hand = S => (((S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8'))).englishWeb || {}).value || {}).nodes || [];
hand.cites = S => ((S || json('data/settings/settings.json')).englishWeb || {}).value.cites;
const folded = (W, S) => W.nodes.concat(hand(S).map(n => ({ id: n.id, rule: n.parent ? 'topic' : 'heading', def: n.name, from: [n.parent || n.on].filter(Boolean) })));
/* RESTING ON THE MEANING LAYER (owner, 26 Dec: languages rest on one interlingua, data/web/meanings.json): a concept whose claim is about a
   meaning every language names, not about English spelling, rests on that meaning's language-free step, not on the English chain */
const C = require('./lib/lang-sources.js').CONCEPTS;
const MEANING = { noun: C['naming-word'].claim, verb: C['doing-word'].claim, tense: C.past.claim, meaning: C['same-opposite'].claim };
const meaningOf = n => n.rule === 'concept' ? MEANING[String(n.id).split('.').pop().replace(/^c-/, '')] : undefined;
/* THE PUBLIC SOURCES (settings.json englishWeb `cites`): the English steps no derivation gives yet (`headings`, each on a step's id or a
   meaning step's claim) and the one rule placing each DfE English statement on one step (a hand topic's own `views` first, then the first
   `rules` pattern its words meet, then its heading's step; each heading of the tree cited by its step) */
const TREE = 'data/curriculum/uk/english.json';
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
function citesOf(all, X) {
  const T = json(TREE), views = {}, out = {}, rules = X.rules.map(r => [r.step, new RegExp(r.match, 'i')]);
  all.forEach(n => (n.views || []).forEach(v => { views[v.replace(/^uk:/, '')] = n.id; }));
  T.nodes.forEach(n => { const r = !n.parent ? null : views[n.id] ? [views[n.id]] : rules.find(x => x[1].test(n.name)), id = r ? r[0] : X.defaults[n.parent || n.id];
    if (id) (out[id] = out[id] || []).push(n.id); });
  return out;
}
/* A SPELLING STEP STAYS ON THE SOUNDS (31 Dec, owner: one route, by what a step derives from): a link (a sound and its letters, the words it
   lets be read) rests on the step before it only where that step is itself on English's sounds; a step before it that rests on the meaning
   layer (a noun, a verb, a meaning every language names) is passed over, back to the nearest one on the sounds. Concepts keep their own. */
function placer(by) { const up = new Map(), on = new Map();
  const isOn = n => { if (!n || n.rule === 'premise') return true; if (on.has(n.id)) return on.get(n.id); on.set(n.id, false);
    const v = !meaningOf(n) && isOn(parent(n)); on.set(n.id, v); return v; };
  const parent = n => { if (up.has(n.id)) return up.get(n.id); let p = by.get(n.from[0]);
    if (n.rule === 'link') { while (p && p.rule !== 'premise' && !isOn(p)) p = by.get(p.from[0]); p = p || by.get(n.from[0]); } up.set(n.id, p); return p; };
  return { parent, isOn }; }
function steps(W, S) {
  W = W || require('./lib/english-derive.js').build();
  const X = hand.cites(S), base = folded(W, S), all = base.concat(X.headings.map(h => ({ id: h.id, rule: 'heading', def: h.name, from: [h.on] })));
  const by = new Map(all.map(n => [n.id, n])), P = placer(by), claim = n => n.rule === 'premise' ? START : n.def, cites = citesOf(all, X);
  return { about: 'THE ENGLISH STEPS (written by tools/english-web-steps.js from tools/lib/english-derive.js, never by hand): from the sounds, each sound and the letters that spell it in the derived order, and blending, segmenting, tricky words, sentences, word classes, grammar and meanings each born at the first level that asks it, and the hand-written reading headings on them. The practice questions stay with the reading web.',
    steps: [{ claim: START, on: premise(W).on, rule: premise(W).rule }].concat(all.filter(n => n.rule !== 'premise').map(n => Object.assign({ claim: claim(n), on: meaningOf(n) || (by.has(n.from[0]) ? claim(P.parent(n)) : n.from[0] || ''), rule: n.rule }, cites[n.id] ? { cites: cites[n.id] } : {}))) };
}
/* THE ENGINE'S PREMISE, the one the meaning layer says (never a second copy here) */
/* its first sentence is the layer's; what it adds (the dictionary's own count of English's sounds) is the source English's start is read from,
   so that start is recorded, not a second premise */
function premise(W) { const M = require('./portuguese-web-steps.js').MARKS, p = W.nodes.find(n => n.rule === 'premise');
  if (!p || !p.def.startsWith(M)) throw new Error('english-web-steps: the premise is not the meaning layer\'s: ' + (p && p.def));
  const rest = p.def.slice(M.length).trim(); return { on: M, rule: rest ? 'read from its source: ' + rest : 'given' }; }
const text = (W, S) => JSON.stringify(steps(W, S), null, 1) + '\n';
module.exports = { placer, steps, text, folded, citesOf, OUT, START, MEANING };
if (require.main === module) { const t = text(), f = path.join(ROOT, OUT);
  if (process.argv.includes('--check')) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === t; console.log('english-web-steps: ' + (ok ? 'up to date' : 'STALE: run node tools/english-web-steps.js')); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(f, t); console.log('english-web-steps: wrote ' + OUT); }
