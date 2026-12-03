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
    if (brk) await pg.evaluate(brk);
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
    for (const b of BREAKS) {
      const r = await walkRole(only || 'teacher', b.js);
      const hit = r.out.some(l => l.startsWith(b.kind + ':'));
      console.log((hit ? 'caught   ' : 'MISSED   ') + b.name); if (!hit) fail = 1;
    }
  } else {
    const rs = await SB.pool(Object.keys(ROLES).filter(r => !only || r === only), 5, r => walkRole(r));
    for (const r of rs) { console.log(r.role + ': ' + r.screens + ' screens, ' + r.out.length + ' broken'); r.out.forEach(l => console.log('  ' + l)); if (r.out.length) fail = 1; }
  }
  console.log('screen-walk: ' + Math.round((Date.now() - t0) / 1000) + 's');
  await SB.done(); process.exit(fail);
})();
