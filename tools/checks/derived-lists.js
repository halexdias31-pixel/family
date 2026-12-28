/* @family. — tools/checks/derived-lists.js SAID ONCE, WORKED OUT, NEVER TYPED (owner, 25 Dec; docs/arbitrary-audit.md items 12, 13, 15, 16):
   schema.json lists.age and lists.currency are filled by tools/lib/derived-lists.js (from laws.majority and the school years; from
   settings.json currency), never typed arrays; types.money names no currency of its own; no currency code is typed in js/ or backend/;
   settings.json types no days of the week (the build takes them from Intl); and js/learn.js, the one card path for every subject, names
   no subject in a function. A rule of tools/ci.js. */
'use strict';
const ST = require('../lib/schema-text.js');
function run(read, tracked, plant) {
  const t = f => (plant && plant.file === f ? plant.edit(read(f)) : read(f)), out = [];
  const S = JSON.parse(t('data/settings/schema.json')), ST = JSON.parse(t('data/settings/settings.json'));
  ['age', 'currency'].forEach(k => { const L = S.lists[k]; if (!L || L.source !== 'derived:' + k) out.push('schema.json lists.' + k + ' is typed, not derived (should: { "source": "derived:' + k + '" })'); });
  try { const D = require('../lib/derived-lists.js'), a = D.age(ST);
    if (+a[0] < 1 || a[a.length - 1] !== D.ADULT || +a[a.length - 2] !== ST.laws.value.majority.age) out.push('the derived ages do not run from school age to the age of majority: ' + a.join(','));
    if (D.currency(ST)[0] !== ST.currency.value) out.push('the derived currency is not settings.json currency'); } catch (e) { out.push('the derived lists fail: ' + e.message); }
  if (S.types.money && 'currency' in S.types.money) out.push('schema.json types.money keeps a currency of its own (said once: settings.json currency)');
  if ('days' in ST) out.push('settings.json types the days of the week (should: the build takes them from Intl, tools/lib/derived-lists.js days)');
  const code = String(ST.currency.value), files = (tracked || []).concat(plant && plant.file && !/\.json$/.test(plant.file) ? [plant.file] : []).filter(f => /^(js\/[^/]+\.js|backend\/[^/]+\.gs)$/.test(f));
  [...new Set(files)].forEach(f => { let s; try { s = t(f); } catch (e) { return; } if (new RegExp("['\"]" + code + "['\"]").test(require('../ssot-audit.js').stripComments(s))) out.push(f + ' types the currency code ' + code + ' (should: SHARED_SETTINGS.currency)'); });
  const subj = [...new Set(Object.keys(ST.subjectsRegister.value.subjects).map(s => s.split(' ').pop()).filter(w => w.length > 4).concat('Maths'))];
  const named = (t('js/learn.js').match(/\bfunction (\w+)|\bconst (\w+) = /g) || []).map(x => x.replace(/^(function|const) /, '').replace(/ = $/, '')).filter(n => subj.some(w => n.includes(w)));
  if (named.length) out.push('js/learn.js names a subject in ' + named.join(', ') + ' (should: a name for what it does)');
  return out;
}
const tracked = () => require('child_process').execSync('git ls-files', { cwd: require('path').join(__dirname, '../..') }).toString().split('\n').filter(Boolean);
module.exports = { run: (read, tr, plant) => run(read, tr || tracked(), plant),
  breaks: [{ what: 'a typed age list', file: 'data/settings/schema.json', edit: s => ST.edit(s, j => { j.lists.age = ['4', '5', 'Adults']; }) },
    { what: 'a second currency list', file: 'data/settings/schema.json', edit: s => ST.edit(s, j => { j.lists.currency = ['GBP']; }) },
    { what: 'a currency on money', file: 'data/settings/schema.json', edit: s => ST.edit(s, j => { const m = Object.values(j.types || {}).find(t => t && t.base === 'number' && t.step === 0.01); m.currency = 'GBP'; }) },
    { what: 'typed days back', file: 'data/settings/settings.json', edit: s => JSON.stringify(Object.assign(JSON.parse(s), { days: { value: [['m', 'Monday']] } })) },
    { what: 'a typed currency code', file: 'backend/print-post.gs', edit: s => s.replace('|| SHARED_SETTINGS.currency }', "|| 'GBP' }") },
    { what: 'a subject in a card-path name', file: 'js/learn.js', edit: s => s.replace(/learnKeypad_/g, 'learnMathsAid_') }],
  fail: 'a list or fact that can be worked out is typed (ages, currency, days) or a subject is named in the card path',
  pass: 'ages, currency and days are worked out from their sources; the card path names no subject' };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const o = module.exports.run(R); o.forEach(x => console.error('derived-lists: ' + x)); const caught = module.exports.breaks.map(b => [b.what, module.exports.run(R, null, b).length]);
  caught.filter(c => !c[1]).forEach(c => console.error('derived-lists: break not caught: ' + c[0]));
  console.log('derived-lists: ' + (o.length || caught.some(c => !c[1]) ? 'FAIL' : module.exports.pass)); }
