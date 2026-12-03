/* @family. — tools/checks/one-channel.js AN ALERT IS A SHARED THING (owner, 3 Dec; fact `site`: an alert is a thing made known to the persons
   in its set, shown to each with all the other things they see; what makes it known is not a part of it): every alert is made by alert_
   (backend/people.gs), which first keeps it as one `alert` thing whose set is the person, then hands it to channel_, the person's one channel
   (email still carrying the notices the law needs to reach them). Fails when any other backend file sends mail or push itself (MailApp,
   GmailApp, pushTo_) or calls channel_, or people.gs calls channel_ anywhere but once inside alert_. Run in-process by tools/check.js, which
   also proves each break is caught, so each person in its set sees it. because: site.holds+persons */
'use strict';
const DOOR = 'backend/people.gs', SEND = /\b(?:MailApp|GmailApp)\.send\w*\(|(?<!function )\bpushTo_\(|(?<!function )\bchannel_\(/;
const code = l => l.replace(/\/\/.*|\/\*.*?\*\//g, '');
function door(text) {
  const out = [], a = text.indexOf('function alert_('), b = text.indexOf('\nfunction ', a + 1), body = a < 0 ? '' : text.slice(a, b);
  const calls = text.split('\n').filter(l => /(?<!function )\bchannel_\(/.test(code(l))).length, inside = (body.match(/(?<!function )\bchannel_\(/g) || []).length;
  if (a < 0) out.push(DOOR + ': no alert_');
  if (!/itemPut_\('alert'/.test(body)) out.push(DOOR + ': alert_ does not keep the alert as a thing before its channel');
  if (calls !== 1 || inside !== 1) out.push(DOOR + ': channel_ called outside alert_ (' + calls + ' calls, ' + inside + ' inside)');
  return out;
}
module.exports = {
  files: f => /^backend\/.*\.gs$/.test(f) && f !== 'backend/push.gs',
  scan: (f, text) => f === DOOR ? door(text) : text.split('\n').map((l, i) => SEND.test(code(l)) ? f + ':' + (i + 1) : null).filter(Boolean),
  breaks: [['x.gs', "MailApp.sendEmail(to, s, b);"], ['x.gs', "GmailApp.sendEmail(to, s, b);"], ['x.gs', "pushTo_(p, 'bookings', t, b, l);"], ['x.gs', "channel_(p, 'booked', m);"],
    [DOOR, "function alert_(p, k, m) {\n  return channel_(p, k, m);\n}\nfunction channel_(p, k, m) {\n}"]],
  clean: [['x.gs', "alert_(p, 'booked', m);"], [DOOR, "function alert_(p, k, m) {\n  itemPut_('alert', null, {});\n  return channel_(p, k, m);\n}\nfunction channel_(p, k, m) {\n}"]],
  fail: 'make every alert by alert_ (one shared thing, then the person\'s one channel)',
  pass: 'every alert a shared thing, carried by one channel'
};
