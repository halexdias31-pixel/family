#!/usr/bin/env node
/* @step fast — index.src.html (the page's source, committed) -> index.html (built, never committed), before any step fills in its parts */
/* @family. — tools/page.js THE PAGE IS BUILT, ITS SOURCE IS NOT TOUCHED (26 Dec: the build filled FILES, the icons' hashes and BUILD_STAMP into
   the committed index.html, so every worktree was dirty after a build and commits picked them up). git holds index.src.html; this copies it to
   index.html (/.gitignore), and files-order, app-icons and build-stamp write their parts into the copy. tools/checks/build-clean.js holds it. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
function run() { fs.copyFileSync(path.join(ROOT, 'index.src.html'), path.join(ROOT, 'index.html')); console.log('page: index.src.html -> index.html'); }
module.exports = { run, io: { reads: ['index.src.html'], writes: ['index.html'] } };
if (require.main === module) run();
