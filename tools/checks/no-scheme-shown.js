/* @family. — tools/checks/no-scheme-shown.js A PAPER WITH NO MARK SCHEME IS SHOWN, NOT CALLED BROKEN (owner, 25 Dec "No mark scheme": the site
   works the answer out itself and the card shows its 'of N'; live, 30 Dec: Pages red on P-1RA0-2206-4A, none of whose questions holds a key).
   tools/paper-cards.js calls "no Mark scheme on any question" a fault only for a paper a question of which holds its key (lib_has `answer`).
   Planted: every paper's missing scheme a fault; the keyed papers not read off the rows. because: should.true */
'use strict';
function run(read, tracked, P0) {
  const p = P0 && (P0.p || P0), out = []; let src = read('tools/paper-cards.js');
  if (p === 'all') src = src.replace('const NO_SCHEME_FAULT = p => !!p.keyed;', 'const NO_SCHEME_FAULT = p => true;');
  if (p === 'unread') src = src.replace('keyed: keyed.has(T.paper_id), ', '');
  const m = /const NO_SCHEME_FAULT = ([^;]+);/.exec(src); if (!m) return ['tools/paper-cards.js no longer says when a missing scheme is a fault (NO_SCHEME_FAULT)'];
  const f = eval(m[1]); /* the rule itself, from the file */
  if (f({ keyed: false })) out.push('a paper none of whose questions holds a key is called broken for having no Mark scheme');
  if (!f({ keyed: true })) out.push('a paper whose questions hold their key may show no Mark scheme unnoticed');
  if (!/keyed: keyed\.has\(T\.paper_id\)/.test(src)) out.push('the walk does not read which papers hold a key off their rows');
  if (!/c\('no-scheme', p\.id\)/.test(src) || !/NO_SCHEME_FAULT\(p\)/.test(src)) out.push('the no-scheme fault is not judged by NO_SCHEME_FAULT');
  return out;
}
module.exports = { run, fail: 'a paper with no mark scheme is called broken', pass: 'a missing Mark scheme is a fault only where a question holds its key',
  breaks: [{ what: 'every missing scheme a fault', p: 'all' }, { what: 'the keyed papers not read', p: 'unread' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('no-scheme-shown: ' + x)); console.log('no-scheme-shown: ' + (o.length ? 'FAIL' : module.exports.pass)); process.exit(o.length ? 1 : 0); }
