/* @family. — tools/checks/no-person-toggles.js NO GENERATED BUTTONS (owner, 26 Dec: "I don't want it to be able to create new buttons"): no
   part of the site draws a choice for each person (a Share toggle per person, a send per student); people are reached by the one People box,
   a name or handle typed (js/learn.js sharePart_, shareList_). And a child is told only the tutors they are linked to: getPeople_
   (backend/get-people.gs), run in the backend (tools/lib/backend-vm.js) for an under-18 viewer over made-up rows, never sends an unlinked
   tutor's name. Planted: a per-person toggle drawn again; an unlinked tutor's name in a child's payload. because: owner+persons */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
/* A CHOICE DRAWN FOR EACH PERSON: a list of people mapped to a choice pill. */
const PER_PERSON = /(sharePeople_\(\)|\b(family|tutors|ppl|people)\b)\s*\.map\(\s*\(?\s*\w+\s*\)?\s*=>\s*pill_\(\s*'choice'/;
function front(files) {
  return Object.keys(files).filter(f => PER_PERSON.test(files[f])).map(f => f + ': a choice is drawn for each person (use the one People box, js/learn.js sharePart_)');
}
const jsFiles = () => { const o = {}; fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.js$/.test(f)).forEach(f => { o['js/' + f] = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'); }); return o; };
const ROWS = [
  { person_id: 'P-C1', first_name: 'Kidzz', last_name: 'Madeup', handle: 'kid1', date_of_birth: '2016-05-05' },
  { person_id: 'P-T1', first_name: 'Linkedtutorzz', last_name: 'Madeup', handle: 'tut1', listed: 'TRUE', date_of_birth: '1980-01-01' },
  { person_id: 'P-T2', first_name: 'Strangertutorzz', last_name: 'Madeup', handle: 'tut2', listed: 'TRUE', date_of_birth: '1981-01-01' }];
function back(src) {
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {} });
  B.$('placeImg_ = () => ({ rows: [] })');
  B.$('tutorOut_ = r => ({ personId: pidOf_(r), title: personDisplayName(r) })');
  const rows = ROWS.map(r => Object.assign({}, r)), payload = { tutors: [], clients: [], everyone: [] };
  try { B.$('getPeople_')(rows[0], false, { 'P-C1': true, 'P-T1': true }, rows, [], payload); } catch (e) { return ['getPeople_ threw for a child: ' + e.message]; }
  const said = JSON.stringify(payload), out = [];
  if (said.indexOf('Strangertutorzz') !== -1) out.push('a tutor the child is not linked to reaches the child\'s payload');
  if (said.indexOf('Linkedtutorzz') === -1) out.push('the child\'s own tutor is not in their payload');
  return out;
}
const GP = () => fs.readFileSync(path.join(ROOT, 'backend', 'get-people.gs'), 'utf8');
const BREAKS = [
  { what: 'a per-person toggle drawn', js: { 'js/learn.js': "const t_ = () => sharePeople_().map(p => pill_('choice', { do: 'task-set', data: { p: p.personId }, text: p.title }));" } },
  { what: 'a sheet sent by a choice per student', js: { 'js/learn.js': "  return tutors.map(p => pill_('choice', { text: p.title }));" } },
  { what: 'an unlinked tutor\'s name in a child\'s payload', src: () => ({ 'get-people.gs': GP().replace(' && !seesPerson_(vis, r)) return;', ' && false) return;') }) }];
function faults(p) {
  const files = jsFiles(); if (p && p.js) Object.keys(p.js).forEach(f => { files[f] = (files[f] || '') + '\n' + p.js[f]; });
  return front(files).concat(back(p && p.src ? p.src() : null));
}
module.exports = { fail: 'a choice is drawn per person, or a child is told a tutor they are not linked to', pass: 'people are typed in the one People box; a child is told their own tutors only',
  run: (text, tracked, p) => faults(p), breaks: BREAKS };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('no-person-toggles: ' + x));
  const missed = BREAKS.filter(b => !faults(b).length); missed.forEach(b => console.error('no-person-toggles: planted break not caught: ' + b.what));
  console.log('no-person-toggles: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0);
}
