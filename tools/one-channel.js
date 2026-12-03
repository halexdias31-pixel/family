#!/usr/bin/env node
/* @family. — tools/one-channel.js ONE CHANNEL (owner, 3 Dec): the site tells a person only through deliver_ (backend/people.gs), which
   sends by the one channel on their record (`channel`), email still carrying the notices that must reach them. Fails when any other
   backend file sends mail or push itself (MailApp, GmailApp, pushTo_). `--prove` puts each stray sender in and fails unless caught. because: should+persons */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), DOOR = 'backend/people.gs';
const SEND = /\b(?:MailApp|GmailApp)\.send\w*\(|(?<!function )\bpushTo_\(/;
const scan = (f, text) => f === DOOR ? [] : text.split('\n').map((l, i) => SEND.test(l.replace(/\/\/.*|\/\*.*?\*\//g, '')) ? f + ':' + (i + 1) : null).filter(Boolean);
const files = execSync('git ls-files backend', { cwd: ROOT }).toString().split('\n').filter(f => /\.gs$/.test(f) && f !== 'backend/push.gs');
if (process.argv.indexOf('--prove') !== -1) {
  const BREAKS = ["MailApp.sendEmail(to, s, b);", "GmailApp.sendEmail(to, s, b);", "pushTo_(p, 'bookings', t, b, l);"];
  const missed = BREAKS.filter(b => !scan('x.gs', b).length);
  if (missed.length || scan('x.gs', "deliver_(p, 'booked', m);").length) { console.log('one-channel --prove: missed ' + missed.join(' | ')); process.exit(1); }
  console.log('one-channel --prove: every break caught (' + BREAKS.length + ')');
}
const bad = [].concat(...files.map(f => scan(f, fs.readFileSync(path.join(ROOT, f), 'utf8'))));
if (bad.length) { console.log('one-channel: send through deliver_ (the person\'s one channel):\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('one-channel: ' + files.length + ' backend files, every message through deliver_');
// @check --prove (tools/check.js runs it in CI)
