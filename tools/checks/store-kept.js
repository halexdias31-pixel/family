/* @family. — tools/checks/store-kept.js THE STORE TAB KEPT BETWEEN SIGN-INS (instant feel, 29 Dec: live, every sign-in read the whole tasks tab,
   1-2.4 s): on the backend's own code (tools/lib/backend-vm.js, the made-up book of signin-reads.js), a second sign-in carrying the payload
   (debugTiming, so the payload cache is not used; after a first that moves its PIN across, a write) reads the store tab not at all, and one after a write (clearPayloadCache, as every write
   ends) reads it again. Counted, never timed. Planted: the kept image never used; kept without the generation. because: should.now */
'use strict';
function kept(plant) {
  const PR_ = {};
  const V = require('../lib/backend-vm.js');
const bk = V.book(), cnt = {};
const C = require('crypto'); let uu = 0;
const U = { Charset: { UTF_8: 'utf8' }, DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5', SHA_1: 'sha1' }, computeDigest: (a, s) => [...C.createHash(a).update(String(s)).digest()].map(b => b > 127 ? b - 256 : b),
  base64Encode: x => Buffer.from(Array.isArray(x) ? x.map(b => b & 255) : String(x)).toString('base64'), base64EncodeWebSafe: x => Buffer.from(Array.isArray(x) ? x.map(b => b & 255) : String(x)).toString('base64url'),
  base64Decode: s => [...Buffer.from(s, 'base64')], base64DecodeWebSafe: s => [...Buffer.from(s, 'base64url')], computeHmacSha256Signature: (a, k) => [...C.createHmac('sha256', String(k)).update(String(a)).digest()],
  getUuid: () => 'u-' + (++uu), formatDate: d => new Date(d).toISOString(), newBlob: x => ({ getDataAsString: () => String(x), getBytes: () => [...Buffer.from(String(x))] }) };
const CS = { MimeType: { JSON: 'json', TEXT: 'text', JAVASCRIPT: 'js' }, createTextOutput: t => { const o = { text: t, getContent: () => o.text, setMimeType: () => o, setContent: x => { o.text = x; return o; } }; return o; } };
const M_ = {}, CACHE = { getUserCache: () => CACHE.getScriptCache(), getScriptCache: () => { const m = M_; return { get: k => m[k] || null, put: (k, v) => { m[k] = v; }, remove: k => { delete m[k]; }, getAll: ks => Object.fromEntries(ks.filter(k => m[k]).map(k => [k, m[k]])), putAll: o => Object.assign(m, o), removeAll: ks => ks.forEach(k => delete m[k]) }; } };
const fs_ = require('fs'), path_ = require('path'), src_ = f => fs_.readFileSync(path_.join(__dirname, '../../backend', f), 'utf8');
  const core = src_('core.gs'), P = plant === 'nokeep' ? { 'core.gs': core.replace("if (!img && keep && (img = storeImgKept_(gk, tab))) _cache[ck] = img;", '') } : plant === 'nogen' ? { 'core.gs': core.replace("const storeImgKey_ = tab => 'img|' + payloadGen_() + '|'", "const storeImgKey_ = tab => 'img|' + '|'") } : undefined;
  const B = V.load({ at: true, src: P, google: { Utilities: U, ContentService: CS, CacheService: CACHE, SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : PR_[k] || null), getProperties: () => Object.assign({}, PR_), setProperty: (k, v) => { PR_[k] = String(v); }, setProperties: o => Object.assign(PR_, o), deleteProperty: k => { delete PR_[k]; } }), getUserProperties: () => ({ getProperty: () => null, getProperties: () => ({}), setProperty() {}, deleteProperty() {} }) },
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
const sign = () => { const before = cnt[ST] || 0; $('clearCache();'); const o = String($('return String(doPost({ postData: { contents: JSON.stringify({ action: "verifyLogin", name: "kid3", pin: "1357", payload: "1", debugTiming: true }) } }).text || "");') || '');
    return { reads: (cnt[ST] || 0) - before, ok: /"ok":true/.test(o), body: o.replace(/"reads":\[\[[\s\S]*?\]\],/, '').replace(/"(debugTiming|timing|took|ms|at|stamp|now|tookMs)":[^,}]*/g, '') }; /* its debugTiming reads apart */ };
  sign(); /* the first sign-in moves the made-up PIN across (a write), so the image it kept is retired */
  const one = sign(), two = sign();
  $('clearCache(); clearPayloadCache();'); /* a write, as every write ends */
  const three = sign();
  return { one, two, three };
}
function faults(plant) {
  const r = kept(plant), out = [];
  if (!r.one.ok || !r.two.ok) return ['the made-up sign-in did not succeed'];
  if (r.two.reads > 0) out.push('a second sign-in read the store tab again (' + r.two.reads + ' reads): the image kept by the first is not used');
  if (r.three.reads === 0) out.push('a sign-in after a write read nothing: the kept image outlived the write (its key must carry the payload generation)');
  if (r.one.body !== r.two.body) out.push('a sign-in from the kept image answered differently from one read from the sheet');
  if (r.one.reads === 0) out.push('the first sign-in read nothing from the made-up book');
  return out;
}
module.exports = { fail: 'every sign-in reads the whole store tab again, or a kept copy outlives a write', pass: 'a sign-in uses the store tab kept by the last, until any write',
  run: (text, tracked, plant) => faults(plant && plant.p), breaks: [{ what: 'the kept image never used', p: 'nokeep' }, { what: 'the kept image keyed without the generation', p: 'nogen' }] };
