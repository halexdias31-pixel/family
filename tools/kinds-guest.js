#!/usr/bin/env node
/* @step fast — the backend's guest payload -> js/kinds-guest.js (in the first bundle): which of its row lists hold rows (names of lists only, never a row) */
/* @family. — tools/kinds-guest.js WHICH KINDS A GUEST WILL SEE, KNOWN AT THE FIRST PAINT (walk, 31 Dec: the home row drew Any · Task · Person,
   then put Place before Person 3.4 s later when the backend answered, so a tap on Person met Place): the deploy asks the backend as a guest
   and writes only the names of the lists that hold rows and their details' names; js/shell.js stuffTasksFill_ stands one bare record for each such kind on the home
   row until the payload is in. No answer (offline, CI) writes none: the home row is as before. tools/checks/kinds-guest.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'js/kinds-guest.js');
const api = require('./lib/backend-url.js');
/* as long as the site itself waits for the payload (js/store.js STORE_.loadWaitMs) */
const waitMs = () => Number((/loadWaitMs: (\d+)/.exec(fs.readFileSync(path.join(ROOT, 'js/store.js'), 'utf8')) || [])[1]) || undefined;
/* the lists that hold rows, each with the details every one of its rows holds: names only, never a value */
const listsOf = d => { const o = {}; if (d && typeof d === 'object' && !d.error) Object.keys(d).sort().forEach(k => { if (Array.isArray(d[k]) && d[k].length && d[k].every(r => r && typeof r === 'object')) { const held = r => f => r[f] != null && r[f] !== '' && !(Array.isArray(r[f]) && !r[f].length); o[k] = Object.keys(d[k][0]).filter(f => d[k].every(r => held(r)(f))).sort(); } /* the details every row holds */ }); return o; };
async function run() {
  let d = null; const u = api();
  if (u && typeof fetch === 'function') try { const c = new AbortController(), t = setTimeout(() => c.abort(), waitMs()); const r = await fetch(u + '?_=' + Date.now(), { signal: c.signal, redirect: 'follow' }); clearTimeout(t); d = r.ok ? await r.json() : null; } catch (e) { d = null; }
  const lists = listsOf(d);
  const snap = snapOf(d);
  fs.writeFileSync(OUT, '/* BUILT by tools/kinds-guest.js (the backend\'s guest payload: list and detail names, and what names no one: tools/checks/guest-snap.js); never edit, never committed. */\nconst GUEST_LISTS = ' + JSON.stringify(lists) + ';\nconst GUEST_SNAP = ' + JSON.stringify(snap) + ';\n');
  console.log('kinds-guest: the guest snapshot holds ' + Object.keys(snap).map(k => k + (Array.isArray(snap[k]) && snap[k][0] && typeof snap[k][0] === 'object' ? ' (' + Object.keys(snap[k][0]).join(' ') + ')' : '')).join(', '));
  const n = Object.keys(lists); console.log('kinds-guest: ' + (n.length ? n.length + ' lists hold rows (' + n.join(', ') + ')' : 'no guest payload; none'));
}
/* THE GUEST'S FIRST SCREEN, FROM THE DEPLOY (live, 31 Dec: guest Place cards waited ~4.1 s on Apps Script): only what names no one and counts
   nothing live, the live answer replacing it (js/store.js load, as a kept copy). Derived from the schema, never a typed list:
   - a WORD TABLE: a payload value of words and numbers only (dropdowns, validations, multipliers, the features' names); a table holding a
     bare text value (the safeguarding contacts in `policy`) or a nested record of text (`constants`' ids) is never one;
   - a PLACE LIST: one of the person kind's lists (oneSchema kinds.person.with.lists) none of whose rows holds a personal detail (one shown of a
     person that they edit and a venue never does: a name, an e-mail, a phone, a birthday; a secret, an account detail, a person's id), each row cut to the details the schema declares
     a venue may show (person details with no person-only `edit`, not secret, not hidden) and a task's own (details.task.own). Jobs, with their
     seats left, are neither. tools/checks/guest-snap.js */
const schema = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).oneSchema.value;
const flat = f => String(f).replace(/_/g, '').toLowerCase();
function snapOf(d, S) {
  const out = {}; if (!d || typeof d !== 'object' || d.error) return out; S = S || schema();
  const words = a => Array.isArray(a) && a.every(x => typeof x === 'string' || typeof x === 'number'), nums = o => !!o && typeof o === 'object' && !Array.isArray(o) && Object.values(o).every(x => typeof x === 'number' || nums(x));
  const table = o => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length > 0 && Object.values(o).every(x => words(x) || nums(x) || typeof x === 'number');
  const P = (S.kinds.person || {}), D = P.details || {}, lists = (P.with || {}).lists || [], rolesOf = x => [].concat((x && x.edit) || []);
  const venueRole = [...new Set(Object.values(D).flatMap(rolesOf))].find(r => Object.values(D).some(x => rolesOf(x).length === 1 && rolesOf(x)[0] === r)); /* the role that edits details no person does: the place's */
  const personal = new Set(Object.keys(D).filter(f => D[f].secret || D[f].hide || (D[f].show && rolesOf(D[f]).length && rolesOf(D[f]).indexOf(venueRole) === -1) || (D[f].type === 'ref' && D[f].to === 'person'))
    .concat(Object.keys(D).flatMap(f => Object.keys((D[f].details) || {}))).map(flat));
  const shows = new Set(Object.keys(D).filter(f => !personal.has(flat(f)) && !D[f].details).concat(((S.details || {}).task || {}).own || []).map(flat));
  Object.keys(d).forEach(k => {
    if (table(d[k]) || (words(d[k]) && d[k].length)) out[k] = d[k];
    else if (lists.indexOf(k) !== -1 && Array.isArray(d[k]) && d[k].length && d[k].every(r => r && typeof r === 'object' && !Object.keys(r).some(f => personal.has(flat(f)))))
      out[k] = d[k].map(r => Object.fromEntries(Object.keys(r).filter(f => shows.has(flat(f))).map(f => [f, r[f]])));
  });
  return out;
}
module.exports = { listsOf, snapOf, run };
module.exports.io = { reads: ['js/store.js'], writes: ['js/kinds-guest.js'] };
if (require.main === module) run();
