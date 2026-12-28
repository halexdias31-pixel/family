/* @family. — tools/checks/texts-off.js NO TEXTS FOR NOW (owner, 27 Dec): with settings.json textsOn false, backend/sms.gs smsSend_ sends
   nothing even with every Twilio key set: the lesson text, reminders and the test all go through it. The code stays, behind the switch.
   Planted: the switch on (a text would be posted). A rule of tools/ci.js. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
function run(text, tracked, plant) {
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8'));
  const on = plant && plant.on ? true : S.textsOn.value, posted = [];
  const ctx = { SHARED_SETTINGS: { textsOn: on, adapterKeys: S.adapterKeys.value },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => ({ TWILIO_SID: 'AC' + '0'.repeat(32), TWILIO_TOKEN: 't', TWILIO_FROM: '+447700900000' })[k] || '' }) },
    urlFetch_: (u) => { posted.push(u); return { getResponseCode: () => 201, getContentText: () => '{"sid":"SM1"}' }; }, urlFetchOk_: c => c >= 200 && c < 300,
    Utilities: { base64Encode: s => Buffer.from(String(s)).toString('base64') }, console };
  ctx.scriptProps_ = () => ctx.PropertiesService.getScriptProperties(); /* (backend/props.gs, the one door to properties) */
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'backend/sms.gs'), 'utf8'), ctx);
  try { ctx.smsSend_('+447700900001', 'Lesson at 4'); } catch (e) { /* a send that throws past the switch still counts if it posted */ }
  return posted.length ? ['a text was posted with textsOn ' + on] : [];
}
module.exports = { run, breaks: [{ what: 'the switch on', on: true }], fail: 'a text can be sent', pass: 'no text is sent while textsOn is false' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('texts-off: ' + x)); console.log('texts-off: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
