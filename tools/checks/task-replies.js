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
  if (plant === 'anyreply') v = v.replace(" && (t.tap !== 'reply' || ownItem_(x) || !!x.sharedId)", '');
  if (plant === 'nocard') sh = sh.replace("tk ? repliesPart_(x) : '', ", '');
  if (plant === 'parse') v = v.replace("map(a => ({ at: a[0], by: a[1], w: a.slice(2).join(' ') }))", "map(a => ({ at: a[0], by: a[1], w: a[1] }))");
  if (v.indexOf("(t.tap !== 'reply' || ownItem_(x) || !!x.sharedId)") < 0) out.push('Reply is offered on a task not one\'s own nor shared with one (js/view.js actsPart_): its reply would be kept in someone else\'s Docket');
  if (!/itemReply_ = \(x, w, pid\) => \{[^\n]*!\(pid \? may_\('owner'\) : ownItem_\(x\) \|\| !!x\.sharedId\)\) return;/.test(v)) out.push('itemReply_ writes to a task not one\'s own, or the owner\'s reply on a student\'s task is not his alone');
  /* THE OWNER REPLIES ON A STUDENT'S TASK (coordinator, 9 Dec): the backend door stamps the writer from the token, never the request, and
     reads or writes another person's tasks only for an admin; the student's card offers it to the owner alone. */
  let it = read('backend/items.gs');
  if (plant === 'anyone') it = it.replace("if (want !== v.id && !v.admin) return errOf_('err-not-authorised', 'owner');", '');
  if (plant === 'forged') it = it.replace("localIso_() + '\\t' + v.id + '\\t' + words", "localIso_() + '\\t' + S(body.by) + '\\t' + words");
  if (it.indexOf("if (want !== v.id && !v.admin) return errOf_('err-not-authorised', 'owner');") < 0) out.push('backend/items.gs taskReplyWhose_ lets a non-admin read or reply on another person\'s tasks');
  if (it.indexOf("localIso_() + '\\t' + v.id + '\\t' + words") < 0) out.push('backend/items.gs itemReplyAdd_ does not stamp the writer from the token (v.id)');
  if (!/mode === 'reply'\) return itemReplyAdd_/.test(it) || !/mode === 'tasks'\) return itemTasksOf_/.test(it)) out.push('backend/items.gs has no reply or tasks mode');
  if (!/const studentTasksPart_ = [^\n]*!may_\('owner'\)\) return '';/.test(v)) out.push('a student\'s tasks are offered on their card to someone other than the owner (js/view.js studentTasksPart_)');
  if (sh.indexOf('studentTasksPart_(x)') < 0) out.push('a student\'s card does not draw their tasks for the owner (js/shell.js)');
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
  pass: 'messages are replies on a task: no comment, message, chat or inbox store; Reply on one\'s own task, and the owner on a student\'s, kept in it, drawn on its card',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'a comment kind back', p: 'kind' }, { what: 'Reply on a task not one\'s own', p: 'anyreply' }, { what: 'replies not drawn on the card', p: 'nocard' }, { what: 'a reply read back wrong', p: 'parse' }, { what: 'anyone reads or replies on another\'s tasks', p: 'anyone' }, { what: 'the writer taken from the request', p: 'forged' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('task-replies: ' + x)); console.log('task-replies: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
