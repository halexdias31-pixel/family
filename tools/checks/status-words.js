/* @family. — tools/checks/status-words.js A QUESTION'S STATUS SAYS ONLY WHAT THE SITE ACTS ON (owner, 4 Dec: nothing marked by a tutor or
   AI, every question marked by code): data/question-status.json once held 13,322 questions called `tutor` ("marked by your tutor") and
   45,174 `ok`, words no reader acted on (js/learn.js reads only `broken`), shipped in every slice to every viewer (2.1 MB). The class:
   a status word the site never reads, or one that says a person marks. Now the file holds `broken` only, its own words claim no tutor
   marking, tools/split-library.js ships only `broken`, and js/learn.js reads that one word. Planted: a `tutor` entry back; the slices
   shipping every status; the file's words saying a tutor marks. because: word:shows (something false shown makes a person know less) */
'use strict';
const WORD = 'broken';
function run(read, tracked, plant) {
  const src = f => plant && plant.files && f in plant.files ? plant.files[f] : read(f), bad = [];
  let st; try { st = JSON.parse(src('data/question-status.json')); } catch (e) { return ['data/question-status.json does not parse']; }
  const other = Object.keys(st.status || {}).filter(k => st.status[k] !== WORD);
  if (other.length) bad.push('data/question-status.json holds ' + other.length + ' status word(s) the site never reads, e.g. ' + other.slice(0, 3).map(k => k + '=' + st.status[k]).join(', ') + ' (only `' + WORD + '`)');
  if (/\btutor\b|\bteacher\b|\bby hand\b/i.test(st.say || '')) bad.push('data/question-status.json says a person marks (every question is marked by code)');
  if (!/if \(status\[r\.row_id\] === 'broken'\) s\.status\[r\.row_id\] = 'broken';/.test(src('tools/split-library.js'))) bad.push('tools/split-library.js ships status words other than `' + WORD + '` in the slices');
  const learn = src('js/learn.js'), reads = (learn.match(/\.status \|\| \{\}\)\[[^\]]+\] === '([a-z]+)'/g) || []).map(m => /'([a-z]+)'$/.exec(m)[1]);
  if (!reads.length || reads.some(w => w !== WORD)) bad.push('js/learn.js reads a status word other than `' + WORD + '` (or none): ' + (reads.join(', ') || 'none'));
  return bad;
}
module.exports = { run,
  fail: 'a question status says what the site never acts on',
  pass: 'question status: `' + WORD + '` only, in the file, the slices and the one reader',
  breaks: [
    { what: 'a tutor-marked status back', files: { 'data/question-status.json': JSON.stringify({ say: 'Each question withheld.', status: { 'Q-X-1': 'broken', 'Q-X-2': 'tutor' } }) } },
    { what: 'the slices shipping every status', files: { 'tools/split-library.js': '    if (status[r.row_id]) s.status[r.row_id] = status[r.row_id];' } },
    { what: 'the file saying a tutor marks', files: { 'data/question-status.json': JSON.stringify({ say: 'tutor: marked by your tutor', status: { 'Q-X-1': 'broken' } }) } }
  ] };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'), f = run(p => fs.readFileSync(path.join(R, p), 'utf8')); f.forEach(x => console.error('status-words: ' + x)); console.log('status-words: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
