#!/usr/bin/env node
/* @family. — tools/one-shape-ratchet.js THE UNIFY RATCHET (rule 1.75, owner 28 Nov: "a mechanical unify ratchet"). The main screens (Docket, Find, Booking,
   a profile, a question) opened on an iPhone 13 as the other browser checks open them (tools/lib/site-browser.js, the sample payload), and every
   visible card, button and piece of text read for what the eye gets: radius, padding, border, shadow, background, font size, gap, margin, colour.
   Each property's distinct values are counted, and the distinct card shapes (radius|padding|border|shadow|background). The counts live in
   data/settings/unify.json: one that rises fails the build; one that falls is written lower there. Near-twins (12px vs 14px, paddings 10/12/14,
   colours a breath apart) are listed, the value already used most the winner, in docs/unify-queue.md (generated). --prove injects a new radius
   and must be caught. Run by tools/build.js. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, main } = require('./lib/gen.js');
const SB = require('./lib/site-browser.js');
const STORE = path.join(ROOT, 'data/settings/unify.json'), QUEUE = path.join(ROOT, 'docs/unify-queue.md');
const PROVE = process.argv.includes('--prove');

/* THE SCREENS, each opened the way an existing check opens it. */
const Q = 'Q-1MA1-2311-2F-16';
const DOCKET = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Reply to messages' }, { title: 'Return the parcel', date: '2000-01-05' }, { title: 'Brush teeth', repeat: '8h' },
  { title: 'Print worksheets', done: true, doneOn: '2999-01-01' }] }] };
const SCREENS = [
  { name: 'Find', open: { as: 'admin' }, taps: [] },
  { name: 'Booking', open: { as: 'admin' }, taps: ['Booking'], skip: true },
  { name: 'Learn', open: { as: 'child', show: 'all' }, taps: ['Learn', 'Questions'], skip: true },
  { name: 'Profile', open: { as: 'admin' }, taps: ['Profiles', 'Student'] },
  { name: 'Docket', open: { user: Object.assign({}, SB.USERS.admin, { owner: true, todo: JSON.stringify(DOCKET) }),
    answer: q => (q.action === 'docketImport' && q.read ? { success: true, todo: JSON.stringify(DOCKET), base: 'b' } : null) }, taps: ['Tools', 'Docket'] },
  { name: 'Question', open: { as: 'child', show: 'all', at: '?card=' + encodeURIComponent('q:' + Q),
    ready: () => [...document.querySelectorAll('#screen .qcard, #screen .kc-question')].some(e => e.offsetHeight > 0) }, taps: [] },
];
/* WHAT IS READ, per kind of thing. */
const PROPS = {
  card: ['radius', 'padding', 'border', 'shadow', 'background', 'gap', 'margin'],
  button: ['radius', 'padding', 'border', 'shadow', 'background', 'font-size', 'color'],
  text: ['font-size', 'color'],
};

/* IN THE PAGE: every visible element under body sorted into card / button / text, its computed look. */
function collect() {
  const out = [];
  const px = v => v;
  for (const e of document.body.querySelectorAll('*')) {
    if (/^(SCRIPT|STYLE|LINK|META|svg|path|g|circle|line|rect|polygon|text|BR|OPTION)$/.test(e.tagName)) continue;
    const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1) continue;
    const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) continue;
    const radius = s.borderTopLeftRadius, bw = s.borderTopWidth;
    const border = parseFloat(bw) ? bw + ' ' + s.borderTopStyle + ' ' + s.borderTopColor : 'none';
    const bg = s.backgroundColor === 'rgba(0, 0, 0, 0)' ? 'none' : s.backgroundColor;
    const shadow = s.boxShadow;
    const isBtn = e.matches('button, [role=button], .tile, a[data-do], input[type=button], input[type=submit]');
    const isCard = !isBtn && (e.matches('.card') || (parseFloat(radius) > 0 && (bg !== 'none' || border !== 'none' || shadow !== 'none') && b.width >= 80 && b.height >= 40));
    const hasText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const cls = (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') || e.tagName.toLowerCase();
    const look = { radius: px(radius), padding: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].join(' '), border, shadow, background: bg,
      gap: /flex|grid/.test(s.display) && s.rowGap !== 'normal' ? s.rowGap : null, margin: [s.marginTop, s.marginRight, s.marginBottom, s.marginLeft].join(' '),
      'font-size': s.fontSize, color: s.color };
    if (isBtn) out.push({ kind: 'button', cls, look });
    else if (isCard) out.push({ kind: 'card', cls, look });
    if (hasText && !isBtn) out.push({ kind: 'text', cls, look });
  }
  return out;
}

