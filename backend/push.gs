/* @family. — push.gs DOCKET TASKS DUE NOW, ON THE PHONE (owner, 9 Dec: "notifications are just Docket tasks that are due now"; no separate
   notifications feature). Web Push, on Apps Script alone, no paid service:
   - THE KEYS: the owner runs `setPushKeys` once in the Apps Script editor; it makes a P-256 key pair there and keeps it in Script Properties
     (PUSH_PRIVATE, PUSH_PUBLIC). The private key is never in the repo, a log or a entry; the public one is what a phone subscribes with.
   - TURNING IT ON: a tap on "Turn on notifications" (Share, on a Docket card; js/learn.js pushPills_) asks the phone's permission, subscribes
     with the public key and sends the subscription here (the one action `item`, mode `push`, op `on`). It is kept per person (PUSH_SUB_<id>),
     with a fresh secret address token for that phone (PUSH_TOK_<token> → the person).
   - EVERY 5 MINUTES (keepWarm, core.gs): for each person with a subscription, their own Docket (their cell and the lessons in their set),
     planned by the site's plan (tickSort_); a task is due now when it is open and its own time has come (an event whose time has begun, or a
     task whose `from` window has opened); an untimed task never pings. Each occurrence is sent once (PUSH_SENT_<id>, today's keys).
   - THE PUSH IS EMPTY: no words go through the push service. Only the VAPID signature (ES256, written here: Apps Script has no ECDSA) is sent;
     the phone's service worker (sw.js) then asks `?push=<token>` for that person's due-now titles and shows them. A title never carries a
     price (pushTitle_). tools/checks/push.js holds all of it. because: owner+persons+should.private */

const PUSH_PRIV_ = 'PUSH_PRIVATE', PUSH_PUB_ = 'PUSH_PUBLIC', PUSH_SUB_ = 'PUSH_SUB_', PUSH_TOK_ = 'PUSH_TOK_', PUSH_SENT_ = 'PUSH_SENT_', PUSH_LAST_ = 'PUSH_LAST_';
/* THE PUSH SERVICES A SUBSCRIPTION MAY NAME (Apple, Google, Mozilla, Microsoft): any other address is refused, so the backend never posts elsewhere. */
const PUSH_HOSTS_RE = /^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
/* WEB PUSH'S OWN SIZES, ONE TABLE (owner, 14 Dec: a module's numbers named once): a byte's mask (`byte`), hex's radix (`hex`), a
   P-256 key's 32 bytes as `keyHex` hex digits (a signature tried at most `signTries` nonces), base64's six bits a letter (`b64Bits`, mask `b64Mask`), a JWT's life
   in hours (`jwtHours`, an hour `hourS` seconds), a push service's answers for a subscription gone (`gone`), a title's most characters. */
const PUSH_ = { byte: 255, hex: 16, keyHex: 64, signTries: 64, b64Bits: 6, b64Mask: 63, jwtHours: 12, hourS: 3600, gone: [404, 410], titleMax: 120 };
const PUSH_TITLES_MAX = 5, PUSH_TITLE_MAX = PUSH_.titleMax;
const pushProps_ = () => PropertiesService.getScriptProperties();

