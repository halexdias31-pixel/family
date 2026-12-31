#!/usr/bin/env node
/* @family. — tools/walk-hidden.js ONE HIDDEN FILE FROM THE WALK'S PARTS: node tools/walk-hidden.js OUT.json PREV.json part-1.json [...] (each
   paper's entry from the part that walked it, the rest as the last walk left them: tools/lib/paper-hidden.js joined; a part missing is named) */
'use strict';
const fs = require('fs'), H = require('./lib/paper-hidden.js');
const [out, prevF, ...files] = process.argv.slice(2), J = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const parts = files.map(J), missing = files.filter((f, i) => !parts[i]), j = H.joined(J(prevF), parts.filter(Boolean));
fs.writeFileSync(out, JSON.stringify(Object.assign(j, { slow: parts.filter(Boolean).reduce((t, p) => t + (p.slow || 0), 0) })) + '\n');
console.log('walk-hidden: ' + parts.filter(Boolean).length + ' part(s), ' + j.walked.length + ' walked, ' + Object.keys(j.failed).length + ' hidden' + (j.refused ? '; ' + j.refused + ' part(s) refused, their walk errors outnumbering their passes' : '') + (missing.length ? '; no file from ' + missing.join(', ') : ''));
