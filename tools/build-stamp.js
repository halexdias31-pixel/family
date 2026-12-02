#!/usr/bin/env node
/* @step fast — everything served -> index.html's BUILD_STAMP; last because: word:derive (least work: time spent on work that helps nobody is taken from what should asks) */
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
const NOT = f => /^js\/check[-.]/.test(f) || /(^|\/)\.gitignore$/.test(f);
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

/* EACH BUNDLE SAYS WHICH STAMP IT IS, ON ITS FIRST LINE (owner, 30 Nov and 1 Dec): GitHub Pages can serve a new index.html beside an old bundle,
   or a phone can keep an old index.html and fetch a new bundle. A bundle under a page of another stamp hands the question to
   index.html's versionCheck_ and stops before any of its code runs, so two versions never run mixed. Left out of the hash. */
const SEAL_HEAD = /^;if \(window\.BUILD_STAMP !== '[0-9a-f]*'\)[^\n]*\n/;
const SEAL_TAIL = /\n;window\.BUNDLE_STAMP='[0-9a-f]*';[^\n]*\n?$/;
const bare_ = s => s.replace(SEAL_HEAD, '').replace(SEAL_TAIL, '');
const unseal_ = (buf, f) => (/^bundle\/.*\.js$/.test(f) ? Buffer.from(bare_(buf.toString('utf8'))) : buf);
const sealLine_ = now => ";if (window.BUILD_STAMP !== '" + now + "') { window.BUNDLE_STAMP = '" + now + "'; if (window.versionCheck_) versionCheck_('" + now + "'); throw new Error('bundle " + now + " under page ' + window.BUILD_STAMP); }\n";
function seal_(now) {
  files().filter(f => /^bundle\/.*\.js$/.test(f)).forEach(f => { const p = path.join(ROOT, f);
    fs.writeFileSync(p, sealLine_(now) + bare_(fs.readFileSync(p, 'utf8')) + "\n;window.BUNDLE_STAMP='" + now + "';\n"); });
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
  /* GIT HOLDS NO STAMP (owner, 1 Dec: a generated value committed is where parallel jobs clash): the committed index.html says '' and the
     build fills it in; in CI a committed stamp fails, so `git restore index.html` before committing. */
  if (process.env.GITHUB_ACTIONS) { let head = ''; try { head = execFileSync('git', ['show', 'HEAD:index.html'], { cwd: ROOT }).toString(); } catch (e) {}
    const c = RE.exec(head); if (c && c[1]) throw new Error("build-stamp: index.html is committed with BUILD_STAMP '" + c[1] + "'; commit it as '' (git restore index.html after a build)"); }
  if (!m) throw new Error("build-stamp: index.html has no `var BUILD_STAMP = '…';` line — nothing to stamp");
  const { stamp: now, n } = stamp();
  fs.writeFileSync(path.join(path.dirname(HTML), 'stamp.txt'), now + '\n');
  seal_(now);
  if (m[1] === now) console.log(`build-stamp: ${now} already (${n} files)`);
  else { fs.writeFileSync(HTML, html.replace(RE, `var BUILD_STAMP = '${now}';`)); console.log(`build-stamp: ${m[1] || '(empty)'} -> ${now} (${n} files)`); }
}
module.exports = { run, sealLine_ };
if (require.main === module) run();
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["**"], "writes": ["index.html#stamp", "stamp.txt"]};
