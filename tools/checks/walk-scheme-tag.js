/* @family. — tools/checks/walk-scheme-tag.js THE WALK READS THE SCHEME WHERE THE CARD SHOWS IT (live, 31 Dec: Pages red, all 8 sampled papers
   "its Mark scheme opened to nothing" with every ask answered: the § tag now grows in place holding the scheme, owner 27 Dec, js/view.js
   schemeTag_, and tools/paper-cards.js read only what is under the tag row). Over a made-up card in jsdom, the walk's own reading (the text
   of the pressed § tag, less the §, and any part after the row) finds the scheme's words. Planted: the tag itself not read. because: should.true */
'use strict';
function run(read, tracked, P0) {
  const p = P0 && (P0.p || P0), out = []; let src = read('tools/paper-cards.js');
  const m = /const tg = (a\.querySelector\('\[data-t="scheme"\]\[aria-pressed="true"\]'\)), sc = ([^;]+);/.exec(src);
  if (!m) return ['tools/paper-cards.js no longer reads the pressed § tag for the scheme'];
  let expr = m[2]; if (p === 'tag') expr = expr.replace(/String\(tg\.textContent \|\| ''\)/, "''");
  const { JSDOM } = require('jsdom'), d = new JSDOM('<article class="card"><div class="words">Work out 2 + 2</div><div data-toggles="1"><button data-t="scheme" aria-pressed="true"><span>\u00a7\ufe0e</span><span>4 (B1) for the answer</span></button></div></article>').window.document;
  const a = d.querySelector('article'), tg = a.querySelector('[data-t="scheme"][aria-pressed="true"]');
  let sc = ''; try { sc = new Function('a', 'tg', 'return ' + expr)(a, tg); } catch (e) { return ['the walk\'s scheme reading throws: ' + e.message]; }
  if (!/B1/.test(sc)) out.push('the walk does not read the scheme the grown § tag holds: "' + String(sc).trim() + '"');
  if (/\u00a7/.test(sc)) out.push('the walk reads the § itself as the scheme\'s words');
  return out;
}
module.exports = { run, fail: 'the paper walk cannot see a scheme the § tag holds', pass: 'the paper walk reads the scheme inside the grown § tag',
  breaks: [{ what: 'the tag itself not read', p: 'tag' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('walk-scheme-tag: ' + x)); console.log('walk-scheme-tag: ' + (o.length ? 'FAIL' : module.exports.pass)); process.exit(o.length ? 1 : 0); }
