/* @family. — tools/checks/scheme-walk-tag.js THE PAPERS WALK READS THE SCHEME WHERE THE SITE PUTS IT (31 Dec: deploys red 8/8 on "its Mark
   scheme opened to nothing" once the § tag grew in place, owner 27 Dec): tools/paper-cards.js reads an opened scheme's words from inside the
   pressed § tag (js/view.js schemeTag_ draws them there, never under the card). Run on a made-up opened card in jsdom with the walk's own
   reader. Planted: the reader looking only under the card. */
'use strict';
function run(read, tracked, plant) {
  let src = read('tools/paper-cards.js'); if (plant && plant.p === 'under') src = src.replace(/const sc = \[a\.querySelector\([^;]*?\.concat\(/, 'const sc = [].concat(');
  const m = /const sc = ([^\n]*?)\.join\(' '\);/.exec(src); if (!m) return ['tools/paper-cards.js: the opened scheme reader (const sc) not found'];
  const { JSDOM } = require('jsdom'), d = new JSDOM('<article class="card"><p class="chips" data-toggles><button data-t="scheme" aria-pressed="true">\u00a7\ufe0e <div class="words">B1 for 42</div></button></p></article>').window.document;
  const sc = new Function('a', 'return ' + m[1] + ".join(' ');")(d.querySelector('article'));
  return /B1 for 42/.test(sc) ? [] : ['tools/paper-cards.js does not read the scheme inside the grown \u00a7 tag: "' + sc.trim() + '"'];
}
module.exports = { run, fail: 'the papers walk reads the scheme where the site no longer puts it', pass: 'the papers walk reads the opened scheme inside the § tag',
  breaks: [{ what: 'the reader looks only under the card', p: 'under' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('scheme-walk-tag: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('scheme-walk-tag: ' + (o.length || !caught ? 'FAIL' : 'PASS')); process.exit(o.length || !caught ? 1 : 0); }
