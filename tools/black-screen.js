#!/usr/bin/env node
/* @family. — tools/black-screen.js DELETE THE FACTS, THE SITE DELETES ITSELF (owner, 2 Dec: "if I delete all the brute facts the whole site deletes
   itself — a black screen"). Opens the guest home twice on a phone: as built, it must show words; with data/settings/axioms.json emptied (FACTS as
   tools/facts-gate.js writes it from {}), it must show no words, no choice (button, link, field, picture) and a black background. Fails otherwise.
   Run in CI with the kept checks. because: should.once (the site derives all that follows from the facts; a change after which it does not is not made) */
'use strict';
const SB = require('./lib/site-browser.js');
const gate = require('./facts-gate.js');
const EMPTY = gate.block(gate.ids({})).split('\n')[1];
const look = () => ({ text: (document.body.innerText || '').trim(), choices: document.querySelectorAll('button,a,input,select,textarea,img,svg,canvas,[data-do]').length,
  bg: getComputedStyle(document.body).backgroundColor });
async function at(js) {
  const pg = await SB.open({ as: 'none', ready: false, settle: 5000, js });
  try { return await pg.evaluate(look); } finally { await pg.close(); }
}
(async () => {
  const bad = [];
  const was = await at(null);
  if (!was.text) bad.push('the site as built shows no words (the check cannot tell a black screen from a broken page)');
  const none = await at(t => t.replace(/const FACTS = \[[^\]]*\];/g, EMPTY).replace(/const FACT_WORDS = \[[^\]]*\];/g, 'const FACT_WORDS = [];'));
  if (none.text) bad.push('with no facts the page still says: ' + JSON.stringify(none.text.slice(0, 200)));
  if (none.choices) bad.push('with no facts the page still offers ' + none.choices + ' choice(s)');
  if (!/^rgb\(0, 0, 0\)$/.test(none.bg)) bad.push('with no facts the background is ' + none.bg + ', not black');
  bad.forEach(b => console.error('black-screen: ' + b));
  console.log('black-screen: ' + (bad.length ? bad.length + ' failure(s)' : 'with facts ' + was.text.length + ' characters shown; with none, a black screen'));
  await SB.closeAll().catch(() => {});
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
// @check (tools/check.js runs it in CI)
