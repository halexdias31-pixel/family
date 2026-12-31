/* @family. — tools/checks/test-accounts-hidden.js A MADE-UP ACCOUNT IS ON NOBODY'S PERSON STEP (live walk, 31 Dec: two old test accounts and a
   walk's adult and child on the guest's Person list until a sweep ran): run in the backend as it runs (tools/lib/backend-vm.js), getPeople_
   for a guest over made-up rows: a test sign-up (came_from sweep-test), an older test account (its handle among SWEEP_OLD_HANDLES_), and an
   account a walk named (settings.json walkNames, no came_from) are not listed; a name only like a walk's (no tag, or a short one) is. The
   posts and the sweep ask the same rule (people-sweep.gs sweepMadeUp_). Planted: the walk's names unknown; the old handles unknown; the
   Person step by came_from alone. because: should.private */
'use strict';
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', f), 'utf8');
const W = require('../lib/one-settings.js').values().walkNames, tag = 'q'.repeat(W.tag);
const ROWS = [
  { person_id: 'P-H1', first_name: 'Testone', handle: 'madeupold1' },
  { person_id: 'P-H2', first_name: W.adult + tag, handle: 'walka1' },
  { person_id: 'P-H3', first_name: W.child + tag, handle: 'walkc1' },
  { person_id: 'P-H4', first_name: 'Madeup', handle: 'swept1', came_from: 'sweep-test' },
  { person_id: 'P-S1', first_name: W.adult, handle: 'near1' },
  { person_id: 'P-S2', first_name: W.adult + tag.slice(1), handle: 'near2' },
  { person_id: 'P-S3', first_name: 'Ada', handle: 'ada1' }];
const HIDDEN = ['P-H1', 'P-H2', 'P-H3', 'P-H4'], SHOWN = ['P-S1', 'P-S2', 'P-S3'];
function faults(src) {
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {} }), out = [];
  B.$('Utilities = Object.assign({}, Utilities, { computeDigest: (a, s) => "d:" + s, base64Encode: x => String(x), DigestAlgorithm: {}, Charset: {} })'); B.$('SWEEP_OLD_HANDLES_.push(sweepHandleSum_("madeupold1"))'); B.$('placeImg_ = () => ({ rows: [] })');
  const payload = { tutors: [], clients: [], everyone: [] };
  try { B.$('getPeople_')(null, false, null, ROWS.map(r => Object.assign({}, r)), [], payload); } catch (e) { return ['getPeople_ threw for a guest: ' + e.message]; }
  const by = new Set((payload.everybody || []).map(c => c.personId));
  HIDDEN.forEach(id => { if (by.has(id)) out.push('a made-up account (' + id + ', ' + ROWS.find(r => r.person_id === id).first_name + ') is on a guest\'s Person step'); });
  SHOWN.forEach(id => { if (!by.has(id)) out.push('a person (' + id + ', ' + ROWS.find(r => r.person_id === id).first_name + ') is hidden as made up'); });
  return out;
}
const plant = (f, a, b) => ({ [f]: read(f).replace(a, b) });
const BREAKS = [
  { what: 'the walk\'s names unknown', src: () => plant('people-sweep.gs', 'const W = SHARED_SETTINGS.walkNames || {};', 'return false;') },
  { what: 'the old handles unknown', src: () => plant('people-sweep.gs', "sweepWalkName_(S(r.first_name).trim()) || (!!key(r.handle)", "sweepWalkName_(S(r.first_name).trim()) || (false") },
  { what: 'the Person step by came_from alone', src: () => plant('get-people.gs', '    if (sweepMadeUp_(r) && ', "    if (S(r[colName_('cameFrom')]) === SWEEP_CAME && ") }];
module.exports = { fail: 'a made-up account shows on the Person step, or a person is hidden as made up', pass: 'no made-up account is on a guest\'s Person step',
  run: (t, tr, p) => faults(p && p.src ? p.src() : null), breaks: BREAKS };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('test-accounts-hidden: ' + x));
  const missed = BREAKS.filter(b => !faults(b.src()).length); missed.forEach(b => console.error('test-accounts-hidden: planted break not caught: ' + b.what));
  console.log('test-accounts-hidden: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
