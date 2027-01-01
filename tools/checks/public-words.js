/* @family. — tools/checks/public-words.js THE PUBLIC WORDS HOLD NO ANSWER, AND A TAP NEVER WAITS FOREVER (owner, 23 Dec "How the site moves";
   Sweep, 24 Dec). Fails when: a served public-words file (data/q/w, written at deploy by tools/public-words.js) holds any field that answers or
   marks (tools/lib/public-words.js answerFields, read off the schema); a field that answers would be kept, or a question's words are not public; the deploy no longer writes or
   checks the files; js/learn.js no longer reads them before asking the backend; or js/store.js reads with no timeout. Run again by pages.yml on
   the real files before they are served. because: word:law+should.now */
'use strict';
const fs = require('fs'), path = require('path'), P = require('../lib/public-words.js');
const ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function faults(plant) {
  const out = [], rule = P.rule(), w = plant && plant.what;
  ['answer', 'accept', 'choice_right'].forEach(f => { if (!rule.answers.has(f)) out.push('the schema no longer names `' + f + '` as answering (tools/lib/public-words.js answerFields)'); });
  /* A QUESTION'S WORDS ARE PUBLIC, ITS KEY NEVER (owner, 24 Dec: marking happens on the server): kept are its shown fields alone */
  const row = { lib_has: 'html answer accept' }, keep = rule.keep(row).concat(w === 'an answer kept' ? ['answer'] : []);
  if (keep.some(f => rule.answers.has(f))) out.push('a public file would keep a field that answers (tools/lib/public-words.js keep)');
  if (!rule.qualifies(row)) out.push("a question's words do not count as public (every card's words load the same way)");
  if (rule.qualifies({ lib_has: 'answer accept' })) out.push('a row with nothing to show counts as public');
  if (!rule.qualifies({ lib_has: 'idea words points' })) out.push('an info card does not count as public');
  /* the served files, and one made-up file the plant puts an answer in */
  const dir = path.join(ROOT, P.DIR), files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')) : [];
  files.forEach(f => { let j; try { j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { out.push(P.DIR + '/' + f + ' does not parse'); return; }
    P.answersIn(j, rule.answers, f).slice(0, 3).forEach(x => out.push('a public file holds an answer: ' + x)); });
  const made = { 'ct:TB-X#1': { words: 'Bearing — an angle' } }; if (w === 'an answer in a public file') made['ct:TB-X#1'].answer = '045';
  P.answersIn(made, rule.answers, 'made-up').forEach(x => out.push('a public file holds an answer: ' + x));
  let pages = R('.github/workflows/pages.yml'); if (w === 'the deploy drops the public words') pages = pages.replace('node tools/public-words.js --fetch', '');
  if (!/node tools\/public-words\.js --fetch/.test(pages)) out.push('pages.yml no longer writes the public words (tools/public-words.js)');
  if (!/node tools\/checks\/public-words\.js/.test(pages)) out.push('pages.yml no longer checks the public words before serving them');
  if (!/node tools\/public-words\.js --whole[^\n]*\n\s*node tools\/checks\/public-words\.js/.test(pages)) out.push('pages.yml no longer drops index entries with no file before the check (tools/public-words.js --whole)');
  /* THE INDEX NAMES ONLY FILES THAT ARE THERE: the served index, and a made-up folder whose index names one file it lacks */
  if (fs.existsSync(path.join(dir, 'index.json'))) { const ix = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')); Object.keys(ix).filter(g => !fs.existsSync(path.join(dir, path.basename(ix[g])))).slice(0, 3).forEach(g => out.push('the words index names a file the deploy lacks: ' + ix[g])); }
  { const os = require('os'), t = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-')); fs.writeFileSync(path.join(t, 'a.json'), '{}'); fs.writeFileSync(path.join(t, 'index.json'), JSON.stringify({ 'ct|A': 'data/q/w/a.json', 'ct|B': 'data/q/w/b.json' }));
    let src = R('tools/public-words.js'); if (w === 'an index entry kept with no file') src = src.replace('gone.forEach(g => { delete ix[g]; });', '');
    const Module = require('module'), f = path.join(ROOT, 'tools/public-words.js'), m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(src, f);
    m.exports.whole(t); const left = JSON.parse(fs.readFileSync(path.join(t, 'index.json'), 'utf8')); fs.rmSync(t, { recursive: true, force: true });
    if (left['ct|B'] || !left['ct|A']) out.push('an index entry whose file is missing is served (tools/public-words.js whole)'); }
  /* ONE ROW'S WORDS, WHEREVER IT SHOWS: a group that shows a row another group holds is filled from it (the borrowed set, 30 Dec) */
  { let src = R('tools/public-words.js'); if (w === 'a borrowed row left unfilled') src = src.replace("byGroup.forEach((ws, g) => ws.forEach(w => {", 'byGroup.forEach((ws, g) => [].forEach(w => {');
    const Module = require('module'), f = path.join(ROOT, 'tools/public-words.js'), m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(src, f);
    const files = { 'q|A': { 'q:Q-1': { html: 'Words' } }, 'q|B': {} }, by = new Map([['q|A', [{ wire: 'q:Q-1', keep: ['html'] }]], ['q|B', [{ wire: 'q:Q-1', keep: ['html'] }]]]);
    m.exports.shareWords(files, by); if (!files['q|B']['q:Q-1'] || files['q|B']['q:Q-1'].html !== 'Words') out.push("a borrowed row's words, held by its own paper's file, are not in the borrowing set's file (tools/public-words.js shareWords)"); }
  let learn = R('js/learn.js'); if (w === 'learn asks the backend first') learn = learn.replace('learnGet_(LEARN_PUBLIC_)', 'Promise.resolve(null)');
  if (!/learnGet_\(LEARN_PUBLIC_\)/.test(learn)) out.push('js/learn.js no longer reads the public words before asking the backend');
  let pw = R('tools/public-words.js'); if (w === 'a heavy call never split') pw = pw.replace("if ((!d || !d.tasks) && j.ws.length > 1) {", 'if (false) {');
  if (!/if \(\(!d \|\| !d\.tasks\) && j\.ws\.length > 1\) \{ const h = Math\.ceil\(j\.ws\.length \/ 2\); jobs\.splice\(next, 0,/.test(pw)) out.push('a call too heavy for its time is never split: a pictured paper\'s group is never whole (AQA 8462 June 2024 1F)');
  if (w === 'a half-served paper waits') pw = pw.replace('.sort((a, b) => (half(b) - half(a)) || ', '.sort((a, b) => ');
  if (!/\.sort\(\(a, b\) => \(half\(b\) - half\(a\)\) \|\| /.test(pw)) out.push('a listed paper with rows no public file holds waits behind groups whose old words still serve');
  let store = R('js/store.js'); if (w === 'reads with no timeout') store = store.split('fetch(u, readCut_(o))').join('fetch(u, o)'); /* every read (store.js fileLate_ has two) */
  if (!/fetch\(u, readCut_\(o\)\)/.test(store) || !/AbortSignal\.timeout\([^)]*STORE_\.readMs\)/.test(store)) out.push('js/store.js reads with no timeout: a tap can wait forever');
  return out;
}
module.exports = { fail: 'public words may hold an answer, or a tap may wait forever', pass: 'public words hold no answer; every read has a timeout',
  run: (t, tr, p) => faults(p), breaks: ['an answer in a public file', 'an answer kept', 'the deploy drops the public words', 'learn asks the backend first', 'reads with no timeout', 'a heavy call never split', 'a half-served paper waits', 'an index entry kept with no file', 'a borrowed row left unfilled'].map(what => ({ what })) };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('public-words: ' + x)); console.log('public-words: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
