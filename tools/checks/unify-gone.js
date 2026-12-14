/* @family. — tools/checks/unify-gone.js NO FEATURED, NO SPOTLIGHT, NO REPLY BUTTON (owner, data/settings/owner.json decisions: Unification —
   every list is a Finder selection, no featured or spotlight; the one pill replaces the Reply button). No code, setting, word or test payload
   names a spotlight or featured store, and no word is kept for the gone Reply button. Planted: the spotlight sheet named again, the Reply word back.
   because: owner+should.once */
'use strict';
const COMMENT_RE = require('../lib/gen.js').COMMENT_RE;
const FILES = ['backend/constants.gs', 'data/settings/schema.json', 'data/settings/words.json', 'tools/lib/payload.json', 'js/view.js', 'js/shell.js', 'js/learn.js'];
function run(read, tracked, plant) {
  const bad = [];
  FILES.forEach(f => {
    let t = read(f); if (plant && plant.file === f) t = t.replace(plant.find, plant.put);
    const code = /\.json$/.test(f) ? t : t.replace(COMMENT_RE, ' ');
    const m = code.match(/["'](spotlight|featured)(\.\w+)?["']\s*:|\bspotlight:\s*'|SCHEMA\.spotlight/i); if (m) bad.push(f + ' still names a spotlight or featured store: ' + m[0]);
    if (f === 'data/settings/words.json' && /"reply"\s*:/.test(t)) bad.push('words.json keeps a word for the gone Reply button');
  });
  return bad;
}
module.exports = { run, fail: 'a spotlight, featured or Reply-button remnant is back', pass: 'no spotlight, featured or Reply-button remnant',
  breaks: [{ what: 'the spotlight sheet named again', file: 'backend/constants.gs', find: "  lens_log: 'lens_log',", put: "  lens_log: 'lens_log',\n  spotlight: 'spotlight'," },
    { what: 'the Reply word back', file: 'data/settings/words.json', find: '{', put: '{\n  "reply": "Reply",' }] };
