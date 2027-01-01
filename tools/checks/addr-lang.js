/* @family. — tools/checks/addr-lang.js AN ADDRESS OPENS THE SAME PATH IN ANY LANGUAGE (pt-BR walk, 31 Dec: #type=Task&category=Answer&madeBy=AQA
   reloaded to Tarefa alone: the address holds the kind's English, the Finder's kind step the reader's word, so every later step fell away).
   js/shell.js addrRead_, run on a made-up address under a made-up Portuguese reader, holds the kind as the reader says it and every other
   step as written. Planted: the kind kept in English; the address read without it. because: should.true */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let s = read('js/shell.js');
  if (p === 'english') s = s.replace("return k ? { detail: c.detail, value: k } : c; };", 'return c; };');
  if (p === 'unread') s = s.replace('STUFF.base = addrOrder_(STUFF.base.map(addrKind_));', 'STUFF.base = addrOrder_(STUFF.base);');
  const line = (name, n) => { const i = s.indexOf(name); if (i === -1) return ''; let j = i; for (let k = 0; k < n; k++) j = s.indexOf('\n', j + 1); return s.slice(i, j); };
  const src = line('function addrRead_()', 3) + '\n' + line('const addrKind_ = ', 3);
  const WORDS = { Tarefa: 'Task', Responder: 'Answer' };
  const C = { location: { hash: '#type=Task&category=Answer&madeBy=AQA' }, STUFF: {}, URLSearchParams, ANY_: '\u2217', addrOrder_: b => b, KINDS_: () => ({ task: {}, person: {} }), LIBS_: () => ({}),
    kindSay_: x => (x.kind === 'task' ? 'Tarefa' : x.kind === 'person' ? 'Pessoa' : ''), wordsEn_: w => WORDS[w] || w, kindSignsIn_: () => false };
  let got = null; try { vm.runInNewContext(src + '\naddrRead_(); this.got = STUFF.filters;', C); got = C.got; } catch (e) { return ['js/shell.js addrRead_ threw: ' + e.message]; }
  const said = JSON.stringify(got), want = JSON.stringify([{ detail: 'type', value: 'Tarefa' }, { detail: 'category', value: 'Answer' }, { detail: 'madeBy', value: 'AQA' }]);
  if (said !== want) out.push('js/shell.js addrRead_: #type=Task&category=Answer&madeBy=AQA under a Portuguese reader holds ' + said + ', not ' + want);
  return out;
}
module.exports = { run, fail: 'an address opens a different path in another language', pass: 'an address opens the same path in any language',
  breaks: [{ what: 'the kind kept in English', p: 'english' }, { what: 'the address read without it', p: 'unread' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('addr-lang: ' + x)); const miss = module.exports.breaks.filter(b => !run(read, null, b).length);
  miss.forEach(b => console.error('addr-lang: break not caught: ' + b.what));
  console.log('addr-lang: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
