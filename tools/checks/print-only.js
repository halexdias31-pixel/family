/* @family. — tools/checks/print-only.js PRINTING ONLY MAY EMAIL (owner, 28 Dec). With settings.json mail.send false, run in the backend
   (tools/lib/backend-vm.js): the owner's print (marked print: EPSON_PROP_) to EPSON_PRINT_EMAIL goes; a print to any other address, a print with
   a cc or bcc, and every unmarked caller send nothing; the test-print job sends once and never returns the address. Planted: another caller gets
   through with send false; printing goes to an address other than the property. because: owner+should.private */
'use strict';
const PROP = 'madeup-printer' + '@example.invalid', OTHER = 'someone' + '@example.invalid';
function faults(read, plant) {
  const out = [], sent = [], props = { EPSON_PRINT_EMAIL: PROP };
  const pdf = { setName: () => pdf };
  const B = require('../lib/backend-vm.js').load({ at: true, google: {
    MailApp: { sendEmail: o => { sent.push(Object.assign({}, o)); }, getRemainingDailyQuota: () => 100 },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    Utilities: { newBlob: () => ({ getAs: () => pdf }) } } });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if ($('return SHARED_SETTINGS.mail.send;') !== false) out.push('settings.json mail.send is not false');
  if (plant && plant.code) $(plant.code);
  const send = o => { sent.length = 0; const r = B.$('mailSend_')(o, false); return { r, n: sent.length, to: sent[0] && sent[0].to, print: sent[0] && 'print' in sent[0] }; };
  let x = send({ to: PROP, print: 'EPSON_PRINT_EMAIL', subject: 's', body: 'b' });
  if (x.n !== 1 || x.to !== PROP) out.push('the owner\'s print to EPSON_PRINT_EMAIL did not go');
  if (x.print) out.push('the print mark was passed on to MailApp');
  if (send({ to: OTHER, print: 'EPSON_PRINT_EMAIL', subject: 's', body: 'b' }).n) out.push('a print went to an address other than EPSON_PRINT_EMAIL');
  if (send({ to: PROP, bcc: OTHER, print: 'EPSON_PRINT_EMAIL', subject: 's', body: 'b' }).n) out.push('a print with a bcc went');
  if (send({ to: PROP, subject: 's', body: 'b' }).n) out.push('an unmarked caller got through with mail.send false');
  if (send({ to: OTHER, subject: 's', body: 'b' }).n) out.push('another caller got through with mail.send false');
  sent.length = 0;
  const r1 = String($('return tpRun_();')), r2 = String($('return tpRun_();'));
  if (sent.length !== 1 || sent[0].to !== PROP) out.push('the test-print job did not send exactly once to EPSON_PRINT_EMAIL');
  if ((r1 + r2).indexOf(PROP) >= 0) out.push('the test-print job returns the address');
  if ($('return proofTestPrint_();') !== '') out.push('the test-print proof does not hold after it sent');
  return out;
}
module.exports = { run: (read, tracked, plant) => faults(read, plant),
  fail: 'an email other than the owner\'s print can go, or a print goes somewhere else', pass: 'printing alone may email, to EPSON_PRINT_EMAIL only',
  breaks: [{ what: 'another caller gets through with send false', code: 'mailPrintOk_ = function () { return true; };' },
    { what: 'printing goes to an address other than the property', code: 'mailPrintOk_ = function (o) { return !!o && o.print === EPSON_PROP_; };' }] };
