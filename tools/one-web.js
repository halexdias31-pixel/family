#!/usr/bin/env node
/* @family. — tools/one-web.js THE CONCEPT-WEB CHECK (rule 1.75, owner 28 Nov: docs/concept-web.md migration steps 1 and 3). A child would see
   two cards for one idea, a topic with no way in, or a "learn this first" that goes round in a circle. Fails the build when
   data/settings/concepts.json is not what tools/concept-web.js makes now (a hand edit), when two concepts share an id, when a UK maths
   statement maps to no concept or one maps to a concept twice, when a need names no concept, itself, or has no rule; when the needs form a
   loop; when a gap counter (concepts with no question, statements with no concept, needs with no reason) rose above the committed file's;
   or when a stage used by a country file has no ISCED number in data/settings/isced.json. Prints the counters. --prove breaks each.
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
  if (was) Object.keys(now).forEach(k => { if (was[k] != null && now[k] > was[k]) bad.push('gap counter ' + k.replace(/_/g, ' ') + ' rose from ' + was[k] + ' to ' + now[k] + ' — it may only fall'); });
  const stages = new Set(((d.isced.stages || {})[W.COUNTRY] || []).filter(s => d.isced.levels[String(s.isced)]).map(s => s.stage));
  Object.keys(d.country).forEach(k => d.country[k].T.nodes.forEach(n => (n.levels || []).forEach(l => {
    if (!stages.has(l)) bad.push(W.COUNTRY + '/' + k + ' ' + n.id + ': stage "' + l + '" has no ISCED level in data/settings/isced.json');
  })));
  return bad;
}

function load() {
  const fs = require('fs'), path = require('path');
  const t = fs.readFileSync(path.join(ROOT, W.OUT), 'utf8');
  return { d: W.data(), text: t, file: JSON.parse(t), head: headCounters() };
}
const clone = x => ({ d: x.d, text: x.text, file: JSON.parse(x.text), head: x.head && Object.assign({}, x.head) });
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
  { name: 'a counter rising', d: x => { x.head = Object.assign({}, x.head || W.counters(x.d, x.file.concepts, W.draft(x.d).asked)); x.head.concepts_with_no_question--; } },
  { name: 'a stage with no ISCED', d: x => { x.d = Object.assign({}, x.d, { isced: JSON.parse(JSON.stringify(x.d.isced)) }); x.d.isced.stages[W.COUNTRY] = x.d.isced.stages[W.COUNTRY].filter(s => s.stage !== 'KS3'); } },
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
    + F.counts.needs + ' needs, no loop, ' + F.counts.in_no_view + ' in no country view (allowed); every UK maths statement in a concept, every UK stage at an ISCED level | gap counters (may only fall): '
    + c.concepts_with_no_question + ' concepts with no question, ' + c.statements_with_no_concept + ' statements with no concept, ' + c.needs_with_no_reason + ' needs with no reason');
}

module.exports = { run, problems };
main(module, run);
