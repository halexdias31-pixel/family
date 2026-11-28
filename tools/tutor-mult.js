#!/usr/bin/env node
/* @family. — tools/tutor-mult.js A TUTOR'S OWN SUBJECT AND LEVEL MULTIPLIERS (rule 1.75, owner 28 Nov).
   What a parent notices: a tutor who set "Maths=1.5" and "GCSE=1.2" on their profile charges 1.5 × 1.2 of their rate for GCSE Maths,
   their other subjects and levels at their plain rate, and another tutor's figures (or the site-wide table) never move that price.
   Asked of the one price as the backend runs it (backend/cards-gen.gs `priceCore_`) over made-up rows; each break is made in the served
   source and caught every run. Run by tools/build.js. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, report, main } = require('./lib/gen.js');
const { load } = require('./lib/backend-vm.js');

const data = () => ({ multipliers: { subjects: { Maths: 3 }, levels: { GCSE: 3 } },
  tutors: [{ title: 'Tutor A', rate: 20, personId: 'p1', subjectMult: 'Maths=1.5, Physics=2', levelMult: 'GCSE=1.2' },
           { title: 'Tutor B', rate: 20, personId: 'p2' }],
  venues: [{ title: 'Online', bestRate: 0 }], constants: { vars: {} } });
function check(be) {
  const bad = [], P = be.priceCore_(data(), be.$('askProps_'));
  const rate = (tutor, subject, level) => P.priceFrom({ loc: 'Online', n: 1, tutor, subjects: [subject], level, hours: 1 }).chargePerHour;
  const want = [['Tutor A', 'Maths', 'GCSE', 36], ['Tutor A', 'English', 'GCSE', 24], ['Tutor A', 'Maths', 'A-Level', 30],
                ['Tutor A', 'English', 'A-Level', 20], ['Tutor B', 'Maths', 'GCSE', 20]];
  want.forEach(([t, s, l, w]) => { const got = rate(t, s, l); if (Math.abs(got - w) > 0.005) bad.push(t + ' for ' + l + ' ' + s + ' charges £' + got + '/h, not £' + w + '/h'); });
  return bad;
}
const MUTS = [
  ['the site table for a named tutor', 'if (tutorRow) return tutorMult_(tutorRow.subjectMult, name);', ''],
  ['level ignored', 'tutorRow ? levelMult(q.level, tutorRow) :', 'tutorRow ? 1 :'],
  ['a missing name not 1', "return (isNaN(q) || q <= 0) ? 1 : q;\n}\n/* A NAMED", "return (isNaN(q) || q <= 0) ? 2 : q;\n}\n/* A NAMED"],
];
function run() {
  const bad = check(load({ at: true }));
  const src = fs.readFileSync(path.join(ROOT, 'backend/cards-gen.gs'), 'utf8');
  const fn = /\nfunction priceCore_\([\s\S]*?\nreturn \{ priceFrom[^\n]*\n\}\n/.exec(src);
  if (!fn) bad.push('backend/cards-gen.gs has no priceCore_');
  else MUTS.forEach(([name, from, to]) => {
    if (!fn[0].includes(from)) return bad.push('--prove: "' + name + '" finds no ' + JSON.stringify(from) + ' in priceCore_');
    const m = load({ at: true });
    m.$(fn[0].replace(from, to));
    if (!check(m).length) bad.push('--prove: the break "' + name + '" was not caught');
  });
  console.log('tutor-mult: a tutor\'s own subject and level multipliers, 5 cases through priceCore_; ' + MUTS.length + ' breaks tried');
  report('tutor-mult', bad);
}
module.exports = { run };
main(module, run);
