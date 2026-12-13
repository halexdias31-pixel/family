/* @family. — tools/checks/one-fetch.js ONE FETCH PATH (stability refactor: one cache/outbox/fetch path; every feature on the one core): in the
   site's scripts (js/*.js) only store.js asks the network (get_ / getNow_, which counts what is in flight, keeps one error and its retry), so
   every feature's file, save and read goes that way. index.html's first ask (BOOT_GET, handed to store.js load) and the service worker (sw.js)
   are the page's own and not counted. Planted: a feature fetching a file of its own; an XMLHttpRequest. because: should.once */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), HOME = 'store.js';
/* A LINE THAT IS A COMMENT: its words are not code (one-urlfetch.js asks it too). */
const isComment = l => /^(\/\*|\*|\/\/)/.test(l.trim());
function faults(plant) {
  const dir = path.join(ROOT, 'js'), out = [];
  fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().forEach(f => {
    let s = fs.readFileSync(path.join(dir, f), 'utf8');
    if (plant && plant.file === f) s += '\n' + plant.add + '\n';
    if (f === HOME) return;
    s.split('\n').forEach((l, i) => { if (isComment(l)) return;
      if (/(^|[^\w.$])fetch\s*\(|\bXMLHttpRequest\b|\bsendBeacon\s*\(/.test(l)) out.push('js/' + f + ':' + (i + 1) + ' asks the network itself; ask through store.js get_ (or api) so the one loader counts it and says its error'); });
  });
  if (!/\bfetch\(/.test(fs.readFileSync(path.join(dir, HOME), 'utf8'))) out.push('js/store.js no longer fetches; this rule has gone stale');
  return out;
}
module.exports = { isComment, fail: 'a feature asks the network outside the one loader', pass: 'only js/store.js fetches',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a feature fetching a file of its own', file: 'learn.js', add: "const plantedGet_ = () => fetch('data/word-freq.json').then(r => r.json());" },
    { what: 'an XMLHttpRequest', file: 'chess.js', add: 'const plantedX_ = () => new XMLHttpRequest();' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('one-fetch: ' + x)); console.log('one-fetch: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
