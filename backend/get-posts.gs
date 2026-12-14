/* @family. — doGet's payload: what is the viewer's own. Called from doGet in doget.gs (1140). */


/* Answers. (Discount codes and waiting-list seat prices went with payments: nothing read them.) */
function getViewerBits_(meAsked, viewerIsAdmin, payload) {
  /* ---------- WHAT THIS PERSON LAST SENT FOR EACH QUESTION (theirs alone) § */
  try {
    payload.submissions = submissionsFor_(meAsked);
  } catch (err) { payload.submissions = { for: '', mine: {} }; }


  /* THE SETUP CARD AND CLAUDE'S OPEN NOTES ARE NOT ON THE PAYLOAD (owner, 10 Dec: signed in was slow): no screen reads them, and the setup
     status was rebuilt (every script property, every trigger) on each admin open, 27 KB. `?setup` and the notes' own reads still answer. */

  /* ---------- WHAT AN ADMIN REPORTED AND NOBODY HAS FIXED (486): `kind|id` only, so a card can say "flagged to fix" ---------- */
  try { payload.reportedItems = reportedItems_(); } catch (err) { payload.reportedItems = []; }
  /* AND THE VIEWER'S OWN FLAGS (owner, 16 Nov), so each flag tile is drawn on or off. */
  try { payload.myFlags = meAsked ? myFlags_(meAsked[colName_('personId')]) : []; } catch (err) { payload.myFlags = []; }

  /* NO SPOTLIGHT (form: a pill only if choosing it does something; should: the site never chooses for a person): nothing is put in front of everybody. */

  /* THE DAYS NOBODY IS TAUGHT — bank holidays and INSET days. § */

  /* `payload.splashOff` WAS HERE, always []: the splashes are read off the repository (data/settings) and nothing read this key (433). */
}
