/* @family. — sms.gs A SMALL TEXT SENDER, BUILT BUT OFF (owner, 13 Dec; data/settings/owner.json feature `texting`; docs/sms.md).
   smsSend_(to, body) posts one text to Twilio's Messages API. It does nothing ({ ok: false, off: true }) unless the Script Properties
   TWILIO_SID, TWILIO_TOKEN and TWILIO_FROM are all set. Nothing calls it on its own: no web route (doGet/doPost), no kinds.json action,
   no trigger. The only way in is smsTest(), run by hand from the Apps Script editor (Run menu). No secret or full number is ever returned
   or logged (tools/checks/sms-off.js). */

/* A text's longest body (Twilio: 1,600 characters). § */
const SMS_ = { bodyMax: 1600 };
const SMS_MAX_ = SMS_.bodyMax;

/* TWILIO_FROM: an E.164 number (a plus, the country code, then the number) or an alphanumeric sender name, 1–11 letters/digits/spaces with at least one letter.
   A sender name usually needs a paid (upgraded) Twilio account and is refused on a trial; some countries do not allow names at all. */
function smsFromOk_(from) {
  const f = String(from || '');
  return smsToOk_(f) || (/^[A-Za-z0-9 ]{1,11}$/.test(f) && /[A-Za-z]/.test(f));
}
function smsToOk_(to) { return /^\+[1-9]\d{6,14}$/.test(String(to || '')); }
/* a number shown as its last two digits only */
function smsMask_(n) { const s = String(n || ''); return s.length > 2 ? '…' + s.slice(-2) : '…'; }

function smsSend_(to, body) {
  const P = PropertiesService.getScriptProperties();
  const sid = String(P.getProperty('TWILIO_SID') || ''), token = String(P.getProperty('TWILIO_TOKEN') || ''), from = String(P.getProperty('TWILIO_FROM') || '');
  if (!sid || !token || !from) return { ok: false, off: true };
  if (!/^AC[0-9a-fA-F]{32}$/.test(sid)) return { ok: false, error: 'TWILIO_SID is not an account SID' };
  if (!smsFromOk_(from)) return { ok: false, error: 'TWILIO_FROM is neither an E.164 number nor a sender name' };
  if (!smsToOk_(to)) return { ok: false, error: 'the number is not E.164' };
  const text = String(body == null ? '' : body);
  if (!text) return { ok: false, error: 'empty text' };
  if (text.length > SMS_MAX_) return { ok: false, error: 'text longer than ' + SMS_MAX_ + ' characters' };
  let res;
  try {
    res = urlFetch_('https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Messages.json', {
      method: 'post', payload: { To: String(to), From: from, Body: text },
      headers: { Authorization: 'Basic ' + Utilities.base64Encode(sid + ':' + token) }, muteHttpExceptions: true });
  } catch (err) { return { ok: false, status: 0, error: 'fetch failed' }; }
  const status = res.getResponseCode();
  let d = {}; try { d = JSON.parse(res.getContentText()) || {}; } catch (err) { d = {}; }
  if (urlFetchOk_(status) && d.sid) return { ok: true, status: status, sid: String(d.sid) };
  return { ok: false, status: status, error: String(d.message || ('HTTP ' + status)).slice(0, LINE_MAX).split(token).join('…').split(sid).join('…') };
}

/* THE OWNER'S TEST, run by hand: Apps Script editor → choose smsTest → Run → View → Logs. One fixed text to TWILIO_TEST_TO. */
function smsTest() {
  const to = String(PropertiesService.getScriptProperties().getProperty('TWILIO_TEST_TO') || '');
  const r = smsSend_(to, '@family. test text: texting works.');
  Logger.log('smsTest to ' + smsMask_(to) + ': ' + (r.off ? 'off (a TWILIO_ property is missing)' : 'ok=' + r.ok + ' status=' + (r.status || 0) + (r.error ? ' ' + r.error : '')));
  return { ok: !!r.ok, off: !!r.off, status: r.status || 0 };
}

/* ========== REMINDERS ONLY, OFF FOR EVERYONE (owner, 13 Dec; owner.json decisions) ==========
   There is no messaging between people on the site. A text is only ever a booking/appointment reminder, and reminders are off for everyone:
   SMS_REMINDERS_ON_ is false and nothing calls smsRemind_ (no route, no trigger, no kinds.json action). When the owner switches them on, a
   Young Giants family is still never texted: that is a property of the data, not a list of people. A person on any lesson task whose
   `subject` is in settings.json `smsNever`, or whose own `subjects` fact names one, is skipped for every reminder (tools/checks/sms-off.js). */
const SMS_REMINDERS_ON_ = false;
const smsNorm_ = s => String(s == null ? '' : s).trim().toLowerCase();
/* PURE: is this person never to be texted? `tasks` are lesson tasks ({ subject, people: [person ids] }); `person` their task ({ id, subjects: [] }).
   Lists are arrays end to end (tools/checks/real-lists.js): a value that is not one is one value. */
function smsNeverTexted_(person, tasks, never) {
  const no = (never || []).map(smsNorm_).filter(Boolean), pid = String((person && person.id) || ''), list = v => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]);
  const marked = s => no.indexOf(smsNorm_(s)) >= 0;
  if (list(person && person.subjects).some(marked)) return true;
  return (tasks || []).some(t => t && marked(t.subject) && list(t.people).map(String).indexOf(pid) >= 0);
}
/* ONE REMINDER for one lesson to one person: off while SMS_REMINDERS_ON_ is false; never to a person smsNeverTexted_ marks. */
function smsRemind_(person, lesson, tasks, to, body) {
  if (!SMS_REMINDERS_ON_) return { ok: false, off: true };
  if (smsNeverTexted_(person, (tasks || []).concat([lesson]), SHARED_SETTINGS.smsNever)) return { ok: false, never: true };
  return smsSend_(to, body);
}
