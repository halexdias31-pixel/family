#!/usr/bin/env node
/* @family. — tools/live-check.js THE ONE LIVE LOOK AFTER A DEPLOY (audit 1 Dec, items 3 and 4): plain fetch and jsdom, no browser.
   .github/workflows/pages.yml runs it last: `node tools/live-check.js <sha> <stamp>`. It fails loudly (exit 1) unless, within a few minutes
   (the Pages edge caches for ten), the served commit.txt names the deployed sha and stamp.txt the stamp this build wrote; then the guest
   home screen paints in jsdom (its first paint, before the code, not empty) from the live files with no page error. The site's address is CNAME's.*/
'use strict';
const fs = require('fs'), path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const { cardShapes } = require('./lib/empty-shape.js');
const ROOT = path.join(__dirname, '..');
const SITE = process.env.LIVE_SITE || ('https://' + fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim() + '/'); /* LIVE_SITE: the same checks against a local server */
const [sha, stamp] = process.argv.slice(2);
const FIRST_BUDGET_KB = require('./checks/first-bytes.js').BUDGET_KB;
const wait = ms => new Promise(o => setTimeout(o, ms));
/* EVERY WAIT HAS A CEILING (13 Dec: a deploy's live walk hung 70+ minutes and every later deploy queued behind it): each request gives up
   after FETCH_MS (the page's own through w.fetch, which calls this one, and the script's), and the whole walk after WALK_MS, said as a clear
   failure; .github/workflows/pages.yml's timeout-minutes is the last stop for a hang no timer can see (a page's own endless loop). */
