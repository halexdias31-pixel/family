#!/usr/bin/env node
/* @family. — tools/tree-walk.js FIND'S PATH, WALKED (owner, 3 Dec). Signed in as the keeper (tools/lib/site-browser.js, the payload as
   the backend's answer), every menu Find asks is opened, choice by choice, a few levels down, and at each:
     - the first row (nothing chosen) is the ends: each chip is the name of an end (shell.js endName_), never a kind's alone when its end
       holds more (persons: a thing belongs with the end it was made for; should names the ends);
     - no chip and no card heading shows an id (should: proper names);
     - no two sibling chips, and no two cards in view, say the same name (should: proper names; each must differ to be chosen).
   because: should+persons */
'use strict';
const SB = require('./lib/site-browser.js');
const DEPTH = 3, WIDE = 4;

async function walk() {
  const pg = await SB.open({ as: 'admin', words: false, ready: () => typeof DATA !== 'undefined' && DATA && (DATA.tutors || []).length && typeof stuffItemsBuild_ === 'function' });
  try {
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
        return { field: field && field.f, chips, heads, ends, words }; }, path);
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
          /* every first-row label is a fact word (FACT_WORDS: its doing, "do" in Do again and again), never kind names. because: should */
          g.chips.forEach(c => { if (g.words.indexOf(c.say.toLowerCase().split(' ')[0]) === -1) bad.push('first row: not a fact word: ' + c.say); }); }
      }
      g.chips.filter(c => ID.test(c.say)).forEach(c => bad.push(at + ': chip shows an id: ' + c.say));
      g.heads.filter(h => ID.test(h)).forEach(h => bad.push(at + ': card heading is an id: ' + h));
      twins(g.chips.map(c => c.say)).forEach(t => bad.push(at + ': two chips say ' + t));
      twins(g.heads).forEach(t => bad.push(at + ': two cards say ' + t));
      if (depth >= DEPTH) return;
      for (const c of (path.length ? g.chips.slice(0, WIDE) : g.chips)) await go(path.concat([{ field: c.f, value: c.v }]), depth + 1);
    };
    await go([], 0);
    return { bad, seen };
  } finally { await pg.close(); }
}

async function run() {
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
// @check (tools/check.js runs it in CI)
