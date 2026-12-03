#!/usr/bin/env node
/* @family. — tools/screen-walk.js EVERY SCREEN A FINGER REACHES, LOOKED AT (owner, 3 Dec: his iPhone showed raw ids as pills, five pills all
   "Lesson", a language picker on every screen, content that came and went; each broke a stated fact, and no check walked the screens).
   On an iPhone 13 in jsdom (tools/lib/site-browser.js, the fixture payload: no real people), as each role (keeper, teacher, carer, child,
   guest): Find walked breadth-first, every pill on every row tapped to DEPTH taps, the @handle (settings) among them. On every screen
   reached, what is VISIBLE is held to the facts, each failure printed with the taps that reached it:
     id      no pill or heading reads as an id or code                         because: should (proper names)
     twin    no two pills in one row share a label                             because: should (each thing one name)
     fewest  no select, details, toggle, "More" or paging                      because: should (fewest things and steps)
     lang    the language picker only in settings (a guest: the signed-out row, owner 3 Dec)  because: should (only what they need now)
     price   a child sees no price                                             because: should+persons
     still   once every request and repaint has settled, nothing changes untapped  because: should (nothing moves unless they chose it)
     dead    every pill tapped leads somewhere or does something               because: should (fewest things)
   AND TWO DIRECT ROUTES (owner, 3 Dec: the Docket and an opened question were where the screens broke, and no walk reached them):
     docket  as keeper, a fixture Docket (a plain task, one with steps and readings, a repeating one, a no-end one, a one-off; neutral names):
             no facet row before the list (facet); each task one pill in the one mould (mould); no answer area on a task (ans); every label
             a task's own name (label); one tap fills and ticks it (fill), holds it in place for the noticing time (hold), then it stands after
             the open ones, a no-end one back open (after); a tap on the faded pill takes it back (back); a task with something inside
             opens with "Did" as its last pill (did); nothing moves after settle (still)            because: should+persons
     question  as a child, one question of every subject the library holds, opened by itself: its answer area, a typing box and a drawing
             surface (answer); no ids, no price, nothing moves after settle                         because: should+persons
   `--prove` breaks the page each way and fails unless each break is caught. Run by checks.yml. */
'use strict';
const SB = require('./lib/site-browser.js');
const DEPTH = Number(process.env.WALK_DEPTH || 7), CAP = Number(process.env.WALK_CAP || 60), PER_ROW = Number(process.env.WALK_ROW || 3);
const ROLES = { keeper: 'admin', teacher: 'tutor', carer: 'family', child: 'child', guest: 'none' };
/* taps a walk does not make: they leave (sign out), type a PIN, answer, or post a choice for another person */
const SKIP = new Set(['signout', 'sign-digit', 'sign-undigit', 'answer', 'answer-clear', 'allow', 'lang']);

