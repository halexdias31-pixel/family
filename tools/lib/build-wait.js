/* @family. — tools/lib/build-wait.js THE BUILD WAITS FOR WHAT RUNS BESIDE IT (deploy speed, 26 Dec): pages.yml fetches the public words
   (tools/public-words.js --fetch) in the background while the build runs, and sets BUILD_WAIT_FILE to the file it writes when that is done.
   The build then waits, before the first step that touches data/q/w (STEPS: split-library reads it, public-words writes it), until that file
   exists; it stops red after BUILD_WAIT_S seconds (default 600). No BUILD_WAIT_FILE: nothing waits (a local build, Checks). */
'use strict';
const fs = require('fs');
const STEPS = ['split-library', 'public-words'];
let done = false;
/* the steps, in the build's order, that run before the wait: none of them may touch data/q/w (tools/checks/deploy-overlap.js) */
const ahead = order => order.slice(0, Math.min(...STEPS.map(s => (order.indexOf(s) < 0 ? order.length : order.indexOf(s)))));
/* whether this step waits: the first step touching data/q/w, while a file is named and not yet written */
const mustWait = (name, env, exists) => !!env.BUILD_WAIT_FILE && STEPS.indexOf(name) >= 0 && !exists(env.BUILD_WAIT_FILE);
async function before(name, env) {
  if (done || !mustWait(name, env, fs.existsSync)) { if (env.BUILD_WAIT_FILE && STEPS.indexOf(name) >= 0) done = true; return; }
  const t0 = Date.now(), max = (+env.BUILD_WAIT_S || 10 * 60) * 1000;
  while (!fs.existsSync(env.BUILD_WAIT_FILE)) {
    if (Date.now() - t0 > max) throw new Error('build: ' + env.BUILD_WAIT_FILE + ' not written in ' + max / 1000 + ' s (the public words beside the build)');
    await new Promise(r => setTimeout(r, 1000 / 2));
  }
  done = true;
  console.log('build: waited ' + ((Date.now() - t0) / 1000).toFixed(1) + 's for ' + env.BUILD_WAIT_FILE + ' before ' + name);
}
module.exports = { before, mustWait, ahead, STEPS };
