/* @family. — tools/checks/info-cards.js TEXTBOOKS ARE INFO CARDS, NO DOOR OF THEIR OWN (owner, 13 Dec; owner.json decisions): each chapter of
   data/textbooks.json is an ordinary task with text that is read, found under its subject, level and topic like everything else; its book is
   a detail (`book`, schema.json task), never an activity, kind or door. Read from source:
   - AN INFO CARD IS DERIVED (owner, 21 Dec): schema.json details.read says what one is (a task whose details are read, not answered: its
     `lib_has` names a word detail and no answer detail) and its noun; the chapters' library (`content`, file data/textbooks.json) sets no
     noun or info flag of its own, every chapter that names its details is read, so tools/lib/site-data.js activities derives the noun and
     an activity is said Info cards, never Textbooks; no kind, activity, noun or door (posts.items) is named for textbooks;
   - NO 'INFO OR QUESTIONS' STEP (owner, 24 Dec, owner.json Finder "Learning web in the Finder"): js/view.js categorySay_ says an info card as
     the questions' activity, so an idea's info card and its questions are items under it, and js/shell.js orderOf_ puts the info card first;
   - js/view.js activityWord_ names an activity by its `noun` (the one rule that says the step's choice);
   - schema.json task declares `book`; tools/split-library.js gives each chapter its book and the book's empty details.
   Planted: each put back. because: should.once+site.form */
