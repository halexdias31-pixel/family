#!/usr/bin/env node
/* @family. — tools/smoke.js THE ONE FAST CHECK (owner, 4 Dec: one check under 3 minutes so a typo cannot blank the live site): the built
   site, in jsdom, signed out: the first paint is the Finder's home (no sign-in screen, no Guest), then Task and Maths, each with no page error. Then a made-up
   signed-in child (tools/lib/site-browser.js fixture, no real data): her Task › Made by me list (the Docket) paints, a tap fills a task, and the one item pill (js/view.js
   taskPill_) carries its mark on both the Docket and a question, so one change to it shows on both. */
'use strict';
const SB = require('./lib/site-browser.js');
const W = require('./words.js').words(); /* the site's own words, never typed again */
const { cardShapes } = require('./lib/empty-shape.js');
const text = pg => pg.evaluate(() => (document.getElementById('s-stuff') || {}).textContent || '');
/* ONE'S OWN, BY ITS ADDRESS (owner, 11 Dec: no hand-pinned step order): Kind › Whose › Made by me opened as a link would, so the walk never assumes whose is the next step. */
const mine = async (pg, kind) => { const ok = await pg.evaluate(k => { const d = detailDef_('whose'); if (!d) return false; location.hash = 'type=' + encodeURIComponent(k) + '&whose=' + encodeURIComponent(text_('made-mine')); addrRead_(); paint(); return true; }, kind); await SB.settled(pg); return ok; };
const pick = (pg, t) => pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(b => b.textContent.trim() === t); if (b) b.click(); return !!b; }, t);
(async () => {
  const bad = [];
  /* THE MARKER, AS THE OWNER MET IT (4 Dec: "6.93 cm (√48)" was 0 of 3): each right form is right, units and brackets aside. */
  global.WORDS_FILE = global.WORDS_FILE || {};
  const MK = require('../js/shared-marking.js'), K = '<b><b>6.93 cm</b> (&radic;48)</b>', ACC = 'rule: count 1, each over 6.918, each under 6.938 | 6.928 | √48 | 4√3';
  ['6.93 cm (√48)', '6.93', '6.93cm', '4√3', '√48'].forEach(t => { if (!MK.markAccepts_(t, K, ACC, '|')) bad.push('marker: "' + t + '" is right but was marked wrong'); });
  ['7', '48', '√3'].forEach(t => { if (MK.markAccepts_(t, K, ACC, '|')) bad.push('marker: "' + t + '" is wrong but was marked right'); });
  const pg = await SB.open({ as: 'none', ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 60000 });
  if (!(await text(pg)).trim()) bad.push('home: drew nothing');
  /* THE FIRST PAINT IS THE FINDER (owner, 9 Dec): a guest lands on the Finder's home, the first split of the stored data (owner, 10 Dec:
     Task, Person) its choices at once; no sign-in
     screen, no Guest button, no name box. */
  const first = await pg.evaluate(() => ({ shelves: [...document.querySelectorAll('#s-stuff [data-do="filter"][data-f="type"]')].map(b => b.textContent.trim()),
    door: !!document.querySelector('#in-name, .sign-box, [data-do="sign-guest"], [data-do="sign-digit"]') || [...document.querySelectorAll('#s-stuff [data-do]')].some(b => b.textContent.trim() === 'Guest') }));
  if (first.door) bad.push('first paint: a sign-in screen or a Guest button is drawn');
  ['Task', 'Person'].forEach(k => { if (first.shelves.indexOf(k) === -1) bad.push('first paint: the Finder home has no ' + k + ' choice: ' + JSON.stringify(first.shelves)); });
  /* TASK, THEN WHATEVER THE RULE ASKS (owner, 7 Dec: general before specific, js/view.js nextSteps), each answered "Does not matter" until Maths is a choice. */
  const steps = ['Task']; for (let k = 0; k < 14; k++) steps.push(null); let maths = false;
  for (let t of steps) {
    if (t === null) { if (await pick(pg, 'Maths')) t = 'Maths'; else { t = W['doesnt-matter']; if (!(await pick(pg, t))) { bad.push('no "Maths" choice, and nothing the rule asks, on ' + JSON.stringify((await text(pg)).slice(0, 200))); break; } } }
    else if (!(await pick(pg, t))) { bad.push('no "' + t + '" choice on ' + JSON.stringify((await text(pg)).slice(0, 200))); break; }
    await pg.waitForFunction(() => document.querySelectorAll('#s-stuff [data-do]').length > 1, null, { timeout: 30000 }).catch(() => {}); await SB.settled(pg);
    if (!(await text(pg)).trim()) bad.push(t + ': drew nothing');
    if (t === 'Maths') { maths = true; break; }
  }
  if (!maths && !bad.length) bad.push('Task: Maths was never a choice in fourteen steps of what the rule asks');
  bad.push(...pg.errors.map(e => 'page error: ' + e));
  await pg.close();
  /* PEOPLE › SIGN IN (owner, 9 Dec): a made-up handle and PIN against the fixture, typed "handle PIN" into the Sign in item's one pill, as a
     guest sees it under People; a wrong PIN is said on the item; the right one signs in, and the same item then says Sign out and takes "sign out". */
  const SI = { handle: 'testkid', pin: '1357' };
  const inn = await SB.open({ as: 'none', ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 60000,
    answer: q => (q.action !== 'verifyLogin' ? null : q.name === SI.handle && q.pin === SI.pin
      ? { success: true, name: 'Test Student', handle: SI.handle, personId: 'P-E1', role: 'student', roles: ['student'], rank: 'student', token: 'tok' } : { success: false, error: W['msg-wrong-pin-handle'] }) });
  if (!(await SB.signInItem(inn, SI.handle, '2468'))) bad.push('sign-in: no Sign in item under People for a guest');
  await inn.waitForFunction(() => /Wrong PIN/.test(document.getElementById('s-stuff').textContent), null, { timeout: 15000 }).catch(() => bad.push('sign-in: a wrong PIN was not said on the item'));
  if (await inn.evaluate(() => !!USER)) bad.push('sign-in: a wrong PIN signed in');
  await SB.signInItem(inn, SI.handle, SI.pin);
  await inn.waitForFunction(() => !!USER, null, { timeout: 15000 }).catch(() => bad.push('sign-in: "handle PIN" did not sign in'));
  /* SIGNED IN, NO SIGN-OUT CARD AMONG THE PEOPLE (owner, 12 Dec): one signs out from one's own card, reached through Person's steps, its Sign out tool */
  if (await inn.evaluate(() => !!document.querySelector('#s-stuff [data-sign]'))) bad.push('sign-in: signed in, a Sign out card is still among the people');
  { const why = await SB.ownCard(inn); if (why) bad.push('sign-in: own card not reached through Person\'s steps: ' + why); } /* no own-card exception (owner, 14 Dec) */
  await inn.waitForFunction(() => !!document.querySelector('#s-stuff .card [data-do="card-tool"][data-t="signout"]'), null, { timeout: 15000 }).catch(() => bad.push('sign-in: signed in, no Sign out on their own card'));
  await inn.evaluate(() => { const b = document.querySelector('#s-stuff .card [data-do="card-tool"][data-t="signout"]'); if (b) b.click(); });
  await inn.waitForFunction(() => !USER, null, { timeout: 5000 }).catch(() => bad.push('sign-out: Sign out on their own card did not sign out'));
  bad.push(...inn.errors.map(e => 'sign-in, page error: ' + e));
  await inn.close();
  /* SIGN IN, THEN CHANGE PIN (owner, 4 Dec), on the one path, against the fixture: a made-up account the owner made (nobody signs up)
     signs in through People › Sign in; then own settings › Change PIN › 4 wrong digits
     (one reply pill) › 4 current and 4 new, saved on the eighth. */
  const NA = { handle: 'TestnewZ2026', pin: '2468', next: '1593' }, sent = [];
  let pinNow = NA.pin;
  const mk = await SB.open({ as: 'none', ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 60000,
    answer: q => { if ((q.action === 'verifyLogin' && !q.probe) || (q.action === 'task' && q.what + ':' + q.door === 'pin:save')) sent.push(q.action === 'task' ? 'changePin' : q.action);
      if (q.action === 'register') sent.push('register');
      if (q.action === 'verifyLogin') return q.name === NA.handle && q.pin === NA.pin ? { success: true, name: NA.handle, handle: NA.handle, personId: 'P-NEW', role: 'client', roles: ['client'], rank: 'member', token: 'tok-new' } : { success: false, error: 'bad register' };
      if ((q.action === 'task' && q.what + ':' + q.door === 'pin:save')) { if (q.currentPin !== pinNow) return { success: false, error: W['msg-that-is-not-your-current-pin'] }; pinNow = q.newPin; return { success: true, token: 'tok-2' }; }
      return null; } });
  const tap = (sel) => mk.evaluate(sel => { const b = document.querySelector(sel); if (b) b.click(); return !!b; }, sel);
  const digits = async ds => { for (const d of ds) if (!(await tap('#s-stuff [data-do="sign-digit"][data-d="' + d + '"]'))) return false; return true; };
  /* ANYONE SIGNS UP (owner, 22 Dec): on the Sign in card itself (new <name> <PIN>), never a separate Create account choice. */
  if (await mk.evaluate(() => !!document.querySelector('[data-do="sign-create"]'))) bad.push('sign-up: a Create account choice is drawn');
  await SB.signInItem(mk, NA.handle, NA.pin, { home: true });
  {
    await mk.waitForFunction(() => !!USER, null, { timeout: 5000 }).catch(() => bad.push('sign-in: "handle PIN" did not land signed in'));
    if (sent[0] !== 'verifyLogin' || sent.indexOf('register') !== -1) bad.push('sign-in: sent ' + JSON.stringify(sent));
    /* PERSON › MADE BY ME, from the home row, holds their own card, which is their settings (owner, 7 Dec; no handle on the path: owner, 10 Dec). */
    const PEOPLE = '#s-stuff [data-do="filter"][data-f="type"][data-v="Person"]';
    await mk.waitForFunction(s => !!document.querySelector(s), PEOPLE, { timeout: 15000 }).catch(() => bad.push('Person: no Person choice on the signed-in home row'));
    await tap(PEOPLE);
    { const why = await SB.ownCard(mk); if (why) bad.push('Person: own card not reached through Person\'s steps: ' + why); } /* through Person's steps like any card (owner, 14 Dec: no own-card exception) */
    await mk.waitForFunction(() => !!document.querySelector('#s-stuff .card [data-do="card-tool"][data-t="signout"]'), null, { timeout: 5000 }).catch(() => bad.push('Person: no Sign out on their own card')); /* in its one row (kinds.json actions, self) */
    if (await mk.evaluate(() => !!document.querySelector('#s-stuff [data-do="sign-me"]'))) bad.push('Person: a separate Me choice is still drawn');
    await mk.waitForFunction(() => !!document.querySelector('#s-stuff [data-do="card-tool"][data-t="pin"]'), null, { timeout: 5000 }).catch(() => bad.push('change PIN: no Change PIN choice on own settings'));
    await tap('#s-stuff [data-do="card-tool"][data-t="pin"]');
    await digits('0000' + NA.next); await mk.waitForTimeout(300);
    const saidN = await mk.evaluate(() => [...document.querySelectorAll('#s-stuff')].map(e => e.textContent).join('').split(text_('msg-that-is-not-your-current-pin')).length - 1);
    if (saidN !== 1) bad.push('change PIN: a wrong current PIN did not say so in one reply pill (' + saidN + ')');
    await digits(NA.pin + NA.next); await mk.waitForTimeout(300);
    if (pinNow !== NA.next) bad.push('change PIN: the eighth digit did not save the new PIN');
    if ((await mk.evaluate(() => USER && USER.token)) !== 'tok-2') bad.push('change PIN: the new session was not kept');
  }
  bad.push(...mk.errors.map(e => 'create/change PIN, page error: ' + e));
  await mk.close();
  /* A SIGNED-IN OPEN IS NEVER ONLY EMPTY CARDS (owner, 5 Dec: 6-10 s of shapes on his phone). The backend stalled: with this person's last
     payload kept (store.js dataKeep_), their screen is drawn from it at once; with none, the path alone until it comes. One path for everyone (owner, 9 Dec): a child's is kept
     too, and cleared on sign-out (tools/checks/kept-child.js times it and plants both breaks). */
  const ad = await SB.open({ as: 'admin' });
  const keptCopy = await ad.evaluate(() => localStorage.getItem('familyData'));
  await ad.close();
  if (!keptCopy) bad.push('kept payload: a signed-in adult\'s payload was not kept for the next open');
  else {
    const fast = await SB.open({ as: 'admin', stall: true, seed: { familyData: keptCopy }, ready: false, settle: 3000 });
    const got = await fast.evaluate(() => ({ keys: Object.keys(DATA || {}).length, busy: document.querySelectorAll('#s-stuff [aria-busy="true"]').length, t: document.getElementById('s-stuff').textContent.trim().slice(0, 120) }));
    if (!got.keys || got.busy || !got.t) bad.push('kept payload: with the backend stalled, the kept copy was not drawn at once: ' + JSON.stringify(got));
    bad.push(...fast.errors.map(e => 'kept payload, page error: ' + e)); await fast.close();
  }
  /* A FAILED LOAD IS SAID (owner, 5 Dec): the backend's error is drawn with Try again (never a sign-out), and told once to the log (clientError). */
  const told = [];
  const bad1 = await SB.open({ as: 'admin', ready: false, settle: 3000, answer: q => (q.action === 'clientError' ? (told.push(q), { success: true }) : !q.action ? { error: 'boom-test' } : null) });
  const fail = await bad1.evaluate(() => ({ t: document.getElementById('s-stuff').textContent, again: !!document.querySelector('#s-stuff [data-do="reload"]') && !document.querySelector('#s-stuff [data-do="signout"]'), busy: document.querySelectorAll('#s-stuff [aria-busy="true"]').length }));
  if (!/boom-test/.test(fail.t) || !fail.again || fail.busy) bad.push('failed load: the error and Try again (never a sign-out) were not drawn: ' + JSON.stringify(fail).slice(0, 200));
  if (told.length !== 1 || !/boom-test/.test(told[0].what || '')) bad.push('failed load: not told to the log once (clientError): ' + told.length);
  await bad1.close();
  const cold = await SB.open({ as: 'admin', stall: true, ready: false, settle: 1500 });
  { const c = await cold.evaluate(cardShapes); /* the one rule (tools/lib/empty-shape.js): the path alone is a loading state; an empty shape, or a blank screen, is not */
    if (!c.drawn || !c.path) bad.push('first open: signed in with nothing kept and the backend stalled, not the path alone: ' + JSON.stringify(c)); }
  await cold.close();
  /* THE SIGNED-IN DOCKET (fixture child P-E1, her one task "Pack the kit bag"). */
  const kid = await SB.open({ as: 'child', ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 60000 });
  { let c = null; try { c = JSON.parse(await kid.evaluate(() => localStorage.getItem('familyData')) || 'null'); } catch (e) { c = null; }
    if (!c || !c.d) bad.push('kept payload: a child\'s payload was not kept for the next open (one path for every signed-in person)'); }
  const task = 'Pack the kit bag', tickOf = t => kid.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff .card .ans-box[data-task]')].find(b => String(b.closest('.card').textContent || '').indexOf(t) !== -1); /* the one card's circle is its tick (item 20) */
    return b ? ((b.closest('.card').querySelector('[data-f="got"]') || {}).textContent === (b.closest('.card').querySelector('[data-f="outOf"]') || { textContent: '' }).textContent.replace(/\D+/g, '')) + '/tick' : ''; }, t); /* done is the mark (owner, 13 Dec: the tag is empty) */
  /* HER OWN LIST IS TASK › WHOSE › MADE BY ME (owner, 9 Dec: no My tasks category; Docket is just a name), the one order kept. */
  if (!(await pick(kid, 'Task'))) bad.push('signed in: no Task choice');
  if (!(await mine(kid, 'Task'))) bad.push('signed in: no Task › Made by me');
  await kid.waitForFunction(() => !!document.querySelector('#s-stuff .ans-box[data-task]'), null, { timeout: 30000 }).catch(() => {});
  if ((await tickOf(task)) !== 'false/tick') bad.push('Docket: "' + task + '" not painted as an unfilled item pill: ' + JSON.stringify(await tickOf(task)));
  /* A TICK KEEPS THE LIST (owner, 5 Dec): the paint right after the tap still holds every card. */
  const kept = await kid.evaluate(t => { const L = () => document.querySelectorAll('#s-stuff .ans-box[data-task]').length, n = L();
    const b = [...document.querySelectorAll('#s-stuff .card .ans-box[data-task]')].find(b => String(b.closest('.card').textContent || '').indexOf(t) !== -1); if (b) { b.value = ((b.closest('.card').querySelector('[data-f="got"]') || {}).textContent === (b.closest('.card').querySelector('[data-f="outOf"]') || { textContent: '' }).textContent.replace(/\D+/g, '')) ? '' : 'done'; /* the tag is empty; done is the mark (owner, 13 Dec) */ b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); } paint(); return [n, L()]; }, task);
  if (!kept[0] || kept[1] !== kept[0]) bad.push('Docket: a tick blanked the list, cards ' + JSON.stringify(kept));
  await kid.waitForTimeout(300);
  if ((await tickOf(task)) !== 'true/tick') bad.push('Docket: tapping "' + task + '" did not fill its circle: ' + JSON.stringify(await tickOf(task)));
  /* DONE · UNDO (owner, 4 Dec): for five seconds after a tick the one reply pill takes it back. */
  const undo = await kid.evaluate(() => { const b = document.querySelector('#s-stuff [data-do="undo"], #topbar [data-do="undo"], [data-do="undo"]'); if (b) b.click(); return b ? (b.getAttribute('aria-label') || b.textContent.trim()) : ''; });
  if (undo !== 'Done \u00b7 Undo') bad.push('Docket: no "Done \u00b7 Undo" pill after a tick, got ' + JSON.stringify(undo));
  else { await kid.waitForTimeout(300); if ((await tickOf(task)) !== 'false/tick') bad.push('Docket: Undo did not take the tick back: ' + JSON.stringify(await tickOf(task))); await kid.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff .card .ans-box[data-task]')].find(b => String(b.closest('.card').textContent || '').indexOf(t) !== -1); if (b) { b.value = ((b.closest('.card').querySelector('[data-f="got"]') || {}).textContent === (b.closest('.card').querySelector('[data-f="outOf"]') || { textContent: '' }).textContent.replace(/\D+/g, '')) ? '' : 'done'; /* the tag is empty; done is the mark (owner, 13 Dec) */ b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); } }, task); /* its circle again, never its name pill (that narrows the Finder) */ await kid.waitForTimeout(300); }
  /* ONE LIST, ONE BOUNDARY (owner, 7 Dec): today's items, then at most the one boundary, Later (tools/checks/docket-one-list.js). */
  const heads = await kid.evaluate(() => [...document.querySelectorAll('#s-stuff > p.day')].map(p => (p.firstElementChild || p).textContent.trim().replace(/ \u00b7 \d+$/, '')));
  if (!/^(Later)?(\|?No date)?$/.test(heads.join('|'))) bad.push('Docket: not the Docket order (Later, then No date), got ' + JSON.stringify(heads));
  /* A MADE-UP ONLINE LESSON SHOWS ITS MEETING LINK (owner, 4 Dec): a "Join meeting" pill in its card's one row, a link that opens in a new tab. */
  const join = await kid.evaluate(([MEET, NOW]) => { const at = new Date(NOW + 864e5).toISOString().slice(0, 10) + 'T18:00';
    const k = (stuffTasksBuild_().find(tickListed_) || {}).kind || 'docket', h = ((rows => rows.map(x => card_(x, [], false, rows, rows)).join('')) /* the list's rows (listRows_) by the one card */)(listRows_([{ id: 'L-on', kind: k, when: { start: at, dates: [at] }, rrule: '', minutes: 60, learners: ['P-E1'], subject: 'Maths', title: 'Lesson Maths', venue: MEET }]));
    const t = document.createElement('template'); t.innerHTML = h; const a = t.content.querySelector('a[href="' + MEET + '"][target="_blank"]');
    return { a: !!a, line: a ? a.textContent.trim() : h.slice(0, 300), card: !!(a && a.closest('.card > div > .item')) }; }, [require('./lib/made-up.js').MEET_URL, SB.NOW]); /* a pill in the card's one row (owner, 6 Dec: every detail a pill) */
  if (!join.a || !join.card || join.line !== 'Join meeting') bad.push('Docket: a made-up online lesson shows no "Join meeting" pill in its card row opening a new tab: ' + JSON.stringify(join));
  /* A LINK THAT IS NO MEETING (owner, 5 Dec: a Google Doc said "Join meeting"): its one link line is "Open <host>", in a new tab. */
  const doc = await kid.evaluate(() => { const k = (stuffTasksBuild_().find(tickListed_) || {}).kind || 'docket', u = 'https://docs.google.com/document/d/x1/edit';
    const t = document.createElement('template'); t.innerHTML = ((rows => rows.map(x => card_(x, [], false, rows, rows)).join('')) /* the list's rows (listRows_) by the one card */)(listRows_([{ id: 'T-doc', kind: k, title: 'Portfolio Part 2: Essay', link: u }]));
    const a = t.content.querySelector('a[href="' + u + '"][target="_blank"]'); return a ? a.textContent.trim() : t.innerHTML.slice(0, 300); });
  if (doc !== 'Open docs.google.com') bad.push('Docket: a Google Doc link is not labelled "Open docs.google.com": ' + JSON.stringify(doc));
  /* THE SAME ITEM PILL ON A QUESTION: Learn, then Answer, Maths, a paper whose questions are here, else the first choice each time, until a question asks. CI has no library words
     (LIB_PRIVATE=absent), so every question is given made-up words ("Q", key "A") as it comes. */
  await kid.evaluate(() => pathGo_({ t: 'clear' })); await SB.settled(kid);
  if (!(await pick(kid, 'Task'))) bad.push('signed in: no Task choice');
  const words = () => kid.evaluate(() => { learnRows_().forEach(x => { const w = learnWire_(x); if (w) LEARN.words[w] = { html: '<p>Made-up question words</p>', answer: 'A' }; }); askClear_('words:'); paint(); });
  await kid.waitForFunction(() => !!LEARN.index, null, { timeout: 60000 }).catch(() => {}); await SB.settled(kid); /* the paper below is one of the library's */
  /* ONE STEP IN, THEN THE PAPER'S ADDRESS (the screen is a function of the address, tools/path-walk.js walks the steps): Learn is tapped, then
     the address of one sliced maths paper is opened at once, as a link would, and the walk below takes only what is left to a question. */
  await kid.evaluate(() => { const ix = LEARN.index || {}, T = kept_(learnRows_()).filter(x => (ix.at || {})[x.paper_id] != null && !(ix.gen || {})[x.paper_id] && /math/i.test(x.subject || '')).pop(); window.__T = T;
    if (!T) return; const q = ['type=Task', 'category=Questions']; ['exam', 'tier', 'examBoard', 'examYear', 'month', 'set'].forEach(f => { const d = detailDef_(f), w = d && detailOwn_(d, T)[0]; if (w != null && w !== '') q.push(f + '=' + encodeURIComponent(w)); });
    q.push('paperSide=Question'); /* its question side, whatever step the generality rule asks next */
    location.hash = q.join('&'); addrRead_(); paint(); /* opened as a link would be: the screen read from the address */ });
  await SB.settled(kid);
  for (let i = 0; i < 24 && (await words(), !(await kid.evaluate(() => !!document.querySelector('#s-stuff textarea.ans-box')))); i++) {
    await kid.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].filter(b => !/·/.test(b.textContent) && !b.dataset.any); const ix = LEARN.index || {}, sliced = x => (ix.at || {})[x.paper_id] != null && !(ix.gen || {})[x.paper_id]; /* one maths paper whose questions are in a slice, and at each step the choice it answers, whatever the rule asks first. */ window.__T = window.__T || kept_(learnRows_()).filter(x => sliced(x) && /math/i.test(x.subject || '')).pop(); const T = window.__T; const leads = btn => !!T && detailOwn_(detailDef_(btn.dataset.f), T).some(w => spellKey_(w) === spellKey_(btn.dataset.v)); const b2 = ['Questions', 'Question'].map(t => b.find(x => x.textContent.trim() === t)).find(Boolean) || b.find(leads) || b[0]; if (b2) b2.click(); return b2 ? b2.dataset.f + '=' + b2.textContent.trim().slice(0, 30) : 'none'; }).then(w => process.env.SMOKE_SAY && console.log('smoke step: ' + w));
    await SB.settled(kid); await words(); await SB.settled(kid, { quiet: 150 }); }
  if (!(await kid.evaluate(() => !!document.querySelector('#s-stuff textarea.ans-box')))) bad.push('Learn: no question painted with its typed answer pill');
  /* THE QUESTION IS DRAWN WHOLE, INLINE (owner, 4 Dec: "add the questions back"): its words and its typed answer pill, nothing to open. */
  const whole = await kid.evaluate(() => { const c = (document.querySelector('#s-stuff textarea.ans-box') || document.body).closest('.card') || document.body;
    return { words: /Made-up question words/.test(c.textContent), box: !!c.querySelector('textarea.ans-box') }; });
  if (!whole.words) bad.push('Learn: the question card does not show its words');
  if (!whole.box) bad.push('Learn: the question card has no typed answer pill');
  /* NO SIGN PILLS, NO CLEAR PILL (owner, 5 Dec); a question whose key is a number opens inputmode="decimal". */
  const aid = await kid.evaluate(() => { const x = learnRows_().find(x => learnAsk_(x) && /math/i.test(x.subject || ''));
    const num = x ? learnMathsAid_(Object.assign({}, x, markPublic_(Object.assign({}, x, { [learnAsk_(x).key]: '12.5' }), learnAsk_(x)))) /* the server's words of a number key (js/shared-mark-one.js markPublic_) */.attrs.inputmode : ''; return { extra: !!document.querySelector('#s-stuff [data-do="ins"], #s-stuff [data-do="answer-clear"]'), num }; });
  if (aid.extra) bad.push('Learn: a sign or clear pill is still drawn under a question');
  if (aid.num !== 'decimal') bad.push('Learn: a number answer does not open the decimal keypad: ' + JSON.stringify(aid.num));
  bad.push(...kid.errors.map(e => 'signed in, page error: ' + e));
  /* SIGNED OUT, NOTHING OF HERS STAYS (owner, 9 Dec): her kept copy is cleared. */
  await kid.evaluate(() => pathGo_({ t: 'signout' })); await kid.waitForTimeout(200);
  if (await kid.evaluate(() => localStorage.getItem('familyData'))) bad.push('kept payload: signing out left a child\'s stored copy on the phone');
  await kid.close(); await SB.closeAll();
  bad.forEach(b => console.error('smoke: ' + b));
  console.log('smoke: ' + (bad.length ? bad.length + ' failure(s)' : 'guest home (Task, Person), Task and Task > Maths paint with no page error; a signed-in Task > Made by me paints as one list (today, then Later), an online lesson shows its Join link, a tap fills a task, and the one item pill shows on the Docket and a question, drawn whole with its words and answer pill'));
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('smoke: ' + (e && e.stack || e)); process.exit(1); });
