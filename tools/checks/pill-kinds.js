/* @family. — tools/checks/pill-kinds.js EVERY PILL KIND DRAWN EXISTS (live walk, 26 Dec: Mark scheme on an Edexcel question drew pill_('wait'),
   a kind js/view.js PILL_IS_ never had; pill_ threw and the screen said "Your screen could not load"). Every pill_('<kind>' written in js/ names
   a key of PILL_IS_. A check that stubs pill_ cannot see this; this one reads every file. because: should.now */
'use strict';
function faults(read, tracked, plant) {
  const view = read('js/view.js'), a = view.indexOf('const PILL_IS_ = '), b = view.indexOf('\nconst ', a + 1);
  if (a < 0) return ['js/view.js has no PILL_IS_'];
  const kinds = new Set([...view.slice(a, b).matchAll(/(?:[{,]\s*|\*\/\s*|^\s*)(?:([A-Za-z]\w*)|'([\w-]+)'):\s*\[/gm)].map(m => m[1] || m[2]));
  const out = [];
  tracked.filter(f => /^js\/[\w.-]+\.js$/.test(f) && f !== 'js/settings.js').forEach(f => {
    let t = read(f); if (plant === 'nokind' && f === 'js/view.js') t = t.replace('const schemePart_ = ', "pill_('nonesuch', {});\nconst schemePart_ = ");
    for (const m of t.matchAll(/\bpill_\('([\w-]+)'/g)) if (!kinds.has(m[1])) out.push(f + ' draws pill_(\'' + m[1] + '\'), a kind PILL_IS_ (js/view.js) does not have: it throws when drawn');
  });
  return kinds.size < 10 ? ['PILL_IS_ read as only ' + kinds.size + ' kinds'] : out;
}
module.exports = { fail: 'a pill kind is drawn that PILL_IS_ does not have (the screen fails to load)', pass: 'every pill kind drawn is one PILL_IS_ has',
  run: (read, tracked, b) => faults(read, tracked, b && b.p), breaks: [{ what: 'a pill of a kind that does not exist', p: 'nokind' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const T = require('child_process').execSync('git ls-files js', { cwd: path.join(__dirname, '..', '..') }).toString().split('\n').filter(Boolean);
  const f = faults(R, T); f.forEach(x => console.error('pill-kinds: ' + x)); console.log('pill-kinds: ' + (f.length ? 'FAIL' : module.exports.pass));
  module.exports.breaks.forEach(b => { if (!faults(R, T, b.p).length) { console.error('pill-kinds: plant not caught: ' + b.what); process.exitCode = 1; } });
  process.exit(f.length ? 1 : process.exitCode || 0); }
