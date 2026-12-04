#!/usr/bin/env node
/* @family. — tools/pin-hash.js THE PIN CHECK (Y9, owner 30 Nov: PINs stored hashed): backend/booking.gs in the backend vm, on made-up people.
   A PIN set, registered or reset reaches the sheet only as `h1$salt$hash`; the right PIN signs in and a wrong one does not; `hashPins` backs
   the plain cells up (script properties, not the sheet) then hashes them, a re-run does nothing, and everyone signs in after it with the
   PIN they had (four digits, a longer old one, a number cell); a forgotten-PIN reset still lands; Show PIN shows no hash. Run when PIN code changes. because: word:derive (least work: a copy is work that helps nobody) */
'use strict';
const crypto = require('crypto');
const { load, book } = require('./lib/backend-vm.js');
const { report, main } = require('./lib/gen.js');

function world(people) {
  const props = {};
  const Utilities = {
    DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    computeDigest: (alg, s) => Array.from(crypto.createHash(alg).update(String(s), 'utf8').digest()).map(b => (b > 127 ? b - 256 : b)),
    base64Encode: bytes => Buffer.from(bytes.map(b => b & 255)).toString('base64'),
    getUuid: () => crypto.randomUUID(),
  };
  const PropertiesService = { getScriptProperties: () => ({
    getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); },
    setProperties: o => Object.assign(props, o), getProperties: () => Object.assign({}, props), deleteProperty: k => { delete props[k]; } }) };
  const LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {}, tryLock: () => true }) };
  const ctx = load({ at: true, console: { log() {}, warn() {}, error() {} }, google: { Utilities, PropertiesService, LockService } }), B = book();
  B.tabs.items = B.sheet('items', [['id', 'kind', 'data_1']].concat(people.map(p => [p.person_id, 'person', JSON.stringify(p)])));
  B.tabs.items.getParent = () => B.ss;
  B.tabs.things = B.sheet('things', B.tabs.items.v.map((r, i) => (i ? [r[0], r[1], '', '', '', '', r[2]] : ['id', 'kind', 'words', 'goal', 'set', 'time', 'fields']))); /* the store reads things only (4 Dec) */
  B.tabs.things.getParent = () => B.ss;
  ctx.findSheet_ = at => B.tabs[at.names[0]] || null;
  const row = id => { const r = B.tabs.things.v.find(x => x[0] === id); return ctx.thingFields_(ctx.$('thingShape_')(String(r[1])), { kind: r[1], words: r[2], goal: r[3], set: r[4], time: r[5], fields: r[6] }); };
  const t = () => { ctx.clearCache(); return ctx.read(ctx.$('TAB').people); };
  const r = id => t().rows.find(x => x.person_id === id);
  const signIn = (id, pin) => { const tt = t(); return ctx.authCheckPin_(tt, tt.rows.find(x => x.person_id === id), pin); };
  return { ctx, B, props, row, r, t, signIn };
}

const P = (id, pin) => ({ person_id: id, first_name: 'Test', last_name: id, role: 'student', pin });
const HASH = /^h1\$[0-9a-f]{32}\$[A-Za-z0-9+/=]{44}$/;

