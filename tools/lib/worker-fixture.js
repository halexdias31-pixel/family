/* @family. — tools/lib/worker-fixture.js THE MADE-UP LEDGER THE WORKER'S PARITY TEST STARTS FROM (tools/worker-test.js): the things, items
   and events tabs as the backend keeps them, holding tools/fixtures/made-up.js's people (no real name, address or id), a place, and plain PINs
   that the first sign-in hashes (a write, so the test proves writes too). The script properties a deployment has (names only; made-up values). */
'use strict';
const M = require('../fixtures/made-up.js');
const PIN = '1357';
function tabs() {
  const thing = (id, kind, words, fields) => [id, kind, words, '', '', '', JSON.stringify(fields)];
  const people = Object.entries(M.USERS).map(([as, u]) => thing(u.personId, 'person', u.name.split(' ')[0], Object.assign({
    person_id: u.personId, first_name: u.name.split(' ')[0], last_name: u.name.split(' ')[1], handle: u.handle,
    email: u.handle + '@x.invalid', pin: PIN, joined_on: '2026-01-05' }, as === 'tutor' ? { listed: 'TRUE' } : {})));
  return {
    things: [require('./backend-vm.js').HEAD.things].concat(people,
      [['V1', 'person', JSON.stringify('Made-up Library'), 'place', JSON.stringify(['V1', null]), '', JSON.stringify({ venue: true, id: 'V1', borough: 'Nowhere', postcode: 'ZZ1 1ZZ' })]]),
    items: [['id', 'kind', 'data_1', 'data_2', 'data_3', 'data_4', 'data_5', 'data_6']],
    events_log: [require('./backend-vm.js').HEAD.events_log],
  };
}
/* THE LIBRARY'S PRIVATE HALF, made up: `n` question rows in lib_questions as the backend writes them (library.gs libRowOut_), so the Worker
   reads a long tab a block at a time and its id column whole (book.mjs NeedRows). `$` runs code in a loaded backend. */
const LIB_N = 1200;
function libTab($) {
  return JSON.parse($('JSON.stringify([SCHEMA.lib_questions].concat(Array.from({ length: ' + LIB_N + ' }, (_, i) => { const json = JSON.stringify({ row_id: "r" + (i + 1), html: "Made-up question " + (i + 1), answer: String(i) }); return libRowOut_({ id: "r" + (i + 1), sum: libSum_(json), json: json }); })))'));
}
const PROPS = { LIB_MIGRATION: JSON.stringify({ done: true, files: {} }), LEDGER_ID: 'BOOK', PIN_PEPPER: 'made-up-pepper', AUTH_SECRET: 'made-up-secret', AUTH_PEPPER: 'made-up-auth-pepper' };
module.exports = { tabs, libTab, LIB_N, PROPS, PIN, USERS: M.USERS };
