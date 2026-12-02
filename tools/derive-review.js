#!/usr/bin/env node
/* @family. — tools/derive-review.js THE PRE-MERGE DERIVATION REVIEW (owner, 1 Dec): mechanical, no AI. Every line a PR adds to js/, backend/,
   css/ or data/settings/ is read, and each new literal that decides something is listed: a string shown to users (has a space or a capital
   word), a number other than an identity of its operation (0 additive, 1 multiplicative, -1 a sort direction), an array literal of two or more items, and a sort comparator. Each passes only when it is
     a token        css var(--…) or a line of css/010-tokens.css;
     a words key    the string is a key of data/settings/words.json, or the line reads text_(…);
     a setting      the line reads SETTINGS / settings / facts / brand, or is in a data/settings file next to a "because" key, or its key is in its block's `sources` (a world:* id) or `needs` (owner);
     a reference    the line, or one of the three above it, carries `because: <brute fact id>[+<id>]` (data/settings/axioms.json, or world:<source> in sources.json). Nothing else escapes (no `// base:`).
   Fails listing the rest. Runs on pull requests (checks.yml), against the merge-base with origin/main.
   because: word:derive (least work: code does it, not a person) */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const sh = c => execSync(c, { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
const words = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/words.json'), 'utf8')).words || {}));
const axioms = require('./because.js').brute(...['axioms', 'sources'].map(n => JSON.parse(fs.readFileSync(path.join(ROOT, `data/settings/${n}.json`), 'utf8'))));
const tagged = l => { const m = l.match(/because:\s*([\w:+-]+)/); return !!(m && m[1].split('+').every(id => axioms.has(id))); };
const SETTING = /\b(SETTINGS|settings|facts|brand|SHARED_SETTINGS|text_)\b|var\(--/;

function review(base) {
  const files = sh(`git diff --name-only --diff-filter=AM ${base} HEAD -- js backend css data/settings`).trim().split('\n')
    .filter(f => /\.(js|gs|css|json)$/.test(f) && !/(^|\/)(words|axioms|sources)\.json$/.test(f));
  const out = [];
  /* A LINE MOVED AS IT STANDS (a file split in pieces) is not new: it was reviewed where it stood. Every line the diff takes out, trimmed. because: word:derive (least work: time spent on work that helps nobody is taken from what should asks) */
  const removed = new Set(sh(`git diff -U0 ${base} HEAD -- js backend css data/settings`).split('\n')
    .filter(d => d.startsWith('-') && !d.startsWith('---')).map(d => d.slice(1).trim()).filter(Boolean));
  for (const f of files) {
    if (!fs.existsSync(path.join(ROOT, f))) continue;
    /* a GENERATED file's decisions are its generator's, reviewed there (as tools/arbitrary-scan.js) */
    if (/GENERATED/.test(fs.readFileSync(path.join(ROOT, f), 'utf8').slice(0, 600))) continue;
    const L = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n'), added = new Set();
    let n = 0;
    sh(`git diff -U0 ${base} HEAD -- "${f}"`).split('\n').forEach(d => {
      const h = d.match(/^@@ -\S+ \+(\d+)/); if (h) { n = +h[1]; return; }
      if (d.startsWith('+') && !d.startsWith('+++')) added.add(n++);
    });
    const css = /\.css$/.test(f), json = /\.json$/.test(f);
    if (/010-tokens\.css$/.test(f)) continue;
    for (const ln of added) {
      const raw = L[ln - 1] || '', i = ln - 1;
      const t = raw.trim(); if (!t || /^(\/\/|\/?\*)/.test(t) || removed.has(t)) continue;
      if ([raw, L[i - 1] || '', L[i - 2] || '', L[i - 3] || ''].some(tagged)) continue;
      if (json && L.slice(Math.max(0, i - 3), i + 4).some(l => /"because"\s*:/.test(l))) continue;
      /* a key its block's `sources` names with a world:* id, or its `needs` gives to the owner (tools/arbitrary-scan.js still counts a need) */
      const jk = json && /^\s*"([^"]+)"\s*:\s*-?\d/.exec(raw);
      if (jk && new RegExp('"' + jk[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"\\s*:\\s*"(world:[\\w-]+|owner)\\b').test(L.join('\n'))) continue;
      const code = raw.replace(/\/\/.*$/, ''), at = `${f}:${ln}`, hit = [];
      if (!SETTING.test(code)) {
        const strs = (code.match(/(['"`])((?:\\.|(?!\1).)*)\1/g) || []).map(s => s.slice(1, -1));
        strs.filter(s => !words.has(s) && !/^[\w.\/#:-]*$/.test(s) && /[A-Za-z]{2}/.test(s) && (/\s/.test(s) || /\b[A-Z][a-z]/.test(s)) && !/[{}()<>=;$]/.test(s) && !s.split(/\s+/).every(w => /^[a-z0-9]+(-[a-z0-9]+)+$/.test(w)))
          .forEach(s => hit.push(`string "${s.slice(0, 40)}"`));
        const bare = code.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""');
        (bare.match(/(?<![\w.#-])-?\d+(?:\.\d+)?(?:px|rem|em|ch|vw|vh|%|ms|s)?(?![\w.])/g) || [])
          .filter(x => !/^(0|1|-1)$/.test(x)).forEach(x => hit.push(`number ${x}`));
        if (!css && /\[\s*[^\]\s,][^\]]*,[^\]]*\]/.test(bare) && !/\[\s*\w+\s*,\s*\w+\s*\]\s*=/.test(bare)) hit.push('array literal');
      }
      if (/\.sort\(\s*\(?\s*\w*\s*,/.test(code)) hit.push('sort comparator');
      if (hit.length) out.push(`${at}  ${[...new Set(hit)].join('; ')}  | ${t.slice(0, 90)}`);
    }
  }
  return out;
}
if (require.main === module) {
  const base = process.argv[2] || sh('git merge-base HEAD origin/main').trim(), out = review(base);
  out.forEach(l => console.log(l));
  console.log(`derive-review: ${out.length} new literal(s) or comparator(s) with no token, words key, setting or because`);
  process.exit(out.length ? 1 : 0);
}
module.exports = { review };
