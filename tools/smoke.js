#!/usr/bin/env node
/* @family. — tools/smoke.js THE ONE FAST CHECK (owner, 4 Dec: one check under 3 minutes so a typo cannot blank the live site): the built
   site, in jsdom, signed out: the home paints with no page error, then Guest, Learn and Maths, each with no page error. Then a made-up
   signed-in child (tools/lib/site-browser.js fixture, no real data): her Docket paints, a tap fills a task, and the one item pill (js/view.js
   itemPill_) carries its mark on both the Docket and a question, so one change to it shows on both. */
'use strict';
const SB = require('./lib/site-browser.js');
const text = pg => pg.evaluate(() => (document.getElementById('s-stuff') || {}).textContent || '');
const pick = (pg, t) => pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(b => b.textContent.trim() === t); if (b) b.click(); return !!b; }, t);
(async () => {
  const bad = [];
  const pg = await SB.open({ as: 'none', ready: () => !!document.querySelector('#s-stuff [data-do="sign-guest"]'), timeout: 60000 });
  if (!(await text(pg)).trim()) bad.push('home: drew nothing');
  for (const t of ['Guest', 'Learn', 'Maths']) {
    if (!(await pick(pg, t))) { bad.push('no "' + t + '" choice on ' + JSON.stringify((await text(pg)).slice(0, 200))); break; }
    await pg.waitForFunction(() => document.querySelectorAll('#s-stuff [data-do]').length > 1, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1500);
    if (!(await text(pg)).trim()) bad.push(t + ': drew nothing');
  }
  bad.push(...pg.errors.map(e => 'page error: ' + e));
  await pg.close();
  /* THE SIGNED-IN DOCKET (fixture child P-E1, her one task "Pack the kit bag"). */
  const kid = await SB.open({ as: 'child', ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 60000 });
  const task = 'Pack the kit bag', tickOf = t => kid.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do="tick"]')].find(b => b.textContent.trim() === t || b.textContent.trim() === t + ' \u00b7 1 of 1');
    return b ? b.getAttribute('aria-pressed') + '/' + b.dataset.item : ''; }, t);
  if (!(await pick(kid, 'Docket'))) bad.push('signed in: no Docket choice');
  await kid.waitForFunction(() => !!document.querySelector('#s-stuff [data-do="tick"]'), null, { timeout: 30000 }).catch(() => {});
  if ((await tickOf(task)) !== 'false/tick') bad.push('Docket: "' + task + '" not painted as an unfilled item pill: ' + JSON.stringify(await tickOf(task)));
  await pick(kid, task); await kid.waitForTimeout(300);
  if ((await tickOf(task)) !== 'true/tick') bad.push('Docket: tapping "' + task + '" did not fill it as 1 of 1: ' + JSON.stringify(await tickOf(task)));
  /* THE SAME ITEM PILL ON A QUESTION: Learn, then Answer, Maths, a paper whose questions are here, else the first choice each time, until a question asks. CI has no library words
     (LIB_PRIVATE=absent), so every question is given made-up words ("Q", key "A") as it comes. */
  await pick(kid, 'Docket');
  if (!(await pick(kid, 'Learn'))) bad.push('signed in: no Learn choice');
  const words = () => kid.evaluate(() => { learnRows_().forEach(x => { const w = learnWire_(x); if (w) LEARN.words[w] = { html: '<p>Made-up question words</p>', answer: 'A' }; }); LEARN.flying.clear(); paint(); });
  await kid.waitForTimeout(800);
  for (let i = 0; i < 12 && (await words(), !(await kid.evaluate(() => !!document.querySelector('#s-stuff [data-do="answer-clear"]')))); i++) {
    await kid.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].filter(b => !/·/.test(b.textContent) && !b.dataset.any); const ix = LEARN.index || {}, sliced = x => (ix.at || {})[x.paper_id] != null && !(ix.gen || {})[x.paper_id]; /* a choice that keeps a paper whose questions are in a slice. */ const leads = btn => kept_(learnRows_()).some(x => sliced(x) && facetOwn_(facetDef_(btn.dataset.f), x).some(w => spellKey_(w) === spellKey_(btn.dataset.v))); const b2 = ['Answer', 'Maths'].map(t => b.find(x => x.textContent.trim() === t)).find(Boolean) || b.find(leads) || b[0]; if (b2) b2.click(); });
    await kid.waitForTimeout(800); await words(); await kid.waitForTimeout(300); }
  const q = await kid.evaluate(() => (document.querySelector('#s-stuff [data-do="answer-clear"]') || { dataset: {} }).dataset.item || '');
  if (q !== 'answer') bad.push('Learn: no question painted with the item pill (data-item="answer"), got ' + JSON.stringify(q));
  /* THE QUESTION IS DRAWN WHOLE, INLINE (owner, 4 Dec: "add the questions back"): its words and its typed answer pill, nothing to open. */
  const whole = await kid.evaluate(() => { const c = (document.querySelector('#s-stuff [data-do="answer-clear"]') || document.body).closest('.card') || document.body;
    return { words: /Made-up question words/.test(c.textContent), box: !!c.querySelector('textarea.ans-box') }; });
  if (!whole.words) bad.push('Learn: the question card does not show its words');
  if (!whole.box) bad.push('Learn: the question card has no typed answer pill');
  bad.push(...kid.errors.map(e => 'signed in, page error: ' + e));
  await kid.close(); await SB.closeAll();
  bad.forEach(b => console.error('smoke: ' + b));
  console.log('smoke: ' + (bad.length ? bad.length + ' failure(s)' : 'guest home, Learn and Learn > Maths paint with no page error; a signed-in Docket paints, a tap fills a task, and the one item pill shows on the Docket and a question, drawn whole with its words and answer pill'));
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('smoke: ' + (e && e.stack || e)); process.exit(1); });
