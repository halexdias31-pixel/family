#!/usr/bin/env node
/* @family. — tools/tree-walk.js FIND'S PATH, WALKED (owner, 3 Dec). Signed in as the keeper (tools/lib/site-browser.js, the payload as
   the backend's answer), every menu Find asks is opened, choice by choice, a few levels down, and at each:
     - ONE ROW (site.form, owner 4 Dec): every next-choice chip stands in one row, in should's order of their ends (the first, in should's
       order, of the ends of the cards it keeps), and no chip is of no end (persons: a thing belongs with the end it was made for);
     - nothing chosen, each own list (the Docket) is a chip even with no rows (owner, 4 Dec);
     - nothing chosen, every end is a chip, said by the end's name (shell.js endName_), a fact word, never a kind's alone (should names the ends);
     - no chip and no card heading shows an id (should: proper names);
     - no two sibling chips, and no two cards in view, say the same name (should: proper names; each must differ to be chosen);
     - ONE ORDER: every run of a facet's chips (the next choice and the values still offered) stands in rowOf_'s order, by what the
       values share, then by name (should: shows things one after another only by what follows from the things themselves);
     - EVERY KIND REACHED: each kind the viewer holds is found by tapping chips from the first row (should: a person chooses their way
       through to what they want).
   CHEAP (CI time does not grow): at each screen the first WIDE chips of each kind of choice in each row are tapped (one
   deeper down; the rest are judged, not tapped), a set of choices already walked in another order is not walked again, and a --prove break walks the first
   screens only (each break shows there).
   `--prove` walks again with each break (an end offered beside the kinds, the rows unsorted, a kind with no end, the chips out of should's
   order, a second row of next choices) and fails unless caught.
   because: should.still+persons */
