#!/usr/bin/env node
/* @family. — tools/one-web.js THE CONCEPT-WEB CHECK (rule 1.75, owner 28 Nov: docs/concept-web.md migration steps 1 and 3). A child would see
   two cards for one idea, a topic with no way in, or a "learn this first" that goes round in a circle. Fails the build when
   data/settings/concepts.json is not what tools/concept-web.js makes now (a hand edit), when two concepts share an id, when a UK maths
   statement maps to no concept or one maps to a concept twice, when a need names no concept, itself, or has no rule; when the needs form a
   loop; when a gap counter (concepts with no question, statements with no concept, needs with no reason) rose above the committed file's;
   when the UK view (data/settings/views/uk.json) is not the generator's or gives Find other topics or question counts than the tree;
   or when a stage used by a country file has no ISCED number in data/settings/isced.json; when a concept reaches no premise (owner 29 Nov:
   maths from first principles, data/settings/premises.json; must be 0) or a premise needs a concept that is no premise. Prints the counters. --prove breaks each.
   Run by tools/build.js. */
'use strict';
const cp = require('child_process');
const { ROOT, main } = require('./lib/gen.js');
const SD = require('./lib/site-data.js');
const W = require('./concept-web.js');

function headCounters() {
  try { return JSON.parse(cp.execFileSync('git', ['show', 'HEAD:' + W.OUT], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 })).counters || null; }
  catch (e) { return null; }
}

function problems(x) {
  const bad = [], F = x.file, d = x.d;
  if (!F || !Array.isArray(F.concepts)) return [W.OUT + ' is missing — run node tools/concept-web.js'];
  if (x.text !== W.render(d)) bad.push(W.OUT + ' is not what tools/concept-web.js makes now — run it (never edit the file by hand)');
  const by = {};
  F.concepts.forEach(c => { if (by[c.id]) bad.push('concept id ' + c.id + ' is used twice'); by[c.id] = c; });
  const seen = {};
  F.concepts.forEach(c => (c.statements || []).forEach(s => { if ((seen[s] = seen[s] || []).includes(c.id)) bad.push(c.id + ' holds ' + s + ' twice'); seen[s].push(c.id); }));
  (d.country.maths ? d.country.maths.leaves : []).forEach(n => { if (!seen[W.COUNTRY + ':' + n.id]) bad.push('UK maths statement ' + n.id + ' maps to no concept'); });
  F.concepts.forEach(c => (c.needs || []).forEach(n => {
    if (!by[n.concept]) bad.push(c.id + ' needs ' + n.concept + ', which is no concept');
    if (n.concept === c.id) bad.push(c.id + ' needs itself');
    if (!n.rule) bad.push(c.id + ' needs ' + n.concept + ' with no rule');
  }));
  W.loops(F.concepts).slice(0, 5).forEach(l => bad.push('the needs loop: ' + l));
  const now = W.counters(d, F.concepts, W.draft(d).asked), was = x.head;
  if (now.needs_in_a_loop) bad.push(now.needs_in_a_loop + ' needs in a loop — must be 0');
  W.unfounded(F.concepts).slice(0, 5).forEach(id => bad.push(id + ' reaches no premise (data/settings/premises.json: give it a ground) — must be 0'));
  F.concepts.filter(c => c.from === 'premise').forEach(c => (c.needs || []).forEach(n => { if (by[n.concept] && by[n.concept].from !== 'premise') bad.push('premise ' + c.id + ' needs ' + n.concept + ', which is no premise'); }));
  if (was) Object.keys(now).forEach(k => { if (was[k] != null && now[k] > was[k]) bad.push('gap counter ' + k.replace(/_/g, ' ') + ' rose from ' + was[k] + ' to ' + now[k] + ' — it may only fall'); });
  const stages = new Set(((d.isced.stages || {})[W.COUNTRY] || []).filter(s => d.isced.levels[String(s.isced)]).map(s => s.stage));
  Object.keys(d.country).forEach(k => d.country[k].T.nodes.forEach(n => (n.levels || []).forEach(l => {
    if (!stages.has(l)) bad.push(W.COUNTRY + '/' + k + ' ' + n.id + ': stage "' + l + '" has no ISCED level in data/settings/isced.json');
  })));
  bad.push(...viewProblems(x));
  return bad;
}

