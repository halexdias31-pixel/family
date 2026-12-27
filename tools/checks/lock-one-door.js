/* @family. — tools/checks/lock-one-door.js EVERY LOCK THROUGH THE ONE DOOR (instant feel, 27 Dec: live, task adds waited the full 30 s and the waiter
   could name no holder; write-lock.gs withWriteLock_ notes each hold, so a lock taken by hand elsewhere is a holder nobody can see). No backend
   file but backend/write-lock.gs asks LockService for a lock. Planted: a hand-taken lock in another file. because: should.now */
'use strict';
function run(read, tracked, plant) {
  const files = (tracked || []).filter(f => /^backend\/[\w.-]+\.gs$/.test(f) && f !== 'backend/write-lock.gs'), out = [];
  const text = f => (plant && plant.files && plant.files[f] !== undefined ? plant.files[f] : read(f));
  files.concat(plant && plant.files ? Object.keys(plant.files).filter(f => files.indexOf(f) < 0) : []).forEach(f => {
    const t = String(text(f) || '').replace(require('../lib/gen.js').COMMENT_RE, '').replace(/\/\/.*$/gm, '');
    if (/\bLockService\s*\.\s*get\w*Lock\b/.test(t)) out.push(f + ' takes a lock by hand; take it through withWriteLock_ (backend/write-lock.gs), which says who holds it');
  });
  return out;
}
module.exports = { run, fail: 'a lock is taken outside the one write lock', pass: 'every lock is taken through withWriteLock_',
  breaks: [{ what: 'a hand-taken lock', files: { 'backend/x-lock.gs': 'function x_() { const l = LockService.getScriptLock(); l.waitLock(1); }' } }] };
if (require.main === module) { const fs = require('fs'), tr = require('child_process').execSync('git ls-files').toString().split('\n').filter(Boolean); const f = run(p => fs.readFileSync(p, 'utf8'), tr); f.forEach(y => console.error('lock-one-door: ' + y)); console.log('lock-one-door: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
