#!/usr/bin/env node
/* @family. — tools/fact-shapes.js EVERY RULE IN ONE OF THE LISTED FORMS (owner, 4 Dec). data/settings/axioms.json `_shapes` lists the forms and the one
   meaning of each, in the facts' own words; every sentence of every fact's `says` must start "Every", "No", "When", "There are" or "There is", or hold
   "only when", ", where … is <a place in the keeper's settings>" or a "(that is, …)" definition. Each sentence must also lead somewhere: its part (or
   its fact, or a word it defines) is cited by a because: tag in js/, css/, backend/ or tools/ (the derivation), else it fails. --prove plants a
   sentence in no form, and a part no tag cites, and must catch both. because: should.oneway (every rule said so any reader knows the same thing) */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const FORM = [/^(Every|No|When|There are|There is) /, /\bonly when\b/, /, where (that|the) [a-z ]+ is [\w/.:-]+\.?$/, /\(that is, /];
const sentences = s => String(s).split(/(?<=\.)\s+(?=[A-Z])/).filter(Boolean);
const facts = A => Object.keys(A).filter(k => k[0] !== '_' && k !== 'base' && k !== 'senses');
function faults(A, tags) {
  const out = [], words = require('./base-words.js');
  const { known, defines } = words.check(A);
  if (!A._shapes) out.push('axioms.json has no _shapes');
  else words.unknown(A._shapes.replace(/"[^"]*"/g, ' ').replace(/\S+\.js/g, ' ').replace(/\b[A-Z]\b/g, ' '), known).forEach(w => out.push('_shapes uses "' + w + '", not base or defined'));
  facts(A).forEach(f => {
    const says = String(A[f].says || ''), parts = Object.entries(A[f].parts || {}).map(([p, at]) => [p, says.indexOf(at)]).sort((a, b) => a[1] - b[1]);
    let at = 0;
    sentences(says).forEach(t => {
      const i = says.indexOf(t, at); at = i + t.length;
      if (!FORM.some(r => r.test(t))) out.push(f + ': a rule in no listed form: "' + t.slice(0, 90) + '"');
      const ps = parts.filter(([, j]) => j <= i + t.length), id = ps.length ? f + '.' + ps[ps.length - 1][0] : f;
      const own = Object.keys(defines).filter(w => defines[w] === f && new RegExp('\\b' + w + ' \\(that is', 'i').test(t)).map(w => 'word:' + w);
      if (![id].concat(own).some(x => tags.has(x))) out.push(id + ': no because: tag derives from "' + t.slice(0, 70) + '"');
    });
  });
  return out;
}
function tags() {
  const set = new Set();
  execSync('git ls-files js css backend tools', { cwd: ROOT }).toString().trim().split('\n').filter(f => /\.(js|gs|css|html)$/.test(f)).forEach(f => {
    (fs.readFileSync(path.join(ROOT, f), 'utf8').match(/because:\s*[\w:.-]+(?:\+[\w:.-]+)*/g) || []).forEach(m => m.replace(/because:\s*/, '').split('+').forEach(id => set.add(id.replace(/[.,;]+$/, ''))));
  });
  return set;
}
if (require.main === module) {
  const A = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/axioms.json'), 'utf8')), T = tags();
  if (process.argv.includes('--prove')) {
    const c = JSON.parse(JSON.stringify(A)); c.world.says += ' Some things are blue.';
    const d = JSON.parse(JSON.stringify(A)); d.site.parts.zz = 'No sound is made'; 
    const miss = [[c, 'no listed form'], [d, 'site.zz']].filter(([a, w]) => !faults(a, T).some(l => l.includes(w)));
    if (miss.length) { console.error('fact-shapes --prove: missed ' + miss.map(m => m[1]).join(', ')); process.exit(1); }
  }
  const bad = faults(A, T);
  bad.forEach(l => console.error('fact-shapes: ' + l));
  console.log('fact-shapes: ' + facts(A).reduce((n, f) => n + sentences(A[f].says).length, 0) + ' rules, ' + bad.length + ' problem(s)');
  if (bad.length) process.exit(1);
}
module.exports = { faults };
// @check --prove (tools/check.js runs it in CI)
