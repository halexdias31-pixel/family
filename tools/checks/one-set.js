/* @family. — tools/checks/one-set.js ONE PRIVACY RULE (owner, 3 Dec; fact `should`): a person sees a thing only if they are in its set. Who may
   see a record is one set check, data/settings/roles.js inSet_ (its relations from reachOf_, a viewer's part from partOf_), on both sides.
   Fails when backend/ or js/ decides what a viewer sees by a branch per relation or rank of its own: a rank compared to a role word, a see
   word tested one at a time, or a part chosen by its own chain of relations. The generated copies of roles.js (backend/constants.gs,
   js/core.js) hold the one rule and are skipped. Run in-process by tools/check.js, which also proves each break is caught. because: should.private */
'use strict';
const GEN = /^(backend\/constants\.gs|js\/core\.js|js\/kinds\.js)$/;
const BRANCH = [
  /rankOf\(\w+\)\s*[!=]==\s*'(?:client|student|staff|carer|child|teacher)'/,   /* a rank compared to a relation's word */
  /words\.indexOf\('(?:self|family|staff)'\)/,                              /* a see word tested on its own */
  /\?\s*'tutor'\s*:[^;]*\?\s*'student'/                                     /* a part chosen by its own chain */
];
const code = l => l.replace(/\/\/.*|\/\*.*?\*\//g, '');
module.exports = {
  files: f => /^(js|backend)\/.*\.(js|gs)$/.test(f) && !GEN.test(f),
  scan: (f, text) => text.split('\n').map((l, i) => BRANCH.some(re => re.test(code(l))) ? f + ':' + (i + 1) : null).filter(Boolean),
  breaks: [['x.gs', "if (rankOf(me) === 'student') put(ring.teach);"], ['x.gs', "if (words.indexOf('family') !== -1 && owners.some(o => v.family.indexOf(o) !== -1)) return true;"],
    ['x.js', "const part = v => v.admin ? 'admin' : v.staff ? 'tutor' : v.child ? 'student' : 'client';"]],
  clean: [['x.gs', "return inSet_(about, itemReach_(v), words);"], ['x.js', "partOf_({ keeper: a, teaches: t, child: c })"]],
  fail: 'decide what a viewer sees by the one set check (data/settings/roles.js inSet_, partOf_)',
  pass: 'one set check for every relation'
};
