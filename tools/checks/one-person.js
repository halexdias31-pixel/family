/* @family. — tools/checks/one-person.js ONE KIND OF PERSON (owner, 4 Dec): keeper, tutor, learner, carer and guest share one record shape,
   the people tab's row (kinds/person.json); a role is what a person is to others (their relations), never a record of its own, and a guest
   is a person not signed in, so no record at all (settings.json roles.guest keeps nothing). Fails when a kind keeps persons anywhere but the
   people tab or a role names a tab of its own, or the guest is kept. Run in-process by tools/check.js, which first plants each break and fails
   unless caught. A person has a body; a child and an adult are each one person. because: persons */
'use strict';
const ROLE_TABS = /^(?:tutors?|teachers?|students?|learners?|pupils?|kids?|clients?|parents?|carers?|guardians?|guests?|keepers?|admins?|staff)$/i;
function kind(f, K) {
  const out = [], sh = K.sheet || {}, n = f.replace(/^.*\/|\.json$/g, '');
  if (sh.tab === 'people' && n !== 'person' && sh.via !== 'person') out.push(f + ': keeps persons in the people tab but not as the one person record (sheet.via person)');
  if (sh.tab && ROLE_TABS.test(sh.tab)) out.push(f + ': a role kept as a tab of its own (' + sh.tab + '): a role is a relation of the one person record');
  return out;
}
module.exports = {
  files: f => /^data\/settings\/kinds\/[\w-]+\.json$/.test(f) || f === 'data/settings/settings.json',
  scan: (f, text) => { let J = {}; try { J = JSON.parse(text); } catch (e) { return []; }
    if (/settings\.json$/.test(f)) { const R = (J.roles || {}).value || J.roles || {}, g = R.guest || {}; return g.keeps === false ? [] : [f + ': roles.guest is kept (a guest is a person not signed in: no record)']; }
    return kind(f, J); },
  breaks: [['data/settings/kinds/x.json', '{"sheet":{"tab":"people","id":"person_id"}}'], ['data/settings/kinds/x.json', '{"sheet":{"tab":"tutors","id":"tutor_id"}}'],
    ['data/settings/settings.json', '{"roles":{"guest":{"rank":"out","keeps":true}}}']],
  clean: [['data/settings/kinds/x.json', '{"sheet":{"tab":"people","via":"person","id":"person_id"}}'], ['data/settings/kinds/x.json', '{"sheet":{"tab":"film","id":"film_id"}}'],
    ['data/settings/settings.json', '{"roles":{"guest":{"rank":"out","keeps":false}}}']],
  fail: 'keep every person (keeper, tutor, learner, carer) as the one people row; a guest is no record',
  pass: 'one kind of person'
};
