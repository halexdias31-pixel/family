/* @family. — tools/checks/push.js DOCKET ITEMS DUE NOW, ON THE PHONE (owner, 9 Dec; backend/push.gs). The backend in a VM at the checks' fixed
   clock, Google's services lent by node (hashes, Script Properties, the push service as a recorder), two made-up people subscribed:
   - each is pushed once for their own due-now items, and a second 5-minute step pushes nothing (each occurrence once);
   - the phone's `?push=<token>` answer holds that person's titles only: never another person's, never a price, never an untimed task;
   - the push is empty and its VAPID JWT verifies (ES256, node's crypto) against the public key setPushKeys kept;
   - a subscription naming anything but a push service is refused; a wrong token says nothing.
   because: owner+persons+should.private */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const V = () => require('../lib/backend-vm.js');
const PUSH_GS = path.join(__dirname, '..', '..', 'backend', 'push.gs');

function faults(plant) {
  const out = [], props = {}, sent = [];
  /* the plant applied to push.gs as it is loaded (a source replace, so tools/lib/plant-strict.js sees it apply) */
  const rf = fs.readFileSync;
  fs.readFileSync = function (f, enc) { const s = rf.apply(fs, arguments); return plant && path.resolve(String(f)) === PUSH_GS ? String(s).replace(plant.find, plant.put) : s; };
  const signed = a => Array.from(a, v => (v > 127 ? v - 256 : v));
  const at = V().AT || Date.UTC(2026, 10, 20, 10, 0, 0);
  let B;
  try {
    B = V().load({ at: true, google: {
      Utilities: { DigestAlgorithm: { SHA_256: 'sha256' }, getUuid: () => crypto.randomUUID(),
        computeDigest: (alg, a) => signed(crypto.createHash('sha256').update(Buffer.from(a.map(v => v & 255))).digest()),
        computeHmacSha256Signature: (a, k) => signed(crypto.createHmac('sha256', Buffer.from(k.map(v => v & 255))).update(Buffer.from(a.map(v => v & 255))).digest()),
        formatDate: d => new Date(d).toISOString().slice(0, 16).replace('T', ' ') },
      PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
      UrlFetchApp: { fetch: (u, o) => { sent.push({ u, o }); return { getResponseCode: () => 201 }; } },
      ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType: () => ({ getContent: () => t }) }) },
      Logger: { log() {} } } });
  } finally { fs.readFileSync = rf; }
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const day = new Date(at).toISOString().slice(0, 10), t = m => day + 'T' + m;
  const cell = items => JSON.stringify({ v: 1, lists: [{ name: 'Docket', items }] });
  /* (owner, 9 Dec: a task's length blocks time) A's timed items carry no length here, so they do not hold Stretch past now. */
  const A = [{ id: 'a1', title: 'Leave for the station', when: t('09:55') }, { id: 'a2', title: 'Pay £40 for the trip', when: t('09:50') },
    { id: 'a3', title: 'Book dentist' }, { id: 'a4', title: 'Stretch', from: '09:00', every: 1, minutes: 10 }];
  const Bi = [{ id: 'b1', title: 'Other person only', when: t('09:58'), minutes: 30 }];
  B.__people = [{ person_id: 'PA', todo: cell(A) }, { person_id: 'PB', todo: cell(Bi) }];
  $('read = () => ({ rows: this.__people }); docketSharedOf_ = () => []; tz_ = () => "UTC";');
  const made = $('return setPushKeys();');
  if (made !== 'made') { out.push('setPushKeys did not make keys: ' + made); return out; }
  if (!/^[0-9a-f]{64}$/.test(props.PUSH_PRIVATE || '')) out.push('the private key is not kept as 64 hex in Script Properties');
  const on = (pid, ep) => JSON.parse($('return JSON.stringify(pushAnswer_({ op: "on", sub: { endpoint: ' + JSON.stringify(ep) + ' } }, { row: { person_id: "' + pid + '" } }));'));
  const ta = on('PA', 'https://web.push.apple.com/QAa').token, tb = on('PB', 'https://fcm.googleapis.com/fcm/send/xyz').token;
  if (!ta || !tb) { out.push('a subscription was not kept: ' + JSON.stringify([ta, tb])); return out; }
  if (on('PA', 'https://evil.example/collect').token) out.push('a subscription to a non-push address was kept');
  if (!$('return JSON.stringify(pushAnswer_({ op: "on", sub: { endpoint: "https://web.push.apple.com/QAa" } }, { row: { person_id: "PA" } }));').match(/token/)) out.push('re-subscribing failed');
  const ta2 = JSON.parse(props.PUSH_SUB_PA).token;
  const step = $('return JSON.stringify(pushStep_());');
  if (/threw/.test(step)) { out.push('the step stopped: ' + step); return out; }
  const ask = tk => JSON.parse($('return pushAddress_({ push: ' + JSON.stringify(tk) + ' }).getContent();'));
  const a = ask(ta2), b = ask(tb), wrong = ask('0'.repeat(64));
  const all = JSON.stringify(a.titles || []);
  if (sent.length !== 2) out.push('pushes sent at the first step: ' + sent.length + ' (want 2, one each)');
  if (!/Leave for the station/.test(all) || !/Stretch/.test(all) || !/trip/.test(all)) out.push('A\'s due-now titles are missing: ' + all);
  if (/£|\b40\b/.test(all)) out.push('a price reached the push answer: ' + all);
  if (/Other person/.test(all)) out.push('another person\'s item reached A: ' + all);
  if (/dentist/.test(all)) out.push('an untimed task was pushed: ' + all);
  if (JSON.stringify(b.titles) !== JSON.stringify(['Other person only'])) out.push('B\'s answer: ' + JSON.stringify(b));
  if (wrong.titles) out.push('a wrong token was answered');
  if (ask(ta).titles) out.push('the old token still answers after re-subscribing');
  sent.forEach(s => { if (s.o.payload !== '' || s.o.method !== 'post') out.push('a push carried a payload or was not a POST'); });
  /* THE SIGNATURE VERIFIES (node's ES256) against the kept public key */
  const s0 = sent.find(s => /apple/.test(s.u));
  if (s0) {
    const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(s0.o.headers.Authorization || '');
    if (!m) out.push('no VAPID header: ' + s0.o.headers.Authorization);
    else {
      const pub = Buffer.from(m[4], 'base64url'), key = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.slice(1, 33).toString('base64url'), y: pub.slice(33).toString('base64url') } });
      const ok = crypto.verify('sha256', Buffer.from(m[1] + '.' + m[2]), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(m[3], 'base64url'));
      if (!ok) out.push('the VAPID signature does not verify');
      const claims = JSON.parse(Buffer.from(m[2], 'base64url').toString());
      if (claims.aud !== 'https://web.push.apple.com') out.push('the VAPID audience is ' + claims.aud);
      if (m[4] !== props.PUSH_PUBLIC) out.push('the VAPID key is not the kept public key');
    }
  }
  /* ONCE EACH: a second step sends nothing */
  const before = sent.length; $('pushStep_();');
  if (sent.length !== before) out.push('the second step pushed again (' + (sent.length - before) + ')');
  if ($('return setPushKeys();') !== 'kept') out.push('a second setPushKeys replaced the keys');
  return out;
}
const breaks = [
  { what: 'a price kept in a title', find: '[£$€]\\s?\\d[\\d,]*', put: '[#]\\s?\\d[\\d,]*' },
  { what: 'every step sends again', find: 'const fresh = due.filter(x => had.indexOf(x.key) < 0);', put: 'const fresh = due;' },
  { what: 'a broken signature', find: 'const s = pMod_(pInv_(k, n) * (e + r * d), n);', put: 'const s = pMod_(pInv_(k, n) * (e + r * d + BigInt(1)), n);' },
  { what: 'another person\'s Docket', find: 'const me = people.find(r => key(pidOf_(r)) === key(pid))', put: 'const me = people[0]' },
  { what: 'an untimed task pushed', find: 'filter(it => it && (tickEv_(it) || S(it.from)))', put: 'filter(it => it && (true))' },
  { what: 'any address taken', find: 'if (!PUSH_HOSTS_RE.test(ep) || ep.length > 1000)', put: 'if (ep.length > 1000)' }
];
module.exports = { run: (text, tracked, plant) => faults(plant), breaks, fail: 'Docket notifications broke', pass: 'Docket notifications: own items once, no price, signature verifies' };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('push: ' + x));
  breaks.forEach(b => { const g = faults(b); console.log('break ' + b.what + ': ' + (g.length ? 'caught (' + g[0] + ')' : 'NOT CAUGHT')); });
  console.log('push: ' + (f.length ? 'FAIL' : 'ok'));
  process.exit(f.length ? 1 : 0);
}