'use strict';
const ST = require('../lib/schema-text.js');
const vm = require('vm');
const AW_ = /^const activityWord_ = [^\n]*/m; /* the one rule that says an activity's name */
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let kinds = require('../lib/kinds-text.js').text(read), view = read('js/view.js').replace(plant && plant.p === 'noun' ? '.noun || a' : '\u0000', '.word || a'), schema = read('data/settings/schema.json'), split = read('tools/split-library.js');
  if (p === 'activity') kinds = ST.edit(kinds, j => ST.first(j.activities.content, 'info', true));
  if (p === 'noun') kinds = ST.edit(kinds, j => ST.first(j.activities.content, 'noun', 'textbook'));
  if (p === 'hand') kinds = ST.edit(kinds, j => ST.first(j.activities.content, 'noun', 'info card'));
  let tbRows = null; try { tbRows = JSON.parse(read('data/textbooks.json')); } catch (e) { tbRows = null; }
  if (p === 'answered' && tbRows) tbRows = tbRows.map((r, i) => i === tbRows.findIndex(x => String(x.lib_has || '').trim()) ? Object.assign({}, r, { lib_has: r.lib_has + ' answer' }) : r);
  if (p === 'kind') kinds = ST.edit(kinds, j => ST.first(j.kinds, 'textbook', { is: 'task' }));
  if (p === 'door') kinds = ST.edit(kinds, j => { (function walk(o) { if (!o || typeof o !== 'object') return false; if ('profile:save' in o) { ST.first(o, 'textbook:get', {}); return true; } return Object.keys(o).some(k => walk(o[k])); })(j); });
  if (p === 'join') view = view.replace('say: g ? activityWord_(g) : activitySay_(x).say', 'say: activitySay_(x).say');
  if (p === 'say') view = view.replace("PLURAL_(String(d.noun || a))", "PLURAL_(String(d.name || a))");
  if (p === 'book') split = split.replace("{ book: String(b.title || '').trim(), _at: +r.chapter || 0 }", "{ book: String(b.title || '').trim() }");
  if (p === 'schema') schema = ST.edit(schema, j => { const D = j.kinds.task.details, c = Object.assign({}, D); Object.keys(D).forEach(k => delete D[k]); Object.keys(c).forEach(k => { D[k === 'book' ? 'bookx' : k] = c[k]; }); });
  let K, S; try { K = JSON.parse(kinds); S = JSON.parse(schema); } catch (e) { return ['kinds.json or schema.json does not parse: ' + e.message]; }
  const A = K.activities || {}, tb = Object.keys(A).filter(k => A[k] && A[k].file === 'data/textbooks.json');
  if (!tb.length) out.push('kinds.json: no library holds the textbook chapters');
  const R = (K.details || {}).read, SD = require('../lib/site-data.js');
  if (!R || R.noun !== 'info card' || !(R.words || []).length || !(R.answers || []).length) out.push('schema.json details.read: no derived rule for an info card (noun, words, answers)');
  tb.filter(k => 'noun' in A[k] || 'info' in A[k] || 'info_note' in A[k]).forEach(k => out.push('kinds.json activities.' + k + ': a hand-set noun or info flag (an info card is derived: details.read)'));
  if (R && tbRows) { const held = tbRows.filter(r => r && String(r.lib_has || '').trim()), not = held.filter(r => !SD.isRead(r, R));
    if (!held.length || not.length) out.push('data/textbooks.json: ' + not.length + ' chapter(s) not read by the derived rule (e.g. ' + ((not[0] || {}).book_id || 'none held') + '), so they are no info cards'); }
  Object.keys(A).filter(k => /textbook/i.test(String((A[k] || {}).noun || ''))).forEach(k => out.push('kinds.json activities.' + k + ': a Textbooks choice (noun ' + A[k].noun + ')'));
  const named = o => Object.keys(o || {}).filter(k => /textbook/i.test(k));
  named(K.kinds).forEach(k => out.push('kinds.json: a kind `' + k + '` for textbooks'));
  named(A).forEach(k => out.push('kinds.json: an activity `' + k + '` for textbooks'));
  named((K.posts || {}).items).forEach(k => out.push('kinds.json posts.items: a door `' + k + '` for textbooks'));
  { const aw = (AW_.exec(view) || [''])[0], W = { capFirst_: s => s[0].toUpperCase() + s.slice(1), PLURAL_: s => s + 's', TASK_KINDS: { activity: { content: { noun: 'info card' } } } };
    try { vm.runInNewContext(aw + '; this.r = activityWord_("content");', W); } catch (e) { W.r = 'throws ' + e.message; }
    if (W.r !== 'Info cards') out.push('js/view.js activityWord_: an activity is not said by its noun (the info cards would show under another name): ' + W.r); }
  { const g = re => (re.exec(view) || [''])[0], src = [/^const isInfo_ = [^\n]*/m, /^function categorySay_[\s\S]*?\n  return [^\n]*\n/m, /^function activitySay_[\s\S]*?\n  return [^\n]*\n/m, /^const PLURAL_ = [^\n]*/m, AW_].map(g).join('\n');
    const W = { capFirst_: s => s[0].toUpperCase() + s.slice(1), LIBS_: () => ({ question: { joined: { kind: 'paper' } }, content: {} }), TASK_KINDS: { readNoun: 'info card', activity: { reading: { plural: 'read' }, content: { noun: 'info card', does: 'reading' }, libcard: { noun: 'set text', does: 'reading' }, question: { plural: 'answer' } } } };
    try { vm.runInNewContext(src + '; this.i = categorySay_({ activity: "content" }).say; this.t = categorySay_({ activity: "libcard" }).say; this.q = categorySay_({ activity: "question" }).say;', W); } catch (e) { W.i = 'throws ' + e.message; }
    if (W.i !== 'Read' || W.t !== 'Read' || W.q !== 'Answer') out.push('js/view.js categorySay_: an info card is not under Read (' + W.i + ', a set text ' + W.t + ', a question ' + W.q + '; owner, 25 Dec: Task step = Read / Answer / Use)');
    if (!/\(info\(a\) - info\(b\)\)/.test(p === 'first' ? '' : read('js/shell.js'))) out.push('js/shell.js orderOf_: an info card does not come first among its idea\'s items'); }
  if (!(((S.kinds || {}).task || {}).details || {}).book) out.push('schema.json task: no `book` field (the step a book is)');
  if (!/\{ book: String\(b\.title \|\| ''\)\.trim\(\), _at: \+r\.chapter \|\| 0 \}/.test(split)) out.push('tools/split-library.js: a chapter does not carry its book and its place in it (`_at`, so chapters keep their order)');
  return out;
}
module.exports = { run, fail: 'textbooks are a separate activity, kind or door again', pass: 'an info card is derived (read, not answered): every textbook chapter is one, an ordinary task, its book a detail',
  breaks: [{ what: 'an info flag set by hand', p: 'activity' }, { what: 'the info-card noun set by hand', p: 'hand' }, { what: 'a chapter answered, not read', p: 'answered' }, { what: 'an activity not said by its noun', p: 'noun' }, { what: 'a textbook kind', p: 'kind' }, { what: 'a textbook door', p: 'door' },
    { what: 'Textbooks the noun again', p: 'noun' }, { what: 'the choice not said by its noun', p: 'say' }, { what: 'a chapter without its book', p: 'book' }, { what: 'no book field', p: 'schema' }, { what: 'Info cards its own choice again', p: 'join' }, { what: 'info card not first', p: 'first' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('info-cards: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('info-cards: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
