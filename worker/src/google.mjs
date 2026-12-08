/* @family. — worker/src/google.mjs APPS SCRIPT'S SERVICES, AS THE WORKER GIVES THEM (docs/cloudflare-plan.md "What each Google service
   becomes"): the backend's .gs code runs unchanged and finds these names where Apps Script put its own. SpreadsheetApp is the Ledger in D1
   (book.mjs); PropertiesService the `_props` table; CacheService this isolate's memory; LockService nothing (the store's version check does its
   work); Utilities, ContentService, Logger in full. What only Google can do (Drive, Gmail, a fetch the code waits on) says so when called:
   phase 2 moves each to an async step (plan). Mail is kept in `_outbox`, sent after the reply. Used by the Worker and by the parity test's
   Apps Script side alike, so the two differ only in the store under them. */
import { sha256 } from './sha256.mjs';

export class GoogleOnly extends Error { constructor(what) { super(what + ' is not available on the Worker yet (docs/cloudflare-plan.md, phase 2)'); this.googleOnly = what; } }
const only = name => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : only(name + '.' + String(k))),
  apply: () => { throw new GoogleOnly(name); } });

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const toBytes = (x, cs) => (typeof x === 'string' ? Array.from(new TextEncoder().encode(x)) : Array.from(x || [], b => b & 255));
const signed = a => Array.from(a, b => (b > 127 ? b - 256 : b));          /* Apps Script's bytes are Java's: -128..127 */
function b64(bytes) {
  const u = toBytes(bytes); let s = '';
  for (let i = 0; i < u.length; i += 3) {
    const n = (u[i] << 16) | ((u[i + 1] || 0) << 8) | (u[i + 2] || 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < u.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < u.length ? B64[n & 63] : '=');
  }
  return s;
}
function unb64(s) {
  const t = String(s).replace(/-/g, '+').replace(/_/g, '/').replace(/[^A-Za-z0-9+/]/g, ''), out = [];
  for (let i = 0; i < t.length; i += 4) {
    const n = (B64.indexOf(t[i]) << 18) | (B64.indexOf(t[i + 1]) << 12) | ((B64.indexOf(t[i + 2]) & 63) << 6) | (B64.indexOf(t[i + 3]) & 63);
    out.push((n >> 16) & 255); if (t[i + 2] !== undefined) out.push((n >> 8) & 255); if (t[i + 3] !== undefined) out.push(n & 255);
  }
  return signed(out);
}
/* Java SimpleDateFormat, the letters this backend writes (yyyy MM dd HH mm ss MMMM EEE d H a XXX and 'quoted' text), in a time zone. */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function formatDate(d, tz, pat) {
  const date = d instanceof Date ? d : new Date(d);
  const P = {}; new Intl.DateTimeFormat('en-GB', { timeZone: tz || 'UTC', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'long' })
    .formatToParts(date).forEach(p => { P[p.type] = p.value; });
  const y = +P.year, M = +P.month, dd = +P.day, H = +P.hour % 24, m = +P.minute, s = +P.second;
  const off = Math.round((Date.UTC(y, M - 1, dd, H, m, s) - Math.floor(date.getTime() / 1000) * 1000) / 60000);
  const pad = (n, w) => String(n).padStart(w, '0');
  const xxx = off === 0 ? 'Z' : (off < 0 ? '-' : '+') + pad(Math.floor(Math.abs(off) / 60), 2) + ':' + pad(Math.abs(off) % 60, 2);
  return String(pat).replace(/'([^']*)'|y+|M+|d+|H+|h+|m+|s+|S+|E+|a|X+|Z/g, (t, lit) => {
    if (lit !== undefined) return lit === '' ? "'" : lit;
    const c = t[0], n = t.length;
    if (c === 'y') return n === 2 ? pad(y % 100, 2) : pad(y, n);
    if (c === 'M') return n >= 4 ? MONTHS[M - 1] : n === 3 ? MONTHS[M - 1].slice(0, 3) : pad(M, n);
    if (c === 'd') return pad(dd, n);
    if (c === 'H') return pad(H, n);
    if (c === 'h') return pad(H % 12 || 12, n);
    if (c === 'm') return pad(m, n);
    if (c === 's') return pad(s, n);
    if (c === 'S') return pad(date.getUTCMilliseconds(), 3).slice(0, n);
    if (c === 'E') return n >= 4 ? P.weekday : P.weekday.slice(0, 3);
    if (c === 'a') return H < 12 ? 'AM' : 'PM';
    if (c === 'X') return xxx;
    if (c === 'Z') return xxx === 'Z' ? '+0000' : xxx.replace(':', '');
    return t;
  });
}
function blob(bytes, type, name) {
  let b = toBytes(bytes || []), t = type || 'application/octet-stream', n = name || '';
  const o = { getBytes: () => signed(b), getDataAsString: () => new TextDecoder().decode(new Uint8Array(b)), getContentType: () => t, getName: () => n,
    setName: x => { n = x; return o; }, setContentType: x => { t = x; return o; }, copyBlob: () => blob(b, t, n), getAs: () => o, setDataFromString: s => { b = toBytes(s); return o; } };
  return o;
}

