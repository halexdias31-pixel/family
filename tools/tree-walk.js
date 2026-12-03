#!/usr/bin/env node
/* @family. — tools/tree-walk.js FIND'S PATH, WALKED (owner, 3 Dec). Signed in as the keeper (tools/lib/site-browser.js, the payload as
   the backend's answer), every menu Find asks is opened, choice by choice, a few levels down, and at each:
     - the first row (nothing chosen) is the ends: each chip is the name of an end (shell.js endName_), never a kind's alone when its end
       holds more (persons: a thing belongs with the end it was made for; should names the ends);
     - no chip and no card heading shows an id (should: proper names);
     - no two sibling chips, and no two cards in view, say the same name (should: proper names; each must differ to be chosen);
     - ONE ORDER: every run of a facet's chips (the next choice and the values still offered) stands in rowOf_'s order, by what the
       values share, then by name (should: shows things one after another only by what follows from the things themselves);
     - EVERY KIND REACHED: each kind the viewer holds is found by tapping chips from the first row (should: a person chooses their way
       through to what they want).
   `--prove` walks again with each break (an end said by a kind's name, the rows unsorted, a kind with no end) and fails unless caught.
   because: should.still+persons */
'use strict';
const SB = require('./lib/site-browser.js');
const DEPTH = 3, WIDE = 4;
/* THE BREAKS --prove injects: each must be caught. */
const BREAKS = [
  { name: 'an end said by a kind\'s name', init: () => { ITEM_KINDS.endSay = Object.assign({}, ITEM_KINDS.endSay, { knowing: 'Library' }); } },
  { name: 'rows unsorted', init: () => { window.__sort = Array.prototype.sort; Array.prototype.sort = function () { return this; }; } },
  { name: 'a kind with no end', init: () => { const k = Object.keys(ITEM_KINDS.endOf || {}).find(k => stuffItemsBuild_().some(x => x.kind === k)); delete ITEM_KINDS.endOf[k]; } },
];

