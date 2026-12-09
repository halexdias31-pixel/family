/* @family. — doGet's payload: what is the viewer's own. Called from doGet in doget.gs (1140). */


/* Answers. (Discount codes and waiting-list seat prices went with payments: nothing read them.) */
function getViewerBits_(meAsked, viewerIsAdmin, payload) {
  /* ---------- WHAT THIS PERSON LAST SENT FOR EACH QUESTION, AND — FOR AN ADMIN — HOW EVERYBODY IS DOING § */
  try {
    payload.submissions = submissionsFor_(meAsked, viewerIsAdmin);
  } catch (err) { payload.submissions = { for: '', mine: {} }; }


  if (viewerIsAdmin) {
    /* THE SETUP CARD ON YOU (361) — versions, run-once jobs, triggers. Fresh every time. */
    try { payload.setup = setupStatus_(); } catch (err) { payload.setup = { error: String(err && err.message || err) }; }
    /* THE OPEN NOTES FOR CLAUDE (484), the admin's alone. */
    try { payload.claudeNotes = claudeNotesOpen_(); } catch (err) { payload.claudeNotes = []; }
  }

  /* ---------- WHAT AN ADMIN REPORTED AND NOBODY HAS FIXED (486): `kind|id` only, so a card can say "flagged to fix" ---------- */
  try { payload.reportedItems = reportedItems_(); } catch (err) { payload.reportedItems = []; }
  /* AND THE VIEWER'S OWN FLAGS (owner, 16 Nov), so each flag tile is drawn on or off. */
  try { payload.myFlags = meAsked ? myFlags_(meAsked[colName_('personId')]) : []; } catch (err) { payload.myFlags = []; }

  /* NO SPOTLIGHT (form: a pill only if choosing it does a thing; should: the site never chooses for a person): nothing is put in front of everybody. */

  /* THE DAYS NOBODY IS TAUGHT — bank holidays and INSET days. § */

  /* `payload.splashOff` WAS HERE, always []: the splashes are read off the repository (data/settings) and nothing read this key (433). */
}
