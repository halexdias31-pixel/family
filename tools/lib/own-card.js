/* @family. — tools/lib/own-card.js ONE'S OWN CARD, REACHED THROUGH PERSON'S STEPS (owner, 14 Dec: no own-card exception; cards show only at a
   finished branch). One step of the walk, run in the page: where one's own card is drawn (its Sign out tool in view), 'there'; else, at the
   first step still offered, the choice that keeps one's own card (js/shell.js detailOwn_ of one's own row, ownCardOf_), or "Does not matter"
   where it holds none, tapped: 'chose <detail>'. Anything else says why it can not go on. Read by tools/lib/site-browser.js ownCard (Playwright)
   and tools/live-check.js (jsdom), which open Person first and call it (a function's source), waiting for the page between steps. */
'use strict';
const OWN_STEP = `() => {
  if (document.querySelector('#s-stuff .card [data-do="card-tool"][data-t="signout"]')) return 'there';
  const own = stuffTasksBuild_().find(x => ownCardOf_(x)); if (!own) return 'no own row among the people';
  for (const row of document.querySelectorAll('#s-stuff > p.chips:not(:first-child)')) {
    const cs = [...row.querySelectorAll('[data-do="filter"]')]; if (!cs.length) continue;
    const f = cs[0].dataset.f, vs = [].concat(detailOwn_(detailDef_(f) || f, own)).map(String);
    const c = cs.find(e => vs.indexOf(e.dataset.v) !== -1) || cs.find(e => e.dataset.v === ANY_);
    if (!c) return 'no choice at ' + f + ' keeps one\\'s own card';
    c.click(); return 'chose ' + f; }
  return 'no step left and no own card drawn';
}`;
/* THE SIGN IN CARD THE SAME WAY (owner, 15 Dec: no Sign in exception): through Person's steps to the Sign in task (js/sign.js signTaskOf_), until its pill is in view. */
const SIGN_STEP = OWN_STEP.replace("if (document.querySelector('#s-stuff .card [data-do=\"card-tool\"][data-t=\"signout\"]')) return 'there';", "if (document.querySelector('#s-stuff [data-sign]')) return 'there';")
  .replace("const own = stuffTasksBuild_().find(x => ownCardOf_(x)); if (!own) return 'no own row among the people';", "const own = stuffTasksBuild_().find(signTaskOf_); if (!own) return 'no Sign in among the people';")
  .replace("keeps one\\'s own card'", "keeps the Sign in card'").replace("'no step left and no own card drawn'", "'no step left and no Sign in card drawn'");
module.exports = { OWN_STEP, SIGN_STEP, STEPS: 10 };
