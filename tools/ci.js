#!/usr/bin/env node
/* @family. — tools/ci.js THE ONE FAST CHECK (owner, 4 Dec), after `node tools/build.js --fast`: every script parses; no price reaches one not
   known to be an adult (tools/checks/adult-money.js, run in the backend vm); no spreadsheet id in the repository; then the smoke test
   (tools/smoke.js: the guest home and Questions › Maths paint with no page error). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execSync, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const tracked = execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f)));
const bad = [];
/* 1 SYNTAX: the site, its bundles, the backend and the tools. */
const scripts = tracked.filter(f => /^(js|backend|tools)\/.*\.(js|gs)$/.test(f)).concat(['bundle/first.js', 'bundle/later.js', 'bundle/lazy.js'].filter(f => fs.existsSync(path.join(ROOT, f))));
for (const f of scripts) {
  const src = read(f).replace(/^#!.*/, '');
  try { new vm.Script(/^(js|backend|bundle)\//.test(f) ? src : '(function (exports, require, module, __filename, __dirname) {' + src + '\n})', { filename: f }); }
  catch (e) { bad.push('syntax: ' + f + ': ' + e.message); }
}
/* 2 NO PRICE TO A CHILD. */
try { require('./checks/adult-money.js').run(read, tracked, null).forEach(x => bad.push('price: ' + x)); } catch (e) { bad.push('price: ' + e.message); }
/* 2b ONE TIME MODEL: a task's end date holds (tools/checks/time-end.js). */
try { require('./checks/time-end.js').run(read, tracked, null).forEach(x => bad.push('time: ' + x)); } catch (e) { bad.push('time: ' + e.message); }
/* 2c ONE READER AND ONE WRITER PER LEDGER TAB (tools/checks/ledger-store.js). */
try { require('./checks/ledger-store.js').run(read, tracked, null).forEach(x => bad.push('ledger: ' + x)); } catch (e) { bad.push('ledger: ' + e.message); }
/* 2d ONE PERMISSION RULE: child, parent, tutor, keeper by roles.js viewerOf_; every reply through viewerNet_ (tools/checks/one-viewer.js). */
try { require('./checks/one-viewer.js').run(read, tracked, null).forEach(x => bad.push('viewer: ' + x)); } catch (e) { bad.push('viewer: ' + e.message); }
/* 3 PRIVACY: no Ledger (spreadsheet) id in a tracked file. */
const SHEET = /docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{30,}|openById\(\s*['"][A-Za-z0-9_-]{30,}/;
tracked.filter(f => !/\.(png|jpe?g|gif|pdf|woff2?|ico|webp|mp3|zip)$/.test(f)).forEach(f => { let t = ''; try { t = read(f); } catch (e) { return; } if (SHEET.test(t)) bad.push('privacy: a spreadsheet id in ' + f); });
console.log('ci: ' + scripts.length + ' scripts parsed, price rule held, no spreadsheet id');
bad.forEach(b => console.error('ci: ' + b));
if (bad.length) process.exit(1);
/* 4 SMOKE. */
process.exit(spawnSync(process.execPath, [path.join(__dirname, 'smoke.js')], { stdio: 'inherit' }).status || 0);