const PROVE_CSS = '#screen .card, #screen button { border-radius: 13.37px !important; }';
async function look(sc) {
  const pg = await SB.open(sc.open);
  try {
    for (const t of sc.taps) await SB.tap(pg, t);
    /* EVERY STEP SKIPPED, as one-card walks a door: "Doesn't matter" tapped until it is gone, then the cards settled. */
    if (sc.skip) for (let i = 0; i < 40 && await pg.getByText("Doesn't matter", { exact: true }).locator('visible=true').count(); i++) await SB.tap(pg, "Doesn't matter");
    for (let i = 0, last = -1; i < 16; i++) { const n = await pg.evaluate(() => document.querySelectorAll('#screen *').length); if (n === last) break; last = n; await pg.waitForTimeout(500); }
    if (PROVE) await pg.addStyleTag({ content: PROVE_CSS });
    return (await pg.evaluate(collect)).map(x => Object.assign(x, { screen: sc.name }));
  } finally { await pg.close(); }
}

/* THE COUNTS: per kind.prop, value → uses (and an example class); the card shapes. */
function tally(els) {
  const by = {};
  for (const k of Object.keys(PROPS)) for (const p of PROPS[k]) by[k + '.' + p] = {};
  const shapes = {};
  for (const e of els) {
    for (const p of PROPS[e.kind]) { const v = e.look[p]; if (v == null) continue;
      const m = by[e.kind + '.' + p]; (m[v] = m[v] || { n: 0, eg: new Set() }).n++; m[v].eg.add(e.screen + ' ' + e.cls); }
    if (e.kind === 'card') { const sig = ['radius', 'padding', 'border', 'shadow', 'background'].map(p => e.look[p]).join(' | '); shapes[sig] = (shapes[sig] || 0) + 1; }
  }
  const counts = {}; Object.keys(by).forEach(k => { counts[k] = Object.keys(by[k]).length; });
  counts['card.shape'] = Object.keys(shapes).length;
  return { by, counts, shapes };
}

/* NEAR-TWINS: two values of one property close enough to be one, the more used the winner. */
const nums = v => (String(v).match(/-?[\d.]+px/g) || []).map(parseFloat);
const rgb = v => { const m = String(v).match(/rgba?\(([^)]+)\)/); return m ? m[1].split(/[\s,/]+/).filter(Boolean).map(Number) : null; };
function near(prop, a, b) {
  if (/color|background|border/.test(prop) && rgb(a) && rgb(b)) {
    if (/border/.test(prop) && a.split(' ').slice(0, 2).join() !== b.split(' ').slice(0, 2).join()) return null;
    const x = rgb(a), y = rgb(b); if (x.length !== y.length) return null;
    const d = x.slice(0, 3).reduce((s, v, i) => s + Math.abs(v - y[i]), 0) + (x.length > 3 ? Math.abs(x[3] - y[3]) * 255 : 0);
    return d > 0 && d <= 30 ? d : null;
  }
  if (/shadow/.test(prop)) return null;
  const x = nums(a), y = nums(b); if (!x.length || x.length !== y.length) return null;
  if (String(a).replace(/-?[\d.]+px/g, '#') !== String(b).replace(/-?[\d.]+px/g, '#')) return null;
  let d = 0;
  for (let i = 0; i < x.length; i++) { const t = Math.abs(x[i] - y[i]), lim = Math.max(2, 0.2 * Math.max(Math.abs(x[i]), Math.abs(y[i])));
    if (t > lim || (x[i] >= 100) !== (y[i] >= 100) || ((x[i] === 0) !== (y[i] === 0))) return null; d += t; }
  return d > 0 ? d : null;
}
function twins(by) {
  const list = [];
  for (const prop of Object.keys(by)) {
    const vals = Object.keys(by[prop]);
    for (const a of vals) {
      /* EACH LOSER TO ITS NEAREST TWIN THAT IS USED MORE (ties: the smaller value). */
      let best = null;
      for (const b of vals) { if (a === b) continue; const d = near(prop, a, b); if (d == null) continue;
        const na = by[prop][a].n, nb = by[prop][b].n; if (nb < na || (nb === na && b > a)) continue;
        if (!best || d < best.d || (d === best.d && nb > by[prop][best.to].n)) best = { prop, from: a, to: b, d }; }
      if (best) list.push(Object.assign(best, { nFrom: by[prop][a].n, nTo: by[prop][best.to].n, eg: [...by[prop][a].eg].slice(0, 3) }));
    }
  }
  /* RANKED: the cheapest first (fewest uses to move, then the closest). */
  return list.sort((p, q) => p.nFrom - q.nFrom || p.d - q.d || p.prop.localeCompare(q.prop));
}

