/* @family. — tools/checks/lang-engine.js ONE READING ENGINE, EACH LANGUAGE DATA ONLY (owner, 30 Dec). Every row of settings.json
   readingLanguages names a code (its `phonics` settings key, with links) and texts and records that exist; no tools/lib file but
   tools/lib/lang-engine.js compiles a copy of the engine; and every language's start in data/web ("Spoken <language> is made of its
   sounds.") is read from its source (its dictionary's sounds), not given. Planted: a row whose code is missing; a second engine copy; a
   language's start made a given. because: owner */
'use strict';
const WC = require('../lib/web-core.js'), START = require('../lib/lang-sources.js').LANG;
function run(read, tracked, plant) {
  const S = JSON.parse(read('data/settings/settings.json')), rows = JSON.parse(JSON.stringify(S.readingLanguages.value)), out = [];
  if (plant && plant.p === 'code') Object.values(rows)[0].phonics = 'noSuchPhonics';
  Object.entries(rows).forEach(([c, r]) => {
    if (!S[r.phonics] || !(S[r.phonics].value || {}).links) out.push('readingLanguages ' + c + ': no code ' + r.phonics);
    if (!tracked.some(f => f.startsWith(r.texts + '/'))) out.push('readingLanguages ' + c + ': no texts in ' + r.texts);
    if (!tracked.includes(r.records)) out.push('readingLanguages ' + c + ': no records ' + r.records); });
  /* EVERY SOUND OF A LANGUAGE'S CODE IS ONE ITS RECORDS HOLD, through the engine's one IPA (ipaOne): never a variant spelling of a sound
     (ɡ for g, ʁ for the rr sound) left unmatched, nor a sound no dictionary records */
  const one = require('../lib/english-derive.js').ipaOne;
  Object.entries(rows).forEach(([c, r]) => { if (!S[r.phonics] || !tracked.includes(r.records)) return; const links = Object.assign({}, S[r.phonics].value.links);
    if (plant && plant.p === 'sound') links['§'] = 'θ';
    const ipa = one(Object.values(JSON.parse(read(r.records)).words).map(w => (w.sounds || []).join(' ')).join(' '));
    [...new Set(Object.values(links))].filter(s => !ipa.includes(one(s))).forEach(s => out.push('readingLanguages ' + c + ': its code\'s sound /' + s + '/ is in none of its records')); });
  const libs = tracked.filter(f => /^tools\/lib\/[^/]+\.js$/.test(f) && f !== 'tools/lib/lang-engine.js').map(f => [f, read(f)]);
  if (plant && plant.p === 'copy') libs.push(['tools/lib/spanish-derive.js', "m._compile(fs.readFileSync(path.join(__dirname, 'english-derive.js'), 'utf8'), file);"]);
  libs.forEach(([f, t]) => { if (/_compile\(/.test(t) && /english-derive/.test(t)) out.push(f + ': a second copy of the reading engine (use tools/lib/lang-engine.js)'); });
  const steps = WC.load(read, tracked.filter(f => /^data\/web\/[^/]+\.json$/.test(f))).map(s => Object.assign({}, s));
  if (plant && plant.p === 'given') { const s = steps.find(x => START.test(WC.norm(x.claim))); if (s) s.rule = 'given'; }
  const starts = steps.filter(s => START.test(WC.norm(s.claim)));
  if (starts.length < 2) out.push('fewer than two languages have a start in data/web');
  starts.forEach(s => { if (!/^read from its source: /.test(s.rule)) out.push(s.file + ': ' + JSON.stringify(WC.norm(s.claim)) + ' is ' + JSON.stringify(s.rule) + ', not read from its source'); });
  return out;
}
module.exports = { run, fail: 'a language is not data on the one reading engine, or its start is a given', pass: 'one reading engine; each language a row of data, its start read from its dictionary\'s sounds',
  breaks: [{ what: 'a row whose code is missing', p: 'code' }, { what: 'a second copy of the engine', p: 'copy' }, { what: 'a language\'s start made a given', p: 'given' }, { what: 'a code sound no record holds', p: 'sound' }] };
