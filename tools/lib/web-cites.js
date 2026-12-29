/* @family. — tools/lib/web-cites.js A STEP'S PUBLIC SOURCE, AND QUESTIONS LINKED TO STEPS BY RULE (owner, 25-26 Dec: everything derived).
   A step's optional `cites` names nodes of a curriculum tree (data/curriculum/uk/<subject>.json: the DfE programme of study and GCSE
   subject content, each node with its printed source). A question is linked to a step by one rule, never by hand: each of its `dfe` nodes
   walks up its tree's parents to the nearest node a step cites; that step holds the question. Faults: a cite naming no node; a node cited by
   two steps (two routes for one statement). `cites` is never in a step's record, so a source never moves a step. */
'use strict';
const WC = require('./web-core.js');
const UK = 'data/curriculum/uk/', TREES = require('fs').readdirSync(require('path').join(__dirname, '..', '..', UK)).filter(f => f.endsWith('.json')).sort().map(f => UK + f), TREE = TREES.join(', '); /* every subject tree a step may cite */
function index(read, steps, webs) {
  const node = new Map(), by = new Map(), faults = [];
  TREES.forEach(f => (JSON.parse(read(f)).nodes || []).forEach(n => node.set(n.id, n)));
  /* A MEASURE IS CITED (29 Dec, owner: nothing arbitrary): a step whose rule is "a measure" (data/web/science-measures.json) says a public
     statement's quantity, so one with no cite is a fault */
  steps.forEach(s => { if (s.rule === 'a measure' && !(s.cites || []).length) faults.push((s.file || '') + ': ' + JSON.stringify(WC.norm(s.claim)) + ' is a measure with no cite'); });
  steps.forEach(s => (s.cites || []).forEach(c => { const at = (s.file || '') + ': ' + JSON.stringify(WC.norm(s.claim));
    if (!node.has(c)) return faults.push(at + ' cites ' + c + ', which no node of ' + TREE + ' is');
    if (by.has(c)) return faults.push(c + ' is cited by two steps; one statement, one step');
    by.set(c, WC.key(s.claim)); }));
  const dfeStep = id => { const seen = new Set(); while (id && !seen.has(id)) { if (by.has(id)) return by.get(id); seen.add(id); id = (node.get(id) || {}).parent; } return null; };
  /* A DERIVED WEB'S NODE (29 Dec: the @family maths, science, English and Portuguese webs of curriculum.js entries, country `web`; the
     questions made from them carry their ids, not a DfE code), first match wins:
     1. the step whose claim is the node's own def (or name);
     2. the first step of its own subject's web (web.ma: maths.json, web.sc: science.json and science-*.json) whose claim starts with the
        node's whole name, else with its name before " from " (a leading "the", "a" or "an" read past;
        not a claim about that name "from" something else);
     3. of the steps its DfE `views` reach, those whose claim names it (every word of that name, four letters or more, by its first five
        letters): the one most views reach (a tie: the earliest view's);
     4. the step most of its views reach (a tie: the earliest view's);
     5. its parent's, up the derived web; at its root, the start its subject's web rests on (the first step's `on`: the maths web's premise
        "There is a first number…" on "After any amount there is one more."). */
  const claims = new Set(steps.map(s => WC.key(s.claim))), wn = new Map(), claimOf = new Map(steps.map(s => [WC.key(s.claim), s]));
  (webs || []).forEach(ns => (ns || []).forEach(n => wn.set(n.id, n)));
  const stems = x => (String(x).toLowerCase().match(/[a-z]{4,}/g) || []).map(w => w.slice(0, 5));
  const names = (k, want) => { const have = new Set(stems((claimOf.get(k) || {}).claim)); return want.length > 0 && want.every(w => have.has(w)); };
  const mode = vs => { const m = {}; vs.forEach(x => { m[x] = (m[x] || 0) + 1; }); return vs.find(x => m[x] === Math.max(...Object.values(m))); };
  const cited = s => (s.cites || []).length > 0, FILE = { ma: 'maths', sc: 'science' }, ofFile = (s, f) => new RegExp('/' + f + '(-[a-z]+)?\\.json$').test(String(s.file || ''));
  const webStep = id => { const seen = new Set(); while (id && wn.has(id) && !seen.has(id)) { seen.add(id); const n = wn.get(id);
    const k = [n.def, n.name].filter(Boolean).map(WC.key).find(x => claims.has(x)); if (k) return k;
    const nm = String(n.name || '').split(/ from /)[0], want = stems(nm), vs = (n.views || []).map(x => dfeStep(String(x).replace(/^[a-z]+:/, ''))).filter(Boolean);
    const f = FILE[String(id).split('.')[1]], bare = x => String(x).toLowerCase().replace(/^(the|a|an) /, ''), says = (s, w) => { const c = bare(s.claim); return c.startsWith(w) && !/[a-z0-9]/.test(c.charAt(w.length)) && !c.slice(w.length).startsWith(' from '); };
    const lead = f && nm && (steps.find(s => ofFile(s, f) && says(s, bare(n.name))) || steps.find(s => ofFile(s, f) && says(s, bare(nm))));
    if (lead) return WC.key(lead.claim);
    const s4 = x => [...new Set((String(x).toLowerCase().match(/[a-z]{4,}/g) || []).map(w => w.slice(0, 5)))], nw = s4(n.name), dw = s4(n.def);
    const holds = f && nw.length ? steps.filter(s => ofFile(s, f) && cited(s) && nw.every(w => s4(s.claim).includes(w))) : [];
    const best = holds.map(s => [dw.filter(w => s4(s.claim).includes(w)).length, s]).reduce((a, b) => (b[0] > a[0] ? b : a), [-1, null])[1];
    if (best) return WC.key(best.claim);
    const said = mode(vs.filter(x => names(x, want))); if (said) return said;
    const v = mode(vs); if (v) return v;
    if (!n.parent && f) { const first = steps.find(s => ofFile(s, f)); if (first && claims.has(WC.key(first.on))) return WC.key(first.on); }
    id = n.parent; } return null; };
  const stepOf = id => dfeStep(id) || webStep(id);
  return { faults, stepOf, by, node };
}
/* questions -> { step key: [row ids] }, and how many matched none */
function link(I, questions) {
  const out = {}; let none = 0;
  questions.forEach(q => { const ks = [...new Set(String(q.dfe || '').split(/\s+/).filter(Boolean).map(I.stepOf).filter(Boolean))];
    if (!ks.length) return none++; ks.forEach(k => (out[k] = out[k] || []).push(q.row_id)); });
  return { steps: out, none };
}
module.exports = { TREE, TREES, index, link };
