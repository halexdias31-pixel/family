#!/usr/bin/env node
/* @family. — tools/open-request.js A NO-PREFERENCE BOOKING GOES AS A REQUEST (rule 1.75, owner 28 Nov).
   What a parent notices: they book No preference (no tutor named), and it is sent to the owner as a request, unpriced until a tutor takes it,
   rather than refused; nothing is written to the site. The same booking naming a tutor who is not one is still refused.
   backend/post-booking.gs postAddLesson_ (since the merge of 28 Nov the one booking path; createJob is gone) in the backend vm, its writes and
   mail stubbed; each break is made in the served source and caught. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, report, main } = require('./lib/gen.js');
const { load } = require('./lib/backend-vm.js');

const STUB = 'globalThis.__mail = []; globalThis.__writes = 0;'
  + 'findPerson = (n, id) => (id === "P-PAR" ? { person_id: "P-PAR", role: "client", first_name: "Pat", last_name: "Madeup", email: "pat@example.test" } : null);'
  + 'isChild_ = () => false; ownerEmail_ = () => "owner@example.test"; notify = (to, subj, body) => { __mail.push({ to, subj, body }); };'
  + 'setCell = () => { __writes++; return true; }; addRow = () => { __writes++; }; jsonOut = o => o;';
function check(be) {
  const bad = [];
  be.$('__mail = []; __writes = 0;');
  const ask = tutor => be.postAddLesson_({ personId: 'P-PAR', subject: 'Physics', tutor, start: '2026-12-01T16:00', minutes: 60, rrule: 'FREQ=WEEKLY', end: '2026-12-15' });
  ['No preference', 'any', ''].forEach(t => {
    be.$('__mail = []; __writes = 0;');
    const r = ask(t);
    if (!r || !r.success || !r.requested) bad.push('a booking with tutor "' + t + '" was refused, not sent as a request (' + JSON.stringify(r) + ')');
    else if (be.$('__mail').length !== 1 || be.$('__mail')[0].to !== 'owner@example.test' || !/Pat/.test(be.$('__mail')[0].body + be.$('__mail')[0].subj)) bad.push('the request did not reach the owner with the family\'s name');
    else if (r.lesson || /£/.test(be.$('__mail')[0].body)) bad.push('an unpriced request carries a price');
    if (be.$('__writes')) bad.push('a request wrote to the site');
  });
  be.$('__mail = []; __writes = 0;');
  const n = ask('Tutor A');
  if (!n || !n.error || be.$('__mail').some(m => m.to === 'owner@example.test')) bad.push('a booking naming a tutor who is not one was sent (' + JSON.stringify(n) + ')');
  return bad;
}
const MUTS = [
  ['still refused', '  if (lessonOpenAsk_(body)) return', '  if (false) return'],
  ['named tutor let through', '  if (lessonOpenAsk_(body)) return', '  if (lessonOpenAsk_(body) || true) return'],
];
function run() {
  const fresh = src => { const be = load({ at: true, console: { log() {}, warn() {}, error() {} } }); if (src) be.$(src); be.$(STUB); return be; };
  const bad = check(fresh());
  const src = fs.readFileSync(path.join(ROOT, 'backend/post-booking.gs'), 'utf8');
  const fn = /\nfunction postAddLesson_\([\s\S]*?\n\}\n/.exec(src);
  MUTS.forEach(([name, from, to]) => {
    if (!fn || !fn[0].includes(from)) return bad.push('--prove: "' + name + '" finds no ' + JSON.stringify(from) + ' in postAddLesson_');
    if (!check(fresh(fn[0].replace(from, to))).length) bad.push('--prove: the break "' + name + '" was not caught');
  });
  console.log('open-request: No preference goes to the owner as an unpriced request, nothing written; a named non-tutor refused; ' + MUTS.length + ' breaks tried');
  report('open-request', bad);
}
module.exports = { run };
main(module, run);