/* a promise given at most `ms`, else rejected with what it was (so a page's own request that never settles is a failure said, not a hang) */
const ceiling_ = (ms, what) => p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(what + ': no answer in ' + ms / 1000 + ' s')), ms).unref())]);
const FETCH_MS = 90000, WALK_MS = 25 * 60000; /* the commit may take 15 minutes to be served (served), the walks a few more */
{ const F0 = globalThis.fetch; globalThis.fetch = (u, o) => F0(u, Object.assign({}, o, { signal: (o && o.signal) || AbortSignal.timeout(FETCH_MS) })); }
setTimeout(() => { console.error('live-check: FAIL: no answer within ' + WALK_MS / 60000 + ' minutes (a request or a page never settled); the deploy is not proven'); process.exit(1); }, WALK_MS).unref();
const get = f => fetch(SITE + f + '?_=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.text() : '')).then(t => t.trim()).catch(() => '');

async function served() {
  let said = '';
  for (let i = 0; i < 30; i++) {
    const [s, c] = await Promise.all([get('stamp.txt'), get('commit.txt')]);
    said = 'served stamp ' + (s || '(none)') + ' commit ' + (c || '(none)');
    if (s === stamp && c === sha) return '';
    await wait(30000);
  }
  return 'live is not this deploy after 15 minutes: want stamp ' + stamp + ' commit ' + sha + ', ' + said;
}
/* ONE WALK (Mark 2, 41: one committed live walk, in place of hand scripts): the home, then each pill named in `path` tapped in turn (by its
   words, as a person taps it); every screen on the way must paint, with no page error and no pill without words. */
/* A CLOSED WALK'S LEFTOVER TICKS (a promise the page started, run after w.close()) are that walk's past, not a fault of the next. */
let CLOSED = 0;
process.on('uncaughtException', e => { if (CLOSED && /bundle\/|\bjs\//.test(String(e && e.stack))) return; console.error(e); process.exit(1); });
/* SIGNED IN (item 41): by the Person › Sign in item, as the test account (repository secrets TEST_HANDLE, TEST_PIN: a made-up
   account, never the owner's). The PIN is typed into the page only; nothing here prints it or the handle. */
const TEST = { handle: process.env.TEST_HANDLE || '', pin: process.env.TEST_PIN || '' };
/* ONE SESSION PER RUN (owner, 8 Dec: every run's sign-ins piled up in the script properties; the site has no server sign-out): the first
   signed-in walk signs in by the item and keeps what the site stored; the cold open and every later walk reuse it, signing in no more. */
let SESSION = '';
/* EVERY SESSION THIS RUN MADE, SIGNED OUT AT ITS END (30 Dec: live, each run's sign-ins stayed in the sessions' store for good, and a
   sign-in's own property writes took 7-18 s): its own tokens only, never another's; the backend's signOut ends the one key a token names. */
const TOKENS = [];
const keepTok_ = t => { if (t && typeof t === 'string' && TOKENS.indexOf(t) < 0) TOKENS.push(t); };
/* THE SIGNED-IN RATCHET: one request (verifyLogin carries the payload, backend dopost.gs signInWithPayload_), usable within SIGNED_MAX_S. */
const SIGNED_MAX_REQUESTS = 1, SIGNED_MAX_S = 8; /* 28 Dec: 4.6-6.8 s over the last five deploys once the kept payload is keyed on the payload counter (core.gs payloadWrote_); was 10 */ /* 10 Dec: 8.9 s live once every signed-in payload is built at deploy (backend core.gs warmSignedIn_); was 20 */
async function signIn(w) {
  /* PERSON › SIGN IN (owner, 9 Dec: no sign-in screen): Person (a person's value of the first split, owner 10 Dec) tapped on the Finder's home, then "handle PIN" typed into the Sign in item's
     one pill and sent with Enter. */
  /* THE SIGNED-IN REQUESTS (owner, 10 Dec: signed in was slow): every backend request from the Sign in pill until the Tasks list is usable,
     each one's seconds and size, and how many there were, said every deploy; red over SIGNED_MAX_REQUESTS or SIGNED_MAX_S. */
  const reqs = [], f0 = w.fetch; w.fetch = (u, o) => { const a = Date.now(), r = f0(u, o); if (/script\.google\.com|workers\.dev/.test(String(u)))
    r.then(x => x.clone().text()).then(t => reqs.push([(o && o.body && (JSON.parse(o.body).action || 'post')) || 'get', Date.now() - a, t.length])).catch(() => {}); return r; };
  const d = w.document, until = async (f, n) => { for (let i = 0; i < n; i++) { const v = f(); if (v) return v; await wait(500); } return null; };
  const people = await until(() => typeof w.kindSay_ === 'function' && [...d.querySelectorAll('#s-stuff [data-do="filter"]')].find(x => x.textContent.trim() === w.kindSay_({ kind: 'person' })), 60);
  if (!people) return 'sign-in: no Person on the home';
  people.click();
  /* the Sign in card through Person's steps (owner, 15 Dec: no Sign in exception; tools/lib/own-card.js SIGN_STEP) */
  let lastStep = 'none taken';
  { const { SIGN_STEP, STEPS } = require('./lib/own-card.js');
    /* A SLOW PEOPLE LIST (pages run 52241755812, 28 Dec: the walk stopped at its first unanswered step while the list was still coming, and said
       nothing): a step that can not go on yet is tried again, within STEPS * 2 tries; the last step's reason is said when no Sign in item came. */
    for (let i = 0, chose = 0; i < STEPS * 2 && chose < STEPS && !d.querySelector('#s-stuff [data-sign]'); i++) { await wait(1500); if (d.querySelector('#s-stuff [data-sign]')) break; lastStep = w.eval('(' + SIGN_STEP + ')()'); if (/^chose /.test(lastStep)) chose++; } }
  const box = await until(() => d.querySelector('#s-stuff [data-sign]'), 40);
  if (!box) return 'sign-in: no Sign in item under Person (last step: ' + lastStep + ')';
  box.value = TEST.handle + ' ' + TEST.pin; box.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); box.value = '';
  /* WHERE THE TIME WENT (6 Dec: three runs said "not signed in" with the backend unchanged): the seconds until the PIN was answered and until
     the payload came, said either way, so a slow run names its slow step. Never the handle or PIN. */
  const t0 = Date.now(); let tUser = null, tIn = null;
  const ok = await until(() => { const st = w.eval('JSON.stringify([typeof USER !== "undefined" && !!USER, !!window.PAYLOAD_IN])'); const [u, p] = JSON.parse(st);
    if (u && tUser == null) tUser = Date.now(); if (u && p && tIn == null) tIn = Date.now(); return u && p; }, 60);
  const sec = t => (t == null ? 'not yet' : ((t - t0) / 1000).toFixed(1) + ' s');
  console.log('live-check: sign-in timing: PIN answered ' + sec(tUser) + ', payload in ' + sec(tIn) + ' after the Sign in pill was sent');
  if (!ok)
    return 'sign-in: the test account was not signed in (' + JSON.stringify(w.eval('typeof SIGN === "object" ? SIGN.said : ""')) + '; PIN answered ' + sec(tUser) + ', payload ' + sec(tIn) + ', load failed: ' + JSON.stringify(w.eval('window.LOAD_FAILED || ""')) + ')';
  w.fetch = f0;
  console.log('live-check: signed-in requests to a usable payload: ' + reqs.length + ' (' + reqs.map(([a, ms, n]) => a + ' ' + (ms / 1000).toFixed(1) + ' s ' + Math.round(n / 1024) + ' KB').join(', ') + '); usable after ' + sec(tIn));
  if (reqs.length > SIGNED_MAX_REQUESTS) return 'sign-in: ' + reqs.length + ' backend requests before the payload was in (at most ' + SIGNED_MAX_REQUESTS + ')';
  if (tIn - t0 > SIGNED_MAX_S * 1000) return 'sign-in: the payload took ' + sec(tIn) + ' (at most ' + SIGNED_MAX_S + ' s)';
  /* SIGNED IN ON PERSON, THE SCREEN IS LIVE (owner, 11 Dec: his iPhone kept Person's step row, nothing under it, and no tap did anything):
     one's own card is reached through Person's steps like any card (owner, 14 Dec: no own-card exception; tools/lib/own-card.js), each
     step's tap changing the screen, until its Sign out is in view (tools/checks/signed-person.js on made-up pages). */
  { const { OWN_STEP, STEPS } = require('./lib/own-card.js'); let r = '';
    for (let i = 0; i < STEPS; i++) { await wait(1500); const was = w.document.getElementById('s-stuff').innerHTML + w.location.hash;
      r = w.eval('(' + OWN_STEP + ')()'); if (r === 'there') break;
      if (!/^chose /.test(r)) return 'sign-in: signed in on Person, one\'s own card not reached through its steps: ' + r + ' (' + w.document.getElementById('s-stuff').textContent.replace(/\s+/g, ' ').slice(0, 160) + ')';
      await wait(1500); if (w.document.getElementById('s-stuff').innerHTML + w.location.hash === was) return 'sign-in: signed in on Person, a step tap (' + r + ') did not change the screen'; }
    if (r !== 'there') return 'sign-in: signed in on Person, one\'s own card not reached in ' + STEPS + ' steps (' + r + ')'; }
  SESSION = w.localStorage.getItem('familyUser') || ''; try { keepTok_(JSON.parse(SESSION).token); } catch (e) { /* no session kept */ }
  w.eval('pathGo_({ t: "clear" })'); /* back to the home, where the walk starts */
  await wait(3000);
  return '';
}
/* SOMETHING UNDER THE PATH: a part of the screen besides the path's own row. */
const under = w => [...w.document.querySelectorAll('#s-stuff > *')].slice(1).some(e => e.textContent.trim() || e.querySelector('input, svg, img'));
/* WHILE IT COMES, THE ONE PENDING ROW (owner, 13 Dec: what is not ready is a blank tag outline until its value comes; js/view.js pending_): a
   body of pending outlines alone is not empty, but it must turn into the real thing: waited for, with a ceiling (PENDING_MS). */
const PENDING_MS = 20000;
const pendingOnly = w => !under(w) && !!w.document.querySelector('#s-stuff .pill.pending');
const settledBody = async w => { for (let i = 0; i < PENDING_MS / 500 && pendingOnly(w); i++) await wait(500); return under(w) ? '' : pendingOnly(w) ? 'still only the pending outline ' + PENDING_MS / 1000 + ' s after tapping' : 'an empty body after tapping'; };
/* A DEPLOY STILL SPREADING IS NO FAULT OF THE SITE (pages run 52991550961, 31 Dec: 111 "go is not defined" on home › Task › Maths): a CDN edge
   served a page of one stamp beside a bundle of the next, the bundle stopped at its seal (tools/build-stamp.js), and jsdom, which cannot follow
   versionCheck_'s swap to the live address (a browser does: index.src.html, tools/checks/mixed-goes.js), ran on with the bundle's names unset.
   A look whose page said so is looked at again once the edge has caught up, PENDING_MS later, until it no longer does; still mixed after
   the deploy's own wait (FETCH_MS), it is a fault, said as one. */
const MIXED_ = /^(?:cold open )?page error[^:]*: (?:Uncaught \[Error: )?bundle [0-9a-f]+ under page [0-9a-f]+/;
async function unmixed(look, what, o) { const t0 = Date.now(), budget = (o || {}).budget != null ? o.budget : FETCH_MS, pause = (o || {}).pause != null ? o.pause : PENDING_MS;
  for (;;) { const out = await look(); if (!out.some(x => MIXED_.test(String(x)))) return out;
    if (Date.now() - t0 > budget) return ['versions still mixed after ' + Math.round((Date.now() - t0) / 1000) + ' s (' + what + '): ' + out.find(x => MIXED_.test(String(x)))];
    console.log('live-check: a page and a bundle of two versions (' + what + '), the deploy still spreading; looked at again'); await wait(pause); } }
async function walk(path, signed, own) { return unmixed(() => walkOnce(path, signed, own), (path.join(' › ') || 'home') + (signed ? ', signed in' : '')); }
async function walkOnce(path, signed, own) {
  const errors = [], vc = new VirtualConsole(); let first = null;
  vc.on('jsdomError', e => errors.push(String((e && e.message) || e)));
  const reuse = !!(signed && SESSION);
  const dom = await JSDOM.fromURL(SITE + '?_=' + Date.now(), { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc, beforeParse: w => { w.fetch = (u, o) => fetch(new URL(u, w.location.href), o);
    if (reuse) w.localStorage.setItem('familyUser', SESSION);
    /* THE FIRST PAINT IS NEVER EMPTY (item 42): when parsing ends, before any deferred code runs, the body already holds the last screen or card shapes. */
    w.document.addEventListener('readystatechange', () => { if (w.document.readyState === 'interactive') { const f = w.document.getElementById('s-stuff'); first = !!f && (sh => sh.drawn && sh.path)(cardShapes(f)); } /* the one rule (tools/lib/empty-shape.js): its path, no empty shape */ }); } });
  const w = dom.window;
  w.addEventListener('error', e => errors.push(String((e && e.message) || 'page error')));
  for (let i = 0; i < 40 && !(w.document.getElementById('s-stuff') || {}).innerHTML; i++) await wait(500);
  await wait(3000);
  const at = (signed || (path || []).length) ? ' (' + [signed ? 'signed in' : 'home'].concat(path.map(t => t.replace(/^~/, '… '))).join(' › ') + ')' : '', missed = [];
  if (signed && !reuse) { const no = await signIn(w); if (no) { CLOSED++; w.close(); return [no]; } }
  if (reuse) { for (let i = 0; i < 60 && !w.eval('!!window.PAYLOAD_IN'); i++) await wait(500); if (!w.eval('typeof USER !== "undefined" && !!USER')) { CLOSED++; w.close(); return ['signed in' + at + ': the reused session was not signed in']; } await wait(3000); }
  for (let t of path || []) {
    let b = null;
    /* `~Maths`: WHATEVER THE FINDER ASKS FIRST (owner, 7 Dec: its order by rule, js/view.js nextSteps), each answered "Does not matter" until Maths is a choice. */
    const later = t[0] === '~'; if (later) t = t.slice(1);
    const find = () => [...w.document.querySelectorAll('#s-stuff [data-do], #topbar [data-do]')].find(x => x.textContent.trim() === t);
    for (let k = 0; later && k < 14 && !find(); k++) { const any = w.document.querySelector('#s-stuff [data-do="filter"][data-any]'); if (!any) break; any.click(); await wait(2500); }
    for (let i = 0; i < 40 && !b; i++) { b = find(); if (!b) await wait(500); }
    if (!b) { missed.push('no "' + t + '" to tap' + at); break; }
    b.click(); await wait(2500);
    { const why = await settledBody(w); if (why) missed.push(why + ' "' + t + '"' + at); }
  }
  /* UNDER PERSON, EVERY DERIVED STEP ANSWERED UNTIL CARDS DRAW */
  if ((path || [])[0] === 'Person' && !missed.length) for (let k = 0; k < 8; k++) { /* the Sign in card draws at once (#2145): answer every derived step, not just until a first card; a slow paint is waited for */ let any = null; for (let i = 0; i < 10 && !(any = w.document.querySelector('#s-stuff [data-do="filter"][data-any]')) && !w.eval('screenAll_().some(x => x.kind === "person" && Array.isArray(x.teaches) && x.teaches.length) && document.querySelectorAll("#s-stuff article.card").length > 1'); i++) await wait(500); if (!any) break; any.click(); await wait(2500); } /* each derived step answered Does not matter until none is left */
  /* SIGNED OUT, EVERY PERSON A PUBLIC CARD (owner, 26 Dec, #3035; backend/get-people.gs personPublic_): Person draws person cards, and no
     tutor profile or private fact reaches a guest: a card carries its id, public name, handle, role and sharing, nothing a profile adds. */
  if ((path || [])[0] === 'Person' && !missed.length) {
    const g = w.eval('(() => { const P = typeof screenAll_ === "function" ? screenAll_().filter(x => x.kind === "person" && x.personId && x.type !== "venue") /* people, not the places the Person screen also draws */ : []; const PRIV = ["teaches", "town", "rate", "price", "quals", "qualifications", "photo", "photos", "venues", "availability", "dbs", "manager", "email", "phone", "dob", "date_of_birth", "last_name", "lastName", "address", "postcode"];'
      + ' const has = v => v != null && v !== "" && !(Array.isArray(v) && !v.length); return { cards: document.querySelectorAll("#s-stuff article.card").length, people: P.length, leak: P.map(x => PRIV.filter(k => has(x[k])).map(k => (x.handle || x.personId) + "." + k)).flat().slice(0, 5) }; })()');
    if (!g.cards || !g.people) missed.push('no person card drawn for a guest' + at);
    if (g.leak.length) missed.push('a tutor profile or private fact reached a guest: ' + g.leak.join(', ') + at);
  }
  /* ONE'S OWN TASKS SHOW, SELF-CONTAINED (owner, 10 Dec: his Tasks said "Nothing here yet"; the test account owns none of its own): signed
     in, under Task › Made by me, a task made by the site's own make pill, found under Task › Whose › Made by me, then deleted by its card's Delete. */
  if (signed && own && !missed.length) missed.push(...(await ownTask(w)).map(m => m + at));
  /* NO EMPTY BODY AFTER ANY PATH CHANGE (owner, 5 Dec): each path pill taken off in turn, from the end, still leaves something drawn under the path. */
  for (let i = 0; i < 8; i++) { const ps = [...w.document.querySelectorAll('#s-stuff > p.chips:first-child [data-do="unfilter"]')]; if (!ps.length) break;
    ps[ps.length - 1].click(); await wait(2500); { const why = await settledBody(w); if (why) { missed.push(why.replace('tapping', 'taking a path pill off') + at); break; } } }
  /* EVERY BUTTON SHOWS A HAND (owner, 5 Dec): cursor: pointer on every button and link on the screen. */
  const hand = [...w.document.querySelectorAll('#s-stuff button, #s-stuff a[href]')].filter(e => w.getComputedStyle(e).cursor !== 'pointer').length;
  if (hand) missed.push(hand + ' button(s) without a hand cursor' + at);
  /* NO EMPTY PILL, EVER (item 42): every pill or button on the screen has words or a label. */
  const bare = [...w.document.querySelectorAll('#topbar .pill:not([hidden]), #s-stuff .pill, #s-stuff button')].filter(e => !e.textContent.trim() && !e.getAttribute('aria-label') && !e.querySelector('input, svg, img')).length;
  /* NO EMPTY CARD (hotfix 5 Dec: every tutor card drew empty): a card with no words, once the screen is in, is a fault. */
  const blank = [...w.document.querySelectorAll('#s-stuff article.card:not([aria-busy])')].filter(e => !e.textContent.trim() && !e.querySelector('img, svg, input, textarea')).length;
  const s = w.document.getElementById('s-stuff'), trouble = w.document.getElementById('boot-trouble');
  const out = [].concat(missed, errors.map(e => 'page error' + at + ': ' + e), first === false ? ['the first paint has no path, or an empty card shape'] : [], bare ? [bare + ' pill(s) with no words' + at] : [], blank ? [blank + ' empty card(s)' + at] : [], !s || !s.innerHTML.trim() ? ['the screen drew nothing' + at] : [],
    trouble ? ['the page says' + at + ': ' + trouble.textContent.trim().slice(0, 200)] : []);
  CLOSED++; w.close();
  return out;
}
/* A TASK OF ONE'S OWN, MADE, FOUND, DELETED (owner, 10 Dec): made by the one write (items.gs, made_by stamped; nothing is added on the site, owner 13 Dec), its title
   alone; then Task › Whose › Made by me
   (each other step Does not matter) must draw it, and its card's Delete (js/view.js taskDelete_, the `deleted` detail by the one save) must
   take it off the account's tasks. Its title is made up (the run's time), never a person's. Deleted whatever else failed, so no run leaves a
   live task behind (a deleted one is cut by the backend's 30-day purge, owner.json decision, Tasks). */
async function ownTask(w) {
  const d = w.document, title = 'live-check ' + Date.now().toString(36), out = [];
  const until = async (f, n) => { for (let i = 0; i < n; i++) { const v = f(); if (v) return v; await wait(500); } return null; };
  const text = k => w.eval('text_(' + JSON.stringify(k) + ')');
  const pill = t => [...d.querySelectorAll('#s-stuff [data-do], #topbar [data-do]')].find(x => x.textContent.trim() === t);
  const held = () => w.eval('(t => (typeof stuffTasksBuild_ === "function" ? stuffTasksBuild_() : []).some(x => x.kind === "task" && String(x.title || "") === t && !x.deleted))(' + JSON.stringify(title) + ')');
  /* NOTHING IS ADDED ON THE SITE (owner, 13 Dec): the task is made by the one write the Siri address shares (items.gs item write), as data */
  /* ONE ROW, ITS ID MADE ONCE, SENT AGAIN ONCE IF THE LINE DROPPED (deploy e9cd633, 24 Dec: the write came back `{}`, api's dropped line, never a
     refusal): the same id writes the same row, so a second send can never make two. */
  const item = w.eval('(K => ({ [[].concat(K.sheet.id)[0]]: newId_((K.new || {}).idPrefix || ""), title: ' + JSON.stringify(title) + ' }))(KINDS_().task)');
  const send = () => ceiling_(FETCH_MS + 30000, 'the task write') /* never waited on for ever */ (w.eval('api({ action: "item", mode: "write", kind: "task", item: ' + JSON.stringify(item) + ' }).then(r => { if (typeof kindAsks_ === "function") kindAsks_(); return r; })')); /* then the page asks its kinds again, as the one write's reply does (js/view.js writeTask_) */ /* a new row carries its own id (the kind's id column, newId_), as every writer sends it */
  let wrote = null; try { wrote = await send(); if (wrote && !wrote.ok && !Object.keys(wrote).length) { console.log('live-check: the task write dropped its line; sent again'); wrote = await send(); } } catch (e) { wrote = { error: String(e) }; }
  if (!wrote) return ['the one write sent nothing for a task'];
  if (!wrote.ok) return ['the task made was refused: ' + JSON.stringify(wrote).slice(0, 200)];
  /* ITS LISTS ASKED AGAIN, AS THE SITE'S OWN WRITE DOES (view.js writeTask_: the write, then kindAsks_), then again while it is not back: a
     write answered before the backend's lists hold it is no failure of the site. */
  /* WHILE f HOLDS, the account's lists asked again every 5 s, for 30 s */
  const reask = async f => { for (let i = 0; i < 60 && f(); i++) { if (i % 10 === 0) w.eval('typeof kindAsks_ === "function" && kindAsks_()'); await wait(500); } };
  let back = false; await reask(() => !(back = held()));
  if (!back) out.push('the task just made did not come back in the account\'s tasks within 30 s (its lists asked again three times)');
  /* TASK › WHOSE › MADE BY ME, as a person taps it */
  w.eval('pathGo_({ t: "clear" })'); await wait(2000);
  const tasks = await until(() => pill(w.eval('kindSay_({ kind: "task" })')), 40); if (tasks) { tasks.click(); await wait(2500); }
  for (let k = 0; k < 14 && !pill(text('made-mine')); k++) { const any = d.querySelector('#s-stuff [data-do="filter"][data-any]'); if (!any) break; any.click(); await wait(2500); }
  /* the step as a pill when the Finder asks it; when it does not (too few tasks to split), the same step the pill takes (js/shell.js `filter`) */
  const mine = pill(text('made-mine')) || { click: () => w.eval('pathGo_({ t: "add", detail: "whose", value: ' + JSON.stringify(text('made-mine')) + ' })') };
  { mine.click(); await wait(2500); for (let k = 0; k < 8 && !d.querySelector('#s-stuff article.card'); k++) { const any = d.querySelector('#s-stuff [data-do="filter"][data-any]'); if (!any) break; any.click(); await wait(2500); } }
  const card = () => [...d.querySelectorAll('#s-stuff article.card')].find(c => c.textContent.indexOf(title) !== -1), found = !!card();
  const off = w.eval('JSON.stringify(STUFF.base.map(f => f.value))');
  if (!found) out.push('the task just made is not drawn under Task › Whose › Made by me (path ' + off + ')');
  /* EVERY DELETE'S ANSWER SEEN ON THE WIRE, so a refusal is said */
  const f0 = w.fetch, gone = []; w.fetch = (u, o) => { const r = f0(u, o); let q = {}; try { q = JSON.parse((o && o.body) || '{}'); } catch (e) {}
    if (q.mode === 'write' && q.kind === 'task' && (q.task || q.item) && (q.task || q.item).deleted) r.then(x => (x.clone ? x.clone() : x).json()).then(j => { gone.push(j || {}); }, e => { gone.push({ error: String(e) }); }); return r; };
  /* ITS DELETE: nothing is deleted on the site (owner, 13 Dec, no Delete tag); the one write marks it deleted (js/view.js taskDelete_), as Siri's would */
  w.eval('(t => { const x = (typeof stuffTasksBuild_ === "function" ? stuffTasksBuild_() : []).find(y => y.kind === "task" && String(y.title || "") === t); if (x) taskDelete_(x); })(' + JSON.stringify(title) + ')');
  /* THE DELETE'S ANSWER FIRST, THEN ITS LISTS ASKED AGAIN EVERY 5 S (deploy 51905635469, 26 Dec: the write answered ok, but the one re-ask at 5 s
     went out before the backend held the delete; its stale lists put the task back and nothing asked again, so "not deleted" while it was).
     The same as the make above: a list asked before the write landed is no failure of the site. */
  await until(() => gone.length || !held(), 240); await reask(held);
  if (held()) out.push('the task made was not deleted by the one write (' + JSON.stringify(gone).slice(0, 200) + ')');
  /* AND ANY LEFT BY AN EARLIER RUN (one whose Delete failed), deleted the same way: one's own, titled as this check titles them */
  const left = Number(w.eval('(() => { const me = typeof madeMine_ === "function" ? madeMine_ : () => false; const xs = (typeof stuffTasksBuild_ === "function" ? stuffTasksBuild_() : [])'
    + '.filter(x => x.kind === "task" && !x.deleted && /^live-check [0-9a-z]+$/.test(String(x.title || "")) && me(x)); xs.forEach(x => taskDelete_(x)); return xs.length; })()'));
  if (left) { console.log('live-check: ' + left + ' task(s) left by an earlier run deleted'); await wait(8000); }
  w.fetch = f0;
  console.log('live-check: own task made, ' + (found ? 'found' : 'NOT found') + ' under Made by me, ' + (held() ? 'NOT deleted' : 'deleted'));
  return out;
}
/* THE BACKEND'S ADDRESS, as the site has it (js/store.js). */
const apiUrl = () => (/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/.exec(fs.readFileSync(path.join(ROOT, 'js/store.js'), 'utf8')) || [])[0];
/* WHERE A SIGN-IN'S SECONDS GO, said every run with the secrets, whatever else failed (10 Dec: a red walk before it hid the numbers). */
async function signInTiming() {
  const api = apiUrl();
  if (!api) return;
  /* WHERE A SIGN-IN'S SECONDS GO, LIVE (owner, 10 Dec: 15 s): one more sign-in with `debugTiming` (backend dopost.gs), its payload built afresh (`warm`), never the kept one:
     the backend's own milliseconds, each step and tab, the reply's size and whether the payload came kept. Never its contents, handle or PIN.
     Its session is one of the account's newest three (booking.gs authNewSession_), so nothing piles up. */
  /* TWICE (instant feel, 29 Dec): the first comes right after live-check's own task write, so the store's kept image (core.gs) is never there for
     it; the second says whether it read the image kept by the first, or why not (the image's size when too big to keep). */
  /* WHAT EACH PART OF THE BUILD ASKED (30 Dec): the reads and cache calls logged before each `[get …]` mark, counted and summed, so a part
     slow with no read over 50 ms says what it spent on. */
  const svcByPart_ = reads => { const out = [], by = {}; reads.forEach(([k, ms]) => { if (/^\[get /.test(k)) { const s = Object.entries(by).map(([n, v]) => n + '×' + v.n + ' ' + v.ms).join(' ');
    if (s) out.push(k.slice(5, -1) + ': ' + s); Object.keys(by).forEach(n => delete by[n]); } else if (!/^\((img|entries) /.test(k)) { const v = by[k] = by[k] || { n: 0, ms: 0 }; v.n++; v.ms += ms; } });
    return out.join('; ') || 'none'; };
  /* THE STORED PROPERTIES BY KIND (30 Dec: live, a sign-in's two property writes took 7-18 s): counts and bytes only, never a key. */
  try { const pc = await fetch(api + '?props=count').then(r => r.json()), u = pc.user || {};
    console.log('live-check: properties: script ' + pc.count + ', user ' + u.count + ' (' + Object.entries(u.by || {}).sort((a, b) => b[1].bytes - a[1].bytes).map(([k, v]) => k + ' ' + v.n + ' keys ' + v.bytes + ' bytes').join(', ') + '), event queue ' + u.eventQueue); } catch (e) { console.log('live-check: properties not counted: ' + e.message); }
  for (const n of ['', ' (second)']) {
  try { const t = Date.now(), dbg = await fetch(api, { method: 'POST', body: JSON.stringify({ action: 'verifyLogin', email: TEST.handle, name: TEST.handle, pin: TEST.pin, payload: 1, debugTiming: 1 }) }).then(r => r.json()); keepTok_(dbg && dbg.token);
    const steps = (dbg.reads || []).filter(x => x[1] >= 50).map(([k, ms]) => k + ' ' + ms).join(', '), img = (dbg.reads || []).filter(x => /^\((img|entries|holders:) /.test(x[0])).map(x => x[0]).join(', ');
    console.log('live-check: sign-in again' + n + ' (debugTiming): ' + ((Date.now() - t) / 1000).toFixed(1) + ' s round trip, backend ' + (dbg.ms / 1000).toFixed(1) + ' s, '
      + Math.round((dbg.bytes || 0) / 1024) + ' KB, payload ' + (dbg.cached ? 'kept' : 'built') + '; store image: ' + (img || 'not asked') + '; steps over 50 ms: ' + steps + '; under each part: ' + svcByPart_(dbg.reads || [])); } catch (e) { console.log('live-check: sign-in timing not read: ' + e.message); }
  }
}
/* SIGNED IN, COLD (hotfix 5 Dec: a phone showed only empty card shapes): the test account signs in by the API (nothing printed), the site is
   opened cold as them, and after 10 s no card shape may remain and the session must still be theirs. Skipped without the secrets. */
async function coldOpen() {
  const api = apiUrl();
  const u = SESSION ? JSON.parse(SESSION) : api && await fetch(api, { method: 'POST', body: JSON.stringify({ action: 'verifyLogin', email: TEST.handle, name: TEST.handle, pin: TEST.pin }) }).then(r => r.json()).catch(() => null);
  if (u && u.token) keepTok_(u.token);
  if (!u || !u.success || !u.token) return ['cold open: the test account did not sign in' + (u && u.why ? ' (' + u.why + ')' : '')];
  /* ONE UNTIMED WARM-UP GET as the test account first (5 Dec: two false reds right after the backend push, the new version still cold);
     the 10 s limit below is unchanged. */
  const warm = await fetch(api + '?person=' + encodeURIComponent(u.personId || '') + '&token=' + encodeURIComponent(u.token) + '&asks=1&_=' + Date.now()).then(r => r.text()).catch(() => '');
  /* THE SIGNED-IN PAYLOAD'S SIZE, BY KEY (owner, 9 Dec: one rule for how data reaches the page): said every deploy, so moving a kind's rows to the item door is measured. Sizes only, never contents. */
  try { const d = JSON.parse(warm), by = Object.keys(d).map(k => [k, JSON.stringify(d[k]).length]).sort((a, b) => b[1] - a[1]);
    console.log('live-check: signed-in payload ' + Math.round(warm.length / 1024) + ' KB; largest keys ' + by.slice(0, 6).map(([k, n]) => k + ' ' + Math.round(n / 1024) + ' KB').join(', ')); } catch (e) { /* not JSON: the cold open below says why */ }
  const errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String((e && e.message) || e)));
  const dom = await JSDOM.fromURL(SITE + '?_=' + Date.now(), { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc, beforeParse: w => {
    w.fetch = (x, o) => fetch(new URL(x, w.location.href), o); w.localStorage.setItem('familyUser', JSON.stringify(u)); } });
  const w = dom.window;
  w.addEventListener('error', e => errors.push(String((e && e.message) || 'page error')));
  await wait(10000);
  const s = w.document.getElementById('s-stuff'), shape = s ? cardShapes(s) : { empty: 0, drawn: false }, ghosts = shape.empty; /* the one rule (tools/lib/empty-shape.js): the path alone is a loading state, an empty shape never */
  const out = [].concat(errors.map(e => 'cold open page error: ' + e), ghosts ? ['cold open: ' + ghosts + ' empty card shape(s) still shown after 10 s'] : [], !shape.drawn ? ['cold open: a blank screen, no path, after 10 s'] : [],
    !w.localStorage.getItem('familyUser') ? ['cold open: the session ended'] : []);
  CLOSED++; w.close();
  return out;
}
/* SIGN IN ON AN IPHONE (owner, 10 Dec: on his iPhone Sign in did nothing): in WebKit as an iPhone 13, Person › Sign in, a made-up handle and
   PIN typed and Enter pressed; the card must answer in words (never silent). Skipped (said) when WebKit is not installed. */
async function webkitSignIn() {
  let webkit, devices; try { ({ webkit, devices } = require('playwright')); } catch (e) { console.log('live-check: WebKit sign-in skipped (no playwright)'); return []; }
  const b = await webkit.launch().catch(() => null); if (!b) { console.log('live-check: WebKit sign-in skipped (no WebKit)'); return []; }
  try {
    const p = await (await b.newContext(devices['iPhone 13'])).newPage();
    await p.goto(SITE + '?_=' + Date.now() + '#type=Person', { waitUntil: 'load', timeout: 60000 });
    { const { SIGN_STEP, STEPS } = require('./lib/own-card.js'); await p.waitForSelector('#s-stuff [data-do="filter"]', { timeout: 60000 }).catch(() => null);
      for (let i = 0; i < 2 * STEPS && !(await p.$('#s-stuff [data-sign]')); i++) { await p.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(1000); const r = await p.evaluate('(' + SIGN_STEP + ')()').catch(() => ''); if (r === 'there') break; } } /* through Person's steps (owner, 15 Dec) */
    const box = await p.waitForSelector('#s-stuff [data-sign]', { timeout: 60000 }).catch(() => null);
    if (!box) return ['WebKit sign-in: no Sign in item under Person'];
    /* BY LOCATOR, found afresh at each tap (live, 10 Dec: the screen painted again as its data came, and a held element was no longer attached) */
    await p.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
    /* TAPPED UNTIL THE BOX HAS THE CARET (live, 30 Dec, run 52815077267): the cards off screen are drawn as they near (css/030-card.css
       content-visibility), so Playwright's one long jump to the box moved it under the finger and the tap landed on another card; a person
       scrolls there and the cards keep their drawn size. Never focused after four taps is its own failure. */
    /* AND TYPED AGAIN WHEN THE SCREEN PAINTED THE BOX AFRESH (live, 30 Dec, run 52829327134: focused, yet Enter said nothing): the words must be
       in the box that has the caret when Enter goes. */
    const sb = p.locator('#s-stuff [data-sign]').first(), typed = 'nobody-made-up 0000', held = () => sb.evaluate(e => document.activeElement === e).catch(() => false);
    const inBox = () => p.evaluate(() => { const a = document.activeElement; return a && a.dataset && a.dataset.sign ? a.value : null; }).catch(() => null);
    let got = null;
    for (let i = 0; i < 4 && got !== typed; i++) { if (!(await held())) await sb.tap({ timeout: 30000 }); if (!(await held())) continue; await sb.fill(''); await p.keyboard.type(typed); got = await inBox(); }
    if (got !== typed) return ['WebKit sign-in: four taps never left the typed words in the Sign in box (it held ' + JSON.stringify(got) + ')'];
    const before = (await p.textContent('#s-stuff')) || '';
    await p.keyboard.press('Enter'); /* NO SUBMIT TAG (owner, 13 Dec tag rule): the Sign in pill takes Enter */
    for (let i = 0; i < 60; i++) { const t = (await p.textContent('#s-stuff')) || ''; if (t !== before && !/^\s*$/.test(t)) return []; await wait(500); }
    const now = await p.evaluate(() => { const a = document.activeElement; return (a && a.tagName) + ' ' + JSON.stringify(a && a.value) + ', busy ' + !!(typeof SIGN === 'object' && SIGN.busy); }).catch(e => String(e));
    return ['WebKit sign-in: Enter in the Sign in pill said nothing in 30 s (then: ' + now + ')'];
  } catch (e) { return ['WebKit sign-in: ' + String(e.message || e).split('\n')[0]]; } finally { await b.close(); }
}
/* THE SPEED, EVERY DEPLOY (owner.json, top priority: instant feel): as a guest at an iPhone-sized viewport in real Chrome, the time to a usable
   home cold (Task tappable), the return-visit draw (the same, the files cached), and the main-thread time of the taps Task ›
   GCSE › Questions (the click to the next frame). Printed every run, so the Actions logs keep the history. Red only on gross regressions: home
   over 15 s, or the same tap over 1 s in all three runs. Skipped (said) when no Chrome is found. */
async function speed() {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('live-check: speed skipped (no playwright)'); return []; }
  const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
  const b = await chromium.launch(Object.assign({ args: ['--no-sandbox'] }, exe ? { executablePath: exe } : {})).catch(e => null);
  if (!b) { console.log('live-check: speed skipped (no browser)'); return []; }
  const TAPS = ['Task', 'GCSE', 'Answer'], slow = {}, homes = [], out = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  try {
    for (let run = 0; run < 3; run++) {
      const p = await ctx.newPage(), t0 = Date.now(), got = [];
      /* THE FIRST SCREEN'S BYTES (tools/checks/first-bytes.js, the same budget): the site's own files, as the wire sent them, until the home is read */
      if (!run) p.on('requestfinished', q => { if (new URL(q.url()).origin === new URL(SITE).origin) got.push(q.sizes().then(z => [new URL(q.url()).pathname, z.responseBodySize]).catch(() => [q.url(), 0])); });
      await p.goto(SITE + (run ? '' : '?_=' + Date.now()), { waitUntil: 'commit', timeout: 30000 });
      await p.getByText('Task', { exact: true }).first().waitFor({ timeout: 30000 }); /* the site opens on the Finder (owner, 9 Dec) */
      if (!run) { const usable = Date.now() - t0; await p.waitForTimeout(3000); const by = await Promise.all(got), kb = Math.round(by.reduce((n, [, b]) => n + b, 0) / 1024);
        console.log('live-check: first screen usable after ' + usable + ' ms, ' + kb + ' KB fetched by it and 3 s of reading: ' + by.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f, b]) => f + ' ' + Math.round(b / 1024) + ' KB').join(', '));
        if (kb > FIRST_BUDGET_KB) out.push('first screen: ' + kb + ' KB fetched, over the ' + FIRST_BUDGET_KB + ' KB budget'); }
      await p.getByText('Task', { exact: true }).first().waitFor({ timeout: 30000 });
      const home = Date.now() - t0; homes.push(home);
      await p.waitForTimeout(run ? 1500 : 4000);
      const taps = [];
      for (const t of TAPS) {
        await p.getByText(t, { exact: true }).first().waitFor({ timeout: 20000 });
        taps.push(await p.evaluate(t => new Promise(res => { const e = [...document.querySelectorAll('#s-stuff [data-do], #topbar [data-do], button')].find(x => x.textContent.trim() === t);
          const s = performance.now(); e.click(); requestAnimationFrame(() => setTimeout(() => res(Math.round(performance.now() - s)))); }), t));
        await p.waitForTimeout(800);
      }
      TAPS.forEach((t, i) => { if (taps[i] > 1000) slow[t] = (slow[t] || 0) + 1; });
      console.log('live-check: speed ' + (run ? 'return' : 'cold  ') + ' home ' + home + ' ms; taps ' + TAPS.map((t, i) => t + ' ' + taps[i]).join(', ') + ' ms');
      await p.close();
    }
  } catch (e) { console.log('live-check: speed run cut short (' + String(e.message || e).split('\n')[0] + '); not counted'); }
  await b.close();
  if (homes[0] > 15000) out.push('speed: the cold home took ' + homes[0] + ' ms (over 15 s)');
  for (const t of TAPS) if (slow[t] === 3) out.push('speed: the tap ' + t + ' took over 1 s in all three runs');
  return out;
}
/* SIGN IN BY THE API AS THE TEST ACCOUNT (tools/walk-signed.js too): its token kept for signOutAll; never printed. */
async function signInApi() {
  const api = apiUrl(); if (!api || !TEST.handle || !TEST.pin) return null;
  const u = await fetch(api, { method: 'POST', body: JSON.stringify({ action: 'verifyLogin', email: TEST.handle, name: TEST.handle, pin: TEST.pin, payload: 1 }) }).then(r => r.json()).catch(() => null);
  if (u && u.token) keepTok_(u.token); return u && u.success && u.token ? u : null;
}
/* EVERY TOKEN THIS PROCESS KEPT, SIGNED OUT (the last also ends the test account's own sessions older than six hours: the past runs', never another account's) */
async function signOutAll() {
  if (!TOKENS.length || !apiUrl()) return; let n = 0, old = 0;
    for (const [i, tok] of TOKENS.entries()) { const last = i === TOKENS.length - 1;
      const r = await fetch(apiUrl(), { method: 'POST', body: JSON.stringify({ action: 'signOut', token: tok, everywhere: last }) }).then(x => x.json()).catch(() => null);
      if (r && r.success) { n++; if (last) old = Math.max(0, (r.ended || 0) - 1); } }
    console.log('live-check: signed out ' + n + ' of the ' + TOKENS.length + ' session(s) this run made, and ' + old + ' older one(s) of the test account');
  TOKENS.length = 0;
}
module.exports = { WALK_MS, unmixed, MIXED_, ownTask, apiUrl, signInApi, signOutAll, keepTok_, SITE };
if (require.main === module) (async () => {
  if (!/^[0-9a-f]{7,40}$/.test(sha || '') || !/^[0-9a-f]{6,}$/.test(stamp || '')) { console.error('usage: live-check.js <sha> <stamp>'); process.exit(2); }
  const bad = [process.env.LIVE_SITE ? '' : await served()].filter(Boolean);
  /* NO KEY ON THE SITE (owner, 24 Dec; 26 Dec: data/gen/keys was served): one generated set's keys path must be gone (404) */
  /* THE SET NAMED BY THE LIVE SITE ITSELF (31 Dec: the Live workflow walks a plain checkout, with no generated data/gen, so this said "no
     generated set" on every run and every walk after it was skipped): the first generated set the served finder (data/q/find.json) lists,
     then the checkout's own data/gen if the site names none. */
  const genLive = await fetch(SITE + 'data/q/find.json?_=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.text() : '')).catch(() => '');
  const genDisk = () => { try { return require('fs').readdirSync(require('path').join(__dirname, '..', 'data', 'gen')).find(x => /^P-FAM-GEN-.*\.json$/.test(x)) || ''; } catch (e) { return ''; } };
  const genSet = (/P-FAM-GEN-[A-Za-z0-9_-]+/.exec(genLive) || [])[0] || genDisk().replace(/\.json$/, '');
  { const f = genSet ? genSet + '.json' : '', r = f ? await fetch(SITE + 'data/gen/keys/' + f + '?_=' + Date.now(), { cache: 'no-store' }).catch(() => null) : null;
    /* ONLY A 404 PASSES (no set named, a 403, a 5xx or no answer proves nothing about the path) */
    if (!f) bad.push('no generated set (data/gen/P-FAM-GEN-*.json) to ask the keys path of');
    else if (!r || r.status !== 404) bad.push('a generated set\'s keys are served: data/gen/keys/' + f + ' answered ' + (r ? r.status : 'nothing') + ', not 404'); }
  /* AN ANSWER IS MARKED (live 1 Jan: every guest answer to a generated set waited ~40 s and stayed "…", the backend's read of the site timing
     out, and no step here answered anything): the first question of that set answered as a guest's phone sends it (its row with its words,
     js/learn.js learnRowOf_), a score (right or wrong, never unmarked or pending) required */
  const markOnce = async (tok, who) => { const f = genSet, W = await fetch(SITE + 'data/gen/' + f + '.json?_=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
    const id = Object.keys(W)[0], t0 = Date.now();
    const d = id ? await fetch(apiUrl(), { method: 'POST', body: JSON.stringify(Object.assign({ action: 'task', door: 'mark', what: 'question', tasks: [{ id: 'q:' + id, answer: 'x', verdict: 'sent', row: { row_id: id, paper_id: f, html: W[id].html } }] }, tok ? { token: tok } : {})) }).then(r => r.json()).catch(e => ({ error: e.message })) : null;
    const got = d && d.marks && d.marks['q:' + id] && Object.values(d.marks['q:' + id])[0], ms = Date.now() - t0;
    console.log('live-check: marked ' + (id || 'nothing') + ' ' + who + ' in ' + ms + ' ms: ' + JSON.stringify(got || d));
    return !got || (got.ok !== true && got.ok !== false) ? ['an answer to ' + (id || 'no generated question') + ' ' + who + ' is not marked (' + JSON.stringify(d) + ', ' + ms + ' ms): it shows "…" for ever'] : []; };
  if (!bad.length && apiUrl()) bad.push(...await markOnce('', 'as a guest'));
  /* THE WALKS (the first screen is Task | Person, owner 10 Dec): signed out, the home and Task › Maths, and Person (its tutors); signed in as the
     test account, Task › Made by me (the Docket, one's own task made and deleted), Task and Task › Maths (skipped, and said so, when the secrets are absent). */
  /* WEBKIT'S SIGN-IN ALONGSIDE (deploy speed, 26 Dec): its own process (Playwright) with a made-up handle, so it walks while the jsdom walks below
     do, not after them; it still runs whole and its faults count as before. The speed runs stay last and alone: they time taps, so nothing shares the CPU. */
  const browsers = bad.length ? Promise.resolve([]) : webkitSignIn().catch(e => ['WebKit sign-in: ' + String(e)]);
  if (!bad.length) for (const p of [[], ['Task', '~Maths'], ['Person'] /* signed out, every person a public card (owner, 26 Dec, #3035) */]) bad.push(...await walk(p));
  const both = !!(TEST.handle && TEST.pin);
  /* WARM THE NEW DEPLOYMENT FIRST (11 Dec, run 48816679877: the first sign-in after a new Apps Script version took 12.1 s, the next 5.2 s):
     one unmeasured sign-in so the timed one below meets a started backend, as a person does; the 10 s limit is unchanged. */
  if (both && apiUrl()) { const t = Date.now(); await fetch(apiUrl(), { method: 'POST', body: JSON.stringify({ action: 'verifyLogin', email: TEST.handle, name: TEST.handle, pin: TEST.pin, payload: 1 }) }).then(r => r.text()).then(x => { try { keepTok_(JSON.parse(x).token); } catch (e) { /* not signed in */ } }).catch(() => '');
    console.log('live-check: backend warmed by one sign-in, ' + ((Date.now() - t) / 1000).toFixed(1) + ' s'); }
  /* THE DOCKET WALK SIGNS IN BY PERSON › SIGN IN (its timing said); the cold open and the Task walks reuse that one session. */
  if (!bad.length && both) { const u = await signInApi(); bad.push(...(u ? await markOnce(u.token, 'signed in') : ['the test account could not sign in to answer a question'])); }
  if (!bad.length && both) bad.push(...await walk(['Task'], true, true));
  if (!bad.length && both) bad.push(...await unmixed(coldOpen, 'cold open'));
  if (!bad.length && both) for (const p of [['Task'], ['Task', '~Maths']]) bad.push(...await walk(p, true));
  bad.push(...await browsers);
  if (!bad.length) bad.push(...await speed());
  if (both) await signInTiming();
  if (!both) console.log('live-check: signed-in Task › Made by me and Task skipped (no TEST_HANDLE / TEST_PIN)');
  await signOutAll();
  /* EVERY FAILURE SAID, WHEREVER THE RUN'S OUTPUT GOES (31 Dec: Live run 53041610792 said "1 failure(s)" and never which): each one's text on
     stdout as a workflow error, on stderr, and in live-check-failures.txt beside the run (the workflow keeps it, with the whole log, as an
     artifact). tools/checks/live-said.js */
  bad.forEach(b => { const t = 'live-check: ' + String(b).replace(/\s+/g, ' '); console.log('::error::' + t); console.error(t); });
  try { require('fs').writeFileSync(require('path').join(__dirname, '..', 'live-check-failures.txt'), bad.map(b => String(b)).join('\n') + (bad.length ? '\n' : '')); } catch (e) { console.log('live-check: the failures file could not be written: ' + e.message); }
  console.log('live-check: ' + (bad.length ? bad.length + ' failure(s)' : 'live is ' + sha.slice(0, 8) + ', stamp ' + stamp + ', home, Task › Maths and Person paint' + (both ? '; signed in, Task › Made by me, Task and Task › Maths paint' : '')));
  process.exit(bad.length ? 1 : 0);
})();