/* ---------- P-256 (secp256r1), BigInt, affine. */
const P256_ = {
  p: BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
  n: BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
  b: BigInt('0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b'),
  G: [BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')]
};
const pMod_ = (a, m) => { const r = a % m; return r < BigInt(0) ? r + m : r; };
function pInv_(a, m) { let lo = BigInt(1), hi = BigInt(0), x = pMod_(a, m), y = m;
  while (x > BigInt(1)) { const q = y / x; [x, y] = [y - q * x, x]; [lo, hi] = [hi - q * lo, lo]; }
  return pMod_(lo, m); }
function pAdd_(A, B) {
  if (!A) return B; if (!B) return A;
  const p = P256_.p;
  if (A[0] === B[0] && pMod_(A[1] + B[1], p) === BigInt(0)) return null;
  const l = A[0] === B[0] ? pMod_((BigInt(3) * A[0] * A[0] - BigInt(3)) * pInv_(BigInt(2) * A[1], p), p) : pMod_((B[1] - A[1]) * pInv_(B[0] - A[0], p), p);
  const x = pMod_(l * l - A[0] - B[0], p);
  return [x, pMod_(l * (A[0] - x) - A[1], p)];
}
function pMul_(k, P) { let R = null, Q = P; while (k > BigInt(0)) { if (k & BigInt(1)) R = pAdd_(R, Q); Q = pAdd_(Q, Q); k >>= BigInt(1); } return R; }

/* ---------- bytes (0..255 numbers) */
const pBytes_ = a => [].slice.call(a).map(v => v & PUSH_.byte);
const pHex_ = a => a.map(v => (v < PUSH_.hex ? '0' : '') + v.toString(PUSH_.hex)).join('');
const pInt_ = a => BigInt('0x' + (pHex_(a) || '0'));
const p32_ = x => { const h = x.toString(PUSH_.hex).padStart(PUSH_.keyHex, '0'), o = []; for (let i = 0; i < PUSH_.keyHex; i += 2) o.push(parseInt(h.slice(i, i + 2), PUSH_.hex)); return o; };
const pUtf8_ = s => pBytes_(unescape(encodeURIComponent(s)).split('').map(c => c.charCodeAt(0)));
function b64url_(a) {
  const T = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; let o = '';
  for (let i = 0; i < a.length; i += 3) { const n = (a[i] << 2 * 8) | ((a[i + 1] || 0) << 8) | (a[i + 2] || 0);
    const B = PUSH_.b64Bits, M = PUSH_.b64Mask; o += T[(n >> 3 * B) & M] + T[(n >> 2 * B) & M] + (i + 1 < a.length ? T[(n >> B) & M] : '') + (i + 2 < a.length ? T[n & M] : ''); }
  return o;
}
/* THE HASHES, from Apps Script's Utilities (a check lends node's). */
const PUSH_HASH_ = {
  sha256: a => pBytes_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, a)),
  hmac: (key, a) => pBytes_(Utilities.computeHmacSha256Signature(a, key))
};

/* ES256: the JOSE signature r||s of the message's bytes. The nonce k is the HMAC of the message's hash under the private key (with a counter),
   so it is secret, never repeated for another message, and needs no random source. */
function pushSign_(msg, d) {
  const n = P256_.n, h = PUSH_HASH_.sha256(msg), e = pInt_(h), dB = p32_(d);
  for (let c = 0; c < PUSH_.signTries; c++) {
    const k = pInt_(PUSH_HASH_.hmac(dB, h.concat([c]))) % n;
    if (k === BigInt(0)) continue;
    const R = pMul_(k, P256_.G), r = R[0] % n;
    if (r === BigInt(0)) continue;
    const s = pMod_(pInv_(k, n) * (e + r * d), n);
    if (s === BigInt(0)) continue;
    return p32_(r).concat(p32_(s));
  }
  throw new Error('push: no signature');
}
/* THE VAPID HEADER for one push service's origin: a JWT (ES256) for 12 hours, and the public key. */
function pushVapid_(endpoint, priv, pub, nowS) {
  const aud = S(endpoint).replace(/^(https:\/\/[^/]+).*$/, '$1');
  const part = o => b64url_(pUtf8_(JSON.stringify(o)));
  const head = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: aud, exp: nowS + PUSH_.jwtHours * PUSH_.hourS, sub: SITE_URL.replace(/\/+$/, '') });
  return 'vapid t=' + head + '.' + b64url_(pushSign_(pUtf8_(head), BigInt('0x' + priv))) + ', k=' + pub;
}

/* THE OWNER RUNS THIS ONCE, IN THE APPS SCRIPT EDITOR (as setLuluKeys: the secret made and kept in Script Properties, never typed anywhere).
   It keeps keys already made (new keys would end every phone's subscription); `setPushKeysNew` makes new ones on purpose. */
