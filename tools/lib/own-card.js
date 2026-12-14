/* @family. — tools/lib/own-card.js ONE'S OWN CARD, REACHED THROUGH PERSON'S STEPS (owner, 14 Dec: no own-card exception; cards show only at a
   finished branch). One step of the walk, run in the page: where one's own card is drawn (its Sign out tool in view), 'there'; else, at the
   first step still offered, the choice that keeps one's own card (js/shell.js detailOwn_ of one's own row, ownCardOf_), or "Does not matter"
   where it holds none, tapped: 'chose <detail>'. Anything else says why it can not go on. Read by tools/lib/site-browser.js ownCard (Playwright)
   and tools/live-check.js (jsdom), which open Person first and call it (a function's source), waiting for the page between steps. */
'use strict';
const OWN_STEP = `() => {
  if (document.querySelector('#s-stuff .card [data-do="card-tool"][data-t="signout"]')) return 'there';
  const own = stuffItemsBuild_().find(x => ownCardOf_(x)); if (!own) return 'no own row among the people';
  for (const row of document.querySelectorAll('#s-stuff > p.chips:not(:first-child)')) {
    const cs = [...row.querySelectorAll('[data-do="filter"]')]; if (!cs.length) continue;
    const f = cs[0].dataset.f, vs = [].concat(detailOwn_(f, own)).map(String);
    const c = cs.find(e => vs.indexOf(e.dataset.v) !== -1) || cs.find(e => e.dataset.v === ANY_);
    if (!c) return 'no choice at ' + f + ' keeps one\\'s own card';
    c.click(); return 'chose ' + f; }
  return 'no step left and no own card drawn';
}`;
module.exports = { OWN_STEP, STEPS: 10 };
