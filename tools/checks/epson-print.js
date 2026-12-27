/* @family. — tools/checks/epson-print.js PRINT ON THE OWNER'S EPSON (owner, 26 Dec): backend/epson-print.gs epsonAnswer_, run in the backend
   (tools/lib/backend-vm.js) with MailApp and the Script Properties stood in: a signed-in account that is not the owner is refused and nothing
   is mailed; the owner's print goes to the address held in EPSON_PRINT_EMAIL alone; with none, it says to add one. And no Email Print address
   (an address at Epson's print domain) is written anywhere in the repository. Planted: a non-owner can print; an address written in code. because: owner+should.private */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const ADDR = /[\w.+-]+@print\.epson\.com/i;
const PROP = 'madeup-printer' + '@example.invalid';
function back(src, prop) {
  const sent = [], props = { EPSON_PRINT_EMAIL: prop };
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {}, google: {
    MailApp: { sendEmail: o => { sent.push(o); }, getRemainingDailyQuota: () => 100 },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: () => {} }) },
    Utilities: { newBlob: (b, t, n) => ({ b, t, n }), base64Decode: s => s } } });
  B.$('SHARED_SETTINGS.mail = Object.assign({}, SHARED_SETTINGS.mail, { send: true })');
  const f = B.$('epsonAnswer_'), out = [];
  const kid = f({ png: 'AAAA', words: 'A card' }, { row: { person_id: 'P-K' }, id: 'P-K', site: false });
  if (!kid || !kid.error || sent.length) out.push('an account that is not the owner can print on the owner\'s Epson');
  sent.length = 0;
  const own = f({ png: 'AAAA', words: 'A card' }, { row: { person_id: 'P-O' }, id: 'P-O', site: true });
  if (prop) { if (!own || own.error || sent.length !== 1 || sent[0].to !== prop || !(sent[0].attachments || []).length) out.push('the owner\'s print does not go, with its attachment, to EPSON_PRINT_EMAIL alone: ' + JSON.stringify(own)); }
  else if (!own || !/EPSON_PRINT_EMAIL/.test(own.error || '') || sent.length) out.push('with no EPSON_PRINT_EMAIL the owner is not told to add one: ' + JSON.stringify(own));
  return out;
}
const tracked = () => { const out = {}; const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach(e => {
  const p = d ? d + '/' + e.name : e.name; if (/^(\.git|node_modules)$/.test(e.name)) return;
  if (e.isDirectory()) walk(p); else if (/\.(gs|js|json|html|md|css|yml)$/.test(e.name) && fs.statSync(path.join(ROOT, p)).size < 4e6) out[p] = fs.readFileSync(path.join(ROOT, p), 'utf8'); });
  ['backend', 'js', 'data', 'tools', 'docs', '.github'].forEach(walk); return out; };
function faults(p) {
  const files = tracked(); if (p && p.add) Object.keys(p.add).forEach(f => { files[f] = (files[f] || '') + '\n' + p.add[f]; });
  const out = Object.keys(files).filter(f => ADDR.test(files[f])).map(f => f + ': an Email Print address is written in the repository (it belongs in the Script Property EPSON_PRINT_EMAIL)');
  const src = p && p.src ? p.src() : null;
  return out.concat(back(src, PROP), back(src, ''));
}
const EP = () => fs.readFileSync(path.join(ROOT, 'backend', 'epson-print.gs'), 'utf8');
const BREAKS = [
  { what: 'a non-owner can print', src: () => ({ 'epson-print.gs': EP().replace("  if (!v.site) return { error: text_('err-not-authorised'), why: 'owner' };\n", '') }) },
  { what: 'an address written in code', add: { 'backend/epson-print.gs': "const EPSON_AT_ = 'abc123" + '@print.' + "epson.com';" } }];
module.exports = { fail: 'someone but the owner can print on his Epson, or its address is in the repository', pass: 'the owner alone prints on his Epson, to the address in Script Properties only',
  run: (text, tr, p) => faults(p), breaks: BREAKS };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('epson-print: ' + x));
  const missed = BREAKS.filter(b => !faults(b).length); missed.forEach(b => console.error('epson-print: planted break not caught: ' + b.what));
  console.log('epson-print: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0);
}