function setPushKeys() { return pushKeysMake_(false); }
function setPushKeysNew() { return pushKeysMake_(true); }
function pushKeysMake_(fresh) {
  const P = pushProps_();
  if (!fresh && P.getProperty(PUSH_PRIV_) && P.getProperty(PUSH_PUB_)) { Logger.log('Push keys are already set; nothing changed.'); return 'kept'; }
  let d = BigInt(0);
  while (d <= BigInt(0) || d >= P256_.n) d = pInt_(PUSH_HASH_.hmac(pUtf8_(Utilities.getUuid() + Utilities.getUuid()), pUtf8_(Utilities.getUuid() + Date.now())));
  const Q = pMul_(d, P256_.G);
  P.setProperty(PUSH_PRIV_, d.toString(PUSH_.hex).padStart(PUSH_.keyHex, '0'));
  P.setProperty(PUSH_PUB_, b64url_([4].concat(p32_(Q[0]), p32_(Q[1]))));
  Logger.log('Push keys saved in Script Properties. Phones can now turn on notifications.');
  return 'made';
}

/* ---------- WHAT IS DUE NOW (pure): the tasks open now (tickSort_) whose own time has come; each with its once-key and its title. */
const pushTitle_ = t => S(t).split('\n')[0].replace(/[£$€]\s?\d[\d,]*(\.\d+)?|\b\d[\d,]*(\.\d+)?\s?(p|pence|GBP|gbp)\b/g, '').replace(/\s+/g, ' ').trim().slice(0, PUSH_TITLE_MAX);
function pushDuePure_(tasks, now, leaves) {
  const g = tickSort_(tasks, now, leaves), day = S(now).slice(0, ISO_DAY_LEN);
  return g.open.map(i => tasks[i]).filter(it => it && (tickEv_(it) || S(it.from))).map(it => {
    const id = S(it.id) || S(it.title).split('\n')[0];
    return { key: id + '@' + (tickEv_(it) ? S(tickSlot_(it, now)) || day : day), title: pushTitle_(tickTitle_(it, now, tasks)) };
  }).filter(x => x.title);
}
/* THE NEW ONES: those not sent before (today's keys kept, older days dropped). */
function pushFreshPure_(due, sent, now) {
  const day = S(now).slice(0, ISO_DAY_LEN), had = (sent || []).filter(k => S(k).split('@')[1] && S(k).split('@')[1].slice(0, ISO_DAY_LEN) >= day);
  const fresh = due.filter(x => had.indexOf(x.key) < 0);
  return { fresh: fresh, sent: had.concat(fresh.map(x => x.key)) };
}
/* ONE PERSON'S DOCKET, PLANNED AS THE SITE PLANS IT: their own cell and the lessons in their set. */
function pushDueOf_(me, now) {
  let got = null; try { got = JSON.parse(S(me.todo)); } catch (e) { got = null; }
  const lists = got && Array.isArray(got.lists) ? got.lists : [], tasks = [].concat(...lists.map(L => (L && Array.isArray(L.items) ? L.items : [])));
  let shared = []; try { shared = docketSharedOf_(me); } catch (e) { shared = []; }
  return pushDuePure_(tasks.concat(shared), now, tickLeaves_(tasks, now));
}
const pushJson_ = (k, dflt) => { try { return JSON.parse(pushProps_().getProperty(k) || 'null') || dflt; } catch (e) { return dflt; } };

/* ---------- SEND ONE (an empty push, signed). 404 or 410: the phone has gone, its subscription is dropped. */
function pushSend_(pid, sub, keys) {
  const res = urlFetch_(sub.endpoint, { method: 'post', muteHttpExceptions: true, payload: '',
    headers: { Authorization: pushVapid_(sub.endpoint, keys.priv, keys.pub, Math.floor(Date.now() / 1000)), TTL: '3600', Urgency: 'high' } });
  const code = res.getResponseCode();
  if (PUSH_.gone.indexOf(code) !== -1) pushForget_(pid);
  return code;
}
function pushForget_(pid) {
  const P = pushProps_(), sub = pushJson_(PUSH_SUB_ + pid, null);
  if (sub && sub.token) P.deleteProperty(PUSH_TOK_ + sub.token);
  P.deleteProperty(PUSH_SUB_ + pid); P.deleteProperty(PUSH_SENT_ + pid); P.deleteProperty(PUSH_LAST_ + pid);
}

