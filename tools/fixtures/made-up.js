/* @family. — tools/fixtures/made-up.js THE ONE SET OF MADE-UP DATA (owner, Mark 2 step 10): every check's people are here and nowhere else;
   no real name, address or id. The site's accounts and whom they reach (tools/lib/site-browser.js, the smoke test), and every person shape
   the price rule is tried against (tools/checks/adult-money.js). */
'use strict';
/* EACH ROLE'S ACCOUNT, as the phone keeps it in localStorage `familyUser`. */
const USERS = {
  child: { name: 'Test Student', handle: 'student', personId: 'P-E1', role: 'student', roles: ['student'], rank: 'student', token: 'tok' },
  family: { name: 'Carl Client', handle: 'carl', personId: 'P-E2', role: 'client', roles: ['client'], rank: 'client', token: 'tok' },
  tutor: { name: 'Ada Tutor', handle: 'ada', personId: 'P002', role: 'tutor', roles: ['tutor'], rank: 'staff', token: 'tok' },
  admin: { name: 'Test Admin', handle: 'testadmin', personId: 'P001', role: 'admin', roles: ['admin'], rank: 'admin', token: 'tok' },
};

/* WHOM EACH ACCOUNT LOOKS AFTER OR TEACHES (persons): the carer P-E2 looks after the child P-E1, the teacher P002 teaches her; the keeper is in every set. */
const REACH = { 'P-E1': { 'P-E1': ['self'], 'P-E2': ['family'] }, 'P-E2': { 'P-E2': ['self'], 'P-E1': ['family'] }, P002: { P002: ['self'], 'P-E1': ['staff'] } };
/* every person shape: [what, row, payer?, adult?] */
const PEOPLE = [
  ['own email, said child, no birth date', { person_id: 'P1', role: 'person', email: 'a@x.invalid', said_child: 'yes' }, false, false],
  ['own email, nothing said, no birth date', { person_id: 'P2', role: 'person', email: 'b@x.invalid' }, false, false],
  ['a grown-up named', { person_id: 'P3', role: 'person', parent_email: 'g@x.invalid' }, false, false],
  ['born under age', { person_id: 'P4', role: 'person', email: 'c@x.invalid', date_of_birth: '2015-01-01' }, false, false],
  ['said child, then payer', { person_id: 'P5', role: 'person', email: 'd@x.invalid', said_child: 'yes' }, true, false],
  ['born 18+', { person_id: 'P6', role: 'person', email: 'e@x.invalid', date_of_birth: '1980-01-01' }, false, true],
  ['said child, born 18+', { person_id: 'P7', role: 'person', email: 'f@x.invalid', said_child: 'yes', date_of_birth: '1980-01-01' }, false, true],
  ['a payer', { person_id: 'P8', role: 'person', email: 'h@x.invalid' }, true, true],
  ['a carer of a child, not yet paying', { person_id: 'P9', role: 'person', email: 'i@x.invalid' }, false, true]];
module.exports = { USERS, REACH, PEOPLE };
