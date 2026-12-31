/* @family. — tools/checks/signin-reads.js A SIGN-IN READS THE STORE TAB ONCE (live, 15 Dec: sign-in took 6-7 s, the backend 3.8 s; the store tab was read for its
   people, then its tasks, then its notes, one sheet call each): on the backend's own code (tools/lib/backend-vm.js, a made-up book whose
   people, tasks and facts lie interleaved), a verifyLogin that carries the payload reads the store tab at most MAX times in all (its header,
   its kind column, its rows once), however its kinds are spread. Counted, never timed. Planted: the store tab read kind by kind, as before. because: should.now */
'use strict';
const MAX = 4; /* 15 Dec: 4 (before: 6) */
function reads(plant) {
  const V = require('../lib/backend-vm.js');
const bk = V.book(), cnt = {}, UP_ = {}, UPROPS = { getProperty: k => (k in UP_ ? UP_[k] : null), getProperties: () => Object.assign({}, UP_), setProperty: (k, v) => { UP_[k] = String(v); }, setProperties: o => Object.keys(o).forEach(k => { UP_[k] = String(o[k]); }), deleteProperty: k => { delete UP_[k]; } };
const C = require('crypto'); let uu = 0;
const U = { Charset: { UTF_8: 'utf8' }, DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5', SHA_1: 'sha1' }, computeDigest: (a, s) => [...C.createHash(a).update(String(s)).digest()].map(b => b > 127 ? b - 256 : b),
  base64Encode: x => Buffer.from(Array.isArray(x) ? x.map(b => b & 255) : String(x)).toString('base64'), base64EncodeWebSafe: x => Buffer.from(Array.isArray(x) ? x.map(b => b & 255) : String(x)).toString('base64url'),
  base64Decode: s => [...Buffer.from(s, 'base64')], base64DecodeWebSafe: s => [...Buffer.from(s, 'base64url')], computeHmacSha256Signature: (a, k) => [...C.createHmac('sha256', String(k)).update(String(a)).digest()],
  getUuid: () => 'u-' + (++uu), formatDate: d => new Date(d).toISOString(), newBlob: x => ({ getDataAsString: () => String(x), getBytes: () => [...Buffer.from(String(x))] }) };
const CS = { MimeType: { JSON: 'json', TEXT: 'text', JAVASCRIPT: 'js' }, createTextOutput: t => { const o = { text: t, getContent: () => o.text, setMimeType: () => o, setContent: x => { o.text = x; return o; } }; return o; } };
/* REAL STAND-IN STORES (owner, 31 Dec: one script cache for the whole run, as Google's is, and a User Properties store that keeps what is set),
   so a sign-in that knows its viewer at once is counted as it reads */
const CACHE_M = {}, CACHE = { getScriptCache: () => { const m = CACHE_M; return { get: k => m[k] || null, put: (k, v) => { m[k] = v; }, remove: k => { delete m[k]; }, getAll: ks => Object.fromEntries(ks.filter(k => m[k]).map(k => [k, m[k]])), putAll: o => Object.assign(m, o), removeAll: ks => ks.forEach(k => delete m[k]) }; } };
const fs_ = require('fs'), path_ = require('path'), src_ = f => fs_.readFileSync(path_.join(__dirname, '../../backend', f), 'utf8');
  const B = V.load({ at: true, src: plant === 'sees' ? { 'people.gs': src_('people.gs').replace('if (has(ring)) put(ring);', '') } : plant === 'log' ? { 'booking.gs': src_('booking.gs').replace('  const j = by ? by[S(jobId)]', '  eventsForJob(jobId); const j = by ? by[S(jobId)]') } : plant ? { 'core.gs': require('fs').readFileSync(require('path').join(__dirname, '../../backend/core.gs'), 'utf8').replace(/const whole = STORE_WHOLE_ && [^;]*;/, 'const whole = false;') } : undefined, google: { Utilities: U, ContentService: CS, CacheService: CACHE, SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, deleteProperty() {} }), getUserProperties: () => UPROPS },
  LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {};
  const gr = s.getRange; s.getRange = (...a) => { const g = gr(...a); const gv = g.getValues; g.getValues = () => { cnt[n] = (cnt[n] || 0) + 1; return gv(); }; return g; }; };
