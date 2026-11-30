#!/usr/bin/env node
/* @family. — tools/tree-walk.js FIND'S TREE, CHECKED AS CODE (owner, 30 Nov: "the site-walk shouldn't be a robot clicking a browser").
   Find's whole tree is computed by the app's own functions from data, so it is walked here, in node: the real app in jsdom
   (tools/lib/jsdom-app.js, as tools/finder-tags.js loads it), every path from the root, each node's question asked by `nextFacet` and its
   answers by `facetValues`, the cards split by `facetOwn_` once per node (never re-filtered from the whole library). At each node:
     a chip that leads nowhere    an answer offered whose cards are none
     (a leaf of several cards is a list, not a dead end: no question splits it, so they are shown together)
     a question that splits nothing  every card left has the same answer (the rule: one value never shows)
     a card that will not draw    the first card of each leaf through `stuffCard`, an error or "undefined"/"NaN" in its words
   Not yet: the child (no £) and guest (nothing private) passes, which need the app loaded per role. Out: each failure on its own line, then `tree-walk: N nodes, M leaves, F failures`; --fail exits 1 on any. The browser walk
   (tools/site-walk.js) stays a small visual sample after deploy: layout and overflow only. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');

async function run() {
  const { app, tick } = require('./lib/jsdom-app.js');
  const lib = require('./lib/lib-full.js');
  const payload = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'lib', 'payload.json'), 'utf8'));
  const A = await app(payload, (f, j) => { const t = lib.serve(path.join(ROOT, f)); return t !== null ? JSON.parse(t) : j; });
  const ev = s => A.w.__ev(s);
  ev('window.ORDER_LIVE = true');
  const t0 = Date.now();
  ev('inFinder_(FINDERS.stuff, () => stuffItems())');
  while (!ev('LOADED && finderSettled_()')) {
    if (Date.now() - t0 > 240000) throw new Error('tree-walk: the app never settled in 240s');
    await tick(250); ev('inFinder_(FINDERS.stuff, () => stuffItems())');
  }
  const out = JSON.parse(ev(`inFinder_(FINDERS.stuff, () => {
    const bad = [], said = p => p.map(f => f.value).join(' › ') || 'Find';
    let nodes = 0, leaves = 0;
    const draw = (x, p) => { try { const h = String(stuffCard(x) || ''); if (/\\bundefined\\b|\\bNaN\\b/.test(h.replace(/<[^>]*>/g, ' '))) bad.push(said(p) + ': card "' + (x.name || x.key) + '" says undefined or NaN'); }
      catch (e) { bad.push(said(p) + ': card "' + (x.name || x.key) + '" would not draw: ' + String(e && e.message || e).slice(0, 120)); } };
    const walk = (p, items) => {
      nodes++;
      STUFF.filters = p;
      const f = items.length > 1 ? nextFacet(items) : null;
      if (!f) {
        leaves++;
        if (items[0]) draw(items[0], p);
        return;
      }
      const vs = facetValues(items, f);
      if (vs.length < 2) bad.push(said(p) + ': ' + f.field + ' asked with ' + vs.length + ' answer');
      const by = new Map(); vs.forEach(v => by.set(spellKey_(v.value), []));
      items.forEach(x => facetOwn_(f, x).forEach(v => { const l = by.get(spellKey_(v)); if (l && l[l.length - 1] !== x) l.push(x); }));
      vs.forEach(v => { const l = by.get(spellKey_(v.value));
        if (!l.length) { bad.push(said(p) + ' › ' + v.value + ': a chip that leads to nothing'); return; }
        if (l.length === items.length && vs.length > 1) bad.push(said(p) + ' › ' + v.value + ': splits nothing (every card has it)');
        if (l.length < items.length) walk(p.concat([{ field: f.field, value: v.value }]), l); });
    };
    walk([], stuffItems());
    STUFF.filters = [];
    return JSON.stringify({ bad, nodes, leaves });
  })`));
  A.close();
  out.bad.forEach(b => console.log('- ' + b));
  console.log('tree-walk: ' + out.nodes + ' nodes, ' + out.leaves + ' leaves, ' + out.bad.length + ' failures (' + ((Date.now() - t0) / 1000 | 0) + 's)');
  return out.bad.length;
}
if (require.main === module) run().then(n => process.exit(process.argv.includes('--fail') && n ? 1 : 0), e => { console.error(e && e.stack || e); process.exit(2); });
module.exports = { run };
