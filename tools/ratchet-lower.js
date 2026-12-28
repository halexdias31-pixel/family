/* @family. — tools/ratchet-lower.js LOWER EVERY RATCHET'S CEILING TO ITS COUNT (run by .github/workflows/ratchet-lower.yml on main): runs each
   check that uses tools/lib/ratchet.js on the repository as it stands, and writes the lowered ceilings they report. Never raises one. */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process'), ROOT = path.join(__dirname, '..');
const read = require('./lib/words-file.js').reader(f => fs.readFileSync(path.join(ROOT, f), 'utf8')), R = require('./lib/ratchet.js');
const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f))).concat(require('./lib/words-file.js').WORDS, require('./lib/schema-text.js').PATH); /* as tools/ci.js */
const checks = fs.readdirSync(path.join(__dirname, 'checks')).filter(f => /\.js$/.test(f) && /lib\/ratchet\.js/.test(read('tools/checks/' + f)));
const lows = [];
checks.forEach(f => { try { require('./checks/' + f).run(read, tracked, null); } catch (e) { console.error('ratchet-lower: ' + f + ' ' + e.message); } lows.push(...R.take()); });
const byFile = {}; lows.forEach(l => { byFile[l.file] = (byFile[l.file] || read(l.file)); byFile[l.file] = l.edit(byFile[l.file]); });
Object.keys(byFile).forEach(f => { if (byFile[f] !== read(f)) { fs.writeFileSync(path.join(ROOT, f), byFile[f]); execSync('git add -- ' + JSON.stringify(f), { cwd: ROOT }); console.log('ratchet-lower: lowered ' + f); } });
console.log('ratchet-lower: ' + checks.length + ' ratchets read, ' + lows.length + ' ceiling(s) above their count');
