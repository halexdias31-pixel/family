#!/usr/bin/env node
/* @family. — tools/walk-report.js ONE REPORT FROM THE WALK'S PARTS: node tools/walk-report.js OUT.md part-1.json [part-2.json ...] (a part
   missing or unreadable is named in the report, never dropped quietly). tools/lib/walk-report.js */
'use strict';
const fs = require('fs'), R = require('./lib/walk-report.js');
const [out, ...files] = process.argv.slice(2), missing = [];
const parts = files.map(f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { missing.push(f); return null; } }).filter(Boolean);
fs.writeFileSync(out, (parts.length ? R.md(R.merge(parts)) : 'No report: no part of the walk kept its tally.\n') + (missing.length ? '\nNo tally from: ' + missing.join(', ') + '\n' : ''));
console.log('walk-report: ' + parts.length + ' part(s) joined' + (missing.length ? ', ' + missing.length + ' missing' : ''));
