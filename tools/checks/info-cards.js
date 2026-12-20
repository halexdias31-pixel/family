/* @family. — tools/checks/info-cards.js TEXTBOOKS ARE INFO CARDS, NO DOOR OF THEIR OWN (owner, 13 Dec; owner.json decisions): each chapter of
   data/textbooks.json is an ordinary task with text that is read, found under its subject, level and topic like everything else; its book is
   a detail (`book`, schema.json task), never an activity, kind or door. Read from source:
   - kinds.json: the chapters' library (`content`, file data/textbooks.json) is `info` and says it holds info cards (`noun`), so the Task
     step offers Info cards, never Textbooks; no kind, activity, noun or door (posts.items) is named for textbooks;
   - js/view.js activityWord_ names an activity by its `noun` (the one rule that says the step's choice);
   - schema.json task declares `book`; tools/split-library.js gives each chapter its book and the book's empty details.
   Planted: each put back. because: should.once+site.form */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let kinds = require('../lib/kinds-text.js').text(read), view = read('js/view.js').replace(plant && plant.p === 'noun' ? '.noun || a' : '\u0000', '.word || a'), schema = read('data/settings/schema.json'), split = read('tools/split-library.js');
  if (p === 'activity') kinds = kinds.replace('"noun": "info card",\n   "info": true,', '"noun": "info card",');
  if (p === 'noun') kinds = kinds.replace('"noun": "info card",', '"noun": "textbook",');
  if (p === 'kind') kinds = kinds.replace('"kinds": {', '"kinds": {"textbook": {"is": "task"},');
  if (p === 'door') kinds = kinds.replace('"profile:save": {', '"textbook:get": {}, "profile:save": {');
  if (p === 'say') view = view.replace("|| {}).noun || a)));", "|| {}).name || a)));");
  if (p === 'book') split = split.replace("{ book: String(b.title || '').trim(), _at: +r.chapter || 0 }", "{ book: String(b.title || '').trim() }");
  if (p === 'schema') schema = schema.replace('"book":      {', '"bookx":     {');
  let K, S; try { K = JSON.parse(kinds); S = JSON.parse(schema); } catch (e) { return ['kinds.json or schema.json does not parse: ' + e.message]; }
  const A = K.activities || {}, tb = Object.keys(A).filter(k => A[k] && A[k].file === 'data/textbooks.json');
  if (!tb.length) out.push('kinds.json: no library holds the textbook chapters');
  tb.filter(k => !A[k].info || A[k].noun !== 'info card').forEach(k => out.push('kinds.json activities.' + k + ': the textbook chapters are not info cards (`info`, noun "info card")'));
  Object.keys(A).filter(k => /textbook/i.test(String((A[k] || {}).noun || ''))).forEach(k => out.push('kinds.json activities.' + k + ': a Textbooks choice (noun ' + A[k].noun + ')'));
  const named = o => Object.keys(o || {}).filter(k => /textbook/i.test(k));
  named(K.kinds).forEach(k => out.push('kinds.json: a kind `' + k + '` for textbooks'));
  named(A).forEach(k => out.push('kinds.json: an activity `' + k + '` for textbooks'));
  named((K.posts || {}).items).forEach(k => out.push('kinds.json posts.items: a door `' + k + '` for textbooks'));
  { const aw = (/^const activityWord_ = [^\n]*/m.exec(view) || [''])[0], W = { capFirst_: s => s[0].toUpperCase() + s.slice(1), PLURAL_: s => s + 's', TASK_KINDS: { activity: { content: { noun: 'info card' } } } };
    try { vm.runInNewContext(aw + '; this.r = activityWord_("content");', W); } catch (e) { W.r = 'throws ' + e.message; }
    if (W.r !== 'Info cards') out.push('js/view.js activityWord_: an activity is not said by its noun (the info cards would show under another name): ' + W.r); }
  if (!(((S.kinds || {}).task || {}).details || {}).book) out.push('schema.json task: no `book` field (the step a book is)');
  if (!/\{ book: String\(b\.title \|\| ''\)\.trim\(\), _at: \+r\.chapter \|\| 0 \}/.test(split)) out.push('tools/split-library.js: a chapter does not carry its book and its place in it (`_at`, so chapters keep their order)');
  return out;
}
module.exports = { run, fail: 'textbooks are a separate activity, kind or door again', pass: 'every textbook chapter is an info card: an ordinary task, its book a detail',
  breaks: [{ what: 'the textbooks an activity again', p: 'activity' }, { what: 'an activity not said by its noun', p: 'noun' }, { what: 'a textbook kind', p: 'kind' }, { what: 'a textbook door', p: 'door' },
    { what: 'Textbooks the noun again', p: 'noun' }, { what: 'the choice not said by its noun', p: 'say' }, { what: 'a chapter without its book', p: 'book' }, { what: 'no book field', p: 'schema' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('info-cards: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('info-cards: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