function queueMd(counts, list) {
  const L = ['<!-- generated by tools/one-shape-ratchet.js — do not edit; run: node tools/one-shape-ratchet.js -->', '', '# Unify queue', '',
    'Near-twin values on the main screens (Docket, Find, Booking, a profile, a question) as an iPhone 13 draws them. The winner is the value already',
    'used most; merge at the single source (a style.css token or the one rule that sets it), then re-run: the counts in data/settings/unify.json fall.', '',
    '## Distinct values now', '', '| property | distinct |', '|---|---|'];
  Object.keys(counts).forEach(k => L.push('| ' + k + ' | ' + counts[k] + ' |'));
  L.push('', '## Merges, cheapest first', '', '| # | property | from (uses) | to (uses) | seen at |', '|---|---|---|---|---|');
  list.forEach((m, i) => L.push('| ' + (i + 1) + ' | ' + m.prop + ' | `' + m.from + '` (' + m.nFrom + ') | `' + m.to + '` (' + m.nTo + ') | ' + m.eg.join('; ').replace(/\|/g, '/') + ' |'));
  if (!list.length) L.push('', 'None: no two values are near-twins.');
  return L.join('\n') + '\n';
}

async function run() {
  let per;
  try { per = await SB.pool(SCREENS, 3, async sc => { try { return await look(sc); } catch (e) { return { err: sc.name + ': ' + String(e && e.message || e).split('\n')[0] }; } }); }
  finally { await SB.done(); }
  const errs = per.filter(x => x && x.err).map(x => x.err);
  if (errs.length) throw new Error('one-shape-ratchet: a screen did not open — ' + errs.join('; '));
  const els = [].concat(...per), { by, counts } = tally(els);
  const stored = fs.existsSync(STORE) ? JSON.parse(fs.readFileSync(STORE, 'utf8')) : { counts: {} };
  const was = stored.counts || {}, up = [], down = [];
  Object.keys(counts).forEach(k => { if (was[k] == null) return; if (counts[k] > was[k]) up.push(k + ' ' + was[k] + ' → ' + counts[k]); else if (counts[k] < was[k]) down.push(k + ' ' + was[k] + ' → ' + counts[k]); });
  console.log('one-shape-ratchet: ' + els.length + ' elements on ' + SCREENS.length + ' screens; distinct: ' + Object.keys(counts).map(k => k + ' ' + counts[k]).join(', '));
  if (PROVE) {
    if (!up.some(x => /radius/.test(x))) throw new Error('one-shape-ratchet --prove: a new radius was not caught');
    console.log('  --prove a new radius 13.37px: caught (' + up.filter(x => /radius/.test(x)).join(', ') + ')'); return;
  }
  const list = twins(by);
  fs.writeFileSync(QUEUE, queueMd(counts, list));
  console.log('  ' + list.length + ' near-twin merge(s) listed in docs/unify-queue.md');
  if (up.length) throw new Error('one-shape-ratchet: distinct values rose — ' + up.join(', ') + ' (merge to a value already used; the queue is docs/unify-queue.md)');
  const next = {}; Object.keys(counts).forEach(k => { next[k] = was[k] == null ? counts[k] : Math.min(was[k], counts[k]); });
  const body = JSON.stringify({ about: 'The unify ratchet (tools/one-shape-ratchet.js, owner 28 Nov): distinct computed values per kind.property on the main screens. Written by the build; a count may only fall.', counts: next }, null, 2) + '\n';
  if (!fs.existsSync(STORE) || fs.readFileSync(STORE, 'utf8') !== body) fs.writeFileSync(STORE, body);
  if (down.length) console.log('  lowered: ' + down.join(', '));
}
module.exports = { run, tally, twins };
main(module, run);
