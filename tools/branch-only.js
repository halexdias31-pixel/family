#!/usr/bin/env node
/* @family. — tools/branch-only.js BRANCH-ONLY (owner, 3 Dec): how much the code decides that no fact sentence says. The union of: the
   arbitrary scan's hand values (docs/arbitrary.md), because-tags whose fact never says a word of their rule, hand CSS values (a literal
   colour or length on a token, not derived), hand numbers in settings.json, and screen words that are no fact's word. Writes the count
   and the list to docs/branch-only.md. --ci: fails if the count is above the merge-base's (it may only fall).
   because: should.once */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
function count(ROOT) {
  const rd = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return ''; } };
  const ls = d => { try { return execSync('git ls-files ' + d, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split('\n').filter(Boolean); } catch (e) { return walk(ROOT, d); } };
  const out = [], A = JSON.parse(rd('data/settings/axioms.json') || '{}');
  const factText = {}; Object.keys(A).forEach(k => { if (A[k] && A[k].says) factText[k] = A[k].says.toLowerCase(); });
  const all = Object.values(factText).join(' ');
  /* 1. THE ARBITRARY SCAN'S LIST */
  (rd('docs/arbitrary.md').match(/^- .*$/gm) || []).forEach(l => out.push('hand value: ' + l.slice(2, 160)));
  /* 2. A TAG WHOSE FACT SAYS NO WORD OF ITS RULE: the words (5+ letters) of the comment around the tag, against the facts it names */
  ls('js backend tools css').filter(f => /\.(js|gs|css)$/.test(f)).forEach(f => rd(f).split('\n').forEach((l, i) => {
    const m = /because:\s*([\w:-]+(?:\.[\w-]+)?(?:\+[\w:-]+(?:\.[\w-]+)?)*)/.exec(l); if (!m) return;
    const ids = m[1].split('+').map(x => x.split('.')[0]).filter(x => factText[x]); if (!ids.length) return;
    const words = (l.replace(m[0], '').toLowerCase().match(/[a-z]{5,}/g) || []);
    if (words.length && !words.some(w => ids.some(id => factText[id].indexOf(w.slice(0, 5)) !== -1))) out.push('tag: ' + f + ':' + (i + 1) + ' ' + m[1]);
  }));
  /* 3. HAND CSS VALUES: a token set to a literal colour or length, outside the generated scale */
  ls('css').filter(f => /\.css$/.test(f)).forEach(f => rd(f).replace(/\/\* generated:scale[\s\S]*?\n\n/, '').split('\n').forEach((l, i) => {
    if (/^\s*--[\w-]+\s*:\s*[^;]*(#[0-9a-f]{3,8}\b|rgba?\(|\b\d*\.?\d+(px|rem|em|ms|vh|vw)\b)/i.test(l) && !/because/.test(l)) out.push('css: ' + f + ':' + (i + 1) + ' ' + l.trim().slice(0, 80));
  }));
  const SRC = require('./lib/one-settings.js').sources(rd), SOURCED = new Set();
  [SRC, A].forEach(O => Object.keys(O).forEach(k => Object.keys((O[k] && O[k].data) || {}).forEach(g => SOURCED.add(g))));
  /* 4. HAND NUMBERS IN SETTINGS: a number with no `because`/`source` on it or above it, and no `sources` entry beside it */
  ['settings', 'laws', 'brand', 'marking', 'one-place'].map(f => 'data/settings/' + f + '.json').concat(ls('data/settings/kinds').filter(f => /\.json$/.test(f))).forEach(f => {
    let J = null; try { J = JSON.parse(rd(f)); } catch (e) { return; }
    if (SOURCED.has(f)) return; /* the whole file is one source's: a world source's `data`, or a fact's (the keeper's own) */
    (function walkJ(o, p, src) { const sv = o.sources || {}, own = src || !!(o.because || o.source || o._source);
      for (const k in o) { if (k === 'sources') continue; const v = o[k], ok = own || k in sv;
        if (v && typeof v === 'object') walkJ(v, p + '.' + k, ok); else if (typeof v === 'number' && !ok) out.push('setting: ' + f.replace('data/settings/', '') + p + '.' + k + ' = ' + v); } })(J, '', false);
  });
  /* 5. SCREEN WORDS NO FACT SAYS and no thing says of itself (its kind's own words and name, data/settings/kinds*; each policy's own title), read as
     base-words reads the facts: function words skipped, a word's simple forms (-s, -ed, -ing …) counting as the word */
  const BW = require(path.join(ROOT, 'tools/base-words.js')), known = new Set();
  try { BW.check(A).known.forEach(w => known.add(w)); } catch (e) {}
  const OWN = ls('data/settings').filter(f => /^data\/settings\/kinds/.test(f) && /\.json$/.test(f)).map(rd).join(' ').toLowerCase();
  const NAMES = ls('data/settings').filter(f => /^data\/settings\/kinds/.test(f)).map(f => path.basename(f, '.json')).join(' ') + ' ' +
    ls('docs/policies').map(f => (/^# (.*)$/m.exec(rd(f)) || [])[1] || '').join(' ');
  ((all + ' ' + OWN + ' ' + NAMES.toLowerCase()).match(/[a-z][a-z']*/g) || []).forEach(w => known.add(w));
  const W = (JSON.parse(rd('data/settings/words.json') || '{}').words) || {};
  Object.keys(W).filter(k => k[0] !== '_' && typeof W[k] === 'string').forEach(k => {
    if (BW.unknown(W[k].replace(/\{\w+\}/g, ''), known).some(w => w.length > 2)) out.push('word: ' + k);
  });
  return out;
}
function walk(root, d) { return d.split(' ').flatMap(x => { const p = path.join(root, x); return !fs.existsSync(p) ? [] : fs.statSync(p).isDirectory() ? walk(root, fs.readdirSync(p).map(f => x + '/' + f).join(' ')) : [x]; }); }
if (require.main === module) {
  const ROOT = path.join(__dirname, '..');
  /* the scan first, so its list (docs/arbitrary.md) is this tree's, never a stale one */
  execSync('node tools/arbitrary-scan.js', { cwd: ROOT, stdio: 'ignore' });
  const list = count(ROOT);
  const by = {}; list.forEach(l => { const k = l.split(':')[0]; by[k] = (by[k] || 0) + 1; });
  fs.writeFileSync(path.join(ROOT, 'docs/branch-only.md'), '# Branch-only\n\nGENERATED by tools/branch-only.js on each build: what the code decides that no fact sentence says. The count may only fall.\n\n**Count: ' + list.length + '** (' + Object.keys(by).map(k => k + ' ' + by[k]).join(', ') + ')\n\n' + list.map(l => '- ' + l).join('\n') + '\n');
  console.log('branch-only: ' + list.length + ' (' + Object.keys(by).map(k => k + ' ' + by[k]).join(', ') + ') → docs/branch-only.md');
  if (process.argv.includes('--ci')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bo-')), base = execSync('git merge-base HEAD origin/main', { cwd: ROOT }).toString().trim();
    execSync('git archive ' + base + ' js backend tools css data/settings | tar -x -C ' + tmp, { cwd: ROOT }); fs.mkdirSync(path.join(tmp, 'docs'), { recursive: true });
    try { execSync('node tools/arbitrary-scan.js', { cwd: tmp, stdio: 'ignore' }); } catch (e) {}
    const was = count(tmp).length;
    console.log('branch-only: ' + was + ' at the merge-base');
    /* ONE SETTINGS SOURCE (owner, 3 Dec): settings.json, laws.json and kinds/ hold no number without its fact or source. */
    const hard = list.filter(l => /^setting: (settings|laws|kinds\/)/.test(l));
    if (hard.length) { console.error('branch-only: a hand setting with no fact or source:\n  ' + hard.join('\n  ')); process.exit(1); }
    if (list.length > was) { console.error('branch-only: rose from ' + was + ' to ' + list.length + '; say the new choice in a fact or derive it'); process.exit(1); }
  }
}
module.exports = { count };
