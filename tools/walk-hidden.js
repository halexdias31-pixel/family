#!/usr/bin/env node
/* @family. — tools/walk-hidden.js ONE HIDDEN FILE FROM THE WALK'S PARTS: node tools/walk-hidden.js OUT.json PREV.json part-1.json [...] (each
   paper's entry from the part that walked it, the rest as the last walk left them: tools/lib/paper-hidden.js joined; a part missing is named) */
'use strict';
const fs = require('fs'), H = require('./lib/paper-hidden.js');
const [out, prevF, ...files] = process.argv.slice(2), J = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const parts = files.map(J), missing = files.filter((f, i) => !parts[i]), j = H.joined(J(prevF), parts.filter(Boolean));
/* A RETIRED SOURCE'S PAPER IS NEVER OFFERED, SO NEVER HIDDEN (1 Jan: 33 Physics & Maths Tutor sets, retired and offered nowhere, carried walk
   after walk and counted as faults): an entry whose paper a retired source made (tools/lib/sources.js retired, the prefix its ids carry)
   leaves the file (tools/machine-cards.js retiredIds already makes its rows inactive). tools/checks/walk-retired.js */
const retired = require('./lib/sources.js').load().retired(), dropped = Object.keys(j.failed).filter(pid => require('./machine-cards.js').retiredIds([{ paper_id: pid }], retired));
dropped.forEach(pid => delete j.failed[pid]);
if (dropped.length) console.log('walk-hidden: ' + dropped.length + ' paper(s) of retired sources left the file (never offered)');
fs.writeFileSync(out, JSON.stringify(Object.assign(j, { slow: parts.filter(Boolean).reduce((t, p) => t + (p.slow || 0), 0) })) + '\n');
console.log('walk-hidden: ' + parts.filter(Boolean).length + ' part(s), ' + j.walked.length + ' walked, ' + Object.keys(j.failed).length + ' hidden' + (j.refused ? '; ' + j.refused + ' part(s) refused, their walk errors outnumbering their passes' : '') + (missing.length ? '; no file from ' + missing.join(', ') : ''));
