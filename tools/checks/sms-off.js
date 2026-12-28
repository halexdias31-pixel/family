/* @family. — tools/checks/sms-off.js TEXTING IS BUILT BUT OFF (owner, 13 Dec; owner.json feature `texting`; docs/sms.md): backend/sms.gs
   is reached from no web route (doGet/doPost, the gate, kinds.json) and by no trigger name; smsSend_ sends nothing ({ ok: false, off: true })
   while any of TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM is missing (stubbed PropertiesService/UrlFetchApp, sms.gs alone); with all three set it
   posts once, and its result carries no token; a reminder goes only to a person who opted in on that lesson (owner, 22 Dec); no number or token is written into sms.gs. Made-up values only.
   Planted: a doPost route to smsSend_; the off-switch gone; a hard-coded number. because: should.safe */
'use strict';
const vm = require('vm');
const SID = 'AC' + '0'.repeat(32), TOK = 'made-up-token-xyz';
function sandbox(src, props) {
  const calls = [], logs = [];
  const ctx = { SHARED_SETTINGS: { textsOn: true /* the switch on: the keys are tested here; tools/checks/texts-off.js holds it off */, adapterKeys: JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../data/settings/settings.json'), 'utf8')).adapterKeys.value } /* sms.gs reads its key names from settings.json */, PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null) }) },
    quotaUse_: () => {}, UrlFetchApp: { fetch: (u, o) => { calls.push([u, o]); return { getResponseCode: () => 201, getContentText: () => JSON.stringify({ sid: 'SM1' }) }; } },
    Utilities: { base64Encode: s => Buffer.from(s).toString('base64') }, Logger: { log: s => logs.push(String(s)) } };
  ctx.scriptProps_ = () => ctx.PropertiesService.getScriptProperties(); /* (backend/props.gs, the one door to properties) */
  vm.createContext(ctx); vm.runInContext(src + '\nthis.smsSend_ = smsSend_; this.smsTest = smsTest; this.smsRemind_ = smsRemind_; this.ON = SMS_REMINDERS_ON_;', ctx);
  return { ctx, calls, logs };
}
function run(read, tracked, plant) {
  const out = [], get = f => { const t = read(f); return plant && plant.file === f ? plant.edit(t) : t; };
  if ('smsNever' in JSON.parse(get('data/settings/settings.json'))) out.push('settings.json smsNever is back: reminders are opt-in per person, not a subject rule');
  const src = get('backend/sms.gs') + '\n' + require('../lib/url-fetch-src.js')(read);
  /* NO ROUTE IN */
  tracked.filter(f => /^backend\/[\w-]+\.gs$/.test(f) && f !== 'backend/sms.gs' && f !== 'backend/adapters.gs' /* the owner's own `text` mode, owner-gated: tools/checks/adapters.js */).forEach(f => { if (/\bsms(Send_|Test)\b/.test(get(f))) out.push(f + ' reaches the text sender'); });
  if (/\bsms(Send_|Test)\b|"name":\s*"sms/i.test(require('../lib/kinds-text.js').text(get))) out.push('kinds.json names a texting action');
  if (/function\s+do(Get|Post)\b|function\s+\w*Nightly\b/.test(src)) out.push('sms.gs has a web or nightly entry');
  /* NO NUMBERS OR TOKENS WRITTEN IN */
  if (/\+\d{7,}|AC[0-9a-f]{32}|\b[0-9a-f]{32}\b/i.test(src)) out.push('sms.gs holds a hard-coded number, SID or token');
  /* OFF WHILE ANY PROPERTY IS MISSING */
  const all = { TWILIO_SID: SID, TWILIO_TOKEN: TOK, TWILIO_FROM: 'Family' };
  Object.keys(all).forEach(k => { const p = Object.assign({}, all); delete p[k];
    let r; const s = sandbox(src, p); try { r = s.ctx.smsSend_('+15005550006', 'hi'); } catch (e) { r = { threw: String(e) }; }
    if (!r || r.off !== true || r.ok !== false || s.calls.length) out.push('with ' + k + ' missing the sender is not off: ' + JSON.stringify(r)); });
  /* ON: one post, no secret in the result or logs */
  const s = sandbox(src, Object.assign({ TWILIO_TEST_TO: '+15005550006' }, all)); let r;
  try { r = s.ctx.smsSend_('+15005550006', 'hi'); s.ctx.smsTest(); } catch (e) { r = { threw: String(e) }; }
  if (!r || r.ok !== true || s.calls.length !== 2 || !/\/Accounts\/AC0+\/Messages\.json$/.test((s.calls[0] || [])[0])) out.push('with all set the sender does not post once to Twilio: ' + JSON.stringify(r));
  if (JSON.stringify(r).indexOf(TOK) >= 0 || s.logs.join().indexOf(TOK) >= 0 || s.logs.join().indexOf('5550006') >= 0) out.push('a token or full number is returned or logged');
  if (s.ctx.smsSend_('12345', 'hi').ok !== false || s.ctx.smsSend_('+15005550006', 'x'.repeat(1601)).ok !== false) out.push('a bad number or an over-long text is sent');
  /* REMINDERS OFF FOR EVERYONE, AND OPT-IN PER PERSON ON A LESSON when switched on (owner, 22 Dec; made-up ids) */
  const lesson = { subject: 'Maths', people: ['P-A', 'P-B'], remind: ['P-A'] };
  const R = sandbox(src, all);
  if (R.ctx.ON !== false || R.ctx.smsRemind_({ id: 'P-A' }, lesson, '+15005550006', 'hi').off !== true || R.calls.length) out.push('reminders are not off for everyone');
  const on = sandbox(src.replace(/const SMS_REMINDERS_ON_ = false;/, 'const SMS_REMINDERS_ON_ = true;'), all);
  [[{ id: 'P-B' }, lesson], [{ id: 'P-C' }, lesson], [{ id: 'P-A' }, { people: ['P-A'] }]].forEach(([p, l]) => {
    const r = on.ctx.smsRemind_(p, l, '+15005550006', 'reminder'); if (!r || r.optedOut !== true) out.push(p.id + ', not opted in on the lesson, gets a reminder: ' + JSON.stringify(r)); });
  if (on.calls.length) out.push('a person who did not opt in was texted');
  if ((on.ctx.smsRemind_({ id: 'P-A' }, lesson, '+15005550006', 'reminder') || {}).ok !== true) out.push('switched on, a person who opted in gets no reminder');
  return out;
}
module.exports = { run, fail: 'the text sender can be reached from the web, sends while off, or holds secrets', pass: 'texting is built but off; only the owner\'s editor-run test sends',
  breaks: [{ what: 'a doPost route', file: 'backend/dopost.gs', edit: t => t + "\nfunction postSms_(b) { return smsSend_(b.to, b.text); }" },
    { what: 'off-switch gone', file: 'backend/sms.gs', edit: t => t.replace('if (!sid || !token || !from) return { ok: false, off: true };', '') },
    { what: 'opt-in skipped', file: 'backend/sms.gs', edit: t => t.replace('return { ok: false, optedOut: true };', ';') },
    { what: 'smsNever back', file: 'data/settings/settings.json', edit: t => t.replace('{', '{"smsNever":{"value":["Young Giants"]},') },
    { what: 'hard-coded number', file: 'backend/sms.gs', edit: t => t + "\nconst SMS_OWNER_ = '+447700900123';" }] };