/* opts: { book (book.mjs Book), props (Map), cache (Map: key -> [value, until]), outbox (array), env, uuid () -> string, self (this Worker's address) } */
export function google(opts) {
  const props = opts.props, cache = opts.cache, outbox = opts.outbox, wrote = opts.propsWrote || new Map();
  const getP = k => (wrote.has(k) ? wrote.get(k) : props.has(k) ? props.get(k) : null);
  const P = {
    getProperty: k => { const v = getP(String(k)); return v === undefined ? null : v; },
    setProperty: (k, v) => { wrote.set(String(k), String(v)); return P; },
    deleteProperty: k => { wrote.set(String(k), null); return P; },
    getProperties: () => { const o = {}; new Set([...props.keys(), ...wrote.keys()]).forEach(k => { const v = getP(k); if (v !== null) o[k] = v; }); return o; },
    getKeys: () => Object.keys(P.getProperties()),
    setProperties: (o, wipe) => { if (wipe) P.deleteAllProperties(); Object.keys(o || {}).forEach(k => P.setProperty(k, o[k])); return P; },
    deleteAllProperties: () => { new Set([...props.keys(), ...wrote.keys()]).forEach(k => wrote.set(k, null)); return P; },
  };
  const nowMs = () => Date.now();
  const C = {
    get: k => { const e = cache.get(String(k)); return e && e[1] > nowMs() ? e[0] : null; },
    getAll: ks => { const o = {}; (ks || []).forEach(k => { const v = C.get(k); if (v !== null) o[k] = v; }); return o; },
    put: (k, v, s) => { cache.set(String(k), [String(v), nowMs() + 1000 * (s || 600)]); },
    putAll: (o, s) => Object.keys(o || {}).forEach(k => C.put(k, o[k], s)),
    remove: k => { cache.delete(String(k)); }, removeAll: ks => (ks || []).forEach(C.remove),
  };
  const lock = { waitLock() {}, tryLock: () => true, releaseLock() {}, hasLock: () => true };
  const out = (s, mime) => { const o = { getContent: () => s, setMimeType: m => { mime = m; return o; }, getMimeType: () => mime, mime: () => mime }; return o; };
  const trigger = () => { const b = { timeBased: () => b, everyMinutes: () => b, everyHours: () => b, everyDays: () => b, atHour: () => b, nearMinute: () => b,
    after: () => b, at: () => b, onWeekDay: () => b, inTimezone: () => b, forSpreadsheet: () => b, onEdit: () => b, onChange: () => b, onFormSubmit: () => b,
    create: () => ({ getUniqueId: () => '', getHandlerFunction: () => '' }) }; return b; };
  return {
    SpreadsheetApp: { openById: () => opts.book.ss, getActive: () => opts.book.ss, getActiveSpreadsheet: () => opts.book.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => P, getUserProperties: () => P, getDocumentProperties: () => P },
    CacheService: { getScriptCache: () => C, getUserCache: () => C, getDocumentCache: () => C },
    LockService: { getScriptLock: () => lock, getUserLock: () => lock, getDocumentLock: () => lock },
    Utilities: {
      getUuid: opts.uuid || (() => crypto.randomUUID()),
      DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF_8' },
      computeDigest: (alg, v) => { if (alg !== 'SHA_256') throw new GoogleOnly('Utilities.computeDigest(' + alg + ')'); return signed(sha256(new Uint8Array(toBytes(v)))); },
      base64Encode: v => b64(v), base64EncodeWebSafe: v => b64(v).replace(/\+/g, '-').replace(/\//g, '_'),
      base64Decode: s => unb64(s), base64DecodeWebSafe: s => unb64(s),
      formatDate, newBlob: blob, sleep() {},
      jsonStringify: JSON.stringify, jsonParse: JSON.parse,
    },
    ContentService: { createTextOutput: s => out(String(s == null ? '' : s), 'TEXT'), MimeType: { JSON: 'JSON', JAVASCRIPT: 'JAVASCRIPT', TEXT: 'TEXT', CSV: 'CSV' } },
    HtmlService: { createHtmlOutput: s => out(String(s || ''), 'HTML') },
    Logger: { log: (...a) => { if (opts.log) opts.log(...a); } },
    ScriptApp: {
      getService: () => ({ getUrl: () => opts.self || '' }), getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: trigger,
      getOAuthToken: () => { throw new GoogleOnly('ScriptApp.getOAuthToken'); }, AuthMode: { FULL: 'FULL' },
      getAuthorizationInfo: () => ({ getAuthorizationStatus: () => 'NOT_REQUIRED', getAuthorizationUrl: () => '' }), AuthorizationStatus: { REQUIRED: 'REQUIRED' },
    },
    Session: { getEffectiveUser: () => ({ getEmail: () => '' }), getActiveUser: () => ({ getEmail: () => '' }), getScriptTimeZone: () => 'Europe/London' },
    MailApp: { sendEmail: (...a) => { outbox.push(a.length === 1 ? a[0] : { to: a[0], subject: a[1], body: a[2], options: a[3] }); }, getRemainingDailyQuota: () => 100 },
    UrlFetchApp: only('UrlFetchApp'), DriveApp: only('DriveApp'), GmailApp: only('GmailApp'), CalendarApp: only('CalendarApp'),
    DocumentApp: only('DocumentApp'), FormApp: only('FormApp'), Drive: only('Drive'),
  };
}
