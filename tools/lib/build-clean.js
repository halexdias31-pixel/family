/* @family. — tools/lib/build-clean.js THE BUILD NEVER WRITES A COMMITTED FILE (26 Dec: `node tools/build.js --fast` rewrote tracked files, so
   every worktree was dirty after a build and commits picked them up; CLAUDE.md: generated files are built, never committed). tools/build.js
   notes each tracked file's bytes before its steps and after; one a step changed is a fault, unless it is in STILL, the files whose built
   parts have yet to move into a file of their own (each one out of the list once its step writes elsewhere). tools/checks/build-clean.js holds it. */
'use strict';
const { spawnSync } = require('child_process'), crypto = require('crypto'), fs = require('fs'), path = require('path');
/* STILL TO MOVE (only ever shorter): a source with built parts in it, or a built file the deploy cannot remake (its step reads data-private/). */
const STILL = ['data/questions.json', 'data/question-status.json', 'data/question-render.json', 'data/settings/settings.json', 'data/word-freq.json', 'manifest.webmanifest'];
/* THE TRACKED FILES AS THEY STAND: path -> a hash of the bytes in the worktree (every tracked file, so a clean one changed is seen too). */
function snap(root) {
  const r = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: Infinity }); if (r.status !== 0) return null;
  const out = {}; r.stdout.split('\0').filter(Boolean).forEach(f => { const p = path.join(root, f);
    out[f] = fs.existsSync(p) ? crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex') : '-'; });
  return out;
}
/* WHAT THE BUILD WROTE that git holds: { bad: outside STILL, still: inside it }. */
function wrote(before, after, still) {
  const ch = Object.keys(after).filter(f => f in before && before[f] !== after[f]), S = new Set(still || STILL);
  return { bad: ch.filter(f => !S.has(f)), still: ch.filter(f => S.has(f)) };
}
module.exports = { STILL, snap, wrote };
