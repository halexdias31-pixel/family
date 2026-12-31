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
  fs.writeFileSync(OUT, '/* BUILT by tools/kinds-guest.js (the backend\'s guest payload: list and detail names only); never edit, never committed. */\nconst GUEST_LISTS = ' + JSON.stringify(lists) + ';\n');
  const n = Object.keys(lists); console.log('kinds-guest: ' + (n.length ? n.length + ' lists hold rows (' + n.join(', ') + ')' : 'no guest payload; none'));
}
module.exports = { listsOf, run };
module.exports.io = { reads: ['js/store.js'], writes: ['js/kinds-guest.js'] };
if (require.main === module) run();