/* MIGRATION STEP 2: the UK view is the generator's, and Find worked out from it shows the same topics (names and labels) and the same
   question count on every topic as the country tree does now. */
const CU = require('./lib/curriculum.js');
function topicCounts(rows, up, field) {
  const n = {};
  rows.forEach(q => { const seen = new Set(); String(q[field] || '').split(/\s+/).filter(Boolean).forEach(id => { for (let t = id, i = 0; t && i < 50; t = up(t), i++) seen.add(t); });
    seen.forEach(t => { n[t] = (n[t] || 0) + 1; }); });
  return n;
}
function viewProblems(x) {
  const bad = [], d = x.d, V = x.view;
  if (!V || !V.subjects) return [W.VIEW + ' is missing — run node tools/concept-web.js'];
  if (x.viewText !== W.renderView(d)) bad.push(W.VIEW + ' is not what tools/concept-web.js makes now — run it (never edit the file by hand)');
  const by = {}; (x.file.concepts || []).forEach(c => { by[c.id] = c; });
  Object.keys(d.country).forEach(k => {
    const rows = V.subjects[k] || [], C = d.country[k], tk = CU.SUBJECTS[k].tax;
    const find = {}, head = {}; rows.forEach(r => { find[r.id] = [r.name, r.heading]; head[r.id] = r.heading; });
    if (JSON.stringify(find) !== JSON.stringify(((x.tax || d.tax)[tk] || {}).dfe || {})) bad.push('Find from the ' + W.COUNTRY + ' ' + k + ' view is not the topics Find shows now (taxonomy.json ' + tk + '.dfe)');
    const tree = topicCounts(d.questions || [], id => (C.X.by[id] || {}).parent, CU.FIELD), view = topicCounts(d.questions || [], id => head[id], CU.FIELD);
    const diff = Object.keys(Object.assign({}, tree, view)).filter(t => (C.X.by[t] || head[t] != null) && tree[t] !== view[t]);
    diff.slice(0, 5).forEach(t => bad.push(k + ' topic ' + t + ': ' + (tree[t] || 0) + ' questions from the tree, ' + (view[t] || 0) + ' from the view'));
    rows.forEach(r => {
      (r.levels || []).forEach(l => { if (!/^[0-8]:/.test(l)) bad.push(k + ' row ' + r.id + ': level "' + l + '" has no ISCED number'); });
      (r.concepts || []).forEach(c => { if (!by[c]) bad.push(k + ' row ' + r.id + ' maps to ' + c + ', which is no concept'); });
      if (k === 'maths' && !C.X.kids[r.id]) {
        if (!(r.concepts || []).length) bad.push('maths statement row ' + r.id + ' maps to no concept');
        (r.concepts || []).forEach(c => { if (by[c] && !by[c].statements.includes(W.COUNTRY + ':' + r.id)) bad.push('row ' + r.id + ' maps to ' + c + ', which does not hold it'); });
      }
    });
  });
  return bad;
}

function load() {
  const fs = require('fs'), path = require('path');
  const t = fs.readFileSync(path.join(ROOT, W.OUT), 'utf8');
  const vt = fs.readFileSync(path.join(ROOT, W.VIEW), 'utf8');
  return { d: W.data(), text: t, file: JSON.parse(t), head: headCounters(), viewText: vt, view: JSON.parse(vt) };
}
const clone = x => ({ d: x.d, text: x.text, file: JSON.parse(x.text), head: x.head && Object.assign({}, x.head), viewText: x.viewText, view: JSON.parse(x.viewText) });
const row = (x, f) => x.view.subjects.maths.find(f);
/* A broken copy of the parsed file, its text left as made, so each rule is proved apart from the hand-edit one. */
const edit = (x, f) => { f(x.file); };
const firstNeed = F => F.concepts.find(c => c.needs.length);

