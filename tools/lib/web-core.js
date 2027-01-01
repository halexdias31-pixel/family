/* @family. — tools/lib/web-core.js THE LEARNING WEB'S CORE (owner, 25-26 Dec). The API is documented in tools/checks/web-core.js's header.
   A step is { claim, on, rule, was? }: `claim` what it SAYS, `on` the CLAIM of the one step it rests on (null only for the one root), `rule`
   its method, `was` older claims it answers to (a rename or a merge). A step names its parent by what the parent says, never by an id, never by
   how the parent was reached, so a step's record is a function of its own fields alone and the web can always get deeper without breaking. */
'use strict';
const crypto = require('crypto');
const FIELDS = ['claim', 'on', 'rule', 'was', 'cites']; /* cites: public statements a step answers to (tools/checks/web-cites.js); never in its record */
const norm = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const key = claim => crypto.createHash('sha256').update(norm(claim)).digest('hex').slice(0, 12);
/* A STEP'S RECORD: its own fields only (never its parent's rule, parent's parent or depth; levels are worked out when shown). */
const record = s => ({ id: key(s.claim), claim: norm(s.claim), on: s.on == null ? null : norm(s.on), rule: norm(s.rule) });
/* THE WEB FROM ITS FILES: data/web/*.json, each { about, steps: [...] }; `read(path)` gives a file's text, `files` the tracked paths. */
const DIR = 'data/web/';
function load(read, files) {
  const steps = [];
  files.filter(f => f.startsWith(DIR) && f.endsWith('.json')).sort().forEach(f => (JSON.parse(read(f)).steps || []).forEach(s => steps.push(Object.assign({ file: f }, s))));
  return steps;
}
/* BUILD: { records (claim key -> record), faults, root, parentOf (key -> key), children (key -> keys) }. Faults: a field beyond the four;
   a parent named by anything but one claim (an array = two parents, an object = a justification); a parent no step says (an orphan; one
   matching another step's rule is named as its justification); a claim said twice; no root or more than one; a cycle. */
function build(steps, recordOf) {
  recordOf = recordOf || record;
  const faults = [], byClaim = new Map(), rules = new Map(), at = s => (s.file ? s.file + ': ' : '') + JSON.stringify(norm(s.claim).slice(0, 60));
  steps.forEach(s => { if (!norm(s.claim)) return faults.push(at(s) + ': a step says nothing (no claim)');
    Object.keys(s).filter(k => k !== 'file' && FIELDS.indexOf(k) < 0).forEach(k => faults.push(at(s) + ': field "' + k + '": a step holds only claim, on, rule, was'));
    [s.claim].concat(s.was || []).forEach(c => { const k = key(c); if (byClaim.has(k) && byClaim.get(k) !== s) faults.push(at(s) + ': the claim ' + JSON.stringify(norm(c)) + ' is said twice'); byClaim.set(k, s); });
    rules.set(key(s.rule), s); });
  const roots = [], parentOf = new Map(), children = new Map(), records = new Map();
  steps.filter(s => norm(s.claim)).forEach(s => { const k = key(s.claim);
    records.set(k, recordOf(s, steps));
    if (s.on == null) return roots.push(s);
    if (Array.isArray(s.on)) return faults.push(at(s) + ': rests on ' + s.on.length + ' steps; a step has one route (where it seems to need two, one derives from the other)');
    if (typeof s.on !== 'string') return faults.push(at(s) + ': names its parent by more than what it says (by how it was reached)');
    const p = byClaim.get(key(s.on));
    if (!p) return faults.push(at(s) + (rules.has(key(s.on)) ? ': names its parent by the parent\'s rule (its justification), not its claim' : ': rests on ' + JSON.stringify(norm(s.on)) + ', which no step says (an orphan)'));
    const pk = key(p.claim); parentOf.set(k, pk); (children.get(pk) || children.set(pk, []).get(pk)).push(k); });
  if (roots.length !== 1) faults.push(roots.length ? roots.length + ' roots (' + roots.map(at).join('; ') + '); everything derives from one' : 'no root (a step with on: null)');
  /* A CYCLE: walking parents from any step must end at the root */
  parentOf.forEach((_, k) => { const seen = new Set([k]); let x = k;
    while (parentOf.has(x)) { x = parentOf.get(x); if (seen.has(x)) { faults.push('a cycle through ' + JSON.stringify(records.get(k).claim.slice(0, 60))); break; } seen.add(x); } });
  return { records, faults: [...new Set(faults)], root: roots.length === 1 ? key(roots[0].claim) : null, parentOf, children };
}
/* EVERY STEP ABOVE ONE (its descendants), by claim key */
function above(B, k) { const out = []; const go = x => (B.children.get(x) || []).forEach(c => { out.push(c); go(c); }); go(k); return out; }
/* LEVEL (25 Dec: a level is the number of derivation steps): worked out from the tree, never stored in a step */
function level(B, k) { let n = 0; while (B.parentOf.has(k)) { k = B.parentOf.get(k); n++; } return n; }
/* A SUBJECT'S START (31 Dec: one statement of each root, in the one tree): the one claim outside `file` that the file's own steps rest on
   (maths.json's steps rest on "After any amount there is one more."). Read from the tree each time, so a subject's derived web says its
   premise as the tree does and never holds a copy; the start's own `on` and depth are never read, so deepening it changes nothing here. */
function start(steps, file) {
  /* the start is the outside step most of the file's steps reach walking `on` (a tie is no start): a step resting on another subject's
     derived step (science's speed on maths's dividing) is a use, not a start */
  const own = steps.filter(s => s.file === file), mine = new Set(own.map(s => key(s.claim))), by = new Map(steps.map(s => [key(s.claim), s]));
  const outside = [...new Set(own.filter(s => s.on != null && !mine.has(key(s.on))).map(s => norm(s.on)))];
  const reaches = (s, c) => { for (let i = 0; s && i <= steps.length; i++) { if (s.on == null) return false; if (norm(s.on) === c) return true; s = by.get(key(s.on)); } return false; };
  const n = outside.map(c => own.filter(s => reaches(s, c)).length), top = Math.max(0, ...n), out = outside.filter((c, i) => n[i] === top);
  if (out.length !== 1) throw new Error(file + ' rests on ' + out.length + ' steps outside it equally; a subject has one start');
  return out[0];
}
module.exports = { norm, key, record, load, build, above, level, start, DIR, FIELDS };
