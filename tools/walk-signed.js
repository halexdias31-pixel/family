/* THE LIVE SITE WALKED SIGNED IN AS THE TEST ACCOUNT, ON AN IPHONE 13 (owner audit, 30 Dec; run by hand: .github/workflows/walk-signed.yml).
   Signs in by live-check's own helper (TEST_HANDLE / TEST_PIN, never printed), opens every first-split value and each card under it, and
   writes walk-signed.json: per screen the seconds to draw, page errors, sideways overflow, empty card shapes and dead taps. A faulty card is
   named by its kind, shape and, unless it is a person's or place's card, its first words (tools/lib/card-tap.js); no person's name, no id.
   WALK_ENGINE=webkit walks in WebKit (Safari's engine) and writes walk-signed-webkit.json. Every token it opened is signed out at the end, failed or not. */
const fs = require('fs');
const { signInApi, signOutAll, apiUrl, SITE, WALK_MS } = require('./live-check.js');
const L = require('./walk-signed-limits.json');
const { cardShapes } = require('./lib/empty-shape.js');
const CT = require('./lib/card-tap.js'), WC = require('./lib/walk-cut.js'), WB = require('./lib/walk-budget.js');
const ENGINE = process.env.WALK_ENGINE === 'webkit' ? 'webkit' : 'chromium', OUT = ENGINE === 'webkit' ? 'walk-signed-webkit.json' : 'walk-signed.json';
const out = { engine: ENGINE, screens: [], faults: [] };
const fault = (where, what) => out.faults.push(where + ': ' + what);
/* THE JOB'S OWN LIMIT (walk-signed.yml timeout-minutes) never ends the walk unsaved or signed in: it stops at L.budgetS, and writes as it goes */
const T0 = Date.now(), save = () => { try { fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); } catch (e) { /* the last write stands */ } };
async function main() {
  const PW = require('playwright'), devices = PW.devices, chromium = PW[ENGINE];
  const u = await signInApi(); if (!u) { fault('sign-in', 'the test account did not sign in' + (apiUrl() ? '' : ' (no backend address: run node tools/build.js --fast first)')); return; }
  const b = await chromium.launch();
  /* A SCREEN THAT NEVER SETTLES NEVER LEAVES THE ACCOUNT SIGNED IN (1 Jan: the time-bound walk ran past live-check's WALK_MS watchdog, which
     ended the process before signOutAll, tokens left open and nothing saved): short of that limit, by signOutS, the browser is closed, so
     every await throws, the walk ends, and the finally signs out and saves. tools/checks/walk-budget.js */
  const guard = setTimeout(() => { fault('walk', 'stopped short of the job limit: a screen never settled (last: ' + ((out.screens[out.screens.length - 1] || {}).where || 'home') + ')'); b.close().catch(() => {}); }, WALK_MS - L.signOutS * 1000 - (Date.now() - T0));
  guard.unref();
  try {
    /* WALK_SW=block: the site's service worker kept out (1 Jan: WebKit screens hung on a file fetch; to tell the worker from the page) */
    const NO_SW = process.env.WALK_SW === 'block'; out.sw = NO_SW ? 'block' : 'on';
    const c = await b.newContext(Object.assign({}, devices['iPhone 13'], NO_SW ? { serviceWorkers: 'block' } : {}));
    await c.addInitScript(s => { try { localStorage.setItem('familyUser', s); } catch (e) { /* none */ } }, JSON.stringify(u));
    /* EVERY PAINT, ITS TIME AND WHAT THE PAGE HELD (coordinator, 1 Jan: a signed-in WebKit screen drawn only when a backend request came back):
       its start and length from the navigation, what it drew, and what was still on its way, read back on a slow screen (s.paints) */
    await c.addInitScript(() => { const P = window.WALK_PAINTS_ = [], t0 = performance.now(); const hook = () => { if (typeof window.paint !== 'function' || window.paint.walked) return typeof window.paint === 'function';
      const o = window.paint, w = function () { const a = performance.now(), r = o.apply(this, arguments), q = (f, d) => { try { return f(); } catch (e) { return d; } };
        P.push({ at: Math.round(a - t0), ms: Math.round(performance.now() - a), filters: document.querySelectorAll('#s-stuff [data-do="filter"]').length, cards: document.querySelectorAll('#s-stuff article.card').length,
          flying: q(() => STORE.flying, null), waiting: q(() => WAIT.n, null), kept: !!window.PAYLOAD_KEPT, payload: !!window.PAYLOAD_IN, from: String(new Error().stack || '').split('\n').map(l => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^)\s]*\/([^/)\s]+)\)?/, '$1')).filter(l => l && !/WALK_PAINTS_|^Error/.test(l)).slice(1, 4).map(l => l.slice(0, 60)) });
        return r; }; w.walked = true; window.paint = w; return true; };
      const iv = setInterval(() => { if (hook()) clearInterval(iv); }, 1); });
    const p = await c.newPage(), errs = [];
    /* the debugger on from the start (it can not be turned on while the page's script is busy; Debugger.pause can) */
    const DBG = ENGINE === 'chromium' ? await c.newCDPSession(p).then(d => d.send('Debugger.enable').then(() => d)).catch(() => null) : null;
    /* A PAGE THAT STOPS ANSWERING ENDS ITS LOOK, NOT THE WALK (1 Jan, Chromium: one look at Place › 1 › Any waited 19 minutes, the page's own
       script never returning, until the guard closed the browser): every look into the page is given up after L.waitMs and said as a fault. */
    const ev = (f, a) => Promise.race([p.evaluate(f, a), new Promise((res, rej) => setTimeout(() => rej(new Error('the page stopped answering for ' + L.waitMs / 1000 + ' s (its script busy)')), L.waitMs).unref())]);
    /* the navigation's own cut requests left out, any other error kept (tools/lib/walk-cut.js) */
    /* THE REQUESTS STILL OPEN, BY ADDRESS AND AGE (1 Jan: a slow screen's wait, the page's or the backend's): each request from its start to its end */
    const open = new Map(); p.on('request', r => open.set(r, Date.now())); ['requestfinished', 'requestfailed'].forEach(k => p.on(k, r => open.delete(r)));
    const inFlight = () => [...open].map(([r, t]) => ({ url: (u => (u.origin === new URL(SITE).origin ? '' : u.host) + u.pathname)(new URL(r.url())), s: +((Date.now() - t) / 1000).toFixed(1),
      asks: (b => (b ? ['action', 'what', 'door', 'mode', 'kind'].map(k => (b.match(new RegExp('"' + k + '":"([^"]*)"')) || [])[1]).filter(Boolean).join(' ') : [...new URL(r.url()).searchParams.keys()].join(' ')))(r.postData()) }));
    const cut = new Set(); let navAt = 0; p.on('requestfailed', r => { if (/cancel/i.test(String((r.failure() || {}).errorText))) cut.add(WC.bare(r.url())); });
    p.on('framenavigated', f => { if (f === p.mainFrame()) { navAt = Date.now(); open.clear(); /* the last page's requests are not this one's */ } });
    p.on('pageerror', e => { const m = String(e.message).split('\n')[0]; if (!WC.cutOwn(m, cut, Date.now() - navAt, L.navGraceMs)) errs.push(m); });
    const look = async (where, t0) => {
      const r = await ev(src => { const shape = (0, eval)('(' + src + ')')(); const s = document.getElementById('s-stuff'), cards = s ? [...s.querySelectorAll('article, .card')] : [];
        return { overflow: document.documentElement.scrollWidth > innerWidth + 1, cards: shape.cards, empty: shape.empty, drawn: shape.drawn,
          kinds: [...new Set(cards.map(x => x.getAttribute('data-kind') || (x.dataset && x.dataset.k) || '').filter(Boolean))], signed: typeof USER !== 'undefined' && !!USER }; }, cardShapes.toString()).catch(e => ({ err: String(e) }));
      const s = Object.assign({ where, seconds: +(((drawnAt || Date.now()) - t0) / 1000).toFixed(1), payloadS: payloadAt ? +((payloadAt - t0) / 1000).toFixed(1) : undefined, errors: errs.splice(0) }, r); out.screens.push(s); drawnAt = payloadAt = 0;
      if (s.err && /stopped answering/.test(s.err)) { fault(where, s.err.replace(/^Error: /, ''));
        /* WHERE THE BUSY SCRIPT IS (1 Jan, Chromium signed: Edexcel › Design and Technology › Component 1 busy 91 s, Place › 1 19 min; the page can
           not be asked, so the debugger stops it where it runs): its stack, then it runs on. Chromium only (the one engine with a debugger here). */
        if (DBG) s.stack = await (async () => { const d = DBG; try {
          const at = new Promise(res => d.once('Debugger.paused', res)); await d.send('Debugger.pause');
          const e = await Promise.race([at, new Promise(res => setTimeout(res, L.tapWaitMs).unref())]); if (!e) return null;
          const out = e.callFrames.slice(0, L.cardsPerScreen * 4).map(f => f.functionName + ' ' + String(f.url).split('/').pop().split('?')[0] + ':' + (f.location.lineNumber + 1)); await d.send('Debugger.resume'); return out;
        } catch (x) { return ['(' + String(x).slice(0, L.cardWords) + ')']; } })(); }
      if (s.errors.length) fault(where, 'page error(s): ' + s.errors.join(' | '));
      if (s.overflow) fault(where, 'sideways overflow'); if (s.empty) fault(where, s.empty + ' empty card shape(s)'); if (s.drawn === false) fault(where, 'blank screen');
      if (s.seconds > L.slowS) { fault(where, 'slow: ' + s.seconds + ' s');
        /* WHAT THE PHONE KEPT (1 Jan: WebKit screens drawn only when the backend answered, 11-16 s): the kept copy's size, every key's, and why a write failed */
        s.open = inFlight(); s.paints = await ev(() => (window.WALK_PAINTS_ || []).slice(0, 12)).catch(() => null); s.worker = await ev(() => ({ controlled: !!(navigator.serviceWorker && navigator.serviceWorker.controller), v: navigator.serviceWorker && navigator.serviceWorker.controller ? String(navigator.serviceWorker.controller.scriptURL).replace(/^.*\?/, '') : null })).catch(() => null);
        s.store = await ev(() => { const o = { kept: 0, total: 0, fail: window.DATA_KEEP_FAIL_ || null, keptIn: window.PAYLOAD_KEPT };
          try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), n = (localStorage.getItem(k) || '').length; o.total += n; if (k === 'familyData') o.kept = n; } } catch (e) { o.err = String(e); } return o; }).catch(() => null); } if (s.signed === false) fault(where, 'not signed in');
      return s;
    };
    /* SLOW IS WHAT THE PERSON WAITS FOR (coordinator, 31 Dec: every screen 4-9 s against 3 s): the seconds were counted to the backend's fresh
       answer (PAYLOAD_IN, an Apps Script round trip of ~2.5-3.5 s whatever it is asked: an unknown action costs the same) plus the settle after
       it, while the screen stood drawn from the phone's kept copy in 0.2-1.2 s. A screen is timed to its first choice or card (drawnAt); the
       backend's answer is kept beside it (payloadS). */
    let drawnAt = 0, payloadAt = 0;
    const drawnWait = () => p.waitForFunction(() => document.querySelectorAll('#s-stuff [data-do="filter"], #s-stuff article.card').length > 0, null, { timeout: L.waitMs, polling: L.pollMs }).then(() => { drawnAt = Date.now(); }).catch(() => {});
    let waitN = 0; const payloadWait = () => { const n = ++waitN; return p.waitForFunction(() => window.PAYLOAD_IN, null, { timeout: L.waitMs, polling: L.pollMs }).then(() => { if (n === waitN) payloadAt = Date.now(); }); }; /* a reply that comes after the next screen opened is not that screen's */
    let t0 = Date.now(); await p.goto(SITE + '?_=' + Date.now(), { waitUntil: 'domcontentloaded' }); await drawnWait();
    await p.getByText('Task', { exact: true }).first().waitFor({ timeout: L.waitMs }).catch(() => fault('home', 'no Task in ' + L.waitMs / 1000 + ' s'));
    await payloadWait().catch(() => fault('home', 'payload not in after ' + L.waitMs / 1000 + ' s'));
    await look('home', t0);
    /* home, drawn (1 Jan: WebKit's walk read home's choices before they were drawn, found none and walked one screen, with no fault) */
    const home = () => p.goto(SITE + '?_=' + Date.now(), { waitUntil: 'domcontentloaded' }).then(() => p.waitForFunction(() => window.PAYLOAD_IN, null, { timeout: L.waitMs })).catch(() => {}).then(drawnWait);
    /* ITS OWN TEST TASK, MADE, ANSWERED AND DELETED (coordinator, 30 Dec): the blank New task typed and sent, its card's tags read, its Write box
       answered, then × Delete; a made-up title, never a person's. */
    await home(); await p.getByText('Task', { exact: true }).first().click().catch(() => {}); await p.waitForTimeout(L.tapSettleMs);
    await p.getByText(await ev(() => sayRaw_({ w: 'made-mine' })), { exact: true }).first().click().catch(() => {}); await p.waitForTimeout(L.tapSettleMs);
    const title = 'walk test ' + Date.now(), own = { title };
    const box = p.locator('#s-stuff [data-sign="new"]').first();
    if (!(await box.count())) fault('own task', 'no New task box under Task › Made by me');
    else { await box.fill(title); await box.press('Enter');
      own.made = await p.waitForFunction(t => [...document.querySelectorAll('#s-stuff article.card')].some(c => c.innerText.indexOf(t) >= 0), title, { timeout: L.waitMs }).then(() => true).catch(() => false);
      if (!own.made) fault('own task', 'made, and its card never came');
      else { const card = () => p.locator('#s-stuff article.card', { hasText: title }).first();
        own.tags = await card().evaluate(c => [...c.querySelectorAll('[data-do="card-tool"]')].map(b => b.textContent.trim()));
        L.ownSyms.forEach(y => { if (own.tags.join(' ').indexOf(y) < 0) fault('own task', 'no ' + y + ' on one\'s own task'); });
        for (const t of ['read', 'draw', 'share']) { const b = card().locator('[data-do="card-tool"][data-t="' + t + '"]'); if (!(await b.count())) continue;
          const w = await card().evaluate(c => c.innerHTML); await b.first().click().catch(() => {}); await p.waitForTimeout(L.tapSettleMs);
          if (await card().evaluate(c => c.innerHTML).catch(() => w) === w) fault('own task', t + ' tag: dead tap'); else await b.first().click().catch(() => {}); await p.waitForTimeout(L.backSettleMs); }
        const del = card().locator('[data-do="card-tool"][data-t="delete"]');
        if (!(await del.count())) fault('own task', 'no × Delete: the test task stays (delete it by hand)');
        else { await del.first().click().catch(() => {});
          own.deleted = await p.waitForFunction(t => ![...document.querySelectorAll('#s-stuff article.card')].some(c => c.innerText.indexOf(t) >= 0), title, { timeout: L.tapWaitMs }).then(() => true).catch(() => false);
          if (!own.deleted) fault('own task', '× Delete tapped and the card stayed');
          else { await p.waitForTimeout(L.waitMs / 3); await home(); await p.getByText('Task', { exact: true }).first().click().catch(() => {}); await p.waitForTimeout(L.tapSettleMs); await p.getByText(await ev(() => sayRaw_({ w: 'made-mine' })), { exact: true }).first().click().catch(() => {}); await p.waitForTimeout(L.tapSettleMs);
            if (await p.locator('#s-stuff article.card', { hasText: title }).count()) fault('own task', 'deleted, and back after a fresh load (the delete was not saved)'); } } } }
    own.title = '(made up)'; out.own = own;
    /* EVERY STEP TO ITS LEAF (coordinator, 30 Dec: not the first split alone): from home, each address's choices tapped and their addresses
       queued, breadth first, until a screen offers no choice or the budget is spent (tools/lib/walk-budget.js: time is the one bound). */
    const choices = () => p.$$eval('#s-stuff [data-do="filter"]', xs => xs.map(x => x.textContent.trim()).filter(Boolean)).catch(() => []);
    await home(); /* the walk starts at home, whatever the own task's step left open */
    const seen = new Set([await ev(() => location.hash)]), queue = [{ hash: await ev(() => location.hash), path: [] }];
    /* FROM GIVEN ADDRESSES FIRST (WALK_FROM, the workflow's `from`: addresses separated by spaces, each walked before home's own, so a part the
       budget never reached is walked; 1 Jan: ENEM › 2024 and OCR › Ancient History, past the budget) */
    String(process.env.WALK_FROM || '').split(/\s+/).filter(h => /^#/.test(h)).reverse().forEach(h => { seen.add(h); queue.unshift({ hash: h, path: ['from ' + decodeURIComponent(h).slice(1)] }); });
    let walked = 0;
    while (WB.goOn(queue.length, T0, Date.now(), L)) { save(); const q = queue.shift(), top = q.path.join(' › ') || 'home';
      if (q.path.length) { t0 = Date.now(); await p.goto(SITE + '?_=' + Date.now() + q.hash, { waitUntil: 'domcontentloaded' }).catch(() => {}); await drawnWait(); payloadWait().catch(() => {}); await p.waitForTimeout(L.tapSettleMs); } /* the backend's reply not waited for (31 Dec: 3-17 s a screen of the walk's time; the screen stands drawn from the kept copy): its time is recorded if it came within the settle */
      if (!q.path.length && walked) await home(); /* home after the addresses walked first (WALK_FROM): its choices read on home, not on the last address */
      walked++; const s = q.path.length ? await look(top, t0) : out.screens[0], cs = await choices();
      s.choices = cs; /* what the screen offered, so a fault's screen can be read back (no person's name: choices are details' values) */
      if (!q.path.length && !cs.length) fault('home', 'nothing offered to walk (no choice on home)');
      if (q.path.length && !s.cards && !cs.length) { fault(top, 'empty screen (no card, no choice)'); s.shape = await ev(src => (0, eval)('(' + src + ')')(), CT.screenShape.toString()).catch(() => null);
        /* WHAT THE PAGE WAS WAITING ON (31 Dec: WebKit's OCR › KS5 empty for 30 s, signed in only, not seen as a guest): its library and stores' state */
        s.waiting = await ev(() => { const q = (f, d) => { try { return f(); } catch (e) { return d; } };
          return { index: q(() => !!LEARN.index, null), slices: q(() => Object.keys(LEARN.slices).length, null), coming: q(() => Object.values(LEARN.slices).filter(x => x && x.coming).length, null),
            flying: q(() => STORE.flying, null), said: q(() => STORE.said, null), missed: q(() => missedNow_(), null), payload: !!window.PAYLOAD_IN, filters: q(() => STUFF.filters.map(f => f.detail + '=' + f.value), null), hash: location.hash }; }).catch(e => ({ err: String(e).slice(0, L.cardWords) })); s.open = inFlight(); }
      /* each card's controls, against the owner's rule (owner.json: ↗ Send on every card; one Write box on every card) */
      const ctl = await ev(src => (0, eval)('(' + src + ')')(), CT.cardControls.toString()).catch(() => []);
      s.controls = ctl; ctl.forEach((c, i) => { if (!c.send) fault(top + ' › card #' + (i + 1), 'no ↗ Send (' + [c.kind, c.cls, String(c.text || '').slice(0, L.cardWords), 'tags ' + c.tags.join(' ')].filter(Boolean).join('; ') + ')'); });
      for (let i = 0; i < Math.min(s.cards || 0, L.cardsPerScreen); i++) {
        /* the card's own control, tapped for real (tools/lib/card-tap.js): a card's body is no button */
        const kind = await ev(([src, i, skip]) => (0, eval)('(' + src + ')')(i, skip), [CT.cardTap.toString(), i, CT.SKIP]).catch(() => null);
        if (!kind) continue;
        /* the screen as it stands once the tap is marked (the mark itself is no change: left out of what is compared) */
        const drawn = () => document.getElementById('s-stuff').innerHTML.replace(/ data-walk-tap="\d+"/g, '') + location.hash, before = await ev(drawn);
        /* A TAP THAT CHANGED THE SCREEN AND LET GO BEFORE IT SETTLED IS NO DEAD TAP (WebKit walk, 31 Dec: ◁ Read aloud on a short card read it
           through, its tag pressed and let go inside the settle, and was called dead): the screen as drawn, watched every L.pollMs after the tap. */
        await p.locator('[data-walk-tap="' + i + '"]').first().click({ timeout: L.tapWaitMs }).catch(() => {});
        const moved = await p.waitForFunction(([src, b]) => (0, eval)('(' + src + ')')() !== b, [drawn.toString(), before], { timeout: L.tapSettleMs, polling: L.pollMs }).then(() => true).catch(() => false);
        await p.waitForTimeout(L.drawSettleMs); const after = await ev(drawn);
        if (after === before && !moved) fault(top + ' › ' + kind + ' #' + (i + 1), 'dead tap');
        else await look(top + ' › ' + kind + ' #' + (i + 1), Date.now() - L.tapSettleMs);
        await p.goto(SITE + '?_=' + Date.now() + q.hash).catch(() => {}); await p.waitForFunction(() => window.PAYLOAD_IN, null, { timeout: L.waitMs }).catch(() => {}); await p.waitForTimeout(L.backSettleMs);
      }
      for (const ch of cs) { if (q.path.indexOf(ch) >= 0 || Date.now() - T0 > L.budgetS * 1000) continue;
        /* each choice from its own screen: opened fresh for the first (what a fresh load offers is checked once a screen), then back from the
           choice just taken, as a person goes back (coordinator, 31 Dec: a fresh load per choice spent the walk's time); a back that misses
           (30 Dec, 22 false dead taps: the next choice on no screen) is opened fresh instead */
        const fresh = () => p.goto(SITE + '?_=' + Date.now() + q.hash, { waitUntil: 'domcontentloaded' }).catch(() => {}).then(() => p.waitForFunction(() => document.querySelectorAll('#s-stuff [data-do="filter"], #s-stuff article.card').length > 0, null, { timeout: L.waitMs, polling: L.pollMs }).catch(() => {})).then(() => p.waitForTimeout(L.backSettleMs)); /* drawn, not the backend's reply */
        if (ch === cs.find(c => q.path.indexOf(c) < 0)) await fresh();
        else { await p.goBack({ waitUntil: 'commit', timeout: L.tapWaitMs }).catch(() => {});
          const back = await p.waitForFunction(([w, c]) => location.hash === w && [...document.querySelectorAll('#s-stuff [data-do="filter"]')].some(x => x.textContent.trim() === c), [q.hash, ch], { timeout: L.tapWaitMs, polling: L.pollMs }).then(() => true).catch(() => false);
          if (!back) await fresh(); }
        const was = await ev(() => location.hash), it = p.getByText(ch, { exact: true }).first();
        if (!(await it.count())) { fault(top + ' › ' + ch, 'offered, then gone on a fresh load of the same address (offered with: ' + cs.join(', ') + '; now: ' + (await choices()).join(', ') + '; at ' + decodeURIComponent(was) + ')'); continue; }
        await it.click({ timeout: L.tapWaitMs }).catch(() => {});
        const h = await p.waitForFunction(w => location.hash !== w && location.hash, was, { timeout: L.tapWaitMs }).then(r => r.jsonValue()).catch(() => null);
        if (!h) fault(top + ' › ' + ch, 'dead tap (the address never moved)'); else if (!seen.has(h)) { seen.add(h); const e = { hash: h, path: q.path.concat(ch) };
          /* THE OWNER'S OWN KINDS FIRST (coordinator, 31 Dec: Docket, lessons, Spanish and Portuguese, games walked, not left past the budget) */
          if (L.first.some(w => new RegExp(w, 'i').test(ch))) queue.unshift(e); else queue.push(e); }
    }
    }
    out.walked = walked; out.left = queue.length;
    await c.close();
  } finally { await b.close(); }
}
main().catch(e => fault('walk', String(e.message || e).split('\n')[0])).finally(async () => {
  await signOutAll();
  save();
  console.log('walk-signed: ' + out.screens.length + ' screen(s), ' + out.faults.length + ' fault(s)'); out.faults.forEach(f => console.log('walk-signed: FAULT ' + f));
});
