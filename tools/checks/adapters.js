/* @family. — tools/checks/adapters.js THE SERVICE ADAPTERS ARE OFF UNTIL THEIR KEYS ARE SET (owner, 26 Dec; backend/adapters.gs). Run in the
   backend (tools/lib/backend-vm.js), the network stood in (nothing leaves this process): each of pay, text, print3d and supplier with its keys
   missing, or PASTE_HERE, says "Add X in Script Properties" and fetches nothing; text, print3d and supplier refuse an account that is not the
   owner and fetch nothing; the keys job makes PASTE_HERE only where a property is missing. And no Stripe, Twilio or other live key is written
   in the repository's code. Made-up values only. Planted: a key written in code; a non-owner able to send. because: owner+should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const KEY = /\b(sk|rk)_(live|test)_[0-9A-Za-z]{10,}|\bAC[0-9a-f]{32}\b/;
function back(src, props) {
  const calls = [];
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {}, google: {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    UrlFetchApp: { fetch: (u, o) => { calls.push(u); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ url: 'https://pay.invalid/x', sid: 'SM1', modelId: 'M1', total: 1 }) }; } },
    Utilities: { base64Encode: s => Buffer.from(String(s)).toString('base64') },
    DriveApp: { getFileById: () => ({ getBlob: () => ({}) }) } } });
  B.$('SHARED_SETTINGS.textsOn = true;'); /* the switch on (owner, 27 Dec: off for now; tools/checks/texts-off.js holds it off): the keys are what is tested here */
  B.$(`quotaUse_ = () => {}; taskRows_ = () => [{ id: 'T1', data: { title: 'Lesson', price: 20, when: '2026-12-30T10:00', people: ['P-K'] } }]; taskMaySee_ = () => true;
    findPerson = () => ({ person_id: 'P-K', phone: '07700900000' });`);
  return { B, calls };
}
function faults(p) {
  const out = [], src = p && p.src ? p.src() : null;
  const files = []; const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach(e => { const f = d + '/' + e.name;
    if (e.isDirectory()) walk(f); else if (/\.(gs|js|json)$/.test(e.name)) files.push(f); }); ['backend', 'js'].forEach(walk);
  const text = f => (src && src[path.basename(f)] && f.startsWith('backend/')) ? src[path.basename(f)] : fs.readFileSync(path.join(ROOT, f), 'utf8');
  files.forEach(f => { if (KEY.test(text(f))) out.push(f + ': a Stripe or Twilio key is written in the code (it belongs in Script Properties)'); });
  const owner = { row: { person_id: 'P-O' }, id: 'P-O', site: true }, kid = { row: { person_id: 'P-K' }, id: 'P-K', site: false };
  const body = { back: 'https://example.invalid/', id: 'T1', who: 'P-K', file: 'f'.repeat(24), lines: [{ sku: 'K1', quantity: 2 }] };
  const KEYS = back(src, {}).B.$('ADAPT_.keys'), FN = { pay: 'payAnswer_', text: 'textAnswer_', print3d: 'print3dAnswer_', supplier: 'supplierAnswer_' };
  const MODES = {}; Object.keys(FN).forEach(m => { MODES[m] = [FN[m], KEYS[m] || []]; if (!(KEYS[m] || []).length) out.push(m + ' names no key'); });
  const FULL = { STRIPE_KEY: 'sk_' + 'test_madeup', TWILIO_SID: 'AC' + '0'.repeat(32), TWILIO_TOKEN: 'madeup', TWILIO_FROM: 'Family',
    CRAFTCLOUD_KEY: 'madeup', SUPPLIER_API: 'https://supplier.invalid', SUPPLIER_KEY: 'madeup' };
  Object.keys(MODES).forEach(m => { const [fn, keys] = MODES[m];
    keys.forEach(k => [null, 'PASTE_HERE'].forEach(val => { const props = Object.assign({}, FULL); if (val) props[k] = val; else delete props[k];
      const s = back(src, props); let r; try { r = s.B.$(fn)(body, owner); } catch (e) { r = { threw: e.message }; }
      if (!r || !/^Add \w+ in Script Properties\.$/.test(r.error || '') || s.calls.length) out.push(m + ' with ' + k + ' ' + (val || 'missing') + ' is not off: ' + JSON.stringify(r)); }));
    const s = back(src, Object.assign({}, FULL)); let r; try { r = s.B.$(fn)(body, owner); } catch (e) { r = { threw: e.message }; }
    if (!r || r.error || !s.calls.length) out.push(m + ' with every key set does not ask its service: ' + JSON.stringify(r));
    if (m !== 'pay') { const n = back(src, Object.assign({}, FULL)); let q; try { q = n.B.$(fn)(body, kid); } catch (e) { q = { threw: e.message }; }
      if (!q || !q.error || n.calls.length) out.push(m + ': an account that is not the owner can use it'); } });
  const props = { STRIPE_KEY: 'kept' }, s = back(src, props); s.B.$('akMake_')();
  if (props.STRIPE_KEY !== 'kept' || props.TWILIO_SID !== 'PASTE_HERE' || props.SUPPLIER_API !== 'PASTE_HERE') out.push('the keys job overwrote a value or left one missing');
  return out;
}
const AD = () => fs.readFileSync(path.join(ROOT, 'backend', 'adapters.gs'), 'utf8');
const BREAKS = [
  { what: 'a key written in code', src: () => ({ 'adapters.gs': AD() + "\nconst STRIPE_OWN_ = 'sk_" + "live_abcdefghijklmnop';" }) },
  { what: 'a non-owner able to send', src: () => ({ 'adapters.gs': AD().replace("!v.site ? { error: text_('err-not-authorised'), why: 'owner' } : null", 'null') }) }];
module.exports = { fail: 'a service adapter runs without its key, lets someone but the owner send, or a key is in the code', pass: 'the service adapters are off until their keys are set, and the owner\'s alone',
  run: (t, tr, p) => faults(p), breaks: BREAKS };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('adapters: ' + x));
  const missed = BREAKS.filter(b => !faults(b).length); missed.forEach(b => console.error('adapters: planted break not caught: ' + b.what));
  console.log('adapters: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0);
}
