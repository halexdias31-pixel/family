#!/usr/bin/env node
/* @family. — tools/one-opening.js THE ONE-OPENING CHECK (rule 1.75, owner queue item 9, 24 Nov: "a chip always has a name"; owner 28 Nov: TWO DOORS):
   the owner opened the site and saw the old hand-made menu, many tags at the top. The first screen is EXACTLY TWO DOORS, Docket and Find
   (kinds.json `doors` not marked `front: false`; Settings is your own profile, never a chip), for a child and an admin alike; under each door no
   door is offered again; every asked facet's label is a phrasebook word (data/settings/words.json); and every chip on the page — the menu's answers,
   the chosen chips, "Doesn't matter" answered — has a name: never empty, never a bare "*" (only sign-in's PIN dots, `.sign-dot`, by design).
   `--prove` breaks each rule in the page and fails unless every break is caught. Run by tools/build.js after `bundle`. */
'use strict';
const { main } = require('./lib/gen.js');
const SB = require('./lib/site-browser.js');
const SD = require('./lib/site-data.js');
/* THE PHRASEBOOK (words.json, its aliases read through) and the facets and doors as written (labels still phrasebook keys). */
const WORDS = SD.phrasebook();
const KINDS = SD.raw('data/settings/kinds.json');
const FACETS = SD.raw('data/settings/facets.json');

/* THE DOORS' QUESTION, and the doors the first screen shows: kinds.json's, read here from the file, not the page. */
const OPENING = 'kindLabel';
const FRONT = KINDS.doors.filter(d => d.front !== false).map(d => d.name);
const ANY = "Doesn't matter";

/* THE BREAKS --prove makes, each one way the opening could split again or a chip lose its name. */
const BREAKS = [
  { name: 'none' },
  { name: 'Settings a front door again', js: () => { FRONT_ORDER.push('Settings'); } },
  { name: 'a door missing from the front', js: () => { FRONT_ORDER.shift(); } },
  { name: '"Doesn\'t matter" at the doors', js: () => { const real = facetAnswersSpec_; facetAnswersSpec_ = (f, v, t) => { const r = real(f, v, t); if (f.field === 'kindLabel') r.rows[0].options.push({ text: text_('doesnt-matter'), act: 'facet-skip', data: { field: f.field }, look: 'is-skip' }); return r; }; } },
  { name: 'no face in the top bar', js: () => { topbarMe_ = () => {}; document.querySelectorAll('#topbar .top-me').forEach(e => e.remove()); } },
  { name: 'the face opens something else', js: () => { findSettings_ = () => {}; } },
  { name: 'a hand-made tag at the top', js: () => { const real = nextFacet; nextFacet = items => (STUFF.filters || []).length ? real(items) : facetBy('forLabel'); } },
  { name: 'a label off the phrasebook', js: () => { ITEM_KINDS.facets.find(f => f.field === 'subject').label = ''; } },
  { name: 'a bare * chip', js: () => { chipText_ = () => '*'; } },
];

const COUNT = { chips: 0, doors: 0 };
const words = () => new Set(Object.keys(WORDS));

