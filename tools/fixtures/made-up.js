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
/* THE PRICE GRID (refactor S4a): made-up tutors, places and settings every price is worked out over (tools/checks/price-one.js). Each
   tutor row is in the shape the backend's priceData_ gives it; `row` is the same person as a Ledger row, for lessonPrice_. */
const PRICE = {
  tutors: [
    { title: 'Ada Tutor', personId: 'P002', rate: 30, extraSeat: 0, manager: '', minStudents: 1, maxStudents: 4, subjectMult: '', levelMult: '', dayMult: '', timeMult: '' },
    { title: 'Ben Tutor', personId: 'P010', rate: 15, extraSeat: 1, manager: 'P002', minStudents: 1, maxStudents: 1, subjectMult: 'Maths=1.1', levelMult: 'GCSE=1.2', dayMult: 'Saturday=1.25', timeMult: '09:00=1.1' },
    { title: 'Cal Tutor', personId: 'P011', rate: 22.5, extraSeat: 0.3, manager: 'P010', minStudents: 2, maxStudents: 4, subjectMult: 'Physics=1.2, English=0.9', levelMult: 'A-level=1.3', dayMult: '', timeMult: '16:00=1.05' },
    { title: 'Dee Tutor', personId: 'P012', rate: 27, extraSeat: 0.45, manager: '', minStudents: 1, maxStudents: 0, subjectMult: 'Maths=1.15', levelMult: '', dayMult: 'Monday=0.95', timeMult: '' },
    { title: 'Eve Keeper', personId: 'P001', rate: 40, extraSeat: 0.6, manager: '', minStudents: 1, maxStudents: 3, keeper: true, subjectMult: '', levelMult: 'GCSE=1.1', dayMult: '', timeMult: '' },
  ],
  venues: [
    { title: 'Hall', bestRate: 10, postcode: 'ZZ1 1ZZ', takesAllSeats: false, minCapacity: 1, maxCapacity: 0, rooms: [] },
    { title: 'Studio', bestRate: 7.5, postcode: 'ZZ2 2ZZ', takesAllSeats: false, minCapacity: 1, maxCapacity: 0, rooms: [] },
    { title: 'Home', bestRate: 0, postcode: 'ZZ3 3ZZ', takesAllSeats: true, minCapacity: 1, maxCapacity: 0, rooms: [] },
    { title: 'Online', bestRate: 0, link: 'https://meet.invalid/x', takesAllSeats: false, minCapacity: 1, maxCapacity: 0, rooms: [] },
  ],
  settings: [{ P: 0.5, s: 0.2, travel_fee: 5 }, { P: 0.3, s: 0.5, travel_fee: 0, card_fee_pct: 1.5, card_fee_fixed: 0.2 }, { P: '', s: 0, travel_fee: 3 }],
  subjects: [['Maths'], ['Maths', 'Physics'], ['Maths', 'Physics', 'English']],
  levels: ['GCSE', 'A-level'], days: ['Monday', 'Saturday'], times: ['16:00', '09:00'], hours: [1, 1.5],
  discounts: [null, { type: '%', value: 10 }, { type: '£', value: 5 }, { type: '%', value: 100 }],
  seats: [1, 2, 3, 4, 5],
  dates: [['07/12/2026'], ['07/12/2026', '14/12/2026', '21/12/2026']],
};
module.exports = { USERS, REACH, PEOPLE, PRICE };
