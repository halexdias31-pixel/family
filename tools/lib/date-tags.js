/* @family. — tools/lib/date-tags.js A DATE'S TAGS, AS THE PAGE SAYS THEM (js/learn.js dateTags_ and dayOrd_, run on the site's English words),
   for the checks that hold its behaviour (card-spec, card-order, day-ordinal): never its source text. `tags(learnText, words, ms, x)` gives
   the tags of the date `ms` (a task `x` gives its own day word, stood in as "DAYWORD"), or an Error. */
'use strict';
const vm = require('vm');
/* the one line js/learn.js says dateTags_ on */
const LINE = /^const dateTags_ = [^\n]*$/m, ORD = /^const DAY_ORD_ = [^\n]*\nconst dayOrd_ = [^\n]*$/m;
function tags(js, words, ms, x) {
  const def = (ORD.exec(js) || [''])[0], dt = (LINE.exec(js) || [''])[0];
  if (!def || !dt) return new Error('js/learn.js has no ' + (def ? 'dateTags_' : 'dayOrd_'));
  const c = { Intl, Map, locale_: () => 'en-GB', sayRaw_: o => String(words[o.w] || '').replace(/\{(\w+)\}/g, (m, k) => o.vars[k]),
    fmtWhen_: (t, o) => new Intl.DateTimeFormat('en-GB', o).format(new Date(t)), tickDayWord_: () => 'DAYWORD' };
  try { vm.runInNewContext(def + '\n' + dt + '\nthis.f = dateTags_;', c); return String(c.f(ms / 6e4, x, 0, 0)).split(' \u00b7 '); } catch (e) { return e; }
}
module.exports = { tags, LINE, ORD };
