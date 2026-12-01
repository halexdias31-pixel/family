#!/usr/bin/env node
/* @step — Find's whole tree as code (owner, 30 Nov: no browser walk): every path by nextFacet/facetValues, each chip non-empty, each question a real split, each leaf's first card drawn; ~2 min */
/* @family. — tools/tree-walk.js FIND'S TREE, CHECKED AS CODE (owner, 30 Nov: "the site-walk shouldn't be a robot clicking a browser").
   Find's whole tree is computed by the app's own functions from data, so it is walked here, in node: the real app in jsdom
   (tools/lib/jsdom-app.js, as tools/finder-tags.js loads it), every path from the root, each node's question asked by `nextFacet` and its
   answers by `facetValues`, the cards split by `facetOwn_` once per node (never re-filtered from the whole library). At each node:
     a chip that leads nowhere    an answer offered whose cards are none
     (a leaf of several cards is a list, not a dead end: no question splits it, so they are shown together)
     a question that splits nothing  every card left has the same answer (the rule: one value never shows)
     a card that will not draw    the first card of each leaf through `stuffCard`, an error or "undefined"/"NaN" in its words
   Not yet: the child (no £) and guest (nothing private) passes, which need the app loaded per role. Out: each failure on its own line, then `tree-walk: N nodes, M leaves, F failures`; --fail exits 1 on any. The browser walk
   (tools/site-walk.js) stays a small visual sample after deploy: layout and overflow only. because: purpose */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');

/* EACH ROLE, ITS OWN WALK (owner, 30 Nov: a walk as admin cannot see a parent cut off from booking; 1 Dec: everyone reaches their own Docket and its booking).
   A kind a role's list holds that no path of that role reaches is a failure; a child's card that names a price (£) is one; a guest's
   list holding a kind whose audience is not `anyone` is one. Made-up users, as tools/lib/jsdom-app.js's admin is; never real data. */
