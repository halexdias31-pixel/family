/* @family. — tools/checks/deploy-overlap.js THE DEPLOY RUNS SIDE BY SIDE WHAT IS INDEPENDENT, AND DERIVES ONCE (deploy speed, 26 Dec: ~17.5 min
   push to live, its steps one after another). Held: the Ledger's three reads (tools/ledger-cards.sh) run at once and are all waited for; the
   public words are fetched in the background beside the build (pages.yml), which starts only once the fetch has read the rows and waits,
   before every step that touches data/q/w, for the fetch to finish (tools/lib/build-wait.js, run here on a made-up file); machine-cards,
   run twice on the same files, derives once and runs again when any input changed (inputsKey). Planted: a read left out of the wait; the
   build not waiting; the wait put after split-library; the key blind to the Ledger's cards. because: owner (deploy speed) */
'use strict';
const path = require('path');
function faults(read, plant) {
  const out = [];
  let sh = read('tools/ledger-cards.sh'), pages = read('.github/workflows/pages.yml'), bw = read('tools/lib/build-wait.js'), build = read('tools/build.js');
  if (plant === 'nowait') sh = sh.replace(/^wait$/m, '');
  if (plant === 'build') build = build.replace("await require('./lib/build-wait.js').before(name, process.env);", '');
  if (plant === 'early') pages = pages.replace('      - name: The back end is live\n', '      - name: x\n        run: bash tools/ledger-cards.sh\n$&');
  if (plant === 'late') bw = bw.replace("const STEPS = ['split-library', 'public-words'];", "const STEPS = ['learn-paths'];");
  /* the reads: each `( curl ... ) &`, then `wait` before the end */
  const bg = (sh.match(/^\( curl /mg) || []).length, reads = (sh.match(/\?cards=\w+/g) || []).length;
  if (bg !== reads || bg < 3) out.push('tools/ledger-cards.sh: ' + bg + ' of ' + reads + ' Ledger reads run side by side');
  if (!/^wait$/m.test(sh) || sh.search(/^wait$/m) < sh.lastIndexOf('( curl ')) out.push('tools/ledger-cards.sh does not wait for its reads before it ends');
  /* the deploy: the fetch in the background, the build after its rows are read, waiting for it to finish */
  const fetchAt = pages.indexOf('PUBLIC_WORDS_READ='), buildAt = pages.indexOf('BUILD_WAIT_FILE=');
  if (fetchAt < 0 || buildAt < 0 || fetchAt > buildAt || !/words\.read" \] && /.test(pages)) out.push('pages.yml does not fetch the public words beside the build, after the rows are read and before the build finishes');
  /* what runs before the new backend reads neither the Ledger nor the backend (the git copy of the words and the last walk's file do not) */
  const live = pages.indexOf('- name: The back end is live'), early = live < 0 ? '' : pages.slice(pages.indexOf('  deploy:'), live);
  ['ledger-cards.sh', 'public-words.js --fetch', 'machine-cards.js', 'jobs-wait.js', 'build.js'].forEach(t => { if (early.includes(t)) out.push('pages.yml runs ' + t + ' before the back end is live'); });
  if (live < 0) out.push('pages.yml no longer waits for the back end');
  if (!/PUBLIC_WORDS_READ\)/.test(read('tools/public-words.js'))) out.push('tools/public-words.js does not say when it has read the rows (PUBLIC_WORDS_READ)');
  if (!build.includes("await require('./lib/build-wait.js').before(name, process.env);")) out.push('tools/build.js does not wait for the public words before the steps that touch them');
  /* the wait itself, run: it holds before split-library until the file exists, and every step before it leaves data/q/w alone */
  const m = new (require('module'))(path.join(__dirname, '..', 'lib', 'build-wait.js')); m.filename = m.id; m.paths = require('module')._nodeModulePaths(__dirname);
  try { m._compile(bw, m.id); } catch (e) { return out.concat('tools/lib/build-wait.js does not load: ' + e.message); }
  const W = m.exports, order = ['kinds', 'machine-cards', 'gen-questions', 'gen', 'split-library', 'public-words', 'learn-paths'];
  const touches = n => n === 'split-library' || n === 'public-words';
  if (W.ahead(order).some(touches)) out.push('a step that touches data/q/w runs before the build waits for the public words: ' + W.ahead(order).filter(touches).join(', '));
  const no = () => false, env = { BUILD_WAIT_FILE: '/made-up/words.done' };
  if (!W.mustWait('split-library', env, no) || W.mustWait('gen', env, no) || W.mustWait('split-library', env, () => true) || W.mustWait('split-library', {}, no))
    out.push('the build does not wait for the public words before split-library, or waits where it need not');
  /* machine-cards' key: the same files the same key; any input, the Ledger's cards among them, changed, a new key */
  const MC = require('../machine-cards.js'), files = { 'data/machine/cards.json': Buffer.from('[1]'), 'data/questions.json': Buffer.from('{}') };
  const rd = f2 => (plant === 'blind' && f2 === 'data/machine/cards.json' ? null : (files[f2] || null)), k1 = MC.inputsKey(rd);
  if (MC.inputsKey(rd) !== k1) out.push('machine-cards: the same files gave two keys, so it would derive twice');
  files['data/machine/cards.json'] = Buffer.from('[1,2]');
  if (MC.inputsKey(rd) === k1) out.push('machine-cards: a new Ledger card file kept the old key, so new rows would be left out');
  return out;
}
module.exports = { fail: 'the deploy runs in turn what can run side by side, or derives twice', pass: 'the deploy reads the Ledger at once, fetches the words beside the build, and derives machine-cards once',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a Ledger read not waited for', p: 'nowait' }, { what: 'the build not waiting', p: 'build' }, { what: 'the wait after split-library', p: 'late' }, { what: 'the key blind to the Ledger cards', p: 'blind' }, { what: 'the Ledger read before the backend is live', p: 'early' }] };
