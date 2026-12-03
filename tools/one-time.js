#!/usr/bin/env node
/* @family. — tools/one-time.js ONE UNIT OF TIME (owner, 3 Dec): times are kept and worked in one form (ISO dates and times; minutes from
   the day's start) and turned into words only where shown, by fmtWhen_ (js/shared-country.js). Fails when js/ writes a date or time for a
   person by its own Intl or toLocale call, or backend/ formats one in any pattern but ISO's. A fixed 'en'/'en-CA' call makes a key, not
   words, and passes. `--prove` puts each stray writer in and fails unless it notices each. because: should+persons */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OWN = /(?:\.toLocale(?:Date|Time)?String|Intl\.DateTimeFormat)\(\s*(?!['"]en(?:-CA)?['"])/;   /* a writer in the person's words */
const NOT_ISO = /Utilities\.formatDate\((?:[^,]*,){2}\s*['"](?!yyyy-MM-dd|HH:mm)/;                        /* a pattern that is not ISO 8601 */
const scan = (f, text) => text.split('\n').map((l, i) => (!/const fmtWhen_ =/.test(l) && (/\.gs$/.test(f) ? NOT_ISO : OWN).test(l)) ? f + ':' + (i + 1) : null).filter(Boolean);
const files = execSync('git ls-files js backend', { cwd: ROOT }).toString().split('\n').filter(f => /\.(js|gs)$/.test(f));
if (process.argv.indexOf('--prove') !== -1) {
  const BREAKS = [['x.js', 'd.toLocaleDateString()'], ['x.js', "new Intl.DateTimeFormat(locale_(), o)"], ['x.js', "t.toLocaleTimeString('en-GB')"],
    ['x.gs', "Utilities.formatDate(new Date(), tz, 'd MMM HH:mm')"]];
  const missed = BREAKS.filter(b => !scan(b[0], b[1]).length).map(b => b[1]);
  if (missed.length || scan('x.gs', "Utilities.formatDate(d, tz, 'yyyy-MM-dd')").length) { console.log('one-time --prove: missed ' + missed.join(' | ')); process.exit(1); }
  console.log('one-time --prove: every break caught (' + BREAKS.length + ')');
}
const bad = [].concat(...files.map(f => scan(f, fs.readFileSync(path.join(ROOT, f), 'utf8'))));
if (bad.length) { console.log('one-time: keep times ISO and write them for a person only through fmtWhen_:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('one-time: ' + files.length + ' files, one unit of time, words only by fmtWhen_');
// @check --prove (tools/check.js runs it in CI)
