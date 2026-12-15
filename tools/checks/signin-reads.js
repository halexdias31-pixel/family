/* @family. — tools/checks/signin-reads.js A SIGN-IN READS THE STORE TAB ONCE (live, 15 Dec: sign-in took 6-7 s, the backend 3.8 s; the store tab was read for its
   people, then its tasks, then its notes, one sheet call each): on the backend's own code (tools/lib/backend-vm.js, a made-up book whose
   people, tasks and facts lie interleaved), a verifyLogin that carries the payload reads the store tab at most MAX times in all (its header,
   its kind column, its rows once), however its kinds are spread. Counted, never timed. Planted: the store tab read kind by kind, as before. because: should.now */
'use strict';
const MAX = 4; /* 15 Dec: 4 (before: 6) */
function reads(plant) {
  const V = require('../lib/backend-vm.js');
const bk = V.book(), cnt = {};
const C = require('crypto'); let uu = 0;
const U = { Charset: { UTF_8: 'utf8' }, DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5', SHA_1: 'sha1' }, computeDigest: (a, s) => [...C.createHash(a).update(String(s)).digest()].map(b => b > 127 ? b - 256 : b),
  base64Encode: x => Buffer.from(Array.isArray(x) ? x.map(b => b & 255) : String(x)).toString('base64'), base64EncodeWebSafe: x => Buffer.from(Array.isArray(x) ? x.map(b => b & 255) : String(x)).toString('base64url'),
  base64Decode: s => [...Buffer.from(s, 'base64')], base64DecodeWebSafe: s => [...Buffer.from(s, 'base64url')], computeHmacSha256Signature: (a, k) => [...C.createHmac('sha256', String(k)).update(String(a)).digest()],
  getUuid: () => 'u-' + (++uu), formatDate: d => new Date(d).toISOString(), newBlob: x => ({ getDataAsString: () => String(x), getBytes: () => [...Buffer.from(String(x))] }) };
const CS = { MimeType: { JSON: 'json', TEXT: 'text', JAVASCRIPT: 'js' }, createTextOutput: t => { const o = { text: t, getContent: () => o.text, setMimeType: () => o, setContent: x => { o.text = x; return o; } }; return o; } };
const CACHE = { getScriptCache: () => { const m = {}; return { get: k => m[k] || null, put: (k, v) => { m[k] = v; }, remove: k => { delete m[k]; }, getAll: ks => Object.fromEntries(ks.filter(k => m[k]).map(k => [k, m[k]])), putAll: o => Object.assign(m, o), removeAll: ks => ks.forEach(k => delete m[k]) }; } };
const B = V.load({ at: true, src: plant ? { 'core.gs': require('fs').readFileSync(require('path').join(__dirname, '../../backend/core.gs'), 'utf8').replace(/const whole = STORE_WHOLE_ && [^;]*;/, 'const whole = false;') } : undefined, google: { Utilities: U, ContentService: CS, CacheService: CACHE, SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, deleteProperty() {} }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {};
  const gr = s.getRange; s.getRange = (...a) => { const g = gr(...a); const gv = g.getValues; g.getValues = () => { cnt[n] = (cnt[n] || 0) + 1; return gv(); }; return g; }; };
const rowOf = (id, kind, words, f, set, time) => [id, kind, words, '', set || '', time || '', JSON.stringify(f)];
const people = []; for (let i = 0; i < 30; i++) people.push(rowOf('P' + i, 'person', '', { id: 'P' + i, person_id: 'P' + i, first_name: 'N' + i, handle: 'kid' + i, pin: '1357', roles: i % 3 ? 'student' : 'tutor' }));
const tasks = []; for (let i = 0; i < 20; i++) tasks.push(rowOf('T' + i, 'task', JSON.stringify('Task ' + i), { id: 'T' + i, title: 'Task ' + i, made_by: 'P' + (i % 5) }, JSON.stringify(['P' + (i % 5)])));
const facts = []; for (let i = 0; i < 5; i++) facts.push(rowOf('F' + i, 'fact', JSON.stringify('Fact ' + i), { id: 'F' + i }));
const ST = Object.keys(V.HEAD).find(k => /^th/.test(k)); /* the store tab */
mk(ST, [V.HEAD[ST]].concat(people.slice(0, 10), tasks.slice(0, 10), people.slice(10), facts, tasks.slice(10))); mk('events_log', [V.HEAD.events_log]); mk('items', [V.HEAD.items]);
const $ = c => B.$('(() => {' + c + '})()');
$('holdsSite_ = r => String(r && r.person_id) === "P0";');
const out = $('clearCache(); return String(doPost({ postData: { contents: JSON.stringify({ action: "verifyLogin", name: "kid3", pin: "1357", payload: "1", debugTiming: true }) } }).text || "");');
  const ok = /"ok":true/.test(String(out));
  return { store: cnt[ST] || 0, ok };
}
function faults(plant) {
  const r = reads(plant), out = [];
  if (!r.ok) out.push('the made-up sign-in did not succeed');
  if (r.store > MAX) out.push('a sign-in carrying the payload read the store tab ' + r.store + ' times (at most ' + MAX + ')');
  return out;
}
module.exports = { fail: 'a sign-in reads the same tab again', pass: 'a sign-in carrying the payload reads the store tab once',
  run: (text, tracked, plant) => faults(!!plant), breaks: [{ what: 'the store tab read kind by kind', p: 'kinds' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('signin-reads: ' + x)); console.log('signin-reads: ' + (f.length ? 'FAIL' : module.exports.pass) + ' (' + reads().store + ' reads of the store tab)'); process.exit(f.length ? 1 : 0); }
