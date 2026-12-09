/* @family. — tools/checks/mail-door.js ONE MAIL DOOR, AND IT IS SHUT (owner, 9 Dec: every email the site sends stops for now; a weekly email
   comes back later, rebuilt unified with tasks and sharing). (1) No backend/*.gs file calls MailApp or GmailApp (comments aside) except
   backend/people.gs mailSend_, the one door; reading the day's quota (getRemainingDailyQuota) sends nothing and is allowed. (2) settings.json
   `mail.send` is false, and mailSend_ run in the backend's scope sends nothing and returns false. Planted: a direct send in digest.gs, and the
   door left open. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ').split('\n').filter(l => l.trim().indexOf('//') !== 0).join('\n');
function run(read, tracked, plant) {
  const out = [], swap = (f, t) => (plant && plant.file === f ? t.replace(plant.find, plant.put) : t);
  fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs')).forEach(f => {
    let t = strip(swap('backend/' + f, fs.readFileSync(path.join(ROOT, 'backend', f), 'utf8')));
    if (f === 'people.gs') { const at = t.indexOf('function mailSend_('), end = t.indexOf('\n}', at);
      if (at === -1) { out.push('backend/people.gs has no mailSend_, the one mail door'); } else t = t.slice(0, at) + t.slice(end); }
    (t.match(/\b(?:MailApp|GmailApp)\s*\.\s*(\w+)/g) || []).filter(m => !/getRemainingDailyQuota$/.test(m))
      .forEach(m => out.push('backend/' + f + ' calls ' + m.replace(/\s/g, '') + ' outside mailSend_, the one mail door'));
  });
  const S = JSON.parse(swap('data/settings/settings.json', read('data/settings/settings.json')));
  if (!S.mail || S.mail.value.send !== false) out.push('settings.json mail.send is not false (owner, 9 Dec: all email stops)');
  const sent = [], B = require('../lib/backend-vm.js').load({ google: { MailApp: { sendEmail: o => { sent.push(o); }, getRemainingDailyQuota: () => 100 } } });
  if (plant && plant.open) B.$('SHARED_SETTINGS.mail = { send: true };');
  const got = B.$('mailSend_({ to: "made@example.invalid", subject: "Made week", body: "x" }, false, null)');
  if (sent.length || got !== false) out.push('mailSend_ sent an email while the switch is off');
  return out;
}
module.exports = { fail: 'an email can be sent', pass: 'one mail door (mailSend_), shut: nothing sends',
  run,
  breaks: [{ what: 'a direct send in digest.gs', file: 'backend/digest.gs', find: '/* @family.', put: 'function plantMail_() { MailApp.sendEmail({}); }\n/* @family.' },
    { what: 'the door left open', open: true }] };
if (require.main === module) { const f = run(f => fs.readFileSync(path.join(ROOT, f), 'utf8'), [], null); f.forEach(x => console.error('mail-door: ' + x)); console.log('mail-door: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
