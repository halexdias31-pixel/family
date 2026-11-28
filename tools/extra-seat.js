#!/usr/bin/env node
/* @family. — tools/extra-seat.js THE EXTRA SEAT (rule 1.75, owner 28 Nov: the tutor's own share only, at most 1, blank = 1; no site-wide c or B).
   What a parent notices: a second child never costs more than the first; with a tutor's share 0.5 it costs half the first; blank, the same
   as the first; and a site setting (c, B) never moves it. Asked of the one price as the backend runs it (backend/cards-gen.gs `priceCore_`)
   over made-up rows; each break is made in the served source and caught every run. Run by tools/build.js. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, report, main } = require('./lib/gen.js');
const { load } = require('./lib/backend-vm.js');

const data = vars => ({ multipliers: {}, constants: { vars },
  tutors: [{ title: 'Half', rate: 20, personId: 'p1', extraSeat: 0.5 }, { title: 'Blank', rate: 20, personId: 'p2' },
           { title: 'Over', rate: 20, personId: 'p3', extraSeat: 3 }],
  venues: [{ title: 'Online', bestRate: 0 }] });
function check(be) {
  const bad = [];
  [{}, { c: 0.3, B: 0.4 }].forEach(vars => {
    const P = be.priceCore_(data(vars), be.$('askProps_'));
    const hr = (tutor, n) => P.priceFrom({ loc: 'Online', n, tutor, hours: 1 }).chargePerHour;
    const say = vars.c ? ' (with site settings c and B set)' : '';
    [['Half', 30], ['Blank', 40], ['Over', 40]].forEach(([t, w]) => {
      const got = hr(t, 2);
      if (Math.abs(got - w) > 0.005) bad.push('two children with tutor "' + t + '" cost £' + got + '/h, not £' + w + '/h' + say);
      if (got - hr(t, 1) > hr(t, 1) + 0.005) bad.push('a second child with "' + t + '" costs more than the first' + say);
    });
  });
  return bad;
}
const MUTS = [
  ['blank is 0, not 1', ': 1;\n  const cUsed', ': 0;\n  const cUsed'],
  ['no ceiling of 1', 'Math.min(cRaw, STAFF_SEAT_MAX_(), 1)', 'cRaw'],
  ['a site setting moves it', 'Number(tutorRow.extraSeat) : 1;', 'Number(tutorRow.extraSeat) : (num((DATA.constants.vars || {}).c) || 1);'],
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
  console.log('extra-seat: a tutor\'s own extra-seat share (0.5, blank, 3), with and without site c/B, through priceCore_; ' + MUTS.length + ' breaks tried');
  report('extra-seat', bad);
}
module.exports = { run };
main(module, run);