const rowOf = (id, kind, words, f, set, time) => [id, kind, words, '', set || '', time || '', JSON.stringify(f)];
const people = []; for (let i = 0; i < 30; i++) people.push(rowOf('P' + i, 'person', '', { id: 'P' + i, person_id: 'P' + i, first_name: 'N' + i, handle: 'kid' + i, pin: '1357', roles: i % 3 ? 'student' : 'tutor' }));
const tasks = []; for (let i = 0; i < 20; i++) tasks.push(rowOf('T' + i, 'task', JSON.stringify('Task ' + i), { id: 'T' + i, title: 'Task ' + i, made_by: 'P' + (i % 5) }, JSON.stringify(['P' + (i % 5)])));
const facts = []; for (let i = 0; i < 5; i++) facts.push(rowOf('F' + i, 'fact', JSON.stringify('Fact ' + i), { id: 'F' + i }));
const ST = 'tasks'; /* the store tab */
/* a lesson booked as a task (owner, 15 Dec: "everyone on the lesson task can see each other"): the child P3, the tutor P6, made by the owner; and a log of old book rows that sign-in must not read */
const booking = rowOf('B1', 'task', JSON.stringify('Maths lesson'), { id: 'B1', title: 'Maths lesson', activity: 'booking', made_by: 'P0', people: ['P3', 'P6'] }, JSON.stringify(['P0', 'P3', 'P6']));
const log = []; for (let i = 0; i < 200; i++) log.push(['2026-11-01', 'P' + (i % 30), 'booking_event', 'Book', 'J' + i, JSON.stringify({ job_id: 'J' + i, actor: 'P' + (i % 30), action: 'Book', role: 'client' })]);
mk(ST, [V.HEAD[ST]].concat(people.slice(0, 10), tasks.slice(0, 10), people.slice(10), facts, tasks.slice(10), [booking])); mk('events_log', [V.HEAD.events_log].concat(log)); mk('items', [V.HEAD.items]);
const $ = c => B.$('(() => {' + c + '})()');
$('holdsSite_ = r => String(r && r.person_id) === "P0";');
const out = $('clearCache(); return String(doPost({ postData: { contents: JSON.stringify({ action: "verifyLogin", name: "kid3", pin: "1357", payload: "1", debugTiming: true }) } }).text || "");');
  const ok = /"ok":true/.test(String(out)), sees = JSON.parse($('return JSON.stringify(Object.keys(seesWhom_(findPerson("P3")) || {}))') || '[]');
  return { store: cnt[ST] || 0, log: cnt.events_log || 0, ok, sees };
}
function faults(plant) {
  const r = reads(plant), out = [];
  if (!r.ok) out.push('the made-up sign-in did not succeed');
  if (r.log > 1) out.push('a sign-in read the event log ' + r.log + ' times (its header to write the sign-in only): who is on a booking comes from its task');
  if (r.sees.indexOf('P6') === -1) out.push('the child on a lesson task does not see its tutor (owner, 15 Dec: everyone on the lesson task sees each other): ' + r.sees.join());
  if (r.store > MAX) out.push('a sign-in carrying the payload read the store tab ' + r.store + ' times (at most ' + MAX + ')');
  return out;
}
module.exports = { fail: 'a sign-in reads the same tab again', pass: 'a sign-in carrying the payload reads the store tab once',
  run: (text, tracked, plant) => faults(plant && plant.p), breaks: [{ what: 'the store tab read kind by kind', p: 'kinds' }, { what: 'the lesson task\'s people not seen', p: 'sees' }, { what: 'the log read for who is on a booking', p: 'log' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('signin-reads: ' + x)); console.log('signin-reads: ' + (f.length ? 'FAIL' : module.exports.pass) + ' (' + reads().store + ' reads of the store tab)'); process.exit(f.length ? 1 : 0); }
