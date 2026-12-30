/* @family. — tools/lib/web-cites.js A STEP'S PUBLIC SOURCE, AND QUESTIONS LINKED TO STEPS BY RULE (owner, 25-26 Dec: everything derived).
   A step's optional `cites` names nodes of a curriculum tree (data/curriculum/uk/<subject>.json: the DfE programme of study and GCSE
   subject content, each node with its printed source). A question is linked to a step by one rule, never by hand: each of its `dfe` nodes
   walks up its tree's parents to the nearest node a step cites; that step holds the question. Faults: a cite naming no node; a node cited by
   two steps (two routes for one statement). `cites` is never in a step's record, so a source never moves a step. */
'use strict';
const WC = require('./web-core.js');
const COMMON = new Set('with from that this their they them into than then what when which where about other using used have each more most some such only also between within there these those were been being does make made over under after before'.split(' ').map(w => w.slice(0, 5)));
const SPECS = (d => require('fs').existsSync(d) ? require('fs').readdirSync(d).filter(f => f.endsWith('.json')).sort().map(f => 'data/spec/' + f) : [])(require('path').join(__dirname, '..', '..', 'data/spec'));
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
  const HOW = new Map(); /* how each node reached its step: 'exact' (its own node cited, or a derived node's own words) or 'general' (an ancestor's cite, a mode of views, a parent) */
  const dfeStep = id => { const seen = new Set(), at = id; while (id && !seen.has(id)) { if (by.has(id)) { if (!HOW.has(at)) HOW.set(at, id === at ? 'exact' : 'general'); return by.get(id); } seen.add(id); id = (node.get(id) || {}).parent; } return null; };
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
  const webStep = id => { const at = id, r = webStep0(id); if (r && !HOW.has(at)) HOW.set(at, r[1]); return r ? r[0] : null; };
  const webStep0 = id => { const seen = new Set(), first = id, ex = x => [x, id === first ? 'exact' : 'general']; while (id && wn.has(id) && !seen.has(id)) { seen.add(id); const n = wn.get(id);
    const k = [n.def, n.name].filter(Boolean).map(WC.key).find(x => claims.has(x)); if (k) return ex(k);
    const nm = String(n.name || '').split(/ from /)[0], want = stems(nm), vs = (n.views || []).map(x => dfeStep(String(x).replace(/^[a-z]+:/, ''))).filter(Boolean);
    const f = FILE[String(id).split('.')[1]], bare = x => String(x).toLowerCase().replace(/^(the|a|an) /, ''), says = (s, w) => { const c = bare(s.claim); return c.startsWith(w) && !/[a-z0-9]/.test(c.charAt(w.length)) && !c.slice(w.length).startsWith(' from '); };
    const lead = f && nm && (steps.find(s => ofFile(s, f) && says(s, bare(n.name))) || steps.find(s => ofFile(s, f) && says(s, bare(nm))));
    if (lead) return ex(WC.key(lead.claim));
    const s4 = x => [...new Set((String(x).toLowerCase().match(/[a-z]{4,}/g) || []).map(w => w.slice(0, 5)))], nw = s4(n.name), dw = s4(n.def);
    const holds = f && nw.length ? steps.filter(s => ofFile(s, f) && cited(s) && nw.every(w => s4(s.claim).includes(w))) : [];
    const best = holds.map(s => [dw.filter(w => s4(s.claim).includes(w)).length, s]).reduce((a, b) => (b[0] > a[0] ? b : a), [-1, null])[1];
    if (best) return ex(WC.key(best.claim));
    const said = mode(vs.filter(x => names(x, want))); if (said) return ex(said);
    const v = mode(vs); if (v) return [v, 'general'];
    if (!n.parent && f) { const first = steps.find(s => ofFile(s, f)); if (first && claims.has(WC.key(first.on))) return [WC.key(first.on), 'general']; }
    id = n.parent; } return null; };
  const stepOf = id => dfeStep(id) || webStep(id);
  /* A HEADING NARROWED BY THE QUESTION'S OWN WORDS (30 Dec, owner: exact before general; never a guess): a question on a heading node
     (one with statements under it) moves to the one statement under it, itself cited by a step, that its own words single out; none or
     more than one: it stays on the heading's step. Its words, the first that singles one out (four letters or more, by their first five,
     common words and the heading's own words read past):
     1. its board's spec point (`spec_text`: the printed title of its spec_ref, data/spec/<board>.json): a statement holding every word;
     2. its idea (its idea_id's last part) and topics: a statement holding every word;
     (A question's shown words were tried too (30 Dec): a term the words share with one statement is as often an aside as its subject, so
     they move nothing.) */
  const kids = new Map(); node.forEach(n => { if (n.parent) (kids.get(n.parent) || kids.set(n.parent, []).get(n.parent)).push(n.id); });
  const words = x => [...new Set((String(x).toLowerCase().match(/[a-z]{4,}/g) || []).map(w => w.slice(0, 5)).filter(w => !COMMON.has(w)))];
  const holds = (ks, head, said) => { const want = words(said).filter(w => !head.has(w)); if (!want.length) return [];
    return ks.filter(c => { const h = new Set(words(node.get(c).name)); return want.every(w => h.has(w)); }); };
  const narrow = (q, id) => { const ks = (kids.get(id) || []).filter(c => by.has(c) && by.get(c) !== dfeStep(id)); if (!ks.length) return id;
    const head = new Set(words((node.get(id) || {}).name)), idea = String(q.idea_id || '').split('.').pop().replace(/-/g, ' ');
    for (const said of [q.spec_text, [idea].concat(q.topics || []).join(' ')]) { const hit = said ? holds(ks, head, said) : []; if (hit.length === 1) return hit[0]; }
    return id; };
  /* THE BOARD-POINT TABLE (31 Dec, owner: by point id; one match or stay): a board spec point ("aqa-8463:4.2.4.3", data/spec/<board>.json, its
     title as printed) -> the DfE node its tree's `spec` map gives its longest listed prefix, narrowed to the one cited statement under it
     whose words hold every word of the point's title (the heading's own words read past); none or several: that node. */
  const SPEC = new Map(), TITLE = new Map();
  TREES.forEach(f => Object.entries(JSON.parse(read(f)).spec || {}).forEach(([k, v]) => { SPEC.set(k, v); if (!node.has(v)) faults.push(f + ': spec point ' + k + ' maps to ' + v + ', which no node is'); }));
  SPECS.forEach(f => { const d = JSON.parse(read(f)), b = f.replace(/^.*\//, '').replace(/\.json$/, ''); (d.points || []).forEach(x => TITLE.set(b + ':' + x.id, x.text)); });
  const point = ref => { const i = String(ref).indexOf(':'); if (i < 0) return null; const b = ref.slice(0, i), parts = ref.slice(i + 1).split('.');
    let h = null; for (let j = parts.length; j > 0 && !h; j--) h = SPEC.get(b + ':' + parts.slice(0, j).join('.')) || null;
    if (!h || !node.has(h)) return null; const t = TITLE.get(ref); if (!t) return h;
    const ks = (kids.get(h) || []).filter(c => by.has(c) && by.get(c) !== dfeStep(h)), hit = holds(ks, new Set(words(node.get(h).name)), t);
    return hit.length === 1 ? hit[0] : h; };
  const how = id => { stepOf(id); return HOW.get(id) || null; };
  return { faults, stepOf, how, narrow, point, by, node };
}
/* questions -> { step key: [row ids] }, and how many matched none. A retired question (active False: the site never shows it) is held by no step. */
function link(I, questions) {
  const out = {}; let none = 0;
  /* its board points first (the table's nodes for them) when the table puts any on a statement; else its dfe nodes */
  const heads = new Set(I.node ? [...I.node.values()].map(n => n.parent) : []), exact = id => !!id && !heads.has(id);
  questions.filter(q => String(q.active) !== 'False').forEach(q => { const pts = I.point ? String(q.spec_ref || '').split(/\s+/).filter(Boolean).map(I.point).filter(Boolean) : [];
    const ks = [...new Set((pts.some(exact) ? pts : String(q.dfe || '').split(/\s+/).filter(Boolean).map(id => (I.narrow ? I.narrow(q, id) : id))).map(I.stepOf).filter(Boolean))];
    if (!ks.length) return none++; ks.forEach(k => (out[k] = out[k] || []).push(q.row_id)); });
  return { steps: out, none };
}
module.exports = { TREE, TREES, SPECS, index, link };
