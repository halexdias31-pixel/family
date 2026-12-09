/* @family. — tools/checks/task-replies.js MESSAGES ARE REPLIES ON A TASK (owner.json decision, 9 Dec): no separate inbox, chat, comment or
   message kind; a reply is a line of the task's own `replies` field (kinds.json docket list), kept in its owner's own Docket, so it is seen
   by whoever sees the task and nobody else; Reply is in the one bottom row, only on one's own task (js/view.js actsPart_), and the one card
   draws the replies (js/shell.js, view.js repliesPart_), each line read back as at, by, words. because: should.once+persons */
'use strict';
const vm = require('vm');
const MSG_ = /comment|message|chat|inbox|thread/i, JOB_INBOX_ = /^(docket|booking)_inbox$/; /* the two job queues are rows for a job, not messages */
function faults(read, plant) {
  const out = [];
  let kt = read('data/settings/kinds.json');
  if (plant === 'kind') kt = kt.replace('"stored": {', '"stored": {"comment": {"sheet": {"tab": "post_comments", "id": "comment_id"}},');
  const K = JSON.parse(kt), tabsOf = o => Object.keys(o || {}).map(k => [k, ((o[k] || {}).sheet || {}).tab || '']);
  [].concat(tabsOf(K.kinds), tabsOf(K.stored), Object.keys(K.cells || {}).map(c => [c, c]), Object.keys((K.ledger || {}).columns || {}).map(t => [t, t]))
    .filter(([k, t]) => (MSG_.test(k) || MSG_.test(t)) && !JOB_INBOX_.test(t) && !JOB_INBOX_.test(k)).forEach(([k, t]) => out.push('a separate messaging store is back: ' + k + (t && t !== k ? ' (' + t + ')' : '') + '; a message is a reply on a task'));
  const F = ((((K.kinds || {}).docket || {}).list || {}).fields || []).find(f => f.f === 'replies');
  if (!F || F.type !== 'titles') out.push('the Docket task has no `replies` field (titles): kinds.json kinds.docket.list.fields');
  if (!((K.actions || {}).value || []).some(a => a.tap === 'reply')) out.push('Reply is not in the one bottom row (kinds.json actions)');
  let v = read('js/view.js'), sh = read('js/shell.js');
  if (plant === 'anyreply') v = v.replace(" && (t.tap !== 'reply' || ownItem_(x))", '');
  if (plant === 'nocard') sh = sh.replace("tk ? repliesPart_(x) : '', ", '');
  if (plant === 'parse') v = v.replace("map(a => ({ at: a[0], by: a[1], w: a.slice(2).join(' ') }))", "map(a => ({ at: a[0], by: a[1], w: a[1] }))");
  if (v.indexOf("(t.tap !== 'reply' || ownItem_(x))") < 0) out.push('Reply is offered on a task not one\'s own (js/view.js actsPart_): its reply would be kept in someone else\'s Docket');
  if (!/itemReply_ = \(x, w\) => \{[^\n]*!ownItem_\(x\)\) return;/.test(v)) out.push('itemReply_ writes to a task not one\'s own');
  if (sh.indexOf('repliesPart_(x)') < 0) out.push('the one card does not draw a task\'s replies (js/shell.js)');
  const m = /const REPLY_SEP_ = [^\n]*\n(const repliesOf_ = [^\n]*\n[^\n]*\n)/.exec(v);
  if (!m) out.push('js/view.js has no repliesOf_ (the one reader of a task\'s replies)');
  else { const c = vm.createContext({}); vm.runInContext("const REPLY_SEP_ = '\\t';\n" + m[1] + ';this.f = repliesOf_;', c);
    const got = c.f({ replies: ['2026-12-09T10:00\tP1\tCan we go over question 3?', 'bad line', '2026-12-09T11:00\tP2\t\t '] });
    if (JSON.stringify(got) !== JSON.stringify([{ at: '2026-12-09T10:00', by: 'P1', w: 'Can we go over question 3?' }])) out.push('a task\'s replies are not read back as at, by, words: ' + JSON.stringify(got)); }
  return out;
}
module.exports = {
  fail: 'messages are not replies on a task: a separate messaging store, or Reply not kept on and drawn by the task',
  pass: 'messages are replies on a task: no comment, message, chat or inbox store; Reply on one\'s own task, kept in it, drawn on its card',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'a comment kind back', p: 'kind' }, { what: 'Reply on a task not one\'s own', p: 'anyreply' }, { what: 'replies not drawn on the card', p: 'nocard' }, { what: 'a reply read back wrong', p: 'parse' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('task-replies: ' + x)); console.log('task-replies: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