function find() {
  const m = {};
  const w = world([P('P-A', '4826'), P('P-B', '482613'), P('P-C', 372), P('P-D', 4826), P('P-E', '')]);
  m.first = w.ctx.hashPins_();
  m.cells = ['P-A', 'P-B', 'P-C', 'P-D'].map(id => w.row(id).pin);
  m.backupKeys = () => Object.keys(w.props).filter(k => k.startsWith('PIN_BACKUP_'));
  m.backup = Object.keys(w.props).filter(k => k.startsWith('PIN_BACKUP_')).map(k => w.props[k]).join('');
  m.again = w.ctx.hashPins_();
  m.cellsAgain = ['P-A', 'P-B', 'P-C', 'P-D'].map(id => w.row(id).pin);
  m.afterA = (w.signIn('P-A', '4826'), Object.keys(w.props).filter(k => k.startsWith('PIN_BACKUP_')).map(k => w.props[k]).join(''));
  m.in = [w.signIn('P-A', '4826'), w.signIn('P-B', '4826'), w.signIn('P-B', '482613'), w.signIn('P-C', '0372'), w.signIn('P-D', '4826')];
  m.wrong = [w.signIn('P-A', '4827'), w.signIn('P-A', ''), w.signIn('P-E', ''), w.signIn('P-E', '0000'), w.signIn('P-A', w.row('P-A').pin)];
  m.backupGone = m.backupKeys().length === 0;
  m.dHashedAtSignIn = HASH.test(w.row('P-D').pin);
  const tt = w.t(); w.ctx.authSetPin_(tt, tt.rows.find(x => x.person_id === 'P-A'), '9137');
  m.set = [HASH.test(w.row('P-A').pin), w.signIn('P-A', '9137'), w.signIn('P-A', '4826')];
  m.reg = w.ctx.registerRow_({}, 'P-N', 'n', 'N', 'N', 'n@example.test', '5810', '', false, '', '', '').pin;
  m.show = (() => { w.ctx.jsonOut = o => o; w.ctx.findPerson = (n, id) => (id ? w.r(id) : null); w.ctx.rankAtLeast_ = () => true;
    return w.ctx.postPinShow_({ personId: 'P-A', targetId: 'P-A' }); })();
  m.forgot = w.ctx.forgetPinBackup_();
  /* A forgotten-PIN reset, typed back: `authResetTake_` writes it through `authSetPin_`. */
  const w2 = world([P('P-R', '4826')]);
  w2.ctx.authResetPut_(w2.r('P-R'), { pin: '7351', at: Date.now(), until: Date.now() + 36e5, misses: 0 });
  w2.ctx.authEndSession_ = () => {}; w2.ctx.authClearThrottle_ = () => {};
  const tr = w2.t(); m.reset = !!w2.ctx.authResetUse_(tr, tr.rows.find(x => x.person_id === 'P-R'), '7351', false);
  /* a new reset holds only the hash */
  const w3 = world([P('P-S', '4826')]);
  w3.ctx.authResetPut_(w3.r('P-S'), { hash: w3.ctx.authPinHash_('6402'), at: Date.now(), until: Date.now() + 36e5, misses: 0 });
  w3.ctx.authEndSession_ = () => {}; w3.ctx.authClearThrottle_ = () => {};
  const t3 = w3.t(); m.newReset = [!/6402/.test(JSON.stringify(w3.props)), !!w3.ctx.authResetUse_(t3, t3.rows.find(x => x.person_id === 'P-S'), '6402', false), w3.signIn('P-S', '6402')];
  m.src = require('fs').readFileSync(require('path').join(__dirname, '../backend/post-signin.gs'), 'utf8');
  m.resetAfter = [HASH.test(w2.row('P-R').pin), w2.signIn('P-R', '7351')];

  const checks = [
    ['hashPins hashes every plain PIN it can read for sure; a 4+ digit number cell waits for its sign-in', m => HASH.test(m.cells[0]) && HASH.test(m.cells[1]) && HASH.test(m.cells[2]) && m.cells[3] === 4826 && m.first.hashed === 3 && m.first.leftForSignIn === 1],
    ['the backup of the plain cells is written first, off the sheet', m => /P-A/.test(m.backup) && /4826/.test(m.backup) && /n372/.test(m.backup)],
    ['a re-run changes nothing', m => m.again.hashed === 0 && JSON.stringify(m.cells) === JSON.stringify(m.cellsAgain)],
    ['nobody is locked out: four digits, an old longer PIN (whole or its four), a number cell (lost zero, or four digits)', m => m.in.every(Boolean)],
    ['a wrong, empty or hash-as-PIN guess fails; no PIN, no sign-in', m => m.wrong.every(x => x === false)],
    ['the number cell is hashed at its sign-in', m => m.dHashedAtSignIn],
    ['a changed PIN is stored hashed and replaces the old', m => m.set[0] && m.set[1] && !m.set[2]],
    ['a new account\'s PIN is stored hashed', m => HASH.test(m.reg)],
    ['Show PIN never shows a hash', m => m.show && !m.show.pin && /shown to nobody/.test(m.show.said || '')],
    ['a person\'s backed-up PIN goes at their first sign-in against the hash; the backup goes whole once empty', m => !/P-A/.test(m.afterA) && /P-B/.test(m.afterA) && m.backupGone],
    ['a forgotten-PIN reset holds only the hash, issues a fresh PIN each time, and lands', m => m.newReset.every(Boolean) && /hash: authPinHash_\(fresh\)/.test(m.src) && !/pin: fresh, at:/.test(m.src)],
    ['a forgotten-PIN reset lands hashed and signs in', m => m.reset && m.resetAfter.every(Boolean)],
  ];
  return checks.filter(([, f]) => { try { return !f(m); } catch (e) { return true; } }).map(([s]) => s);
}

main(module, () => {
  const bad = find();
  console.log('pin-hash: ' + bad.length + ' broken' + (bad.length ? ': ' + bad.join(' | ') : ''));
  report('pin-hash', bad, 'PIN rule(s) broken');
});
// @check (tools/check.js runs it in CI)