const ROLES = {
  guest: null,
  child: { name: 'Walk Child', personId: 'P-WALK-C', role: 'Student', roles: ['student'] },
  parent: { name: 'Walk Parent', personId: 'P-WALK-P', role: 'Client', roles: ['client'] },
  tutor: { name: 'Walk Tutor', personId: 'P-WALK-T', role: 'Tutor', roles: ['tutor'] },
  admin: undefined,
  /* THE OWNER is the admin the backend marks `owner` (data-who.js may_): only he holds the Docket, so only his walk can see it cut off. */
  owner: { name: 'Walk Owner', personId: 'P-WALK-O', role: 'Admin', roles: ['admin'], owner: true },
};
async function run() {
  const only = process.argv.indexOf('--role') >= 0 ? process.argv[process.argv.indexOf('--role') + 1] : null;
  let total = 0;
  for (const r of Object.keys(ROLES)) if (!only || r === only) total += await walkAs(r, ROLES[r]);
  console.log('tree-walk: ' + total + ' failures over ' + (only || Object.keys(ROLES).join(', ')));
  /* RED IN CI (owner, 1 Dec): run by build.js (in checks.yml) any failure of any role throws, so a merge cannot add one; `require.main` is build.js there, never empty. */
  if (total && require.main !== module) throw new Error('tree-walk: ' + total + ' failures (see above)');
  return total;
}
async function walkAs(role, user) {
  const { app, tick } = require('./lib/jsdom-app.js');
  const lib = require('./lib/lib-full.js');
  const payload = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'lib', 'payload.json'), 'utf8'));
  const A = await app(payload, (f, j) => { const t = lib.serve(path.join(ROOT, f)); return t !== null ? JSON.parse(t) : j; }, user);
  const ev = s => A.w.__ev(s);
  ev('window.ORDER_LIVE = true');
  const t0 = Date.now();
  ev('inFinder_(FINDERS.stuff, () => stuffItems())');
  while (!ev('LOADED && finderSettled_()')) {
    if (Date.now() - t0 > 240000) throw new Error('tree-walk: the app never settled in 240s');
    await tick(250); ev('inFinder_(FINDERS.stuff, () => stuffItems())');
  }
  const out = JSON.parse(ev(`inFinder_(FINDERS.stuff, () => {
    const ROLE = ${JSON.stringify(role)};
    const bad = [], said = p => p.map(f => f.any ? 'Doesn\\'t matter' : f.value).join(' › ') || 'Find';
    let nodes = 0, leaves = 0;
    /* A CARD'S OTHER PAGES TOO (a practical's kit page names its cost): each page pageParts_ gives it, drawn as Find draws them. */
    const parts = x => { try { return pageParts_(x).filter(Boolean).map(k => String(stuffPart_(x, k) || '')).join(' ').replace(/<[^>]*>/g, ' '); } catch (e) { return ''; } };
    const draw = (x, p) => { try { const h = String(stuffCard(x) || ''); const t = h.replace(/<[^>]*>/g, ' '); if (/\\bundefined\\b|\\bNaN\\b/.test(t)) bad.push(said(p) + ': card "' + (x.name || x.key) + '" says undefined or NaN'); if (!may_('prices') && /£\\s?\\d/.test(t + ' ' + parts(x))) bad.push(said(p) + ': ' + ROLE + ', who may not see prices, sees one on "' + (x.name || x.key) + '"'); }
      catch (e) { bad.push(said(p) + ': card "' + (x.name || x.key) + '" would not draw: ' + String(e && e.message || e).slice(0, 120)); } };
    /* A SUBTREE IS ITS CARDS AND THE QUESTIONS ALREADY ASKED (nextFacet reads nothing else): one seen before is not walked again. The card
       set is hashed by two random 32-bit words per card, summed, so the order the cards came in does not matter. */
    const all = stuffItems(), h1 = new Map(), h2 = new Map(); all.forEach(x => { h1.set(x, (Math.random() * 4294967296) >>> 0); h2.set(x, (Math.random() * 4294967296) >>> 0); });
    const seen = new Set(); let reused = 0;
    const walk = (p, items) => {
      let a = 0, b = 0; for (const x of items) { a = (a + h1.get(x)) >>> 0; b = (b + h2.get(x)) >>> 0; }
      const key = items.length + ':' + a + ':' + b + '|' + p.map(f => f.field).sort().join(',');
      if (seen.has(key)) { reused++; return; }
      seen.add(key);
      nodes++;
      STUFF.filters = p;
      const f = items.length > 1 ? nextFacet(items) : null;
      if (!f) {
        leaves++;
        items.forEach(x => reached.add(x.kind));
        if (items[0]) draw(items[0], p);
        return;
      }
      /* THE CHIPS AS DRAWN (facetAnswersSpec_, find-pages.js), not only as counted: a question showing one tappable answer is a failure (owner, 1 Dec: one answer is taken, never asked). */
      const cnt = facetValues(items, f), drawn = facetAnswersSpec_(f, cnt).rows[0].options.filter(o => o.act === 'facet-pick').map(o => o.data.value);
      const vs = cnt.filter(v => drawn.indexOf(v.value) !== -1);
      /* ORDER BY SHARE (owner, 1 Dec): answers with no order of their own (answerCmp_ null) stand largest first; never the alphabet. */
      if (!answerCmp_(cnt.map(v => v.text)) && !(typeof TOPIC_ORD_ !== 'undefined' && cnt.every(v => TOPIC_ORD_[v.value] != null)) && cnt.some((v, i) => i && v.w > cnt[i - 1].w + 1e-9)) bad.push(said(p) + ': ' + f.field + ' answers not by share');
      if (vs.length < 2) bad.push(said(p) + ': ' + f.field + ' asked with ' + vs.length + ' answer' + (vs.length ? ' (' + vs.map(v => v.value).join(', ') + ')' : ''));
      const by = new Map(); vs.forEach(v => by.set(spellKey_(v.value), []));
      items.forEach(x => facetOwn_(f, x).forEach(v => { const l = by.get(spellKey_(v)); if (l && l[l.length - 1] !== x) l.push(x); }));
      vs.forEach(v => { const l = by.get(spellKey_(v.value));
        if (!l.length) { bad.push(said(p) + ' › ' + v.value + ': a chip that leads to nothing'); return; }
        if (l.length === items.length && vs.length > 1) bad.push(said(p) + ' › ' + v.value + ': splits nothing (every card has it)');
        if (l.length < items.length) walk(p.concat([{ field: f.field, value: v.value }]), l); });
      /* "Doesn't matter" walks on with the question set aside: the cards no offered answer holds are reached that way, or not at all. */
      const held = new Set(); by.forEach(l => l.forEach(x => held.add(x)));
      const rest = items.filter(x => !held.has(x));
      if (rest.length) walk(p.concat([{ field: f.field, any: true }]), rest);
    };
    /* WHAT EACH KIND IS REACHED BY: a kind no path reaches is named (owner, 30 Nov: nothing becomes unreachable). */
    const reached = new Set();
    walk([], all);
    STUFF.filters = [];
    if (ROLE === 'guest') new Set(all.map(x => x.kind)).forEach(k => { const a = ((ITEM_KINDS.kinds[k] || {}).audience) || ['anyone']; if (a.indexOf('anyone') < 0) bad.push('a guest is shown kind "' + k + '" (audience ' + a.join(', ') + ')'); });
    /* A FACET IS NEVER A KIND (owner, 1 Dec). */
    new Set(all.map(x => x.kind)).forEach(k => { if (FACET_READ[k]) bad.push('kind "' + k + '" is a facet listed as a kind'); });
    /* SETTINGS HOLDS ONLY YOUR OWN ROLES (audit 1 Dec, item 6): no setting is filed under a type this role does not hold. */
    all.filter(x => x.kind === 'setting').forEach(x => (x.settingFor || []).forEach(t => { if (!settingHeld_(t)) bad.push('Settings › ' + t + ': a type this role does not hold'); }));
    new Set(all.map(x => x.kind)).forEach(k => { if (!reached.has(k)) bad.push('kind "' + k + '": no path reaches it'); });
    /* EVERYONE HAS A DOCKET (owner, 1 Dec): each signed-in role reaches its own, and a grown-up's offers Book a lesson; a child's names no price. */
    if (ROLE !== 'guest') { if (!reached.has('docket')) bad.push('this role does not reach its Docket');
      const dk = (() => { try { return String(dkCard_() || ''); } catch (e) { return 'threw ' + e.message; } })();
      if (ROLE !== 'child' && dk.indexOf('dk-qlesson') < 0) bad.push('the Docket offers no Book a lesson');
      if (ROLE === 'child' && /£/.test(dk.replace(/<[^>]*>/g, ' '))) bad.push("a child's Docket names a price"); }
    STUFF.filters = []; const f0 = nextFacet(all), top = f0 ? f0.field + ': ' + facetValues(all, f0).map(v => v.value).join(' | ') : 'none';
    let top2 = '';
    if (f0) facetValues(all, f0).forEach(v => { const sub = all.filter(x => facetOwn_(f0, x).some(u => spellKey_(u) === spellKey_(v.value))); STUFF.filters = [{ field: f0.field, value: v.value }];
      const f1 = sub.length > 1 ? nextFacet(sub) : null; top2 += '\\n  ' + v.value + ' › ' + (f1 ? f1.field + ': ' + facetValues(sub, f1).map(w => w.value).join(' | ') : '(' + sub.length + ' cards)'); });
    STUFF.filters = [];
    return JSON.stringify({ bad, nodes, leaves, reused, top: top + top2 });
  })`));
  A.close();
  out.bad.forEach(b => console.log('- [' + role + '] ' + b));
  console.log('tree-walk [' + role + ']: the first question is ' + out.top);
  console.log('tree-walk [' + role + ']: ' + out.nodes + ' nodes, ' + out.leaves + ' leaves (' + out.reused + ' repeated subtrees skipped), ' + out.bad.length + ' failures (' + ((Date.now() - t0) / 1000 | 0) + 's)');
  return out.bad.length;
}
if (require.main === module) run().then(n => process.exit(process.argv.includes('--fail') && n ? 1 : 0), e => { console.error(e && e.stack || e); process.exit(2); });
module.exports = { run };
