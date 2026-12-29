#!/usr/bin/env node
/* @family. — tools/path-walk.js THE SCREEN IS A PURE FUNCTION OF (ADDRESS, DATA) (owner, 5 Dec: his five design rules, docs/owner-queue.md):
   a property check. A made-up child (tools/fixtures/made-up.js) walks a random sequence of steps: a next choice added to the path, a path
   pill taken off, the path cleared, back, forward, a reload, signing out, signing back in (owner, 6 Dec: the spine never bugs out). After every step the body is never empty (something under the path), and the screen equals
   a fresh load of the same address by the same person (signed in or out), and
   taking off the last pill chosen gives back exactly the screen before it was chosen. `--breaks` walks short fixed walks with each planted
   break (tools/ci.js runs it), each of which must be caught. The seed is printed, so a failure can be walked again:
   PATH_SEED=<n> node tools/path-walk.js. Run by tools/ci.js after the smoke test. */
'use strict';
const SB = require('./lib/site-browser.js');
const STEPS = +(process.env.PATH_STEPS || 8);
/* PLANTED BREAKS: each a change to the page's code that the walk must catch (the reducer's and the slice probe's moved to any-pill and slices-come, where one page or none catches them). */
const PLANTS = {
  'back not read from the address': t => t.replace("window.addEventListener('popstate', () => { addrRead_(); paint(); });", ''),
  'a chosen paper\'s question row hidden': t => t.replace('const row = row0;', 'const row = row0.filter(h => !/data-f="(?:question|part|subPart|marks)"/.test(h));').replace('{ STUFF.filters.pop(); return paintPath_(); }', '{}'),
};
PLANTS['a choice the paper card cannot answer puts it out'] = t => t.replace(': !said(F) || !!F.web || qOnly(F); }; };', ': false; }; };').replace('{ STUFF.filters.pop(); return paintPath_(); }', '{}'); /* and no stepping back from the empty step it leaves (no-empty-door) */
/* SEED 482109 (the slice limit over only what is not in hand): retired 24 Dec, its only sign was the Mark scheme | Question step, and a mark scheme is no longer a row (owner, 24 Dec) § */
/* SEED 202981: the rows held every slice in hand, not only those the address admits. */
PLANTS['rows from every slice in hand'] = t => t.replace('.filter(i => use.has(i)).forEach(', '.forEach(');
const PLANT = process.env.PATH_PLANT ? PLANTS[process.env.PATH_PLANT] : null;
let seed = +(process.env.PATH_SEED || (parseInt(require('crypto').createHash('sha256').update(require('child_process').execSync('git rev-parse HEAD', { cwd: require('path').join(__dirname, '..') }).toString()).digest('hex').slice(0, 8), 16) % 1e6)); /* a walk per commit, the same each time it runs: the commit picks it, never the clock */
const SEED0 = seed; /* said with any failure, a page that never settled too, so it can be walked again: PATH_SEED=<n> */
const rnd = n => { seed = (seed * 16807) % 2147483647; return seed % n; };
/* THE SCREEN, as compared: the visible words of each part, in order (a repaint's own attributes aside). */
const screen = pg => pg.evaluate(() => [...(document.getElementById('s-stuff') || { children: [] }).children].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '));
const under = pg => pg.evaluate(() => [...document.querySelectorAll('#s-stuff > *')].slice(1).some(e => e.textContent.trim() || e.querySelector('input, svg, img')));
/* A PAGE THAT NEVER SETTLES IS A FAILURE OF THE WALK, SAID WITH ITS STEPS (9 Dec: a planted break that asks slice after slice without end threw
   out of the walk, so --breaks counted it not caught): the walk stops there, the failure is its own line. */
/* UP TO 40 S: one paint of a whole level's library slices is 6-7 s of jsdom alone, and a loaded CI runner doubled it past settled()'s 15 s (9 Dec, a
   random walk on one shard) */
const settle = pg => require('./lib/site-browser.js').settled(pg, { timeout: 40000 }).catch(e => { throw Object.assign(new Error('never settled'), { unsettled: String(e && e.message || e) }); }); /* the page settled (nothing in flight, the screen still), not 1.2 s each step */
/* ONE INSTANT FOR EVERY PAGE (a countdown once differed by a minute between the walked screen and its fresh load): the walk compares screens
   at the same time, so a live clock is part of the data, never a difference. */
const NOW = SB.NOW; /* the pages' clock (tools/lib/site-browser.js) */
/* THE PLANTED BREAKS, each walked on its own fixed walk; every one must fail it. */
const BREAKS = { 'a chosen paper\'s question row hidden': 'guest,at=type=Task&subject=Maths&category=Answer&madeBy=AQA&exam=GCSE&examYear=2023&month=June&paperSide=Question&country=%E2%88%97,choose=Paper 2 (Calculator)', 'back not read from the address': 'choose=Task,back',
  /* 22 Dec: a country left open too (Country, a view: a paper taught in two asks it before its questions). */
  /* EACH WALK OPENS ITS ADDRESS (`at=`; question or mark scheme in it, since it is asked after the set, owner 22 Dec), so the order the Finder asks in (js/shell.js stepOrder_, by rule) never changes what it reaches. */
  /* A PAPER, THEN A QUESTION (checks on #1653; once a paper named with a full stop, 13 Dec: KS2 papers are named by topic now): a choice its card cannot answer must not put it out. */
  'a choice the paper card cannot answer puts it out': 'choose=Task,at=type=Task&subject=Science&keyStage=KS2&paperSide=Question&topic=%E2%88%97&subTopic=%E2%88%97&topicPart=%E2%88%97&webLevel=%E2%88%97,choose=Electricity,choose=7',
  /* FOUR STEPS DEEP (tools/learn-paths.js: the first three steps under Task are files of their own, drawn from no slice), so the library counts it. */
  'rows from every slice in hand': 'at=type=Task&category=Answer&paperSide=Question,choose=AQA,choose=Psychology,off=Psychology' }; /* the slice-limit walk retired 24 Dec (above) */
/* FAILED SEEDS, WALKED IN EVERY RUN (CI, 8-9 Dec: seeds 206386, 791915, 790886, 93056, 27148 and 80570 each chose "Ideas" and drew its 23 cards
   while siteArea still split them; fixed in a30e078f): the random walk keeps its seed, a seed that found a bug stays as a fixed walk. */
/* SEED 337453 (CI, 11 Dec): A-Level's practicals shown, their words short, then hidden from the rows for the visit; a fresh load offered KS5 again. */
/* 13 Dec: a scripted choice not offered fails the walk; Ideas are the owner's own tasks (a child sees none), so 791915 walks Task › Questions; the level step is keyStage now (KS5, not A-Level). */
const FIXED = { 'seed 791915: Ideas a facet skipped': 'guest,choose=Task,choose=Answer' /* as a guest: signed in, Task asks whose first once the Docket is in (tools/checks/made-me-first.js) */, 'seed 337453: words short hid a row': 'at=type=%E2%88%97&category=Read&subject=Maths&country=United+Kingdom,choose=KS5,off,choose=KS2' /* under Maths (26 Dec: under any subject the writings, every text a record now, are the first step; the country chosen, as no stage comes before it: owner, 27 Dec) */,
  /* SEED 370886 (CI, 13 Dec, and 541043, 1494): Texts drew every chapter of every work, 8.5 MB of words, and never settled; the writing facet read no column */ 'seed 370886: Texts split by work': 'guest,at=type=Task&category=Read&subject=English&country=United+Kingdom&keyStage=%E2%88%97&exam=%E2%88%97,choose=__writing',
  /* SEED 5951 (13 Dec): signed out, Task's row from the library's path file was taken for a skipped step */ 'seed 5951: signed out, Task': 'guest,choose=Task',
  /* SEED 202981 (13 Dec): English Literature chosen then taken off drew a board step from its slices still in hand (js/learn.js learnAdmit_); the maker is chosen first, as the subject is said by it (owner, 25 Dec) */
  'seed 202981: slices in hand, not the address': 'at=type=Task&category=Answer,choose=AQA,choose=Psychology,off=Psychology',
  /* SEED 313289 (CI, 14 Dec): Set texts › writing "Does not matter" asked no book, so every chapter of every work was drawn and the page never settled (js/view.js underOpen_) */ 'seed 313289: any work, then its book': 'guest,at=type=Task&category=Read&subject=English&country=United+Kingdom&keyStage=%E2%88%97&exam=%E2%88%97,choose=__any,choose=GCSE English Literature',
  /* SEED 433325 (13 Dec): a signed-in child's own tasks with no category: never drawn under the category step (owner, 13 Dec: no card before the leaf) */ 'seed 433325: own tasks under Task': 'choose=Task',
  /* SEED 665498 (CI, 29 Dec): signed out, Place taken off, then Any › Use drew a canvas jsdom cannot paint, read as a page error (tools/lib/site-browser.js: no 2-D canvas, getContext null) */ 'seed 665498: a canvas under Use': 'guest,choose=Place,off=Place,choose=Any,choose=Use' };
if (process.argv[2] === '--breaks') {
  const { spawn } = require('child_process');
  /* all at once: each its own page and process */
  Promise.all(Object.keys(BREAKS).map(k => new Promise(done => { let out = '', err = '';
    const c = spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { PATH_PLANT: k, PATH_SCRIPT: BREAKS[k], PATH_SEED: '1' }) });
    c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { err += d; });
    c.on('close', code => { const caught = code === 1 && /path-walk: (the screen differs|taking off|an empty body|signed in, but|a facet skipped|the page never settled)/.test(err);
      if (caught) console.log('path-walk --breaks: caught: ' + k); else console.error('path-walk --breaks: a planted break was not caught: ' + k + '\n' + (out + err).slice(-600));
      done(caught); }); }))).then(r => process.exit(r.every(Boolean) ? 0 : 1));
} else
(async () => {
  const bad = [], start = seed; let user = 'child';
  const ready = () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]');
  let pg = await SB.open({ as: user, ready, timeout: 60000, now: NOW, js: PLANT || undefined });
  const fresh = async () => { const at = await pg.evaluate(() => location.hash.slice(1)); const f = await SB.open({ as: user, at: at ? '#' + at : '', ready, timeout: 60000, now: NOW, js: PLANT || undefined });
    await settle(f); const back = await f.evaluate(() => location.hash.slice(1)); /* A FRESH LOAD KEEPS THE ADDRESS IT WAS GIVEN (js/shell.js doorTaken_ drops only what nothing holds): an address a walk reached is never dropped */
    if (decodeURIComponent(back) !== decodeURIComponent(at)) bad.push('a fresh load dropped part of the address the walk reached: ' + at + ' -> ' + back);
    const s = await screen(f); bad.push(...f.errors.map(e => 'fresh load page error: ' + e)); await f.close(); return s; };
  const did = [];
  /* WHAT EACH CHOICE TOOK OVER: the screen and path length before it, so taking it off can be held to them. */
  const before = [];
  const pathLen = () => pg.evaluate(() => STUFF.base.filter(f => f.value !== ANY_).length);
  const SCRIPT = process.env.PATH_SCRIPT ? process.env.PATH_SCRIPT.split(',') : process.argv[2] === '--fixed' ? (FIXED[process.argv[3]] || BREAKS[process.argv[3] || 'a choice the paper card cannot answer puts it out']).split(',') : null; /* --fixed: that walk unplanted, in every run (tools/ci.js) */
  /* a script that starts `guest` walks as nobody signed in (the made-up child sees her own things, not the whole library) */
  if (SCRIPT && SCRIPT[0] === 'guest') { SCRIPT.shift(); await pg.close(); user = 'none'; pg = await SB.open({ as: user, ready, timeout: 60000, now: NOW, js: PLANT || undefined }); }
  for (let i = 0; i < (SCRIPT ? SCRIPT.length : STEPS) && !bad.length; i++) {
    /* `at=<address>`: a scripted walk starts deep at an address (as a link would open it), so it does not depend on the order the Finder asks. */
    if (SCRIPT && SCRIPT[i].indexOf('at=') === 0) { const h = SCRIPT[i].slice(3); await pg.evaluate(h => { location.hash = h; }, h); await settle(pg); await pg.waitForFunction(() => document.querySelectorAll('#s-stuff [data-do="filter"]').length > 0, null, { timeout: 20000 }).catch(() => {}); await settle(pg); before.length = 0; did.push('open ' + h); continue; }
    const want = SCRIPT && SCRIPT[i].indexOf('=') > 0 ? SCRIPT[i].split('=')[1] : '', n = SCRIPT ? { choose: 0, off: 5, clear: 7, back: 8, forward: 9, reload: 10, out: 11, in: 12 }[SCRIPT[i].split('=')[0]] : rnd(13);
    if (n < 5) { /* a next choice: any filter pill in the rows under the path */
      const was = { screen: await screen(pg), len: await pathLen() };
      const t = await pg.evaluate(([k, want]) => { const c = [...document.querySelectorAll('#s-stuff > p.chips:not(:first-child) [data-do="filter"], #s-stuff > p.chips:not(:first-child) [data-do="sign-guest"]')]; const c2 = want ? c.concat([...document.querySelectorAll('#s-stuff [data-do]')]) : c; const b = want ? c2.find(x => x.textContent.trim() === want || x.dataset.v === want || (want === '__paper' && x.dataset.f === 'set' && x.dataset.v !== ANY_) || (want === '__any' && x.dataset.any === '1') /* the any-answer by what it is (js/shell.js anyPill_), never its word (#2971: Any) */ || (want === '__writing' && x.dataset.f === 'writing' && x.dataset.v !== ANY_) || (want === '__dotpaper' && x.dataset.f === 'set' && /\./.test(x.dataset.v || ''))) : c[k % Math.max(1, c.length)]; if (b) b.click(); return b ? (b.dataset.do === 'filter' ? 'f:' : '') + b.textContent.trim() : ''; }, [rnd(1000), want]);
      /* A SCRIPTED CHOICE NOT OFFERED IS A FAILURE, never a silent skip (13 Dec: Science › KS2 › Question offered no paper, walked and fresh alike, so a break the screen shows the same both ways went uncaught) */
      if (SCRIPT && want && !t) bad.push('a facet skipped: the scripted choice ' + JSON.stringify(want) + ' is not offered after: ' + did.join(' › '));
      if (/^f:/.test(t)) before.push(was); else before.length = 0;
      did.push('choose ' + JSON.stringify(t.replace(/^f:/, '')));
    } else if (n < 7) { /* a path pill taken off: the last one is held to the screen before it was chosen */
      const len = await pathLen(), last = n === 5 && len > 0 && !want; /* off=<pill>: that pill by its words (seed 202981 took off one before the last) */
      const t = await pg.evaluate(([k, last, want]) => { const c = [...document.querySelectorAll('#s-stuff > p.chips:first-child [data-do="unfilter"]')], o = [];
        const b = want ? c.find(e => e.textContent.trim() === want) : last ? c[c.length - 1] : c.concat(o)[k % Math.max(1, c.length + o.length)]; if (b) b.click(); return b ? (b.dataset.do === 'unfilter' && b === c[c.length - 1] ? 'last:' : '') + b.textContent.trim() : ''; }, [rnd(1000), last, want]);
      await settle(pg);
      if (/^last:/.test(t) && before.length && before[before.length - 1].len === len - 1) { const was = before.pop(), now = await screen(pg);
        if (now !== was.screen) bad.push('taking off ' + JSON.stringify(t.slice(5)) + ' did not give back the screen before it was chosen after: ' + did.join(' › ') + '\n    before: ' + was.screen.slice(0, 300) + '\n    after:  ' + now.slice(0, 300)); }
      else before.length = 0;
      did.push('take off ' + JSON.stringify(t.replace(/^last:/, '')));
    } else if (n < 8) { /* the path cleared */
      await pg.evaluate(() => pathGo_({ t: 'clear' })); before.length = 0; did.push('clear');
    } else if (n < 10) { /* BACK AND FORWARD ARE TASKS (a browser, and jsdom, traverse the history later): the walk waits for the address to move,
                          as a person sees it move, before it reads the screen; a step with nowhere to go moves nothing (up to 1.5 s). */
      const was = await pg.evaluate(() => location.href);
      await pg.evaluate(b => (b ? history.back() : history.forward()), n < 9); before.length = 0; did.push(n < 9 ? 'back' : 'forward');
      await pg.waitForFunction(w => location.href !== w, was, { timeout: 1500, polling: 30 }).catch(() => {});
    } else if (n < 11) { /* a reload: the same address opened again by the same person */
      const at = await pg.evaluate(() => location.hash); bad.push(...pg.errors.map(e => 'page error: ' + e)); await pg.close();
      pg = await SB.open({ as: user, at, ready, timeout: 60000, now: NOW, js: PLANT || undefined }); before.length = 0; did.push('reload');
    } else if (user !== 'none') { /* sign out: the data changes, never the address */
      await pg.evaluate(() => signOut_()); user = 'none'; before.length = 0; did.push('sign out');
    } else { /* sign back in, at the same address: a fresh page as the person (their session on this device) */
      const at = await pg.evaluate(() => location.hash); bad.push(...pg.errors.map(e => 'page error: ' + e)); await pg.close(); user = 'child';
      pg = await SB.open({ as: user, at, ready, timeout: 60000, now: NOW, js: PLANT || undefined }); before.length = 0; did.push('sign in');
    }
    await settle(pg);
    if (!(await under(pg))) bad.push('an empty body after: ' + did.join(' › '));
    /* EVERY FACET IN TURN (owner, 6 Dec): no thing's card is drawn while a facet still splits what is in view; the cards are the path's end. */
    const early = await pg.evaluate(() => { if (typeof nextStep !== 'function') return '';
      /* SEED 5951 (13 Dec): signed out, Task's row came from the library's path file (js/shell.js paintPath_ `lean`) while the walk counted the records in hand without it: the page's own view is the truth then */
      if (typeof learnPathView_ === 'function' && (() => { try { const v = learnPathView_(); return v && v !== 'coming'; } catch (e) { return false; } })()) return '';
      const items = joinedOf_(kept_(stuffTasksBuild_().filter(x => kindOf_(x).label))).filter(x => typeof signTaskOf_ !== 'function' || !signTaskOf_(x)) /* the Sign in item is never split on (js/shell.js paintPath_ `real`) */, f = nextStep(items);
      const cards = (STUFF.sel || []).filter(x => !(typeof signTaskOf_ === 'function' && signTaskOf_(x))).length; /* no card before the leaf, but the Sign in item (owner, 13 Dec; one's own card waits too, owner 14 Dec) */
      if (!f || /^(type|kindEnd)$/.test(f.detail)) return '';
      if (cards) return f.detail + ' still splits ' + items.length + ' things, yet ' + cards + ' card(s) drawn';
      return document.querySelector('#s-stuff [data-do="filter"][data-f="' + f.detail + '"]') ? '' : f.detail + ' still splits ' + items.length + ' things, yet no row offers it'; });
    if (early) bad.push('a facet skipped: ' + early + ' after: ' + did.join(' › '));
    /* A PLANTED WALK OPENS ONLY THE PAGE ITS BREAK SHOWS ON: the fresh load at its last step (the walk there is the unplanted walks' to hold). */
    if (PLANT && i < SCRIPT.length - 1) continue;
    const now = await screen(pg), again = await fresh();
    if (now !== again) bad.push('the screen differs from a fresh load of ' + JSON.stringify(await pg.evaluate(() => location.hash)) + ' after: ' + did.join(' › ') + '\n    walked: ' + now.slice(0, 300) + '\n    fresh:  ' + again.slice(0, 300));
  }
  bad.push(...pg.errors.map(e => 'page error: ' + e));
  await pg.close(); SB.closeAll && SB.closeAll();
  bad.forEach(b => console.error('path-walk: ' + b));
  console.log('path-walk: ' + did.join(' › '));
  console.log('path-walk: seed ' + start + ', ' + did.length + ' steps: ' + (bad.length ? bad.length + ' failure(s)' : 'the body never empty, each screen the same as a fresh load at its address'));
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('path-walk: ' + (e && e.unsettled ? 'the page never settled: ' + e.unsettled : (e && e.stack || e)) + '\npath-walk: seed ' + SEED0 + ' (walk it again: PATH_SEED=' + SEED0 + ' node tools/path-walk.js)'); process.exit(1); });