/* IN THE PAGE: what is visible now. */
function look() {
  const memo = new Map();
  const shown = e => { if (!e || e.nodeType !== 1) return true; if (memo.has(e)) return memo.get(e);
    let v = !(e.hidden || e.classList.contains('hidden'));
    if (v) try { v = getComputedStyle(e).display !== 'none'; } catch (x) {}
    v = v && shown(e.parentElement); memo.set(e, v); return v; };
  const scr = document.getElementById('screen') || document.body;
  const label = e => (e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim();
  const rows = new Map();
  const pills = [...scr.querySelectorAll('button,[data-do],a[href]')].filter(shown).map((e, i) => { e.dataset.walk = i;
    return { i, label: label(e), row: rows.has(e.parentElement) ? rows.get(e.parentElement) : (rows.set(e.parentElement, rows.size), rows.size - 1), do: e.dataset.do || '', pressed: e.getAttribute('aria-pressed') === 'true' }; });
  const heads = [...scr.querySelectorAll('b,h1,h2,h3,strong')].filter(shown).map(label);
  const text = [...scr.querySelectorAll('*')].filter(e => shown(e) && !e.children.length).map(e => e.textContent.trim()).filter(Boolean).join(' | ');
  const fewest = [...scr.querySelectorAll('select,details,input[type=checkbox],input[type=radio],[role=switch]')].filter(shown).map(e => e.tagName.toLowerCase());
  const lang = [...scr.querySelectorAll('.lang-pick')].filter(shown).length;
  return { pills, heads, text, fewest, lang, me: typeof SIGN === 'object' && !!SIGN.me, user: typeof USER !== 'undefined' && !!USER };
}
const key = s => JSON.stringify([s.text, s.pills.map(p => p.label + (p.pressed ? '*' : ''))]);

/* ids as the data spells them: P-1MA1-1705-1H, PL-…, L…-S…, person ids P001 / P-E1, long hex */
const ID = /^(P|PL|Q)-[A-Z0-9]+(-[A-Z0-9]+)+$|^L[A-Z0-9-]*-S\d+$|^P-?E?\d{1,4}$|^[0-9a-f]{12,}$|^[A-Z]{1,3}\d*-\d{3,}/;
const MORE = /^(more|show more|see more|next page|previous page|page \d+|load more)$/i;
const PRICE = /£\s?\d|\b\d+(\.\d\d)?\s?(GBP|per hour|\/hr)\b/i;

function judge(role, s, path, out) {
  const at = ' — ' + role + ': ' + (path.length ? path.join(' › ') : 'home');
  const bad = (k, m) => out.push(k + ': ' + m + at);
  s.pills.concat(s.heads.map(label => ({ label }))).forEach(p => { if (ID.test(p.label.replace(/ ×$/, ''))) bad('id', '"' + p.label + '"'); });
  const rows = {}; s.pills.forEach(p => (rows[p.row] = rows[p.row] || []).push(p.label));
  Object.values(rows).forEach(ls => { const seen = new Set(); ls.forEach(l => { if (l && seen.has(l)) bad('twin', '"' + l + '" twice in one row'); seen.add(l); }); });
  s.fewest.forEach(t => bad('fewest', t));
  s.pills.forEach(p => { if (MORE.test(p.label)) bad('fewest', '"' + p.label + '"'); });
  if (s.lang && !s.me && s.user) bad('lang', 'language picker outside settings');
  if (role === 'child' && PRICE.test(s.text)) bad('price', '"' + (s.text.match(PRICE) || [])[0] + '"');
}

async function settle(pg, posts, quick) {
  /* every request answered and every repaint done (no DOM change for a breath), then a longer breath: a change after that moved untapped */
  const muts = () => pg.evaluate(() => window.__walkMuts || 0);
  if (!quick) { const t0 = Date.now(); let last = -1;
    while (Date.now() - t0 < 6000) { await pg.waitForTimeout(120); const m = await muts(); if (m === last && !pg.pending()) break; last = m; }
    const m0 = await muts(); await pg.waitForTimeout(500); const s = await pg.evaluate(look); return { s, moved: (await muts()) !== m0 }; }
  return { s: await pg.evaluate(look), moved: false };
}

async function walkRole(role, brk) {
  const out = [], posts = { n: 0 };
  const pg = await SB.open({ as: ROLES[role], ready: role === 'guest' ? () => typeof paint === 'function' && !!document.getElementById('s-stuff') && typeof DATA !== 'undefined' : undefined,
    answer: q => { if (q && q.action && !/^(load|getData|get)/.test(q.action)) posts.n++; return null; } });
  let screens = 0;
  try {
    await pg.evaluate(() => { window.__walkMuts = 0; new MutationObserver(l => { window.__walkMuts += l.filter(m => m.attributeName !== 'data-walk').length; }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); });
    if (brk) await (typeof brk === "string" ? pg.evaluate(s => (0, eval)(s), brk) : pg.evaluate(brk));
    await pg.evaluate(() => { const b = document.getElementById('banner'); if (b) b.classList.add('hidden'); });
    const restore = st => pg.evaluate(st => { STUFF.filters.splice(0, STUFF.filters.length, ...st.f); STUFF.pick = st.p; STUFF.make = st.m; SIGN.me = st.me; SIGN.step = st.step; paint(); }, st);
    const state = () => pg.evaluate(() => ({ f: STUFF.filters.map(x => Object.assign({}, x)), p: STUFF.pick, m: STUFF.make, me: !!SIGN.me, step: SIGN.step || '' }));
    const seen = new Set(), q = [{ st: await state(), path: [] }];
    while (q.length && screens < Number(process.env.WALK_CAP || CAP)) {
      const { st, path } = q.shift();
      await restore(st); const { s, moved } = await settle(pg, posts, path.length > 0);
      const k = key(s); if (seen.has(k)) continue; seen.add(k); screens++;
      if (moved) out.push('still: the screen changed with no tap — ' + role + ': ' + (path.join(' › ') || 'home'));
      judge(role, s, path, out); if (process.env.WALK_LOG) console.error(role, screens, s.pills.length, path.join(' › '));
      if (path.length >= DEPTH) continue;
      const tried = {};
      for (const p of s.pills) {
        if (SKIP.has(p.do) || !p.label || (p.do === 'sign-me' && path.length)) continue;
        /* a row's pills are one kind of choice: the first few stand for the rest (their labels are all judged above) */
        tried[p.row] = (tried[p.row] || 0) + 1; if (tried[p.row] > (path.length < 2 ? PER_ROW : 1)) continue;
        await restore(st); const before = await settle(pg, posts, true); const n0 = posts.n, u0 = await pg.evaluate(() => location.href);
        const tgt = before.s.pills.find(x => x.label === p.label && x.row === p.row); if (!tgt) continue;
        await pg.evaluate(i => { const e = document.querySelector('[data-walk="' + i + '"]'); if (e) e.click(); }, tgt.i);
        const after = await settle(pg, posts);
        const went = key(after.s) !== key(before.s) || posts.n !== n0 || (await pg.evaluate(() => location.href)) !== u0;
        const np = path.concat(p.label);
        if (after.moved) out.push('still: the screen changed after the tap settled — ' + role + ': ' + np.join(' › '));
        if (!went) { out.push('dead: "' + p.label + '" does nothing — ' + role + ': ' + (path.join(' › ') || 'home')); continue; }
        /* settings is a screen of its own: Find under it is Find again */
        if (!/^(un|sign-un)/.test(p.do) && !st.me) q.push({ st: await state(), path: np });   /* an undo leads back: tapped, not walked */
      }
    }
  } catch (e) { out.push('walk: ' + role + ' stopped: ' + String(e.message || e).split('\n')[0]); }
  finally { await pg.close(); }
  return { role, screens, out: [...new Set(out)] };
}

/* THE DOCKET ROUTE: a fixture cell answered to the keeper's docketImport; the Docket opened by tapping the first row's pills until its list shows. */
const day0 = () => new Date().toISOString().slice(0, 10);
const DK = { simple: 'Water plants', steps: 'Morning block', rep: 'Tidy desk', again: 'Drink water', once: 'Post letter' };
const dkCell = () => ({ cycle: ['06:00', '12:00', '18:00'], plans: [{ id: 'pa', name: 'Plan A', files: [] }], lists: [{ name: 'Docket', items: [
  { id: 'd1', title: DK.simple }, { id: 'd2', title: DK.steps, steps: ['Stretch', 'Read'], tracks: ['2@06:00=pa', '2@12:00=pa', '2@18:00=pa'] },
  { id: 'd3', title: DK.rep, repeat: '8h' }, { id: 'd4', title: DK.again, again: true }, { id: 'd5', title: DK.once, date: day0() + 'T23:59' }] }] });
function dkLook() {
  const s = document.getElementById('s-stuff'), L = s.querySelector('.dk-list'), card = s.querySelector('article.card');
  const lab = b => (b ? b.textContent : '').replace(/\s+/g, ' ').trim();
  const last = card ? [...card.querySelectorAll('button')].pop() : null;
  return { list: !!L, facet: !!L && [...s.querySelectorAll('p.chips > b')].some(b => b.compareDocumentPosition(L) & 4),
    rows: L ? [...L.children].map(r => { const b = r.querySelector('button');
      return { ok: r.classList.contains('dk-row') && r.querySelectorAll('button,a,input,select,textarea,svg').length === 1 && !!r.querySelector(':scope > p.chips > button'),
        label: lab(b), pressed: !!b && b.getAttribute('aria-pressed') === 'true' }; }) : [],
    ans: !!s.querySelector('.ans,.ans-box,.ans-pad'), card: !!card, last: last ? { do: last.dataset.do || '', label: lab(last) } : null,
    did: typeof text_ === 'function' ? text_('dk-did-pill') : 'Did' };
}
async function docketRoute(brk) {
  const out = [], posts = { n: 0 }, at = ' — keeper: Docket';
  const bad = (k, m) => out.push(k + ': ' + m + at); let pg = null;
  try {
    pg = await SB.open({ as: 'admin', ready: () => typeof stuffItemsBuild_ === 'function' && !!window.PAYLOAD_IN,
      answer: q => { if (q && q.action === 'docketImport') return { success: true, todo: dkCell() }; if (q && q.action && !/^(load|getData|get)/.test(q.action)) posts.n++; return null; } });
    await pg.waitForFunction(() => stuffItemsBuild_().some(x => x.kind === 'docket'), null, { timeout: 15000, polling: 200 });
    await pg.evaluate(() => { window.__walkMuts = 0; new MutationObserver(l => { window.__walkMuts += l.filter(m => m.attributeName !== 'data-walk').length; }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); });
    const notice = await pg.evaluate(() => SHARED_SETTINGS.noticeMs); /* the site's own fact (sources.json world:attention), read before any break */
    if (brk) await (typeof brk === "string" ? pg.evaluate(s => (0, eval)(s), brk) : pg.evaluate(brk));
    const dk = () => pg.evaluate(dkLook);
    for (let i = 0; i < 6 && !(await dk()).list; i++) await pg.evaluate(i => { STUFF.filters.length = 0; STUFF.pick = ''; paint();
      const b = document.querySelectorAll('#s-stuff p.chips button[data-do="filter"]')[i]; if (b) b.click(); }, i);
    let { s, moved } = await settle(pg, posts); let d = await dk();
    if (!d.list) { bad('docket', 'no pill opens the Docket'); return { role: 'docket', screens: 0, out }; }
    const T = new Set(Object.values(DK)), name = l => l.replace(/^✓ /, '');
    const rules = (s, d, path) => { judge('keeper', s, ['Docket'].concat(path), out);
      if (d.facet) bad('facet', 'a facet row stands before the list');
      if (d.ans) bad('ans', 'a task shows the learning answer area' + (path.length ? ' (' + path.join(' › ') + ')' : ''));
      d.rows.forEach(r => { if (!r.ok) bad('mould', '"' + r.label + '" is not one pill in the one mould');
        if (!T.has(name(r.label)) || (r.label !== name(r.label) && !r.pressed)) bad('label', '"' + r.label + '" is not a task\'s name'); }); };
    rules(s, d, []); if (moved) bad('still', 'the Docket changed with no tap');
    const tap = l => pg.evaluate(l => { const b = [...document.querySelectorAll('#s-stuff .dk-list button')].find(b => b.textContent.replace(/^✓ /, '').trim() === l); if (b) b.click(); return !!b; }, l);
    const row = (d, l) => d.rows.findIndex(r => name(r.label) === l);
    const afterOpen = (d, l) => { const i = row(d, l); return i >= 0 && d.rows[i].pressed && d.rows.every((r, j) => r.pressed || j < i); };
    /* ONE TAP SAYS IT: filled and ticked at once, held in place for the noticing time, then after the open ones; a tap there takes it back. */
    const i0 = row(d, DK.simple), t0 = Date.now(); await tap(DK.simple); await pg.waitForTimeout(60); d = await dk();
    const r1 = d.rows[row(d, DK.simple)] || {};
    if (!r1.pressed || !/^✓ /.test(r1.label)) bad('fill', '"' + DK.simple + '" is not filled and ticked at once');
    await pg.waitForTimeout(notice * 0.5); d = await dk();
    /* held: still in place before the noticing time is up (a machine too busy to look in time proves nothing either way) */
    if (Date.now() - t0 < notice * 0.9 && (row(d, DK.simple) !== i0 || !(d.rows[i0] || {}).pressed)) bad('hold', '"' + DK.simple + '" did not hold in place for the noticing time');
    await pg.waitForTimeout(Math.max(0, notice - (Date.now() - t0)) + 400); ({ s, moved } = await settle(pg, posts)); d = await dk();
    if (!afterOpen(d, DK.simple)) bad('after', '"' + DK.simple + '" does not stand after the open ones once said');
    if (moved) bad('still', 'the Docket changed after the tap settled'); rules(s, d, [DK.simple]);
    await tap(DK.simple); await pg.waitForTimeout(60); d = await dk();
    const r2 = d.rows[row(d, DK.simple)] || {}; if (r2.pressed || /^✓ /.test(r2.label) || afterOpen(d, DK.simple)) bad('back', 'a tap on the faded "' + DK.simple + '" does not take it back');
    /* A REPEATING, A NO-END AND A ONE-OFF, said together: the no-end one is back open at once, the others after the open ones. */
    for (const l of [DK.rep, DK.again, DK.once]) await tap(l);
    await pg.waitForTimeout(notice + 400); ({ s, moved } = await settle(pg, posts)); d = await dk();
    [DK.rep, DK.once].forEach(l => { if (!afterOpen(d, l)) bad('after', '"' + l + '" does not stand after the open ones once said'); });
    const ra = d.rows[row(d, DK.again)] || {}; if (ra.pressed || row(d, DK.again) < 0) bad('after', 'the no-end "' + DK.again + '" is not back open once said');
    if (moved) bad('still', 'the Docket changed after the taps settled'); rules(s, d, ['said']);
    /* A TASK WITH SOMETHING INSIDE opens; its last pill says it. */
    await tap(DK.steps); ({ s, moved } = await settle(pg, posts)); d = await dk();
    if (!d.card) bad('did', '"' + DK.steps + '" does not open');
    else if (!d.last || d.last.do !== 'dk-did' || d.last.label !== d.did) bad('did', '"' + DK.steps + '" opens without "' + d.did + '" as its last pill');
    judge('keeper', s, ['Docket', DK.steps], out); if (d.ans) bad('ans', 'an opened task shows the learning answer area');
    if (moved) bad('still', 'the opened task changed with no tap');
    return { role: 'docket', screens: 4, out: [...new Set(out)] };
  } catch (e) { out.push('walk: docket stopped: ' + String(e.message || e).split('\n')[0]); return { role: 'docket', screens: 0, out }; }
  finally { await pg.close(); }
}

/* THE QUESTION ROUTE: as a child, each subject's first slice fetched and a plain question in it chosen (a typed answer, the words the fixture answers: no real text). */
async function questionRoute(brk) {
  const out = [], posts = { n: 0 };
  let n = 0, pg = null;
  try {
    pg = await SB.open({ as: 'child', answer: q => { if (q && q.action === 'item' && q.door === 'get') { const items = {};
    (q.ids || []).forEach(t => { items[t] = { html: '<p>What is two and two?</p>', lead: '<p>Count.</p>', answer: '4', accept: '4|four', choices: '3|4', choice_right: '4' }; }); return { success: true, items }; } return null; } });
    await pg.waitForFunction(() => LEARN.index && Array.isArray(LEARN.index.slices), null, { timeout: 20000, polling: 200 });
    await pg.evaluate(() => { window.__walkMuts = 0; new MutationObserver(l => { window.__walkMuts += l.filter(m => m.attributeName !== "data-walk").length; }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); });
    if (brk) await (typeof brk === "string" ? pg.evaluate(s => (0, eval)(s), brk) : pg.evaluate(brk));
    const subs = await pg.evaluate(() => [...new Set(LEARN.index.slices.map(x => x.subject))]);
    for (const sub of subs) {
      const at = ' — child: ' + sub + ' › a question';
      await pg.evaluate(sub => { const i = LEARN.index.slices.findIndex(x => x.subject === sub); window.__slice = '';
        if (LEARN.slices[i] && !LEARN.slices[i].coming) { window.__slice = sub; return; }
        LEARN.slices[i] = { rows: [], coming: true }; learnGet_(LEARN.index.slices[i].file).then(d => { LEARN.slices[i] = d || { rows: [] }; window.__slice = sub; }); }, sub);
      await pg.waitForFunction(sub => window.__slice === sub, sub, { timeout: 20000, polling: 50 });
      const ok = await pg.evaluate(sub => { const qs = stuffItemsBuild_().filter(x => learnAsk_(x) && x.subject === sub), q = qs.find(x => /^html( lead)?( answer)?( accept)?$/.test(x.lib_has)) || qs[0]; if (!q) return false;
        STUFF.filters.length = 0; STUFF.pick = pickKey_(q); paint(); return true; }, sub);
      if (!ok) { out.push('answer: no question of ' + sub + ' opens' + at); continue; }
      await pg.waitForFunction(() => !!document.querySelector('#s-stuff .ans-box') || !LEARN.flying.size, null, { timeout: 5000, polling: 50 }).catch(() => {});
      const { s, moved } = await settle(pg, posts); n++;
      const a = await pg.evaluate(() => ({ box: !!document.querySelector('#s-stuff article.card .ans-box'), pad: !!document.querySelector('#s-stuff article.card svg.ans-pad') }));
      if (!a.box || !a.pad) out.push('answer: the question has no ' + (!a.box ? 'typing box' : 'drawing surface') + at);
      if (moved) out.push('still: the question changed with no tap' + at);
      judge('child', s, [sub, 'a question'], out);
    }
  } catch (e) { out.push('walk: questions stopped: ' + String(e.message || e).split('\n')[0]); }
  finally { await pg.close(); }
  return { role: 'questions', screens: n, out: [...new Set(out)] };
}

/* A BREAK AFTER EVERY PAINT (the routes' faults). */
const after = f => 'const was = paint; paint = (...a) => { was(...a); (' + f + ')(); };';
const ROUTE_BREAKS = [
  { route: 'docket', kind: 'facet', name: 'a facet row over the Docket', js: after(() => { const L = document.querySelector('.dk-list'); if (L) L.insertAdjacentHTML('beforebegin', '<p class="chips"><b>Subject</b> <button type="button" data-do="filter">Maths</button></p>'); }) },
  { route: 'docket', kind: 'mould', name: 'a task out of the mould', js: after(() => { const r = document.querySelector('.dk-row'); if (r) r.insertAdjacentHTML('beforeend', '<a href="#x">more</a>'); }) },
  { route: 'docket', kind: 'ans', name: 'an answer area on a task', js: after(() => { const r = document.querySelector('.dk-row'); if (r) r.insertAdjacentHTML('beforeend', '<div class="ans"><input class="ans-box"></div>'); }) },
  { route: 'docket', kind: 'label', name: 'a broken label', js: after(() => { const b = document.querySelector('.dk-row button'); if (b) b.textContent = 'dk-did-pill'; }) },
  { route: 'docket', kind: 'fill', name: 'a said task not filled', js: after(() => document.querySelectorAll('.dk-row button').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.textContent = b.textContent.replace(/^✓ /, ''); })) },
  { route: 'docket', kind: 'hold', name: 'no hold', js: 'SHARED_SETTINGS.noticeMs = 0;' },
  { route: 'docket', kind: 'after', name: 'a said task first', js: after(() => { const L = document.querySelector('.dk-list'); if (L) [...L.children].filter(r => r.querySelector('[aria-pressed="true"]')).reverse().forEach(r => L.prepend(r)); }) },
  { route: 'docket', kind: 'back', name: 'no taking back', js: 'const wasDid = dkDid_; dkDid_ = t => { if (LEARN.tried[t]) return; wasDid(t); };' },
  { route: 'docket', kind: 'did', name: 'no Did pill', js: after(() => document.querySelectorAll('article.card [data-do="dk-did"]').forEach(b => b.remove())) },
  { route: 'docket', kind: 'still', name: 'the Docket moving by itself', js: after(() => setTimeout(() => { const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<p>late</p>'); }, 400)) },
  { route: 'questions', kind: 'answer', name: 'no drawing surface', js: after(() => document.querySelectorAll('svg.ans-pad').forEach(e => e.remove())) },
  { route: 'questions', kind: 'id', name: 'an id on a question', js: after(() => { const c = document.querySelector('article.card'); if (c) c.insertAdjacentHTML('afterbegin', '<b>Q-AQA-7402-1806-2-011</b>'); }) },
  { route: 'questions', kind: 'price', name: 'a price to a child', js: after(() => { const c = document.querySelector('article.card'); if (c) c.insertAdjacentHTML('beforeend', '<p>£30 a lesson</p>'); }) },
  { route: 'questions', kind: 'still', name: 'a question moving by itself', js: after(() => setTimeout(() => { const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<p>late</p>'); }, 400)) },
];

const BREAKS = [
  { name: 'a raw id as a pill', kind: 'id', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <button type="button" data-do="unpick">P-1MA1-1705-1H</button>'); }; } },
  { name: 'two pills one name', kind: 'twin', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <button type="button" data-do="unpick">Lesson</button> <button type="button" data-do="unpick">Lesson</button>'); }; } },
  { name: 'the language picker everywhere', kind: 'lang', js: () => { const was = paint; paint = (...a) => { was(...a); const s = document.getElementById('s-stuff'); if (s && USER) s.insertAdjacentHTML('beforeend', '<p class="chips lang-pick"><button type="button" data-do="lang" data-l="fr">français</button></p>'); }; } },
  { name: 'content that comes and goes', kind: 'still', js: () => { const was = paint; paint = (...a) => { was(...a); setTimeout(() => { const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<p>late</p>'); }, 400); }; } },
  { name: 'a select', kind: 'fewest', js: () => { const was = paint; paint = (...a) => { was(...a); const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<select><option>x</option></select>'); }; } },
  { name: 'a dead pill', kind: 'dead', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <button type="button">Nothing</button>'); }; } },
];

(async () => {
  const prove = process.argv.includes('--prove'), only = (process.argv.find(a => a.startsWith('--role=')) || '').slice(7);
  const t0 = Date.now(); let fail = 0;
  if (prove) {
    process.env.WALK_CAP = process.env.WALK_CAP || '3';
    const pick = process.env.WALK_BREAK || '';
    for (const b of BREAKS.filter(b => !pick || b.name.includes(pick))) {
      const r = await walkRole(only || 'teacher', b.js);
      const hit = r.out.some(l => l.startsWith(b.kind + ':'));
      console.log((hit ? 'caught   ' : 'MISSED   ') + b.name); if (!hit) fail = 1;
    }
    for (const b of ROUTE_BREAKS.filter(b => !pick || (b.route + ': ' + b.name).includes(pick))) {
      const r = await (b.route === 'docket' ? docketRoute : questionRoute)(b.js);
      const hit = r.out.some(l => l.startsWith(b.kind + ':'));
      console.log((hit ? 'caught   ' : 'MISSED   ') + b.route + ': ' + b.name + (hit ? '' : ' (' + r.out.join('; ') + ')')); if (!hit) fail = 1;
    }
  } else {
    const jobs = Object.keys(ROLES).concat('docket', 'questions').filter(r => !only || r === only);
    const rs = await SB.pool(jobs, jobs.length, r => (r === 'docket' ? docketRoute() : r === 'questions' ? questionRoute() : walkRole(r)));
    for (const r of rs) { console.log(r.role + ': ' + r.screens + ' screens, ' + r.out.length + ' broken'); r.out.forEach(l => console.log('  ' + l)); if (r.out.length) fail = 1; }
  }
  console.log('screen-walk: ' + Math.round((Date.now() - t0) / 1000) + 's');
  await SB.done(); process.exit(fail);
})();
