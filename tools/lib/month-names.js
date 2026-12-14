/* @family. — tools/lib/month-names.js THE MONTHS' NAMES, SAID ONCE: js/shared-levels.js MONTH_NAMES (the site and the backend read it there),
   read here for the tools so no tool types the twelve again. because: should.once */
'use strict';
const src = require('fs').readFileSync(require('path').join(__dirname, '../../js/shared-levels.js'), 'utf8');
const m = /^const MONTH_NAMES = [^\n]*$/m.exec(src);
if (!m) throw new Error('month-names: js/shared-levels.js says no MONTH_NAMES');
module.exports = require('vm').runInNewContext(m[0].replace(/^const MONTH_NAMES = /, '').replace(/;$/, ''), { Intl, Date, Array });
if (module.exports.length !== 12) throw new Error('month-names: MONTH_NAMES is not twelve names');
