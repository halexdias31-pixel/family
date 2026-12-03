/* @family. — tools/checks/one-channel.js ONE CHANNEL (owner, 3 Dec): the site tells a person only through deliver_ (backend/people.gs), which
   sends by the one channel on their record (`channel`), email still carrying the notices that must reach them. Fails when any other
   backend file sends mail or push itself (MailApp, GmailApp, pushTo_). Run in-process by tools/check.js, which also proves each break is caught.
   because: should.private+persons */
'use strict';
const DOOR = 'backend/people.gs', SEND = /\b(?:MailApp|GmailApp)\.send\w*\(|(?<!function )\bpushTo_\(/;
module.exports = {
  files: f => /^backend\/.*\.gs$/.test(f) && f !== 'backend/push.gs',
  scan: (f, text) => f === DOOR ? [] : text.split('\n').map((l, i) => SEND.test(l.replace(/\/\/.*|\/\*.*?\*\//g, '')) ? f + ':' + (i + 1) : null).filter(Boolean),
  breaks: [['x.gs', "MailApp.sendEmail(to, s, b);"], ['x.gs', "GmailApp.sendEmail(to, s, b);"], ['x.gs', "pushTo_(p, 'bookings', t, b, l);"]],
  clean: [['x.gs', "deliver_(p, 'booked', m);"]],
  fail: 'send through deliver_ (the person\'s one channel)',
  pass: 'every message through deliver_'
};
