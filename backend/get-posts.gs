/* @family. — doGet's payload: what is the viewer's own. Called from doGet in doget.gs (1140). */


/* Answers. (Discount codes and waiting-list seat prices went with payments: nothing read them.) */
function getViewerBits_(meAsked, viewerIsAdmin, payload) {
  /* ---------- WHAT THIS PERSON LAST SENT FOR EACH QUESTION (theirs alone) § */
  try {
    payload.entries = entrysFor_(meAsked);
  } catch (err) { payload.entries = { for: '', mine: {} }; }


  /* THE SETUP CARD AND CLAUDE'S OPEN NOTES ARE NOT ON THE PAYLOAD (owner, 10 Dec: signed in was slow): no screen reads them, and the setup
     status was rebuilt (every script property, every trigger) on each admin open, 27 KB. `?setup` and the notes' own reads still answer. */

  /* ---------- WHAT AN ADMIN REPORTED AND NOBODY HAS FIXED (486): `kind|id` only, so a card can say "flagged to fix" ---------- */
  try { payload.reportedItems = reportedTasks_(); } catch (err) { payload.reportedItems = []; }
  /* AND THE VIEWER'S OWN FLAGS (owner, 16 Nov), so each flag tile is drawn on or off. */
  try { payload.myFlags = meAsked ? myFlags_(meAsked[colName_('personId')]) : []; } catch (err) { payload.myFlags = []; }

  /* NO SPOTLIGHT (form: a pill only if choosing it does something; should: the site never chooses for a person): nothing is put in front of everybody. */

  /* THE DAYS NOBODY IS TAUGHT — bank holidays and INSET days. § */

  /* `payload.splashOff` WAS HERE, always []: the splashes are read off the repository (data/settings) and nothing read this key (433). */
}

/* ---------- POSTS (owner, 26 Dec: "you create a task, but it's basically a post... people see it, or the feed of posts, through the
   Finder"): a post is any task holding a picture (its `image`, put on by the New task card, post-account.gs taskPicturePut_); nothing else
   makes one and no feed list exists. Public as decided for the social feed: each is sent to every viewer, a guest too, shared with the
   guest account (schema.json sees.guest) as a public person card is, and the Finder finds it among the tasks by the details it carries.
   WHO MAY POST PUBLICLY (safer default, a decision for the owner): only one known to be an adult (a date of birth at or over the age where
   they live, people.gs relationsOf_ adultAge, as a whole name is shown); a child's or an unknown age's picture stays their own task,
   shared by the parent link alone. A walk's made-up account is nobody's post but its own (as on the Person step). The maker's own copy is
   already among their tasks, so it is not sent twice. tools/checks/posts.js § */
function getPosts_(meAsked, people, payload) {
  try {
    const me = meAsked ? pidOf_(meAsked) : '';
    payload.postTasks = postsPublicPure_((people || []).filter(r => pidOf_(r) && pidOf_(r) !== me && S(r[colName_('cameFrom')]) !== SWEEP_CAME && relationsOf_(r).adultAge)
      .map(r => ({ id: pidOf_(r), tasks: docketTasksOf_(r) })), S(TASK_STORE_KINDS.guest), DELETED_F, colName_('madeBy'));
  } catch (err) { payload.postTasks = []; }
}
/* Pure. Each grown-up's (`people`, already only those who may post publicly) tasks holding a Drive picture and not deleted, as public rows:
   its title, picture and when, made by them, shared with the guest; its id the maker's and the task's own (as shared tasks are). */
function postsPublicPure_(people, guest, deletedF, madeByF) {
  const pic = v => /^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view$/.test(String(v || ''));
  return [].concat(...(people || []).map(p => (p.tasks || []).filter(t => t && t.id != null && String(t.id) !== '' && pic(t.image) && !t[deletedF])
    .map(t => Object.assign({ id: p.id + ':' + t.id, title: String(t.title || ''), image: t.image, [madeByF]: p.id, shared_with: [guest] }, t.when ? { when: t.when } : {}))));
}
