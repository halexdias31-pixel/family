/* @family. — tools/checks/path-lang.js EACH LANGUAGE HAS ITS OWN PATH FILES (pt-BR walk, 31 Dec: Tarefa drew a topic row, then swapped it for
   Ler · Responder · Usar a second later: the kind is said Tarefa, so no file built in English was ever a Portuguese reader's). js/learn.js
   learnPathKey_, run on a made-up address, keys an English address as before and the same address read in another language apart; and the
   build's files (data/q/path) hold at least one of each language the site speaks (js/words-lang.js). Planted: one key for every language; the
   files of English alone. because: should.now */
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let L = read('js/learn.js'); if (p === 'one') L = L.replace("(l && l !== 'en' ? '\\u0000' + l : '')", "''");
  const i = L.indexOf('const learnPathKey_ = '), src = i === -1 ? '' : L.slice(i, L.indexOf('\n', L.indexOf('\n', i) + 1));
  const key = (lang, base) => { const C = { LEARN_: { hex: 16 }, lang_: () => lang }; try { vm.runInNewContext(src + '\nthis.k = learnPathKey_(' + JSON.stringify(base) + ');', C); return C.k; } catch (e) { return 'error ' + e.message; } };
  const base = [{ detail: 'type', value: '\u2217' }], plain = (() => { const s = JSON.stringify(base.map(c => [c.detail, String(c.value)])); let h = 0x811c9dc5;
    for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); })();
  const langs = Object.keys((() => { try { const C = {}; vm.runInNewContext(read('js/words-lang.js') + '\nthis.W = WORDS_LANG;', C); return C.W; } catch (e) { return {}; } })());
  if (key('en', base) !== plain) out.push('js/learn.js learnPathKey_: an English address is keyed "' + key('en', base) + '", not as before ("' + plain + '")');
  langs.forEach(l => { if (key(l, base) === key('en', base)) out.push('js/learn.js learnPathKey_: an address read in ' + l + ' has the English key (one file overwrites the other)'); });
  const dir = path.join(ROOT, 'data/q/path'); let has = [];
  try { has = fs.readdirSync(dir).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).lang); } catch (e) { out.push('data/q/path: unread (node tools/build.js --fast)'); }
  if (p === 'english') has = has.filter(l => l === 'en');
  langs.forEach(l => { if (has.length && has.indexOf(l) === -1) out.push('data/q/path: no file in ' + l + ' (tools/learn-paths.js walks English alone)'); });
  return out;
}
module.exports = { run, fail: 'a language other than English has no path files of its own', pass: 'each language the site speaks has its own path files',
  breaks: [{ what: 'one key for every language', p: 'one' }, { what: 'the files of English alone', p: 'english' }] };
if (require.main === module) { const read = x => fs.readFileSync(path.join(ROOT, x), 'utf8');
  const o = run(read); o.forEach(x => console.error('path-lang: ' + x)); const miss = module.exports.breaks.filter(b => !run(read, null, b).length);
  miss.forEach(b => console.error('path-lang: break not caught: ' + b.what));
  console.log('path-lang: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