/* ---------- THE 5-MINUTE STEP (keepWarm): every subscribed person's due-now items, each sent once. */
function pushStep_() {
  const P = pushProps_(), keys = { priv: S(P.getProperty(PUSH_PRIV_)), pub: S(P.getProperty(PUSH_PUB_)) };
  if (!keys.priv || !keys.pub) return { skipped: 'no keys' };
  const pids = Object.keys(P.getProperties() || {}).filter(k => k.indexOf(PUSH_SUB_) === 0).map(k => k.slice(PUSH_SUB_.length));
  if (!pids.length) return { sent: 0 };
  const people = readKind_('person').rows, now = docketNow_(), out = { sent: 0 };
  pids.forEach(pid => {
    const me = people.find(r => key(pidOf_(r)) === key(pid)), sub = pushJson_(PUSH_SUB_ + pid, null);
    if (!me || !sub || !sub.endpoint) return pushForget_(pid);
    const r = pushFreshPure_(pushDueOf_(me, now), pushJson_(PUSH_SENT_ + pid, []), now);
    if (!r.fresh.length) return;
    P.setProperty(PUSH_LAST_ + pid, JSON.stringify({ at: Date.now(), titles: r.fresh.map(x => x.title).slice(0, PUSH_TITLES_MAX) }));
    P.setProperty(PUSH_SENT_ + pid, JSON.stringify(r.sent));
    try { pushSend_(pid, sub, keys); out.sent++; } catch (e) { Logger.log('push: ' + e); }
  });
  return out;
}

/* ---------- doGet's `?push=<token>`: that phone's person's last due-now titles, JSON, nothing else (no price, no other person's). */
function pushAnswerOf_(token) {
  const t = S(token);
  const pid = new RegExp('^[a-f0-9]{' + PUSH_.keyHex + '}$').test(t) ? S(pushProps_().getProperty(PUSH_TOK_ + t)) : '';
  if (!pid) return { error: 'gone' };
  const last = pushJson_(PUSH_LAST_ + pid, { titles: [] });
  return { head: text_('push-due'), titles: (last.titles || []).map(pushTitle_).filter(Boolean).slice(0, PUSH_TITLES_MAX) };
}
function pushAddress_(p) {
  return ContentService.createTextOutput(JSON.stringify(pushAnswerOf_(p.push))).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- THE ACTION: item, mode push. `key` the public key; `on` keeps this phone's subscription for the signed-in person; `off` drops it. */
function pushAnswer_(body, v) {
  if (!v.row) return errOf_('err-sign-in-first', 'signed-out');
  const P = pushProps_(), pid = pidOf_(v.row), op = S(body.op), pub = S(P.getProperty(PUSH_PUB_));
  if (op === 'off') { pushForget_(pid); return { success: true, said: text_('push-off-done') }; }
  if (!pub) return { error: text_('push-keys-missing'), why: 'keys' };
  if (op === 'key') return { success: true, key: pub };
  if (op === 'on') {
    const ep = S(body.sub && body.sub.endpoint);
    if (!PUSH_HOSTS_RE.test(ep) || ep.length > 1000) return { error: text_('push-bad-sub'), why: 'sub' };
    const old = pushJson_(PUSH_SUB_ + pid, null);
    if (old && old.token) P.deleteProperty(PUSH_TOK_ + old.token);
    const token = secretKey_();
    P.setProperty(PUSH_TOK_ + token, pid);
    P.setProperty(PUSH_SUB_ + pid, JSON.stringify({ endpoint: ep, token: token, at: Date.now() }));
    return { success: true, token: token, said: text_('push-on-done') };
  }
  return { error: text_('msg-mode-is-read-write-event-or-set'), why: 'op' };
}