async function walk(brk) {
  const pg = await SB.open({ as: 'admin', words: false, ready: () => typeof DATA !== 'undefined' && DATA && (DATA.tutors || []).length && typeof stuffItemsBuild_ === 'function' });
  try {
    if (brk) await pg.evaluate(brk.init);
    const look = async path => {
      await pg.evaluate(p => { STUFF.filters = p.slice(); STUFF.pick = ''; STUFF.make = ''; paint(); }, path);
      /* what comes for this path arrives, then it is read once */
      await pg.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(300);
      return pg.evaluate(p => { STUFF.filters = p.slice(); paint();
        const s = document.getElementById('s-stuff'), row = [...s.querySelectorAll('p.chips')].find(c => c.querySelector('button[data-do="filter"]'));
        const field = row ? (row.querySelector('button[data-do="filter"]') || {}).dataset : null;
        const chips = row ? [...row.querySelectorAll('button[data-do="filter"]')].map(b => ({ say: b.textContent.trim(), v: b.dataset.v, f: b.dataset.f })) : [];
        const heads = [...s.querySelectorAll('[data-do="pick"]')].map(h => h.textContent.trim());
        const ends = [...new Set(stuffItemsBuild_().map(x => endName_(x)).filter(Boolean))], words = typeof FACT_WORDS === 'object' ? FACT_WORDS : [];
        /* each run of one facet's chips against rowOf_ (with the page's own sort, were it swapped). because: should.now+persons */
        const runs = []; [...s.querySelectorAll('button[data-do="filter"]')].forEach(b => { const l = runs[runs.length - 1];
          if (l && l.f === b.dataset.f) l.v.push(b.dataset.v); else runs.push({ f: b.dataset.f, v: [b.dataset.v] }); });
        const all = stuffItemsBuild_(), fake = Array.prototype.sort; if (window.__sort) Array.prototype.sort = window.__sort;
        let order = [];
        try { order = runs.filter(r => { const f = facetDef_(r.f), held = kept_(all, r.f), want = rowOf_(r.f, r.v, spellKey_, v => chipName_(all, f, v), shareOf_(f, held)).some;
          return want.join('\u0001') !== r.v.join('\u0001'); }).map(r => r.f); } finally { Array.prototype.sort = fake; }
        return { field: field && field.f, chips, heads, ends, words, order }; }, path);
    };
    const ID = /^[A-Z]{1,4}\d*-[A-Z0-9][A-Z0-9-]*$|^[a-z]+:[A-Za-z0-9-]+$/;
    const bad = [], seen = { menus: 0, cards: 0 };
    const twins = l => [...new Set(l.filter((v, i) => l.indexOf(v) !== i))];
    const go = async (path, depth) => {
      const g = await look(path), at = path.map(p => p.value).join(' > ') || '(first row)';
      if (process.env.WALK_SAY) console.log(at + ' :: ' + g.field + ' [' + g.chips.map(c => c.say).join(' | ') + '] cards: ' + g.heads.slice(0, 6).join(' | '));
      seen.menus += g.chips.length ? 1 : 0; seen.cards += g.heads.length;
      if (!path.length) {
        if (g.field !== 'kindEnd') bad.push('the first row asks ' + g.field + ', not what each thing is for (the ends)');
        else { const off = g.chips.map(c => c.say).filter(c => g.ends.indexOf(c) === -1); if (off.length) bad.push('first row: not an end: ' + off.join(', '));
          /* every first-row label is a fact word (FACT_WORDS: its doing, "do" in Do again and again), never kind names. because: should.word */
          g.chips.forEach(c => { if (g.words.indexOf(c.say.toLowerCase().split(' ')[0]) === -1) bad.push('first row: not a fact word: ' + c.say); }); }
      }
      g.chips.filter(c => ID.test(c.say)).forEach(c => bad.push(at + ': chip shows an id: ' + c.say));
      g.heads.filter(h => ID.test(h)).forEach(h => bad.push(at + ': card heading is an id: ' + h));
      twins(g.chips.map(c => c.say)).forEach(t => bad.push(at + ': two chips say ' + t));
      twins(g.heads).forEach(t => bad.push(at + ': two cards say ' + t));
      g.order.forEach(f => bad.push(at + ': the ' + f + ' chips are not in the one order (rowOf_)'));
      if (depth >= DEPTH) return;
      for (const c of (path.length ? g.chips.slice(0, WIDE) : g.chips)) await go(path.concat([{ field: c.f, value: c.v }]), depth + 1);
    };
    await go([], 0);
    /* EVERY KIND REACHED from the first row: for each kind held, tap a chip that keeps it, until only it is in view or nothing is asked. */
    const missed = await pg.evaluate(() => { const all = stuffItemsBuild_(), out = [];
      [...new Set(all.map(x => x.kind))].forEach(k => { STUFF.filters = []; STUFF.pick = '';
        for (let step = 0; step < 12; step++) { paint();
          const items = joinedOf_(kept_(all)); if (!items.some(x => x.kind === k)) { out.push(k); break; }
          if (items.every(x => x.kind === k) || !document.querySelector('#s-stuff button[data-do="filter"]')) break;
          const next = [...document.querySelectorAll('#s-stuff button[data-do="filter"]')].map(b => ({ field: b.dataset.f, value: b.dataset.v })).find(c => {
            STUFF.filters.push(c); const ok = joinedOf_(kept_(all)).some(x => x.kind === k) && joinedOf_(kept_(all)).length < items.length; STUFF.filters.pop(); return ok; });
          if (!next) { if (step === 0) out.push(k); break; } STUFF.filters.push(next); } });
      STUFF.filters = []; paint(); return out; });
    missed.forEach(k => bad.push('kind ' + k + ' is not reached from the first row'));
    return { bad, seen };
  } finally { await pg.close(); }
}

async function run(argv = process.argv.slice(2)) {
  if (argv.indexOf('--prove') !== -1) {
    const missed = [];
    try { const clean = await walk(); clean.bad.slice(0, 30).forEach(b => console.log('  ' + b));
      if (!clean.seen.menus || clean.bad.length) throw new Error('tree-walk: ' + clean.bad.length + ' wrong'); console.log('tree-walk: ' + clean.seen.menus + ' menus walked, none wrong');
      for (const b of BREAKS) { const { bad } = await walk(b); if (!bad.length) missed.push(b.name); } } finally { await SB.done(); }
    if (missed.length) throw new Error('tree-walk --prove: missed ' + missed.join(', '));
    console.log('tree-walk --prove: every break caught (' + BREAKS.length + ')');
    return;
  }
  try {
    const { bad, seen } = await walk();
    console.log('tree-walk: ' + seen.menus + ' menus, ' + seen.cards + ' cards walked, ' + bad.length + ' wrong');
    bad.slice(0, 30).forEach(b => console.log('  ' + b));
    if (!seen.menus) throw new Error('tree-walk: no menu drawn (the app did not start)');
    if (bad.length) throw new Error('tree-walk: ' + bad.length + ' wrong');
  } finally { await SB.done(); }
}
module.exports = { run };
if (require.main === module) run().catch(e => { console.error(e.message || e); process.exit(1); });
// @check --prove (tools/check.js runs it in CI)
