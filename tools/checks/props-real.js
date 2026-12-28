/* @family. — tools/checks/props-real.js ONLY REAL KEYS ON THE SETTINGS PAGE (owner, 28 Dec: Script Properties past 50 made Project Settings
   read-only). backend/props.gs run with Google stubbed, two stores: every finished job marked in Script Properties as the old version left them,
   plus real keys; after the first scriptProps_() the Script store holds the real keys alone, jobsDone_ still sees every job done (nothing
   re-runs), and a new mark is written to User Properties. And no backend file but props.gs (and the counts of the page itself) asks
   PropertiesService for Script Properties directly. Planted: a mark written to Script Properties; the move leaving a mark behind; a raw
   Script Properties read in a backend file. because: owner+should.once */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
const RAW_OK = ['props.gs', 'access-job-sessionsOut28Dec.gs'];
function faults(plant) {
  const out = [], mk = () => { const s = {}; return { s, getProperty: k => (k in s ? s[k] : null), getProperties: () => Object.assign({}, s), getKeys: () => Object.keys(s),
    setProperty: (k, v) => { s[k] = String(v); }, setProperties: (o, only) => { if (only) Object.keys(s).forEach(k => { delete s[k]; }); Object.keys(o).forEach(k => { s[k] = String(o[k]); }); }, deleteProperty: k => { delete s[k]; } }; };
  const SP = mk(), UP = mk();
  const google = { PropertiesService: { getScriptProperties: () => SP, getUserProperties: () => UP }, LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) } };
  const B = require('../lib/backend-vm.js').load({ at: true, google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.code) $(plant.code);
  const ids = JSON.parse($('return JSON.stringify(MIGRATIONS.map(m => m.id));'));
  ids.forEach(id => { SP.s['MIGRATED_' + id] = '2026-12-01'; SP.s['PROVEN_' + id] = '2026-12-01'; SP.s['VERIFIED_' + id] = '2026-12-01'; });
  Object.assign(SP.s, { 'SUBS_AT:P-1': '1', GEN_KEYS_H_0: 'h', SEEN_backup_x: '2026-12-01', LEDGER_ID: 'made-up', STRIPE_KEY: 'PASTE_HERE', AUTH_PEPPER: 'made-up' });
  const done = JSON.parse($('PROPS_FACADE_ = null; return JSON.stringify(jobsDone_());'));
  if (!done || (done.pending || []).length) out.push('after the move jobsDone_ finds job(s) not done (they would run again): ' + ((done && done.pending) || []).slice(0, 3).join(', '));
  const real = new Set(JSON.parse($('return JSON.stringify(' + JSON.stringify(Object.keys(SP.s)) + '.filter(k => PROPS_REAL_RE.test(k)));'))), left = Object.keys(SP.s).filter(k => !real.has(k)); /* (the rule read from props.gs itself) */
  if (left.length) out.push('the move left ' + left.length + ' bookkeeping key(s) in Script Properties, e.g. ' + left[0]);
  if (SP.s.LEDGER_ID !== 'made-up' || SP.s.STRIPE_KEY !== 'PASTE_HERE') out.push('a real key left Script Properties');
  $("scriptProps_().setProperty('MIGRATED_new-job', 'x');");
  if ('MIGRATED_new-job' in SP.s) out.push('a new job mark was written to Script Properties');
  if ($("return scriptProps_().getProperty('MIGRATED_new-job');") !== 'x') out.push('a new job mark does not read back');
  const dir = path.join(ROOT, 'backend'), files = (plant && plant.files) || Object.fromEntries(fs.readdirSync(dir).filter(f => /\.gs$/.test(f)).map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
  Object.keys(files).filter(f => RAW_OK.indexOf(f) === -1 && /PropertiesService\.getScriptProperties\(\)/.test(files[f])).forEach(f => out.push('backend/' + f + ' reads Script Properties directly (use scriptProps_())'));
  return out;
}
const withRaw = () => { const dir = path.join(ROOT, 'backend'), o = Object.fromEntries(fs.readdirSync(dir).filter(f => /\.gs$/.test(f)).map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')])); o['setup.gs'] += '\nfunction x_() { return PropertiesService.getScriptProperties(); }'; return o; };
module.exports = { run: (t, tr, plant) => faults(plant),
  fail: 'bookkeeping fills Script Properties again, or its move loses a finished job', pass: 'Script Properties hold real keys alone; every finished job still seen',
  breaks: [{ what: 'a mark written to Script Properties', code: 'propsReal_ = () => true;' },
    { what: 'the move leaves a mark behind', code: "const __s = propsSplit_; propsSplit_ = a => { const o = __s(a); const k = Object.keys(o.move).find(x => /^PROVEN_/.test(x)); if (k) { o.keep[k] = o.move[k]; delete o.move[k]; } return o; };" },
    { what: 'a raw Script Properties read', files: withRaw() }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('props-real: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('props-real: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('props-real: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