const BREAKS = [
  { name: 'a hand edit', d: x => { x.text = x.text.replace('"from":"idea"', '"from":"hand"'); } },
  { name: 'an id twice', d: x => edit(x, F => { F.concepts[1].id = F.concepts[0].id; }) },
  { name: 'a statement mapped to nothing', d: x => edit(x, F => { const c = F.concepts.find(y => y.from === 'statement'); c.statements = []; }) },
  { name: 'a statement held twice', d: x => edit(x, F => { const c = F.concepts.find(y => y.statements.length); c.statements.push(c.statements[0]); }) },
  { name: 'a need on no concept', d: x => edit(x, F => { firstNeed(F).needs[0].concept = 'ma.nothing'; }) },
  { name: 'a need on itself', d: x => edit(x, F => { const c = firstNeed(F); c.needs[0].concept = c.id; }) },
  { name: 'a need with no rule', d: x => edit(x, F => { delete firstNeed(F).needs[0].rule; }) },
  { name: 'a loop', d: x => edit(x, F => { const a = firstNeed(F), b = F.concepts.find(c => c.id === a.needs[0].concept); b.needs.push({ concept: a.id, rule: 'level-order', reason: 'x' }); }) },
  { name: 'a concept reaching no premise', d: x => edit(x, F => { const c = F.concepts.find(y => y.needs.length && y.needs.every(n => n.rule === 'grounded')); c.needs = []; }) },
  { name: 'a premise standing on a concept', d: x => edit(x, F => { const p = F.concepts.find(y => y.from === 'premise' && y.needs.length); p.needs[0].concept = F.concepts[0].id; }) },
  { name: 'a counter rising', d: x => { x.head = Object.assign({}, W.counters(x.d, x.file.concepts, W.draft(x.d).asked)); x.head.concepts_with_no_question--; } },
  { name: 'a stage with no ISCED', d: x => { x.d = Object.assign({}, x.d, { isced: JSON.parse(JSON.stringify(x.d.isced)) }); x.d.isced.stages[W.COUNTRY] = x.d.isced.stages[W.COUNTRY].filter(s => s.stage !== 'KS3'); } },
  { name: 'a hand edit of the view', d: x => { x.viewText = x.viewText.replace('"country": "uk"', '"country": "UK"'); } },
  { name: 'a view topic renamed', d: x => { row(x, r => r.heading).name += ' (renamed)'; } },
  { name: 'a view row under another heading', d: x => { const r = row(x, y => y.heading && y.concepts); r.heading = x.view.subjects.maths[0].id === r.heading ? x.view.subjects.maths[1].id : x.view.subjects.maths[0].id; } },
  { name: 'a view level with no ISCED', d: x => { row(x, r => r.levels).levels[0] = 'KS2'; } },
  { name: 'a view row on no concept', d: x => { row(x, r => r.concepts).concepts = ['ma.nothing']; } },
  { name: 'a view statement on nothing', d: x => { delete row(x, r => r.levels && r.concepts).concepts; } },
];

function run() {
  const x = load();
  if (process.argv.includes('--prove')) {
    const first = problems(x);
    if (first.length) throw new Error('one-web --prove: the unbroken site already fails (' + first[0] + ')');
    const missed = BREAKS.filter(b => { const y = clone(x); b.d(y); return !problems(y).length; }).map(b => b.name);
    if (missed.length) throw new Error('one-web --prove: missed ' + missed.join(', '));
    console.log('one-web --prove: every break caught (' + BREAKS.length + ')');
    return;
  }
  const bad = problems(x);
  if (bad.length) { console.error('one-web: ' + bad.length + ' problem(s):\n  ' + bad.slice(0, 40).join('\n  ')); throw new Error('one-web check failed'); }
  const F = x.file, c = F.counters;
  console.log('one-web: ' + F.counts.concepts + ' concepts (' + F.counts.from_ideas + ' maths ideas, ' + F.counts.from_statements + ' UK maths statements), '
    + F.counts.needs + ' needs, no loop; ' + F.counts.premises + ' premises, every concept reaches one; the UK view (' + Object.keys(x.view.subjects).map(k => x.view.subjects[k].length + ' ' + k).join(', ') + ' rows) gives Find the same topics and question counts as the tree; ' + F.counts.in_no_view + ' in no country view (allowed); every UK maths statement in a concept, every UK stage at an ISCED level | gap counters (may only fall): '
    + c.concepts_with_no_question + ' concepts with no question, ' + c.statements_with_no_concept + ' statements with no concept, ' + c.needs_with_no_reason + ' needs with no reason, ' + c.concepts_reaching_no_premise + ' concepts that reach no premise');
}

module.exports = { run, problems };
main(module, run);