'use strict';
const SB = require('./lib/site-browser.js');
const DEPTH = 3, WIDE = 2;
/* THE BREAKS --prove injects: each must be caught. */
const BREAKS = [
  { name: 'an end offered beside the kinds', init: () => { const was = nextRows_; nextRows_ = (...a) => { const l = was(...a); return STUFF.filters.length ? l : [pill_('choice', { do: 'filter', data: { f: 'kindLabel2', v: 'Know' }, text: 'Know' })].concat(l); }; } },
  { name: 'rows unsorted', init: () => { window.__sort = Array.prototype.sort; Array.prototype.sort = function () { return this; }; } },
  { name: 'the chips out of should\'s order', init: () => { const was = nextRows_; nextRows_ = (...a) => was(...a).reverse(); } },
  { name: 'a second row of next choices', init: () => { const was = nextRows_; nextRows_ = (...a) => { const l = was(...a); return l.slice(0, 2).concat(ROW_END_, l.slice(2)); }; } },
  { name: 'an empty own list not offered', init: () => { const was = ownLists_; ownLists_ = () => (STUFF.filters.length ? was() : []); } },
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
        const s = document.getElementById('s-stuff'), all = stuffItemsBuild_(), items = joinedOf_(kept_(all)), ends = ITEM_KINDS.ends || [];
        /* A DOESN'T MATTER PILL (data-any) is no value: it stands after its facet's values, outside the ends' order and the twins. because: should.still */
        /* EACH CHIP'S END: the first, in should's order, of the cards it keeps (a chip that adds a value: of the cards holding it) */
        const endsOf = new Map(), endOfChip = b => { const k = spellKey_(b.dataset.v);
          if (!endsOf.has(b.dataset.f)) { const f = facetDef_(b.dataset.f); endsOf.set(b.dataset.f, [answerEnds_(items, f).at, answerEnds_(kept_(all, b.dataset.f), f).at]); }
          const [here, more] = endsOf.get(b.dataset.f), own = b.dataset.f === 'kindLabel' && Object.keys(ITEM_KINDS.kinds || {}).find(n => kindSay_({ kind: n }) === b.dataset.v),
            e = here.has(k) ? here.get(k) : more.has(k) ? more.get(k) : own ? endAt_({ kind: own }) : undefined; return e === undefined || e >= ends.length ? Infinity : e; };
        const rows = [...s.querySelectorAll('p.chips')].map(r => [...r.querySelectorAll('button[data-do="filter"]:not([data-any])')]).filter(r => r.length)
          .map(r => r.map(b => ({ say: b.textContent.trim(), v: b.dataset.v, f: b.dataset.f, end: endOfChip(b) })));
        const chips = [].concat(...rows);
        const heads = [...s.querySelectorAll('[data-do="pick"]')].map(h => h.textContent.trim());
        const endNames = [...new Set(all.map(x => endName_(x)).filter(Boolean))], words = typeof FACT_WORDS === 'object' ? FACT_WORDS : [];
        /* each run of one facet's chips against rowOf_ (with the page's own sort, were it swapped). because: should.now+persons */
        const runs = []; [...s.querySelectorAll('button[data-do="filter"]:not([data-any])')].forEach(b => { const l = runs[runs.length - 1];
          if (l && l.f === b.dataset.f && l.p === b.parentElement) l.v.push(b.dataset.v); else runs.push({ f: b.dataset.f, p: b.parentElement, v: [b.dataset.v] }); });
        const fake = Array.prototype.sort; if (window.__sort) Array.prototype.sort = window.__sort;
        let order = [];
        try { order = runs.filter(r => { const f = facetDef_(r.f), held = kept_(all, r.f), want = rowOf_(r.f, r.v, spellKey_, v => chipName_(all, f, v), shareOf_(f, held)).some;
          return want.join('\u0001') !== r.v.join('\u0001'); }).map(r => r.f); } finally { Array.prototype.sort = fake; }
        return { rows, chips, heads, own: Object.keys(ITEM_KINDS.kinds || {}).filter(k => (ITEM_KINDS.kinds[k].list || {}).order && sees_({ kind: k })).map(k => kindSay_({ kind: k })), ends: endNames, endCount: new Set(all.map(x => (ITEM_KINDS.endOf || {})[x.kind]).filter(Boolean)).size, words, order }; }, path);
    };
    const ID = /^[A-Z]{1,4}\d*-[A-Z0-9][A-Z0-9-]*$|^[a-z]+:[A-Za-z0-9-]+$/;
    const bad = [], seen = { menus: 0, cards: 0 };
    const twins = l => [...new Set(l.filter((v, i) => l.indexOf(v) !== i))];
    const walked = new Set();
    const go = async (path, depth) => {
      /* a set of choices already walked in another order is the same screen. because: should.still (least work) */
      const key = path.map(p => p.field + '=' + p.value).sort().join('&'); if (walked.has(key)) return; walked.add(key);
      const g = await look(path), at = path.map(p => p.value).join(' > ') || '(nothing chosen)';
      if (process.env.WALK_SAY) console.log(at + ' :: ' + g.rows.map(r => r.map(c => c.say).join(' | ')).join(' // ') + ' cards: ' + g.heads.slice(0, 6).join(' | '));
      seen.menus += g.chips.length ? 1 : 0; seen.cards += g.heads.length;
      /* ONE ROW OF NEXT CHOICES, in should's order of their ends, every chip of an end. because: site.form+persons */
      if (g.rows.length > 1) bad.push(at + ': ' + g.rows.length + ' rows of next choices, not one');
      g.chips.forEach((c, i) => { if (c.end === Infinity) bad.push(at + ': a chip of no end: ' + c.say);
        else if (i && c.end < g.chips[i - 1].end) bad.push(at + ': "' + c.say + '" is after "' + g.chips[i - 1].say + '", against should\'s order'); });
      if (!path.length) {
        /* A PERSON'S OWN LIST (the Docket) is a choice even with no rows (owner, 4 Dec). because: persons */
        g.own.forEach(l => { if (!g.chips.some(c => c.say === l)) bad.push('nothing chosen: the own list ' + l + ' is not a choice'); });
        /* ONE FIRST ROW, THE KINDS ONLY (owner, 4 Dec: the ends and the kinds were two systems in one row): no end is a choice. because: site.form */
        g.chips.filter(c => c.f !== 'kindLabel').forEach(c => bad.push('nothing chosen: not a kind: ' + c.say));
      }
      g.chips.filter(c => ID.test(c.say)).forEach(c => bad.push(at + ': chip shows an id: ' + c.say));
      g.heads.filter(h => ID.test(h)).forEach(h => bad.push(at + ': card heading is an id: ' + h));
      g.rows.forEach(r => twins(r.map(c => c.say)).forEach(t => bad.push(at + ': two chips say ' + t)));
      twins(g.heads).forEach(t => bad.push(at + ': two cards say ' + t));
      g.order.forEach(f => bad.push(at + ': the ' + f + ' chips are not in the one order (rowOf_)'));
      if (depth >= (brk ? 1 : DEPTH)) return;
      /* one chip per kind of choice in each row (an end's facet) stands for the rest: all are judged above. because: should.now (least work) */
      for (const r of g.rows) for (const c of r.filter((c, i) => r.slice(0, i).filter(d => d.f === c.f).length < (depth < 2 ? WIDE : 1))) await go(path.concat([{ field: c.f, value: c.v }]), depth + 1);
    };
    await go([], 0);
    /* EVERY KIND REACHED from the first row: for each kind held, tap a chip that keeps it, until only it is in view or nothing is asked. */
    const missed = await pg.evaluate(() => { const all = stuffItemsBuild_(), out = [];
      [...new Set(all.map(x => x.kind))].forEach(k => { STUFF.filters = []; STUFF.pick = '';
        for (let step = 0; step < 12; step++) { paint();
          const items = joinedOf_(kept_(all)); if (!items.some(x => x.kind === k)) { out.push(k); break; }
          if (items.every(x => x.kind === k) || !document.querySelector('#s-stuff button[data-do="filter"]:not([data-any])')) break;
          const next = [...document.querySelectorAll('#s-stuff button[data-do="filter"]:not([data-any])')].map(b => ({ field: b.dataset.f, value: b.dataset.v })).find(c => {
            STUFF.filters.push(c); const ok = joinedOf_(kept_(all)).some(x => x.kind === k) && joinedOf_(kept_(all)).length < items.length; STUFF.filters.pop(); return ok; });
          if (!next) { if (step === 0) out.push(k); break; } STUFF.filters.push(next); } });
      STUFF.filters = []; paint(); return out; });
    missed.forEach(k => bad.push('kind ' + k + ' is not reached from the first row'));
    return { bad, seen };
  } finally { await pg.evaluate(() => { paint = () => {}; }).catch(() => {}); await new Promise(r => setTimeout(r, 1500)); await pg.close(); } /* a slice still coming paints nothing once the walk is done (as the funnel route does) */
}

async function run(argv = process.argv.slice(2)) {
  /* a repaint the page's own fetch queued after its walk closed it (its document gone) is no fault of the site */
  process.on('uncaughtException', e => { if (/reading 'getElementById'/.test(String(e && e.message))) return; console.error(e); process.exit(1); });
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
