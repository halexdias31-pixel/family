/* @family. — sms.gs A SMALL TEXT SENDER, BUILT BUT OFF (owner, 13 Dec; data/settings/owner.json feature `texting`; docs/sms.md).
   smsSend_(to, body) posts one text to Twilio's Messages API. It does nothing ({ ok: false, off: true }) unless the Script Properties
   TWILIO_SID, TWILIO_TOKEN and TWILIO_FROM are all set. Nothing calls it on its own: no web route (doGet/doPost), no kinds.json action,
   no trigger. The only way in is smsTest(), run by hand from the Apps Script editor (Run menu). No secret or full number is ever returned
   or logged (tools/checks/sms-off.js). */

const SMS_MAX_ = 1600;

/* TWILIO_FROM: an E.164 number (a plus, the country code, then the number) or an alphanumeric sender name, 1–11 letters/digits/spaces with at least one letter.
   A sender name usually needs a paid (upgraded) Twilio account and is refused on a trial; some countries do not allow names at all. */
function smsFromOk_(from) {
  const f = String(from || '');
  return /^\+[1-9]\d{6,14}$/.test(f) || (/^[A-Za-z0-9 ]{1,11}$/.test(f) && /[A-Za-z]/.test(f));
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
    res = UrlFetchApp.fetch('https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Messages.json', {
      method: 'post', payload: { To: String(to), From: from, Body: text },
      headers: { Authorization: 'Basic ' + Utilities.base64Encode(sid + ':' + token) }, muteHttpExceptions: true });
  } catch (err) { return { ok: false, status: 0, error: 'fetch failed' }; }
  const status = res.getResponseCode();
  let d = {}; try { d = JSON.parse(res.getContentText()) || {}; } catch (err) { d = {}; }
  if (status >= 200 && status < 300 && d.sid) return { ok: true, status: status, sid: String(d.sid) };
  return { ok: false, status: status, error: String(d.message || ('HTTP ' + status)).slice(0, 200).split(token).join('…').split(sid).join('…') };
}

/* THE OWNER'S TEST, run by hand: Apps Script editor → choose smsTest → Run → View → Logs. One fixed text to TWILIO_TEST_TO. */
function smsTest() {
  const to = String(PropertiesService.getScriptProperties().getProperty('TWILIO_TEST_TO') || '');
  const r = smsSend_(to, '@family. test text: texting works.');
  Logger.log('smsTest to ' + smsMask_(to) + ': ' + (r.off ? 'off (a TWILIO_ property is missing)' : 'ok=' + r.ok + ' status=' + (r.status || 0) + (r.error ? ' ' + r.error : '')));
  return { ok: !!r.ok, off: !!r.off, status: r.status || 0 };
}
