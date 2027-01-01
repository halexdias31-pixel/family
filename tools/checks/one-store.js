/* @family. — tools/checks/one-store.js ONE CACHE, OUTBOX AND FETCH PATH (owner, 14 Dec; order of work: stability): in the site's own scripts only
   js/store.js keeps anything in the browser (keepGet_, keepSet_, keepDrop_, keepFile_, the outbox) or asks the network (its one fetch). Not
   counted: js/shared-*.js (run by the backend as well, where store.js is not), and the boot page and service worker (index.html, sw.js: other
   contexts, before or outside the page's scripts). Each request's own state (what it said, the rows shown while it is on its way, a script's asked state) is store.js REQ_ and
   SCRIPTS_, never a global of a feature's own. Planted: a second keep beside the store; a fetch of its own; those globals back. because: should.once */
'use strict';
const ASKS = /\b(?:ENTRY_ASKED|entryWant_|LEARN\.flying|KIND_ASKED_|LEARN\.asked)\b|\b(?:flying: new Set\(|asked: false|asking: (?:false|true))|\b(?:EMU_JS_|LAZY_IN_|PRINT_SAID|SHARED_SAID_|ASK_PENDING_|DELETED_PENDING_|EMU_ASK_)\b|\bRACE3D_\.at\b/; /* request state kept outside the store (store.js askOnce_, asking_, askBatch_) */
const WAYS = /\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|\bcaches\.|\bfetch\(|\bXMLHttpRequest\b/;
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  (tracked || []).filter(f => /^js\/[\w-]+\.js$/.test(f) && f !== 'js/store.js' && !/^js\/shared-/.test(f) && !/^js\/(kinds|settings|words-lang)\.js$/.test(f)).forEach(f => {
    let s = read(f); if (p === 'keep' && f === 'js/shell.js') s += "\nconst x_ = () => localStorage.getItem('x');"; if (p === 'fetch' && f === 'js/learn.js') s += "\nconst y_ = () => fetch('/y');"; if (p === 'asked' && f === 'js/learn.js') s += "\nconst ENTRY_ASKED = new Set();";
    if (p === 'kind' && f === 'js/view.js') s += "\nconst KIND_ASKED_ = {};"; if (p === 'script' && f === 'js/games.js') s += "\nlet EMU_JS_ = null;";
    if (p === 'said' && f === 'js/learn.js') s += "\nconst PRINT_SAID = {};";
    if (p === 'lazy' && f === 'js/shell.js') s += "\nlet LAZY_IN_ = null;";
    if (p === 'flag' && f === 'js/games.js') s += "\nconst EMU2_ = { asking: false };";
    s.split('\n').forEach((l, i) => { const c = l.replace(require('../lib/gen.js').COMMENT_RE, ''); if (ASKS.test(c)) out.push(f + ':' + (i + 1) + ' keeps request state outside js/store.js: ' + c.trim().slice(0, 100)); if (WAYS.test(c)) out.push(f + ':' + (i + 1) + ' keeps or fetches outside js/store.js: ' + c.trim().slice(0, 100)); }); });
  return out;
}
module.exports = { run, fail: 'something keeps or fetches outside the one store path (js/store.js)', pass: 'only js/store.js keeps in the browser or asks the network',
  breaks: [{ what: 'a second keep beside the store', p: 'keep' }, { what: 'a fetch of its own', p: 'fetch' }, { what: 'request state kept outside the store', p: 'asked' }, { what: 'asked rows held beside the store', p: 'kind' },
    { what: 'a script\'s asked state held beside the store', p: 'script' }, { what: 'an asking flag held beside the store', p: 'flag' },
    { what: 'what an ask said held in a global of its own', p: 'said' }, { what: 'the lazy files\' ask held beside the store', p: 'lazy' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), read = x => f.readFileSync(path.join(R, x), 'utf8'), tracked = require('child_process').execSync('git ls-files js', { cwd: R, encoding: 'utf8' }).split('\n').filter(Boolean);
  const o = run(read, tracked); o.forEach(x => console.error('one-store: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, tracked, b).length).map(b => b.what);
  if (missed.length) console.error('one-store: planted break not caught: ' + missed.join(', '));
  console.log('one-store: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
