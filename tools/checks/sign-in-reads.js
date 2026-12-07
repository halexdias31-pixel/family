/* @family. — tools/checks/sign-in-reads.js SIGN-IN ANSWERS FROM THE PERSON'S OWN ROW (live-check, 6 Dec: the PIN took up to 29 s to answer):
   on a book(), the sign-in reply (backend/dopost.gs loginReplyFor_) reads no tab the payload brings straight after (submissions, favourites,
   answers) and at most MAX tabs in all. because: should.now */
'use strict';
const MAX = 6, NEVER = ['submissions', 'favourites', 'answers', 'events', 'jobs'];
function faults(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book();
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    ContentService: { MimeType: { JSON: "json", TEXT: "text" }, createTextOutput: s => ({ getContent: () => s, setMimeType() { return this; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, deleteProperty() {} }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  const got = JSON.parse($('clearCache(); const r = read(TAB.people).rows[0] || { person_id: "P1", first_name: "A" }; READ_LOG_ = []; ' +
    'const out = JSON.parse(loginReplyFor_(r, "tok", null).getContent()); const log = READ_LOG_; READ_LOG_ = null; return JSON.stringify({ ok: out.success === true, reads: log.map(x => x[0]) });'));
  const out = [];
  if (!got.ok) out.push('the sign-in reply did not say success');
  got.reads.filter(t => NEVER.indexOf(t) !== -1).forEach(t => out.push('sign-in reads ' + t + ', which the payload brings'));
  if (got.reads.length > MAX) out.push('sign-in reads ' + got.reads.length + ' tabs (at most ' + MAX + '): ' + got.reads.join(', '));
  return out;
}
module.exports = { fail: 'sign-in reads more than the person\'s own row needs', pass: 'sign-in answers from the person\'s row, reading none of the payload\'s tabs',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the sign-in reply naming the family again (the events log walked)', code: 'const f1 = loginReplyFor_; loginReplyFor_ = function (r, t, e) { familyNamesOf_(r); return f1(r, t, e); };' }, { what: 'the sign-in reply carrying favourites again', code: 'const f0 = loginReplyFor_; loginReplyFor_ = function (r, t, e) { read(TAB.favourites); return f0(r, t, e); };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('sign-in-reads: ' + x)); console.log('sign-in-reads: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