async function look(as, brk) {
  const pg = await SB.open({ as, ready: () => typeof stuffItemsAll_ === 'function' && stuffItemsAll_().length > 0 && typeof facetList === 'function' });
  const bad = [];
  try {
    if (brk && brk.js) await pg.evaluate(brk.js);
    const W = words();
    const live = await pg.evaluate(() => ({ asked: facetList().map(f => f.field), rows: ITEM_KINDS.facets.filter(f => f.active !== false).map(f => [f.field, f.label]), doors: ITEM_KINDS.doors.map(d => d.name) }));
    if (live.asked.indexOf(OPENING) === -1) bad.push(as + ': the doors (' + OPENING + ') are not asked');
    /* THE LABEL'S WORD (facets.json, a words.json key) and what the page shows for it (that word, said). */
    live.rows.forEach(([f, shown]) => { const r = FACETS.find(x => x.field === f) || {}, l = r.label;
      if (!l || !W.has(l) || !shown || shown !== WORDS[l]) bad.push(as + ': facet ' + f + "'s label \"" + (l || '') + '" (shown "' + (shown || '') + '") is no phrasebook word'); });
    const own = KINDS.doors.map(d => d.name);
    live.doors.filter(d => own.indexOf(d) === -1).forEach(d => bad.push(as + ': door "' + d + '" is not in kinds.json doors'));
    /* EVERY CHIP ON THE PAGE, named. */
    const chips = () => pg.evaluate(() => {
      const menu = document.querySelector('[id$="-groups"]');
      const els = [...document.querySelectorAll('.chip')].concat(menu ? [...menu.querySelectorAll('button,a,[role=button],[data-value]')] : []);
      return { q: ((STUFF.filters || []).length ? '' : ((nextFacet(stuffFiltered()) || facetBy('kindLabel') || {}).field || '')),
        ask: menu ? [...menu.querySelectorAll('button,a,[role=button]')].filter(e => e.offsetParent).map(e => e.textContent.trim()) : [],
        all: [...new Set(els)].filter(e => e.offsetParent).map(e => ({ t: e.textContent.replace(/\s+/g, ' ').replace(/[✕×]/g, '').trim(), dot: e.matches('.sign-dot') })) };
    });
    const named = (c, where) => c.all.forEach(x => { COUNT.chips++; if (!x.dot && (!x.t || /^\*+$/.test(x.t))) bad.push(as + ': a chip with no name ("' + x.t + '") ' + where); });
    /* THE FIRST SCREEN DRAWN AFRESH, so a break made after the page opened is on it. */
    if (as !== 'none') { await pg.evaluate(() => inFinder_(FINDERS.stuff, () => { STUFF.filters = []; paintStuff(); })).catch(() => {}); await pg.waitForTimeout(600); }
    const open = await chips();
    named(open, 'at the opening');
    /* SIGNED OUT, THE WELCOME SCREEN: its sign-in chips ("@name * * * *", by design) are named or PIN dots; Find's doors are asked once signed in. */
    if (as === 'none') return bad;
    if (open.q && open.q !== OPENING) bad.push(as + ': Find opens on ' + open.q + ', not ' + OPENING);
    const front = open.ask;
    const doorsOn = front.filter(t => FRONT.indexOf(t) !== -1);
    if (front.join(',') !== FRONT.join(',')) bad.push(as + ': the first screen shows ' + (front.join(', ') || 'nothing') + ', not exactly the two doors ' + FRONT.join(' and '));
    /* EACH OPENING ANSWER: the next question never says an opening answer again (Practice › Questions). */
    COUNT.doors = Math.max(COUNT.doors, doorsOn.length);
    for (const d of doorsOn) {
      await pg.evaluate(() => inFinder_(FINDERS.stuff, () => { STUFF.filters = []; paintStuff(); })).catch(() => {}); await pg.waitForTimeout(600);
      await SB.tap(pg, d);
      const c = await chips();
      named(c, 'under ' + d);
      const again = c.ask.filter(t => live.doors.indexOf(t) !== -1);
      if (again.length) bad.push(as + ': under ' + d + ' the next question offers ' + again.join(', ') + ' — an opening answer asked twice');
    }
    /* YOUR OWN FACE IN THE TOP BAR, on every screen (owner, 28 Nov): there, and a tap opens Settings, your profile. */
    const me = await pg.evaluate(() => { const b = [...document.querySelectorAll('#topbar [data-do="me-open"]')].filter(e => e.offsetParent); return b.length; });
    if (me !== 1) bad.push(as + ': ' + me + ' profile buttons in the top bar, not one');
    else {
      /* PRESSED IN THE PAGE: the test server's fixture-backend banner lies over the top bar here, never on the live site. */
      await pg.evaluate(() => document.querySelector('#topbar [data-do="me-open"]').click()); await pg.waitForTimeout(1500);
      const open2 = await pg.evaluate(() => ((FINDERS.stuff.filters || STUFF.filters || [])).some(f => f.field === 'kindLabel' && f.value === 'Settings') && document.querySelectorAll('#screen .kc-setting, [id$="-groups"] button').length > 0);
      if (!open2) bad.push(as + ': the top bar\'s face does not open Settings');
    }
    /* "Doesn't matter" ANSWERED: its chip says the question by name. */
    await pg.evaluate(() => inFinder_(FINDERS.stuff, () => { STUFF.filters = []; paintStuff(); })).catch(() => {}); await pg.waitForTimeout(600); await SB.tap(pg, 'Find'); await SB.tap(pg, ANY);
    await pg.waitForTimeout(800);
    named(await chips(), 'after ' + ANY);
  } finally { await pg.close(); }
  return bad;
}

async function check(brk) {
  const out = await SB.pool(['child', 'admin', 'none'], 3, as => look(as, brk));
  return [].concat(...out);
}

async function run() {
  if (process.argv.indexOf('--prove') > 0) {
    const missed = [];
    for (const b of BREAKS) {
      const bad = await check(b);
      if (b.name === 'none' && bad.length) throw new Error('one-opening --prove: the unbroken site already fails (' + bad[0] + ')');
      if (b.name !== 'none' && !bad.length) missed.push(b.name);
      if (b.name !== 'none') console.log('  break "' + b.name + '": ' + (bad.length ? 'caught — ' + bad[0] : 'MISSED'));
    }
    await SB.done();
    if (missed.length) throw new Error('one-opening --prove: missed ' + missed.join(', '));
    console.log('one-opening --prove: every break caught (' + (BREAKS.length - 1) + ')');
    return;
  }
  const bad = await check(null);
  console.log('one-opening: the first screen is exactly the two doors (' + FRONT.join(', ') + '), none offered again, every chip named — for a child, an admin and the welcome screen: ' + COUNT.doors + ' opening answers walked, ' + COUNT.chips + ' chips read' + (bad.length ? '' : ' — ok'));
  bad.forEach(b => console.log('  ' + b));
  await SB.done();
  if (bad.length) throw new Error('one-opening: ' + bad.length + ' problem(s)');
}
module.exports = { run };
main(module, run);
