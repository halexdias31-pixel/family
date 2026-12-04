/* @family. — tools/checks/no-role-label.js NO ROLE AS A LABEL (owner, 3 Dec: relations, not roles; fact `persons`): what a person is to the
   site (keeper, teacher, carer, child) follows from their relations (backend relationsOf_, data/settings/roles.js relRoles_), never from the
   words in the people tab's `role` cell. The cell stays in the Ledger, readable, unused: only the self-expiring jobs (backend/access-job-*.gs,
   migrate.gs) read it. Fails when other code reads a `role` cell or field, or tests a role word as a label (kid, child, student, admin).
   Other senses of the word are listed in OTHER, each named. because: should.private+persons */
'use strict';
const SKIP = /^(backend\/constants\.gs|js\/core\.js|js\/kinds\.js|backend\/access-job-[^/]+\.gs|backend\/migrate\.gs)$/;
const READ = [
  /\b\w+\.role\b(?!\s*:)/,                                                     /* a role field read */
  /\[\s*'role'\s*\]/,                                                          /* the same, by name */
  /\.roles?\b[^;]*(?:kid|child|student|admin)/i                                /* a role word tested as a label */
];
/* other senses, each named: a seat in one job (the events tab, and the event as logged), a job a tutor once held, a roster slot's seat,
   a permissions.json row's tier, a role id already derived by rolesOf (post-account's `stuck`). */
const OTHER = [/\bseat:\s*S\(\w+\.role\)/, /\brole: S\(ev\.role\)/, /filter\(j => j\.role \|\| j\.where\)/, /\(o \|\| \{\}\)\.role/, /\bo\.role \|\| o\.where/, /\bsl\.role\b/, /\[r\.role\] = r\.allow/, /ROLE_LABEL\[s\.role\]/];
const code = l => l.replace(/\/\/.*|\/\*.*?\*\//g, '');
module.exports = {
  files: f => /^(js|backend)\/.*\.(js|gs)$/.test(f) && !SKIP.test(f),
  scan: (f, text) => text.split('\n').map((l, i) => { const c = code(l); return READ.some(re => re.test(c)) && !OTHER.some(re => re.test(c)) ? f + ':' + (i + 1) : null; }).filter(Boolean),
  breaks: [['x.gs', "const list = S(row && row.role).split(',');"], ['x.js', "const boss = p => String(p.role || '') === 'Admin';"],
    ['x.js', "const kid = [].concat(s.roles || []).some(v => /^(kid|student)$/i.test(v));"], ['x.gs', "if (r['role'] === 'tutor') ok();"]],
  clean: [['x.gs', "const list = rolesOf(row);"], ['x.gs', "actor: personNameOf_(r.actor), seat: S(r.role),"], ['x.js', "const kid = s.kid === true || s.child === true;"],
    ['x.gs', "logEvent({ jobId, actor: pp.name, role: pp.seat, action: EV_CANCEL });"]],
  fail: 'read what a person is from their relations (relationsOf_, relRoles_, rolesOf), never the role cell as a label',
  pass: 'no code reads the role cell as a label'
};
