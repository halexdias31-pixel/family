#!/usr/bin/env node
/* @family. — tools/topic-ladder.js A STUDENT STOPS AT THE TOP (owner, 4 Dec: "a student working on a topic stops when the question reaches its
   highest complexity"). For every bound template (tools/lib/qgen.js): its ladder rises one level a question with no id twice, ends at the top
   level its ranges allow, and is as long as its levels (no fixed count); the flow (qgen step) is done only after a right answer at the top, and
   never shows an id twice. --prove plants each break (a topic done before the top, a repeat, a fixed count) and fails if one is missed.
   because: keeper */
'use strict';
const Q = require('./lib/qgen.js');
/* the faults of one template's ladder and flow; `F` the functions checked (the real ones, or a planted break) */
function faults(b, D, F) {
  const bad = [], L = F.levels(b, D), lad = F.ladder(b, D), ids = lad.map(q => q.id), top = L[L.length - 1];
  if (new Set(ids).size !== ids.length) bad.push('a repeat in the ladder');
  if (lad.some((q, i) => i && q.level <= lad[i - 1].level)) bad.push('the ladder does not rise');
  if (lad.length > L.length) bad.push('a fixed count: ' + lad.length + ' questions for ' + L.length + ' levels');
  if (lad.length && lad[lad.length - 1].level !== top && F.at(b, top, 1, D)) bad.push('the ladder stops before the top');
  /* the flow: all right from the start, and one wrong at each level */
  [[], [false]].forEach(miss => {
    let w = F.step(b, D, null, null), seen = new Set(), n = 0;
    while (!w.done && n++ < L.length * 3 + 3) {
      if (seen.has(w.q.id)) { bad.push('a repeat in the flow'); break; } seen.add(w.q.id);
      const right = miss.length && !seen.has('miss@' + w.level) ? (seen.add('miss@' + w.level), false) : true;
      const was = w; w = F.step(b, D, w, right);
      if (w.done && !w.spent && !(right && was.level === top)) bad.push('done before the top (at ' + was.level + ' of ' + top + ')');
    }
  });
  return bad;
}
function all(F) {
  const out = [];
  Q.bindings().filter(x => x.b).forEach(x => faults(x.b, x.e.T, F).forEach(f => out.push(x.t.id + ' @ ' + x.node + ': ' + f)));
  return out;
}
function prove() {
  const real = { levels: Q.levels, ladder: Q.ladder, at: Q.at, step: Q.step };
  const x = Q.bindings().filter(y => y.b).find(y => Q.levels(y.b, y.e.T).length >= 3 && Q.ladder(y.b, y.e.T).length >= 3), b = x.b, D = x.e.T;
  const breaks = {
    'a topic done before the top': Object.assign({}, real, { step: (t, d, w, r) => (r === true && w && w.level > Q.levels(t, d)[0] ? Object.assign({}, w, { done: true }) : Q.step(t, d, w, r)) }),
    'a repeat': Object.assign({}, real, { ladder: (t, d) => { const l = Q.ladder(t, d); return l.concat(Object.assign({}, l[l.length - 1], { level: l[l.length - 1].level + 1 })); } }),
    'a fixed count': Object.assign({}, real, { ladder: (t, d) => { const o = []; for (let s = 1; o.length < 10 && s < 200; s++) { const q = Q.generate(t, s, d); q.level = o.length; if (!o.some(p => p.id === q.id)) o.push(q); } return o; } }),
  };
  const missed = Object.keys(breaks).filter(k => !faults(b, D, breaks[k]).length);
  if (faults(b, D, real).length) missed.push('the real one flagged: ' + faults(b, D, real).join('; '));
  if (missed.length) { console.error('topic-ladder --prove: missed ' + missed.join(' | ')); process.exit(1); }
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const bad = all({ levels: Q.levels, ladder: Q.ladder, at: Q.at, step: Q.step });
  if (bad.length) { console.error('topic-ladder: ' + bad.length + ' fault(s)\n  ' + bad.slice(0, 20).join('\n  ')); process.exit(1); }
  console.log('topic-ladder: every template climbs to its top and stops there');
}
module.exports = { faults };
// @check --prove (tools/check.js runs it in CI)
