#!/usr/bin/env node
/* @family. — tools/build-stamp.js THE DEPLOY'S STAMP IS WHAT THE FILES SAY (750). tools/build.js runs it last. */
/* Hashes every file the site asks for with `?t=` (js/, style.css, fonts/, data/) and writes the first 12 hex */
/* into index.html's `BUILD_STAMP`, so `LOAD` moves when a deploy changes a file and at no other time. The bundles are written before it (build.js), so it hashes what is served. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const HTML = path.join(ROOT, 'index.html');
/* WHAT `?t=` IS PUT ON: index.html's scripts and stylesheet, and every `deployStamp_()` fetch (check-cache holds those to data/, tools/, js/). */
const SERVED = ['js/', 'bundle/', 'style.css', 'style.min.css', 'fonts/', 'data/'];
/* THE CHECKS ARE NEVER SERVED TO A PHONE, so editing one must not make every phone download the app again. */
const NOT = f => /^js\/check[-.]/.test(f);
/* BUILT ON DEPLOY, NOT IN GIT (.gitignore): hashed all the same, since they are what is served. */
const BUILT = ['bundle/', 'style.css', 'style.min.css', 'js/kinds.js', 'data/settings/kinds.schema.json'];

function files() {
  let out;
  try {
    out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...SERVED], { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
    out += execFileSync('git', ['ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--', ...BUILT], { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
  } catch (e) { throw new Error('build-stamp: git ls-files failed — cannot list the served files: ' + e.message); }
  return [...new Set(out.split('\0').filter(Boolean))].filter(f => !NOT(f) && fs.existsSync(path.join(ROOT, f))).sort();
}

/* EACH BUNDLE SAYS WHICH STAMP IT IS (owner, 30 Nov: a deploy sat stale for ten minutes): GitHub Pages can serve the new index.html while
   its edge still has the old bundle, and caches that old body under the new `?t=` for max-age. The bundle's last line names its stamp;
   index.html's staleBundle_ reloads with a fresh `?t=` when they differ. The line is left out of the hash, so the stamp is still the files'. */
const SEAL = /\n;window\.BUNDLE_STAMP='[0-9a-f]*';[^\n]*\n?$/;
const unseal_ = (buf, f) => (/^bundle\/.*\.js$/.test(f) ? Buffer.from(buf.toString('utf8').replace(SEAL, '')) : buf);
function seal_(now) {
  files().filter(f => /^bundle\/.*\.js$/.test(f)).forEach(f => { const p = path.join(ROOT, f), s = fs.readFileSync(p, 'utf8').replace(SEAL, '');
    fs.writeFileSync(p, s + "\n;window.BUNDLE_STAMP='" + now + "';if (window.BUILD_STAMP && window.BUILD_STAMP !== '" + now + "' && window.staleBundle_) staleBundle_();\n"); });
}
function stamp() {
  const h = crypto.createHash('sha256');
  const list = files();
  for (const f of list) { h.update(f + '\0'); h.update(unseal_(fs.readFileSync(path.join(ROOT, f)), f)); h.update('\0'); }
  return { stamp: h.digest('hex').slice(0, 12), n: list.length };
}

const RE = /var BUILD_STAMP = '([0-9a-f]*)';/;
function run() {
  const html = fs.readFileSync(HTML, 'utf8');
  const m = RE.exec(html);
  if (!m) throw new Error("build-stamp: index.html has no `var BUILD_STAMP = '…';` line — nothing to stamp");
  const { stamp: now, n } = stamp();
  fs.writeFileSync(path.join(path.dirname(HTML), 'stamp.txt'), now + '\n');
  seal_(now);
  if (m[1] === now) console.log(`build-stamp: ${now} already (${n} files)`);
  else { fs.writeFileSync(HTML, html.replace(RE, `var BUILD_STAMP = '${now}';`)); console.log(`build-stamp: ${m[1] || '(empty)'} -> ${now} (${n} files)`); }
}
module.exports = { run };
if (require.main === module) run();
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["**"], "writes": ["index.html#stamp", "stamp.txt"]};
