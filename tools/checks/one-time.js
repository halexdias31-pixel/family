/* @family. — tools/checks/one-time.js ONE UNIT OF TIME (owner, 3 Dec): times are kept and worked in one form (ISO dates and times; minutes from
   the day's start) and turned into words only where shown, by fmtWhen_ (js/shared-country.js). Fails when js/ writes a date or time for a
   person by its own Intl or toLocale call, or backend/ formats one in any pattern but ISO's. A fixed 'en'/'en-CA' call makes a key, not
   words, and passes. Run in-process by tools/check.js, which also proves each break is caught. because: should.word+persons */
'use strict';
const OWN = /(?:\.toLocale(?:Date|Time)?String|Intl\.DateTimeFormat)\(\s*(?!['"]en(?:-CA)?['"])/;   /* a writer in the person's words */
const NOT_ISO = /Utilities\.formatDate\((?:[^,]*,){2}\s*['"](?!yyyy-MM-dd|HH:mm)/;                        /* a pattern that is not ISO 8601 */
module.exports = {
  files: f => /^(js|backend)\/.*\.(js|gs)$/.test(f),
  scan: (f, text) => text.split('\n').map((l, i) => (!/const fmtWhen_ =/.test(l) && (/\.gs$/.test(f) ? NOT_ISO : OWN).test(l)) ? f + ':' + (i + 1) : null).filter(Boolean),
  breaks: [['x.js', 'd.toLocaleDateString()'], ['x.js', "new Intl.DateTimeFormat(locale_(), o)"], ['x.js', "t.toLocaleTimeString('en-GB')"],
    ['x.gs', "Utilities.formatDate(new Date(), tz, 'd MMM HH:mm')"]],
  clean: [['x.gs', "Utilities.formatDate(d, tz, 'yyyy-MM-dd')"]],
  fail: 'keep times ISO and write them for a person only through fmtWhen_',
  pass: 'one unit of time, words only by fmtWhen_'
};
